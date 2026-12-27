/* The whole app in Node: the reader's real engine and this app's real modules in jsdom,
   with a page whose lines have heights, a clock that is turned by hand and an audio
   element that runs on it. No browser. Needs jsdom (npm i jsdom) and clones of gurbani-reader and gurbani-checker:
   JSDOM=/dir/with/node_modules/.. GR=... GC=... node test-lost.mjs. boot({ls, lh, now}) -> helpers. */
import fs from "fs"; import os from "os"; import path from "path"; import { createRequire } from "module";
const { JSDOM } = createRequire(process.env.JSDOM || "/tmp/jd/")("jsdom");
const RG = process.env.RG || new URL("..", import.meta.url).pathname, GR = process.env.GR || "../gurbani-reader", GC = process.env.GC || "../gurbani-checker", GS = process.env.GS;      // GS: a clone of gurbani-voice-search, for tests that type in Search
const real = { setTimeout: globalThis.setTimeout, setImmediate: globalThis.setImmediate };
export async function boot({ ls = {}, lh = 44, now = new Date(2026, 11, 26, 20, 0).getTime(), vh = 800, quiet = true, reader = false } = {}) {     // reader: the Gurbani Reader itself, to compare with
  const D = fs.mkdtempSync(os.tmpdir() + "/rgj-"); fs.mkdirSync(D + "/gr"); fs.mkdirSync(D + "/rg"); fs.writeFileSync(D + "/package.json", '{"type":"module"}');
  const own = fs.readdirSync(RG + "/js").filter(f => f.endsWith(".js")), swap = reader ? [] : ["ui", "sheets", "nav", "install"], html = fs.readFileSync((reader ? GR : RG) + "/index.html", "utf8");
  const shim = !reader && /search-engine/.test(html) && own.includes("search-engine.js");
  for (const f of fs.readdirSync(GR + "/js").filter(f => f.endsWith(".js"))) fs.writeFileSync(D + "/gr/" + f, fs.readFileSync(GR + "/js/" + f, "utf8").replace(/(["'])\.\/([\w-]+)\.js(\?[^"'`]*)?\1/g, (m, q, n) => f === "search.js" && n === "engine" && shim ? '"../rg/search-engine.js"' : f === "sync.js" && n === "store" && shim ? '"../rg/sync-store.js"' : swap.includes(n) ? `"../rg/${n}.js"` : `"./${n}.js"`));
  for (const f of own) fs.writeFileSync(D + "/rg/" + f, fs.readFileSync(RG + "/js/" + f, "utf8").replace(/(["'])(gr|rg)\/([\w-]+)\.js\1/g, (m, q, a, n) => `"../${a}/${n}.js"`));
  const dom = new JSDOM(html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<link[^>]*>/g, ""), { url: "https://karamofficial.github.io/readgurbani/", pretendToBeVisual: false }), w = dom.window, d = w.document;
  /* ---- clock ---- */
  let T = now, q = [], id = 0; const t0 = T;
  const RD = Date; class FD extends RD { constructor(...a) { a.length ? super(...a) : super(T); } static now() { return T; } }
  const add = (f, ms, every) => (q.push({ id: ++id, at: T + Math.max(0, +ms || 0), f, every }), id), del = i => { q = q.filter(x => x.id !== i); };
  const G = { Date: FD, setTimeout: (f, ms, ...a) => add(() => f(...a), ms), clearTimeout: del, setInterval: (f, ms) => add(f, ms, Math.max(ms, 50)), clearInterval: del, requestAnimationFrame: f => add(() => f(T - t0 + 1000), E2.frame), cancelAnimationFrame: del, performance: { now: () => T - t0 + 1000 }, requestIdleCallback: f => add(() => f({ timeRemaining: () => 9 }), 30) };
  const breathe = () => new Promise(r => real.setImmediate(r));
  const settle = async () => { for (let i = 0; i < 6; i++) await breathe(); };
  async function pass(ms) { const end = T + ms; for (;;) { await breathe(); await breathe(); q.sort((a, b) => a.at - b.at || a.id - b.id); if (!q.length || q[0].at > end) break; const x = q[0]; T = Math.max(T, x.at); if (x.every) x.at = T + x.every; else q.shift(); try { x.f(); } catch (e) { errs.push(e); } } T = end; await settle(); }
  /* ---- layout: every line lh high, titles and separators with heights of their own ---- */
  let sy = 0, dirty = true, tops = new Map(), H = 0; const mo = new w.MutationObserver(() => { dirty = true; });
  const measure = () => {
    if (mo.takeRecords().length) dirty = true; if (!dirty) return; dirty = false; tops = new Map(); let y = 80; const st = d.getElementById("stream");
    [...st.children].forEach(sec => { const y0 = y; const walk = n => { for (const c of n.children) { if (c.matches("p.line")) { const h = E2.lh * (1 + Math.floor((c.textContent.length || 1) / E2.wrap)); tops.set(c, [y, h]); y += h; } else if (c.matches("header.book-head")) { tops.set(c, [y, 160]); y += 160; } else if (c.matches(".ang-sep,.section-head")) { tops.set(c, [y, 90]); y += 90; } else if (c.matches(".lines")) walk(c); } }; walk(sec); tops.set(sec, [y0, y - y0]); });
    H = y + 300;
  };
  const E2 = { lh, wrap: 60, frame: 16 };
  const rect = (t, h) => ({ top: t, bottom: t + h, height: h, left: 20, right: 380, width: 360, x: 20, y: t });
  w.Element.prototype.getBoundingClientRect = function () { measure(); let e = this; const s = e.closest && e.closest("#stream"); if (!s) return rect(0, 0); while (e && !tops.has(e)) e = e.parentElement; if (!e || e === s) return rect(80 - sy, H); const [t, h] = tops.get(e); return rect(t - sy, h); };
  w.Element.prototype.getClientRects = function () { return [this.getBoundingClientRect()]; };
  w.Element.prototype.scrollTo = function (a) { this.scrollTop = typeof a === "object" ? a.top || 0 : 0; }; w.Element.prototype.scrollIntoView = () => {}; w.Element.prototype.setPointerCapture = () => {}; w.Element.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {}, onfinish: null });
  Object.defineProperty(d.documentElement, "scrollHeight", { get: () => (measure(), H) }); Object.defineProperty(d.documentElement, "clientHeight", { get: () => vh });
  const setY = y => { measure(); y = Math.max(0, Math.min(Math.round(y), Math.max(0, H - vh))); if (y === sy) return; sy = y; add(() => { d.dispatchEvent(new w.Event("scroll", { bubbles: true })); seen(); }, 0); };
  /* IntersectionObserver, for the reading line only: told after the scroll, as a browser does */
  const eyes = new Set(); class Eye { constructor(f) { this.f = f; this.on = new Map(); eyes.add(this); } observe(e) { if (!this.on.has(e)) this.on.set(e, false); } unobserve(e) { this.on.delete(e); } disconnect() { this.on.clear(); } }
  const seen = () => eyes.forEach(x => { const news = []; x.on.forEach((was, e) => { if (!e.isConnected) return; const r = e.getBoundingClientRect(), is = r.top <= vh / 3 && r.bottom > vh / 3; if (is !== was) { x.on.set(e, is); news.push({ target: e, isIntersecting: is }); } }); if (news.length) x.f(news); });
  for (const o of [w, globalThis]) { Object.defineProperty(o, "scrollY", { get: () => sy, configurable: true }); Object.defineProperty(o, "pageYOffset", { get: () => sy, configurable: true }); Object.defineProperty(o, "innerHeight", { get: () => vh, configurable: true }); Object.defineProperty(o, "innerWidth", { get: () => 400, configurable: true }); }
  w.scrollTo = (x, y) => setY(typeof x === "object" ? x.top : y); w.scrollBy = (x, y) => setY(sy + (typeof x === "object" ? x.top : y));
  /* ---- audio ---- */
  class FakeAudio extends w.EventTarget { constructor() { super(); this.paused = true; this._t = 0; this._at = 0; this.playbackRate = 1; this.src = ""; this.ended = false; this.timer = 0; }
    get duration() { return FakeAudio.dur(this.src); } get currentTime() { return this.paused ? this._t : Math.min(this.duration, this._t + (T - this._at) / 1000 * this.playbackRate); } set currentTime(v) { this._t = v; this._at = T; this.arm(); }
    ev(n) { this.dispatchEvent(new w.Event(n)); } load() { this._t = 0; this._at = T; this.ended = false; if (this.src) add(() => { this.ev("loadedmetadata"); this.ev("canplay"); }, 5); } removeAttribute() { this.src = ""; }
    arm() { del(this.timer); if (this.paused) return; this.timer = add(() => { if (this.paused) return; if (this.currentTime >= this.duration - 0.01) { this._t = this.duration; this.paused = true; this.ended = true; this.ev("pause"); this.ev("ended"); } else { this.ev("timeupdate"); this.arm(); } }, Math.min(250, Math.max(1, (this.duration - this.currentTime) / this.playbackRate * 1000))); }
    play() { if (this.paused) { this.ended = false; this.paused = false; this._at = T; add(() => { this.ev("play"); this.ev("playing"); }, 0); this.arm(); } return Promise.resolve(); } pause() { if (!this.paused) { this._t = this.currentTime; this.paused = true; del(this.timer); add(() => this.ev("pause"), 0); } } }
  Object.defineProperty(FakeAudio.prototype, "setAttribute", { value() {} }); const durs = new Map(); FakeAudio.dur = u => durs.get(u) || 600;
  /* ---- the rest ---- */
  w.HTMLCanvasElement.prototype.getContext = () => ({ measureText: t => ({ width: t.length * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }), fillText() {}, clearRect() {} });
  d.fonts = { load: async () => [], addEventListener() {}, ready: Promise.resolve(), check: () => true };
  const errs = [], log = []; const mm = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} }); w.matchMedia = mm;
  let fetched = []; const fetch_ = async u => { u = String(u); fetched.push(u); const gs = GS && /gurbani-voice-search\/data\/([\w.-]+)$/.exec(u); if (gs) { const j = JSON.parse(fs.readFileSync(`${GS}/data/${gs[1]}`, "utf8")); return { ok: true, status: 200, json: async () => { await breathe(); return j; } }; } const m = /reader-v6fast\/(ang|bani)\/(\w+)\.json/.exec(u); if (!m) return { ok: false, status: 404, json: async () => { throw 0; }, text: async () => "", arrayBuffer: async () => new ArrayBuffer(0) }; const j = JSON.parse(fs.readFileSync(`${GC}/reader-v6fast/${m[1]}/${m[2]}.json`, "utf8")); return { ok: true, status: 200, json: async () => { await breathe(); return j; } }; };
  const nav = { onLine: true, userAgent: "node", language: "en", vibrate() {}, serviceWorker: { register: async () => ({}), addEventListener() {}, ready: new Promise(() => {}) }, wakeLock: undefined, maxTouchPoints: 0, storage: undefined };
  for (const k in ls) w.localStorage.setItem(k, typeof ls[k] === "string" ? ls[k] : JSON.stringify(ls[k]));
  for (const k in G) Object.defineProperty(w, k, { value: G[k], configurable: true, writable: true }); w.Date = FD; w.fetch = fetch_; w.Audio = FakeAudio; w.RG = { version: "test", engine: "t94" }; if (GS) for (const f of ["transliterate", "skeleton", "matcher"]) new Function("window", "module", fs.readFileSync(`${GR}/vendor/search-${f}.js`, "utf8"))(w);
  const give = { ...G, indexedDB: { open: () => { const r = {}; add(() => r.onerror && r.onerror({}), 1); return r; } }, window: w, document: d, fetch: fetch_, Audio: FakeAudio, RG: w.RG, localStorage: w.localStorage, sessionStorage: w.sessionStorage, matchMedia: mm, location: w.location, history: w.history, getComputedStyle: () => ({ lineHeight: E2.lh + "px", getPropertyValue: n => n === "--reader-fs" ? "26" : n === "--gs" || n === "--gw" ? "1" : "", fontSize: "26px" }), getSelection: () => ({ removeAllRanges() {}, isCollapsed: true, toString: () => "" }), HTMLElement: w.HTMLElement, Element: w.Element, Node: w.Node, Event: w.Event, CustomEvent: w.CustomEvent, KeyboardEvent: w.KeyboardEvent, MutationObserver: w.MutationObserver, scrollTo: w.scrollTo, scrollBy: w.scrollBy, addEventListener: w.addEventListener.bind(w), removeEventListener: w.removeEventListener.bind(w), dispatchEvent: w.dispatchEvent.bind(w), innerWidth: 400, devicePixelRatio: 2, screen: { orientation: {} }, ResizeObserver: class { observe() {} disconnect() {} }, IntersectionObserver: Eye };
  w.getComputedStyle = give.getComputedStyle; w.getSelection = give.getSelection; w.ResizeObserver = give.ResizeObserver; w.IntersectionObserver = Eye;
  for (const k in give) try { Object.defineProperty(globalThis, k, { value: give[k], configurable: true, writable: true }); } catch (e) { errs.push(e); }
  Object.defineProperty(globalThis, "navigator", { value: nav, configurable: true }); Object.defineProperty(w, "navigator", { value: nav, configurable: true });
  mo.observe(d.getElementById("stream"), { childList: true, subtree: true, characterData: true });
  process.on("unhandledRejection", e => errs.push(e)); w.addEventListener("error", e => errs.push(e.error || e.message));
  const imp = n => import("file://" + D + "/" + n + ".js");
  if (quiet) for (const k of ['log','info','warn','debug','error']) { const f = console[k]; console[k] = (...a) => String(a[0]).startsWith("[reader") && (log.push(a.map(x => String(x && x.stack || JSON.stringify(x))).join(" ")), 1) ? 0 : f.apply(console, a); }
  globalThis.LOG = log; const main = imp(reader ? "gr/main" : "rg/main"); let ok = false; main.then(() => { ok = true; }, e => { errs.push(e); ok = true; }); while (!ok) await breathe(); await pass(3000);
  const E = await imp("gr/engine"), store = await imp("gr/store"), S = await imp("gr/stream"), data = await imp("gr/data"), util = await imp("gr/util"), { player } = await imp("gr/audio"), ui = await imp(reader ? "gr/ui" : "rg/ui"), scr = reader ? null : await imp("rg/screens");
  const eye = () => S.lineAtY(E.readingY()), head = c => { const h = store.getHead(c); return h && store.headKey(h) + "/" + h.idx; };
  const wheel = () => d.dispatchEvent(new w.Event("wheel", { bubbles: true })), press = el => { (typeof el === "string" ? d.querySelector(el) : el).dispatchEvent(new w.Event("pointerdown", { bubbles: true })); (typeof el === "string" ? d.querySelector(el) : el).click(); };
  /* a hand: px over ms, a frame each 16 ms, then ms at rest */
  async function scroll(px, ms = 300, rest = 0) { const n = Math.max(1, Math.round(ms / 16)); let left = px; for (let i = 0; i < n; i++) { const s = Math.round(left / (n - i)); left -= s; wheel(); setY(sy + s); await pass(16); } if (rest) await pass(rest); }
  /* read on by hand to a line, at so many seconds a pankti */
  async function read(to, sec = 1, step = 3) { for (let n = 0; n < 2000; n++) { const a = eye(); if (a.idx >= to) return a; const el = S.lineEl(a.key, Math.min(to, a.idx + step)), dy = el.getBoundingClientRect().top - E.readingY() + 2; await scroll(Math.max(4, dy), 200); await pass(Math.max(0, sec * step * 1000 - 200)); } throw new Error("never got there " + JSON.stringify([eye(), to, sy, H, S.stream.sections.map(s => s.key), d.body.dataset.screen, d.body.className, E.app.landingUntil, log.slice(-6)])); }
  return { d, w, E, store, S, data, util, bus: util.bus, ls: util.ls, player, ui, scr, imp, pass, settle, scroll, read, press, wheel, eye, head, errs, log, setY, layout: E2, get T() { return T; }, set T(v) { T = v; }, get y() { return sy; }, dump: () => Object.fromEntries(Object.keys(w.localStorage).map(k => [k, w.localStorage.getItem(k)])), $: s => d.querySelector(s), txt: s => (d.querySelector(s) || {}).textContent, durs, redirty: () => { dirty = true; }, key: (key, o = {}) => (d.activeElement || d.body).dispatchEvent(new w.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...o })) };
}
export function checker() { let bad = 0; const ok = (n, v, x = "") => { console.log(v ? "ok  " : "FAIL", n, v ? "" : "-> " + x); if (!v) bad++; }; ok.end = () => { console.log(bad ? bad + " BAD" : "ALL OK"); process.exit(bad ? 1 : 0); }; return ok; }
