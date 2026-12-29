/* The app's own log (SPEC 16; Karam, 28 December: "detailed event logging ... so you can debug things easily", "without making things heavy").
   What the reader's engine has always told the console is kept (index.html hands it on from the first moment), and beside it what was
   pressed, where the page and the place went, the notices shown, the settings changed, waits and errors. A line for each, as text.

   Light: fetched once the page stands; it listens to things that happen now and then, never to a scroll, a frame or a word followed.
   Written to the phone's own store at a quiet moment, one small piece at a time, the newest MANY pieces of PIECE letters. Where the
   phone refuses, the last few stay in memory and nothing else notices. It leaves the phone only by Send in Settings. */
import { bus } from "gr/util.js";
import { activeCtx, getHead, headKey, settings } from "gr/store.js";
import { own, theme, shade, fontNow, currentLayout } from "rg/ui.js";

const PIECE = 16000, MANY = 60, EVERY = 8000, body = document.body, $ = id => document.getElementById(id), now = () => Math.round(performance.now());
const two = n => String(n).padStart(2, "0"), dayOf = t => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
const clock = t => { const d = new Date(t); return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, "0")}`; };
/* never an address, nor a long key: an account's name for itself, a sign-in's token */
const clean = s => s.replace(/[^\s"'<>@]+@[^\s"'<>@]+/g, "(address)").replace(/[A-Za-z0-9_-]{24,}/g, "(key)");
const say = d => { if (d == null) return ""; try { return " " + clean(typeof d === "string" ? d : JSON.stringify(d)).slice(0, 600); } catch { return " ?"; } };

/* ---------- kept ---------- */
const wait = new Map(); let id = 0, day = "", text = "", fresh = "", many = 0, saveT = 0, dbP = null, fails = 0, busy = false;
const newPiece = () => { id = Date.now() + Math.random(); day = dayOf(Date.now()); text = `== ${dayOf(Date.now())} ==\n`; };
function store() {
  return dbP = dbP || new Promise((ok, no) => { const r = indexedDB.open("rg-log", 1); r.onupgradeneeded = () => r.result.createObjectStore("log"); r.onerror = r.onblocked = () => no(r.error); r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); dbP = null; }; db.onclose = () => { dbP = null; }; ok(db); }; });
}
const work = async (mode, f) => { const t = (await store()).transaction("log", mode), r = f(t.objectStore("log")); return new Promise((ok, no) => { t.oncomplete = () => ok(r && r.result); t.onabort = t.onerror = () => no(t.error); }); };
const trim = keep => work("readonly", s => s.getAllKeys()).then(k => { const old = k.sort((a, b) => a - b).slice(0, Math.max(0, k.length - keep)); return old.length && work("readwrite", s => { old.forEach(x => s.delete(x)); }); });
function save() {
  clearTimeout(saveT); saveT = 0; many = 0; place(); if (!fresh) return;
  text += fresh; fresh = ""; wait.set(id, text); while (wait.size > 6) wait.delete(wait.keys().next().value);      // what the phone won't take stays here, the last of it
  if (text.length > PIECE || dayOf(Date.now()) !== day) newPiece(); write();
}
/* one at a time: a store that never answers is asked once, and one that is full is given room, five times at most */
function write() {
  if (busy || fails > 5 || !wait.size) return; busy = true; const put = [...wait];
  work("readwrite", s => { put.forEach(([k, v]) => s.put(v, k)); }).then(() => { fails = 0; put.forEach(([k, v]) => { if (wait.get(k) === v) wait.delete(k); }); return trim(MANY); }).then(() => { busy = false; write(); })
    .catch(() => { fails++; dbP = null; return trim(MANY / 2).catch(() => {}).then(() => { busy = false; }); });
}
const quietly = window.requestIdleCallback ? () => requestIdleCallback(save, { timeout: 4000 }) : save;
const soon = () => { if (!saveT) saveT = setTimeout(quietly, EVERY); };
export function note(ev, d, t = Date.now()) {
  if (++many > 200) { if (many === 201) fresh += clock(t) + " … too many, left out\n"; return; }      // something going round and round must not fill it
  fresh += clock(t) + " " + ev + say(d) + "\n"; soon();
}
/* all that is kept, oldest first; what is only in memory where the phone doesn't answer */
export async function logText() {
  save(); const late = new Promise(ok => setTimeout(ok, 1500)), mine = new Map([...wait, [id, text]]), old = new Map();
  await Promise.race([late, work("readonly", s => { const k = s.getAllKeys(), v = s.getAll(); k.onsuccess = v.onsuccess = () => { if (k.readyState === "done" && v.readyState === "done") k.result.forEach((x, i) => old.set(x, v.result[i])); }; }).catch(() => {})]);
  mine.forEach((v, k) => old.set(k, v)); const list = [...old].sort((a, b) => a[0] - b[0]).map(x => x[1]);
  let size = ""; try { size = Object.keys(localStorage).filter(k => /^readgurbani:/.test(k)).map(k => k.slice(12) + " " + Math.ceil((localStorage.getItem(k) || "").length / 1024)).join(", "); } catch {}
  return `ReadGurbani ${window.RG.version} on ${window.RG.engine}, ${dayOf(Date.now())} ${clock(Date.now())}, ${navigator.userAgent}\nNow:${say(state())}\nSettings:${say({ ...settings })}${say({ ...own })}\nKept, in KB: ${clean(size)}\n\n${list.join("")}`;
}
/* only what came after a moment, of this log or of Follow me's: the lines before the first day's stay, for they say what it is. Both name the day where it
   changes. Follow me's begins where that reading of it began (whole), or its words could not be played again */
export function since(text, from, whole) {
  const L = text.split("\n"), head = L.findIndex(l => /^(==|—) \d{4}-/.test(l)); if (head < 0) return text; let base = 0, name = "", last = 0, on = -1, day = "";
  for (let i = head; i < L.length; i++) {
    const h = /^(?:==|—) (\d{4})-(\d\d)-(\d\d)/.exec(L[i]); if (h) { base = new Date(+h[1], h[2] - 1, +h[3]).getTime(); name = L[i]; last = 0; continue; }
    const m = /^(\d\d):(\d\d):(\d\d)\S* (\S+)/.exec(L[i]); if (!m) continue; const s = (+m[1] * 60 + +m[2]) * 60 + +m[3]; if (s < last - 3600) base = new Date(base).setDate(new Date(base).getDate() + 1); last = s;
    if (whole && m[4] === "start") { on = i; day = name; } if (base + s * 1000 + 999 >= from) { const at = whole && on >= 0 ? on : i; return [...L.slice(0, head), at === i ? name : day, ...L.slice(at)].join("\n"); } if (m[4] === "stop") on = -1;
  }
  return L.slice(0, head).concat("(nothing in that time)").join("\n");
}
export const logSince = async from => { const t = await logText(); return from ? since(t, from) : t; };
export const logFile = async from => new File([await logSince(from)], `readgurbani-log-${dayOf(Date.now())}.txt`, { type: "text/plain" });
/* emptied at once; what comes back puts it as it was */
export async function clearLog() {
  save(); const had = new Map([...wait, [id, text]]); let old = []; try { const k = await work("readonly", s => s.getAllKeys()), v = await work("readonly", s => s.getAll()); old = k.map((x, i) => [x, v[i]]); await work("readwrite", s => s.clear()); } catch {}
  wait.clear(); newPiece(); old.forEach(([k, v]) => { if (!had.has(k)) had.set(k, v); }); return () => work("readwrite", s => { had.forEach((v, k) => s.put(v, k)); }).catch(() => {});
}

/* ---------- what is told ---------- */
/* where he stands: said when it is somewhere else at once, else only as the log is written, so following along costs a comparison */
let told = "", at = null, was = null;
const spot = h => h ? headKey(h) + "/" + h.idx : "", state = () => { const c = activeCtx(), h = getHead(c); return { screen: screen(), reading: c, at: spot(h) }; };
function place(from) { if (!at) return; const s = at.id + " " + spot(at.h); if (s !== told) { fresh += clock(at.t) + (from ? " jump " + from + " → " : " at ") + s + (at.o && at.o.remote ? " (from another device)" : "") + "\n"; told = s; } at = null; }
bus.on("head", (id, h, o) => {
  const k = headKey(h), far = !was || was.id !== id || was.k !== k || Math.abs(was.i - h.idx) > 8, from = was ? was.id + " " + was.k + "/" + was.i : "the start"; if (far) place(); at = { id, h, o, t: Date.now() }; was = { id, k, i: h.idx };
  if (far) place(from); soon();
});
bus.on("hand:jump", () => note("hand", "scrolled far from the place")); bus.on("landed", (k, i) => note("page", `opened at ${k}/${i}`)); bus.on("recenter", r => { if (r && r.show !== back) { back = r.show; note("back to the line", back ? "offered" : "gone"); } }); let back = false;
bus.on("voice", x => note("voice", x));
bus.on("setting", (k, v) => note("setting", { [k]: v }));
/* the voice, and any wait for it that can be felt */
let loads = 0; bus.on("audio:loading", on => { if (on) loads = loads || now(); else if (loads) { const ms = now() - loads; loads = 0; if (ms > 800) note("audio.wait", ms + " ms"); } });
["play", "pause", "blocked", "error"].forEach(e => bus.on("audio:" + e, () => note("audio." + e)));
let fm = ""; bus.on("fm", x => { const s = x.on ? x.phase || "on" : "off"; if (s !== fm) note("follow", fm = s); }); bus.on("fm:offer", o => { if (o) note("follow", `offers ${o.key}/${o.li}`); });
/* the screens and sheets; the class of the page's body changes a few times a minute, and most of those say nothing here */
const screen = () => (body.dataset.screen || "") + (body.classList.contains("sheet-on") ? " + sheet " + (($("sheet") || {}).dataset || {}).kind : "") + (body.classList.contains("finding") ? " + small search" : "") + (document.fullscreenElement ? " + full screen" : "");
let seen = screen(); const look = () => { const s = screen(); if (s === seen) return; seen = s; note("screen", s); if (/^search/.test(s)) asked(""); };
new MutationObserver(look).observe(body, { attributes: true, attributeFilter: ["class", "data-screen"] }); document.addEventListener("fullscreenchange", look);
/* the notices he was shown */
const shown = new WeakMap(); if ($("float")) new MutationObserver(() => $("float").querySelectorAll(".note:not(.out)").forEach(n => { const s = [...n.children].map(c => c.textContent.replace(/\s+/g, " ").trim()).filter(Boolean).join(" · "); if (s && shown.get(n) !== s) { shown.set(n, s); note("notice", s.slice(0, 160)); } })).observe($("float"), { childList: true, subtree: true });
if ($("toast")) new MutationObserver(() => { const s = $("toast").textContent; if (s) note("notice", s.slice(0, 160)); }).observe($("toast"), { childList: true });
/* what was pressed: a button by its name, a word by its place. What is typed or stands in the account's box is never told */
addEventListener("click", e => {
  const el = e.target && e.target.closest ? e.target : null; if (!el) return; const b = el.closest("button,a,label,input,select"), l = !b && el.closest("#stream p.line"), w = l && el.closest(".w");
  if (l) { const s = l.closest("section.item"); note("tap", `${s ? s.dataset.k : ""}/${l.dataset.i}${w ? "." + w.dataset.w : ""}`); return; }
  if (!b) { note("tap", "the empty page"); return; }
  const seg = b.closest(".seg[aria-label]"), name = b.id || b.dataset.k || seg && seg.getAttribute("aria-label") || b.className || b.tagName.toLowerCase(), said = b.closest("#acctBox") || /^(input|select)$/i.test(b.tagName) ? "" : (b.getAttribute("aria-label") || b.textContent).replace(/\s+/g, " ").trim().slice(0, 48); note("tap", name + (said ? ` "${said}"` : ""));
}, { capture: true, passive: true });
addEventListener("change", e => { const i = e.target; if (i && /^(range|date|checkbox)$/.test(i.type)) note("set", (i.id || i.getAttribute("aria-label") || i.type) + " " + (i.type === "checkbox" ? i.checked : i.value)); }, { capture: true, passive: true });
/* a search: what was asked, what it said, and how long that took */
let askT = 0; function asked(q) {
  clearTimeout(askT); const t = now(), see = () => { const s = $("searchStatus"), x = s ? s.textContent : ""; if (/…$/.test(x) && now() - t < 40000) { askT = setTimeout(see, 400); return; } if (q || now() - t > 900) note("search", { q, said: x.slice(0, 80), ms: now() - t }); }; askT = setTimeout(see, 800);
}
addEventListener("input", e => { const i = e.target; if (i && i.id === "searchInput") asked(i.value.slice(0, 80)); else if (i && i.id === "fdIn") { clearTimeout(askT); askT = setTimeout(() => note("small search", { q: i.value.slice(0, 80), said: ($("fdN") || {}).textContent }), 1200); } }, { capture: true, passive: true });
/* the phone: sent away, back again, the net, and a stop long enough to feel */
document.addEventListener("visibilitychange", () => { note("app", document.visibilityState); if (document.visibilityState === "hidden") save(); }); addEventListener("pagehide", save);
["online", "offline"].forEach(e => addEventListener(e, () => note("net", e)));
try { new PerformanceObserver(l => l.getEntries().forEach(x => { if (x.duration >= 250) note("slow", `the page stood still for ${Math.round(x.duration)} ms`); })).observe({ type: "longtask", buffered: true }); } catch {}

/* ---------- from the start ---------- */
newPiece();
{ const early = window.RGlog || { list: [] }, n = (performance.getEntriesByType && performance.getEntriesByType("navigation") || [])[0] || {}, files = performance.getEntriesByType ? performance.getEntriesByType("resource") : [];
  note("start", { v: window.RG.version, on: window.RG.engine, look: `${theme()} ${shade()}`, font: fontNow(), layout: currentLayout(), size: `${innerWidth}x${innerHeight}`, app: matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches, online: navigator.onLine, ...state() });
  note("opened", { how: n.type, firstByte: Math.round(n.responseStart || 0), firstScreen: window.RG.shown, whole: window.RG.stood, fromTheNet: files.filter(f => f.transferSize > 0).length });
  (early.list || []).forEach(([t, ev, d]) => note(ev, d, t)); early.list = []; early.take = note; }
