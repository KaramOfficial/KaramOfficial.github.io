/* Home, Library, Search and Yours, and the way between them and the page. */

import { $, bus, esc, paNum, latinNum, cleanText, clamp } from "gr/util.js";
import { player } from "gr/audio.js";
import { BANIS, ANG_MAX, baniById } from "gr/config.js";
import { WORKS, SGGS_BANIS } from "gr/texts.js";
import { angKey, baniKey, getItem, peekItem } from "gr/data.js";
import { lineEl } from "gr/stream.js";
import { activeCtx, getHead, headKey, getPaaths, addPaath, renamePaath, getFavs, favById, addFolder, renameFolder, removeFolder, restoreFolder, isReview, REVIEW, entryWords } from "gr/store.js";
import * as E from "gr/engine.js";
import { sessions } from "gr/history.js";
import { renderHistory } from "gr/historyview.js";
import { openSearchPanel, closeSearchPanel } from "gr/search.js";
import { SOURCES, DEFAULT_SOURCE, sourceName } from "gr/sources.js";
import { openSurface, closeSurface, resetTo } from "rg/nav.js";
import { ico, toast, showFloat, setBars, placeName, ctxName, playToggle, paintThemeColor, paintTitle, keepAwake, letSleep, takeReading, nextTheme, themeIcon, themeShown, THEME_NAME, hintFull } from "rg/ui.js";
import { today, dayId, plan, tick, noted, askMorning, mySet, setMine, atEnd, nextBani } from "rg/today.js";
import { RAAGS, partOf, isRaag } from "rg/raags.js";

const body = document.body;
export function h(tag, attrs = {}, html = "") {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === "on") Object.entries(v).forEach(([e, f]) => el.addEventListener(e, f)); else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v); }
  if (html) el.innerHTML = html;
  return el;
}
const btn = (cls, html, run, more = {}) => h("button", { class: cls, on: { click: run }, ...more }, html);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- which screen ---------- */
const TABS = ["home", "library", "search", "yours"], EL = { home: "scrHome", library: "scrLibrary", search: "scrSearch", yours: "scrYours" };
let now = "boot";
export const screen = () => now;
export function cover() { body.classList.toggle("sheet-open", now !== "read" || body.classList.contains("sheet-on")); }   // the engine's word for "the page is covered"
export function show(name, { keep = false } = {}) {
  const was = now; if (was === name) { if (name !== "read") $(EL[name]).scrollTo({ top: 0, behavior: "smooth" }); return; }
  if (was === "search") closeSearchPanel();
  if (was === "read") takeReading();                             // the pankti being read, before anything shows it
  document.documentElement.classList.toggle("still", name !== "read");
  now = name; body.dataset.screen = name; cover();
  TABS.forEach(t => { $(EL[t]).classList.toggle("on", t === name); document.querySelector(`#tabs [data-tab="${t}"]`).setAttribute("aria-current", t === name ? "page" : "false"); });
  try { sessionStorage.setItem("gurbani-reader:screen", name); } catch {}
  if (name === "read") {
    if (keep) closeSurface("tab"); else resetTo("read", () => show("home"));
    keepAwake(); setBars(true); paintTitle(); hintFull();
  } else {
    if (was === "read" && name !== "home") openSurface("tab", () => show("read", { keep: true }));
    else resetTo(name === "home" ? null : "tab", () => show("home"));
    if (name === "home") { at = ""; lucky = null; }            // the last place first, and a new pankti
    letSleep(); $(EL[name]).scrollTop = 0; render(name);
  }
  paintMini(); paintThemeColor();
}
/* go somewhere, then the page: the run starts first, so the page never shows the old place */
export async function read(run) {
  const go = Promise.resolve(run && run()).catch(() => {});
  await Promise.race([go, new Promise(r => setTimeout(r, 700))]);
  if (!calm() && document.startViewTransition && now !== "read") { try { await document.startViewTransition(() => show("read")).ready; } catch {} } else show("read");
}
document.querySelectorAll("#tabs [data-tab]").forEach(b => { b.onclick = () => show(b.dataset.tab); });
$("topBack").onclick = () => show("home");
$("topSearch").onclick = () => show("search");
function render(n) { ({ home: renderHome, library: renderLibrary, search: renderSearch, yours: renderYours })[n]($(EL[n])); }
const again = n => { if (now === n && !document.activeElement.matches("#screens input")) { const el = $(EL[n]), y = el.scrollTop; render(n); el.scrollTop = y; } };
/* the same two buttons at the top of every screen: the theme, and Settings */
function tools(box) {
  const t = btn("ic theme-btn", ico(themeIcon()), nextTheme, { "aria-label": "Theme: " + THEME_NAME[themeShown()] + ". Change it" });
  box.append(t, btn("ic", ico("gear"), () => import("rg/sheets.js").then(m => m.openSettings()), { "aria-label": "Settings" })); return box;
}
bus.on("theme", () => document.querySelectorAll(".theme-btn").forEach(b => { b.innerHTML = ico(themeIcon()); b.setAttribute("aria-label", "Theme: " + THEME_NAME[themeShown()] + ". Change it"); }));
const header = title => { const r = h("div", { class: "ttl-row" }, `<h1 class="ttl">${title}</h1>`); r.appendChild(tools(h("div", { class: "tools" }))); return r; };
/* a new day starts at 2 in the morning (today.js), with the app open or not */
let dayWas = dayId();
const newDay = () => { const d = dayId(); if (d !== dayWas) { dayWas = d; again("home"); again("library"); } };
setInterval(newDay, 30e3); document.addEventListener("visibilitychange", newDay);
bus.on("today:len", () => again("home"));
bus.on("nitnem", () => { again("home"); again("library"); });
["paaths", "favs"].forEach(ev => bus.on(ev, () => { again("home"); again("yours"); }));
bus.on("history", () => { again("home"); again("yours"); });

/* ---------- a Bani for today: one that was finished starts from its beginning ---------- */
export async function openBani(id) {
  const it = await getItem(baniKey(id)).catch(() => null), hd = getHead("bani:" + id);
  if (it && hd && hd.idx >= it.lines.length * 0.96) return E.openTarget(baniKey(id), 0);
  return E.openBani(id);
}
/* a Bani and its day: the circle says how far it has been read today and, pressed,
   ticks it (read from a gutka, heard elsewhere) or takes the tick back */
const EN = id => baniById(id).en;
function mark(ids, on, said) { const undo = tick(ids, on); showFloat(said, [["Undo", undo]], 6000, "nitnem"); }
function baniRow(b, t, { why = "", big = false } = {}) {
  const s = t[b.id], done = !!(s && s.done), pct = s && !done ? s.pct : 0, w = h("div", { class: "row-w bani" + (done ? " is-done" : "") + (big ? " first" : "") });
  w.appendChild(btn("tickbox", done ? ico("check") : pct ? `<i class="ring" style="--p:${pct}"></i>` : "<i></i>", () => done ? mark([b.id], false, b.en + " is open again") : mark([b.id], true, b.en + " ticked for today"), { "aria-pressed": done ? "true" : "false", "aria-label": (done ? "Read today: " : "Tick as read today: ") + b.en }));
  const sub = why || b.en;
  w.appendChild(btn("row", `<span class="r-t"><b class="pa">${esc(b.pa)}</b><span>${esc(why ? b.en + " · " + why : b.en)}</span></span>${done ? `<span class="st">${s.hand ? "Ticked" : "Read today"}</span>` : pct ? `<span class="st">${pct}%</span>` : ico("chev-r")}`, () => read(() => openBani(b.id)), { "aria-label": sub }));
  return w;
}
const NOW = { morning: "This morning", evening: "This evening", night: "Before sleep" }, THEN = { morning: "Still open from this morning", evening: "Still open from this evening" };
const NUM = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
let openDone = "";
function nitnem(t) {
  const P = plan(t), box = h("section", { class: "blk nitnem" }, `<h2><span class="pa">ਨਿਤਨੇਮ</span><small>${P.done ? `${P.done} of ${P.all} today` : "Today"}</small></h2>`);
  box.firstChild.appendChild(btn("ic edit", ico("edit"), editNitnem, { "aria-label": "Choose your Nitnem" }));
  const ask = askMorning(t);
  if (ask) {
    const q = h("div", { class: "ask" }, `<p>Did you read your morning Nitnem today?</p>`), a = h("div", { class: "pair" });
    a.append(btn("chip solid", ico("check") + "Yes, all of it", () => { const u = tick(ask); noted(); showFloat("The morning Banis are ticked", [["Undo", u]], 6000, "nitnem"); }), btn("chip", "Not yet", noted));
    q.appendChild(a); box.appendChild(q);
  }
  P.groups.forEach(g => {
    if (!g.open.length) {                                           // all read: one line, opened by a press
      const on = openDone === g.part;
      box.appendChild(btn("part-done", `${ico("check")}<span>${NOW[g.part]}</span><small>${g.ids.length === 1 ? esc(EN(g.ids[0])) + ", read" : "All " + NUM[g.ids.length].toLowerCase() + " read"}</small>`, () => { openDone = on ? "" : g.part; again("home"); }, { "aria-expanded": on ? "true" : "false" }));
      if (!on) return;
    } else box.appendChild(h("h3", { class: "part" }, g.past ? THEN[g.part] : NOW[g.part]));
    const rows = h("div", { class: "rows" }); [...new Set([g.open.includes(P.first) ? P.first : g.open[0], ...g.open, ...g.ids])].filter(Boolean).forEach(id => rows.appendChild(baniRow(baniById(id), t, { big: id === P.first, why: id === P.half ? "you're part way" : "" }))); box.appendChild(rows);
  });
  const rest = BANIS.filter(b => !mySet().includes(b.id));
  if (rest.length) { const c = h("div", { class: "chips" }); rest.forEach(b => c.appendChild(btn("chip pa" + (t[b.id] && t[b.id].done ? " done" : ""), (t[b.id] && t[b.id].done ? ico("check") : "") + esc(b.pa), () => read(() => openBani(b.id)), { "aria-label": b.en }))); box.appendChild(c); }
  return box;
}
function editNitnem() { import("rg/sheets.js").then(m => m.openNitnem()); }
export { mySet, setMine };

/* ---------- Home ----------
   Its preview is a row of panktis, one to a screen: where each reading was
   left, the latest first, then a personal hukam: a shabad from anywhere in Sri
   Guru Granth Sahib Ji, a new one each time Home is opened. A hand swipes it; left alone, it turns
   by itself. */
const MAX_PLACES = 6, HOLD = 12000;
const greeted = new Set();
let lucky = null, luckyP = null, at = "", heldTill = 0, turnT = 0, stopHero = () => {};
function places() {
  const now_ = activeCtx(), t = today(), ids = ["free", ...getPaaths().list.map(p => "paath:" + p.id), ...BANIS.map(b => "bani:" + b.id), ...getFavs().folders.map(f => "fav:" + f.id), ...WORKS.map(w => "text:" + w.id)];
  const read_ = ids.filter(id => id !== now_).map(id => ({ id, hd: getHead(id) })).filter(x => x.hd && x.hd.ts > 1).sort((a, b) => b.hd.ts - a.hd.ts);
  const out = [], seen = new Set(), over = id => id.startsWith("bani:") && atEnd(id.slice(5)) === true;
  /* the Bani just finished gives its place to the next one */
  if (over(now_)) {
    const n = nextBani(now_.slice(5), t);
    if (n) {
      const id = "bani:" + n, hd = getHead(id), begun = hd && hd.ts > 1 && atEnd(n) === false && hd.idx > 0, idx = begun ? hd.idx : 0;
      seen.add("b:" + n + ":" + idx); out.push({ id, bani: n, key: "b:" + n, idx, first: !begun, pv: begun && hd.pv, kick: "Next in your Nitnem", names: [placeName("b:" + n), ctxName(id)], cta: begun ? "Continue" : "Begin" });
    }
  }
  [{ id: now_, hd: getHead(now_) }, ...read_].forEach(({ id, hd }) => {
    if (over(id) || out.some(x => x.id === id)) return;
    const key = hd ? headKey(hd) : angKey(1), idx = hd ? hd.idx : 0, k = key + ":" + idx;
    if (seen.has(k) || out.length >= MAX_PLACES) return; seen.add(k);
    const fresh = !hd || !(hd.ts > 1), raag = id === "free" && key.startsWith("a:") ? partOf(+key.slice(2))[1] : ctxName(id);
    out.push({ id, key, idx, first: fresh, pv: hd && hd.pv, kick: fresh ? "Begin here" : "Where you left off", names: [placeName(key), raag], cta: fresh ? "Begin" : "Continue" });
  });
  /* today's next Bani keeps its place here too, second, until it is read */
  const nx = plan(t).first, bx = nx && "bani:" + nx;
  if (nx && !out.some(x => x.id === bx)) { const hd = getHead(bx), on = hd && hd.ts > 1 && hd.idx > 0 && atEnd(nx) === false; out.splice(1, 0, { id: bx, bani: nx, key: "b:" + nx, idx: on ? hd.idx : 0, first: !on, pv: on && hd.pv, kick: "Next in your Nitnem", names: [placeName("b:" + nx), ctxName(bx)], cta: on ? "Continue" : "Begin" }); }
  if (!out.length) out.push({ id: "free", key: angKey(1), idx: 0, first: true, kick: "Begin here", names: [placeName(angKey(1)), partOf(1)[1]], cta: "Begin" });
  return out;
}
/* a personal hukam: a shabad from anywhere in Sri Guru Granth Sahib Ji, opened
   at its beginning; its first pankti stands on Home */
function draw() {
  return luckyP || (luckyP = (async () => {
    for (let n = 0; n < 8; n++) {
      const ang = 1 + Math.floor(Math.random() * ANG_MAX), it = await getItem(angKey(ang)), L = it.lines, ok = [];
      L.forEach((l, i) => {
        if (!l.hdr || i && L[i - 1].hdr) return;
        let j = i; while (L[j] && L[j].hdr) j++;
        const w = L[j] ? cleanText(L[j].text).split(" ").length : 0; if (w >= 4 && w <= 22 && !/ੴ/.test(L[j].text)) ok.push([i, j]);
      });
      if (!ok.length) continue;
      const [open, idx] = ok[Math.floor(Math.random() * ok.length)];
      return { id: "any", key: angKey(ang), idx, open, text: L[idx].text, kick: "Personal hukam", note: "opened at random", names: [placeName(angKey(ang)), partOf(ang)[1]], cta: "Read this shabad" };
    }
    return null;
  })().catch(() => null).then(x => { luckyP = null; return x; }));
}
/* the same from Search */
async function hukam() { const x = await draw(); if (!x) { toast("Couldn't open one. Check your connection and try again."); return; } read(() => E.openTarget(x.key, x.open)); }
function renderHome(el) {
  stopHero(); el.innerHTML = "";
  const hero = h("div", { class: "hero" }), in_ = h("div", { class: "hero-in" }); hero.appendChild(in_);
  in_.appendChild(h("div", { class: "hero-top" }, `<span class="wordmark">ReadGurbani</span>`)).appendChild(tools(h("div", { class: "tools" })));
  const track = h("div", { class: "hero-track", role: "group", "aria-label": "Where you left off" }), dots = h("div", { class: "dots" }), go = btn("cta", "", () => carry());
  in_.append(track, dots, go); el.appendChild(hero);

  const slides = []; let i = 0; places().forEach(d => slides.push(slide(d)));
  function slide(d) {
    const box = h("div", { class: "slide" }), kick = h("p", { class: "kick" }, esc(d.kick) + (d.note ? `<span>${esc(d.note)}</span>` : "")), line = h("button", { class: "hero-line", "aria-label": d.cta }), place = h("p", { class: "hero-place" });
    const dot = btn("", "<i></i>", () => { hold(); turn(slides.indexOf(s)); }, { "aria-label": d.kick + ": " + d.names.filter(Boolean).join(", ") });
    const s = { d, box, line, place, dot, words: 0 };
    line.onclick = () => carry(); box.append(kick, line, place); track.appendChild(box); dots.appendChild(dot); fill(s);
    return s;
  }
  function fill(s) {
    const { d } = s, it = peekItem(d.key);
    s.place.innerHTML = d.names.filter(Boolean).map(n => `<span>${esc(n)}</span>`).join("");
        /* a reading not begun shows its first pankti, not its title */
    const show_ = x => { let j = d.idx; if (d.first) while (x.lines[j + 1] && (x.lines[j].hdr || x.lines[j].mool || /^ੴ/.test(x.lines[j].text))) j++; if (x.lines[j]) put(s, x.lines[j].text); };
    if (d.text) put(s, d.text); else if (it) show_(it);
    else { if (d.pv) put(s, d.pv); getItem(d.key).then(x => { if (s.d === d) show_(x); }).catch(() => {}); }
  }
  function put(s, text) {
    const ws = cleanText(text).replace(/ (?=[॥।੦-੯]+( |$))/g, "\u00a0").split(" "), html = ws.map(w => `<span>${esc(w).replace(/\u00a0(\S+)$/, '<i class="dn">$1</i>')}</span>`).join(" ");
    if (s.html === html) return; s.html = html; s.words = ws.length;
    s.line.style.setProperty("--n", ws.length > 22 ? 0.72 : ws.length > 13 ? 0.84 : 1);
    s.line.innerHTML = html; if (slides[i] === s) { arrive(s); wait(); }
  }
  /* a pankti comes a word at a time, once */
  function arrive(s) {
    const id = s.d.key + ":" + s.d.idx; if (greeted.has(id) || calm() || !s.words) return; greeted.add(id);
    [...s.line.children].forEach((w, n) => { w.classList.add("come"); w.style.animationDelay = 120 + n * 90 + "ms"; });
  }
  /* Continue carries the pankti to its own place on the page */
  function carry() {
    const { d, line } = slides[i], here = d.id === activeCtx(), target = here && lineEl(d.key, d.idx); hold();
    if (!here) { read(() => d.id === "any" ? E.openTarget(d.key, d.open) : d.bani ? openBani(d.bani) : E.enterCtx(d.id)); return; }
    if (calm() || !document.startViewTransition || !target) { show("read"); E.evaluate(); return; }
    line.style.viewTransitionName = "pankti";
    const vt = document.startViewTransition(() => { line.style.viewTransitionName = ""; target.style.viewTransitionName = "pankti"; show("read"); });
    vt.finished.finally(() => { target.style.viewTransitionName = ""; });
  }
  function select(n) {
    const was = slides[i]; i = n; const s = slides[i]; at = s.d.id;
    slides.forEach((x, k) => { x.dot.classList.toggle("on", k === i); x.dot.setAttribute("aria-current", k === i ? "true" : "false"); });
    go.textContent = s.d.cta; arrive(s); wait();
  }
  /* by itself: the pankti fades, the next one arrives. Never while a hand is on
     it, soon after one, while Home is covered or scrolled away, or with reduced
     motion asked for */
  const free = () => slides.length > 1 && !calm() && now === "home" && !document.hidden && !body.classList.contains("sheet-on") && el.scrollTop < 60;
  function wait() {
    clearTimeout(turnT); dots.classList.remove("auto");
    if (!free()) return;
    const held = Math.max(0, heldTill - Date.now()), stay = Math.min(14000, 5000 + slides[i].words * 450);
    const run = () => { if (!free()) return; dots.style.setProperty("--stay", stay + "ms"); void dots.offsetWidth; dots.classList.add("auto"); turnT = setTimeout(() => { if (free()) turn((i + 1) % slides.length); }, stay); };
    if (held) turnT = setTimeout(run, held); else run();
  }
  function hold() { heldTill = Date.now() + HOLD; wait(); }
  let turning = false;
  const put_ = n => { track.scrollLeft = slides[n].box.offsetLeft - track.offsetLeft; };
  function turn(n) {
    if (n === i || turning) return;
    if (calm()) { put_(n); select(n); return; }
    turning = true; clearTimeout(turnT); track.classList.add("turn");
    setTimeout(() => { put_(n); select(n); turning = false; track.classList.remove("turn"); }, 380);
  }
  track.addEventListener("scroll", () => { if (turning || !track.clientWidth) return; const n = Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth))); if (n !== i) select(n); }, { passive: true });
  ["pointerdown", "touchmove", "wheel"].forEach(ev => track.addEventListener(ev, hold, { passive: true }));
  track.addEventListener("keydown", e => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); hold(); turn((i + d + slides.length) % slides.length); } });
  let far = false; const onScroll = () => { const f = el.scrollTop >= 60; if (f !== far) { far = f; wait(); } };
  const onSee = () => wait(), onSize = () => put_(i);
  el.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", onSee); addEventListener("resize", onSize);
  let was_ = free(); const eye = new MutationObserver(() => { const f = free(); if (f !== was_) { was_ = f; wait(); } }); eye.observe(body, { attributes: true, attributeFilter: ["data-screen", "class"] });
  stopHero = () => { clearTimeout(turnT); el.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", onSee); removeEventListener("resize", onSize); eye.disconnect(); };

  const add = x => { if (!x || !track.isConnected || slides.some(s => s.d.id === "any")) return; lucky = x; slides.push(slide(x)); dots.hidden = slides.length < 2; wait(); };
  if (lucky) add(lucky);
  const back = slides.findIndex(s => s.d.id === at); dots.hidden = slides.length < 2;
  if (back > 0) put_(back); select(Math.max(0, back));
  if (!lucky) draw().then(add);

  const page = h("div", { class: "page" }); el.appendChild(page);
  page.appendChild(nitnem(today()));

  const ps = getPaaths().list.map(x => ({ p: x, h: getHead("paath:" + x.id) })), begun = x => x.h && x.h.ts > 1;
  ps.sort((a, b) => (begun(b) ? b.h.ts || 0 : 0) - (begun(a) ? a.h.ts || 0 : 0));
  const sp = h("section", { class: "blk" }, `<h2><span class="pa">ਸਹਜ ਪਾਠ</span><small>${ps.filter(begun).length || "None"} under way</small></h2>`), car = h("div", { class: "carousel" });
  ps.forEach(x => {
    const a = begun(x) ? x.h.item : 1, r = partOf(a);
    const c = h("div", { class: "paath" + (begun(x) ? "" : " idle") });
    c.appendChild(btn("paath-go", `<span class="p-name">${esc(x.p.name)}</span><span class="p-ang"><small>ਅੰਗ</small>${paNum(a)}</span><span class="p-part">${begun(x) ? `<b class="pa">${esc(r[0])}</b> ${esc(r[1])}` : "Not started"}</span><span class="p-bar"><i style="width:${((a - 1) / (ANG_MAX - 1) * 100).toFixed(2)}%"></i></span><span class="p-left">${begun(x) ? paNum(ANG_MAX - a) + " Angs to go" : "1430 Angs"}</span>`, () => read(() => E.enterCtx("paath:" + x.p.id))));
    c.appendChild(btn("ic edit", ico("edit"), () => rename(x.p.name, "Name this Sehaj Paath", v => renamePaath(x.p.id, v)), { "aria-label": "Rename " + x.p.name }));
    car.appendChild(c);
  });
  car.appendChild(btn("paath add", ico("plus") + "<span>Another Sehaj Paath</span>", () => { const n = addPaath(); rename(n.name, "Name this Sehaj Paath", v => renamePaath(n.id, v)); }));
  sp.appendChild(car); page.appendChild(sp);

  const rv = favById(REVIEW), n = rv ? rv.items.length : 0;
  if (n) {
    const b = h("section", { class: "blk" }, `<h2><span>Review</span><small>${n} ${n === 1 ? "pankti" : "panktis"}</small></h2>`), r = h("div", { class: "rows" });
    [...rv.items].sort((a, c) => (c.ts || 0) - (a.ts || 0)).slice(0, 3).forEach(e => {
      const w = btn("row pk", `<span class="r-t"><b class="gb"></b><span>${esc(placeName(e.parts[0].key))}</span></span>${ico("chev-r")}`, () => read(() => E.openFavAt(REVIEW, e.id)));
      fillEntry(w.querySelector("b"), e); r.appendChild(w);
    });
    if (n > 3) r.appendChild(btn("row more", `<span class="r-t">All of Review</span>${ico("chev-r")}`, () => read(() => E.openFav(REVIEW))));
    b.appendChild(r); page.appendChild(b);
  }
  const wk = week(); if (wk) page.appendChild(wk);
  page.appendChild(h("p", { class: "foot" }, "ReadGurbani, on the Gurbani Reader’s texts, audio and word timings."));
}
/* a saved pankti with the words marked in it lit, here and in a folder's list */
export function fillEntry(el, e) {
  const p = e.parts[0], marks = e.parts.reduce((a, x) => a + x.to - x.from + 1, 0) === 1 ? entryWords(e) : [];
  const put = it => { const l = it.lines.slice(p.from, p.to + 1).find(x => !x.hdr) || it.lines[p.from]; if (!l) return; const w = marks.map(i => l.words[i] && l.words[i].word.replace(/[;,.]$/, "")); el.innerHTML = cleanText(l.text).split(" ").map(x => w.includes(x) ? `<mark>${esc(x)}</mark>` : esc(x)).join(" "); };
  el.textContent = e.pv; const it = peekItem(p.key); if (it) put(it); else getItem(p.key).then(put).catch(() => {});
}
function week() {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const days = [...Array(7)].map((_, i) => ({ t: d0.getTime() - (6 - i) * 864e5, ms: 0 }));
  sessions().forEach(s => { const d = days.find((x, i) => s.start >= x.t && (i === 6 || s.start < days[i + 1].t)); if (d) d.ms += s.act; });
  const tot = days.reduce((a, d) => a + d.ms, 0); if (tot < 60e3) return null;
  const m = Math.round(tot / 60e3), max = Math.max(...days.map(d => d.ms));
  const s = h("section", { class: "blk" }, `<h2><span>Seven days</span><small>${m < 60 ? m + " min" : Math.floor(m / 60) + " h " + m % 60 + " min"}</small></h2>`);
  s.appendChild(btn("week", days.map((d, i) => `<span class="${i === 6 ? "now" : ""}"><i style="height:${d.ms ? Math.max(5, d.ms / max * 100) : 0}%"></i><small>${new Date(d.t).toLocaleDateString([], { weekday: "narrow" })}</small></span>`).join(""), () => show("yours"), { "aria-label": "Open History" }));
  return s;
}
export function rename(value, label, save) { import("rg/sheets.js").then(m => m.openName(value, label, save)); }

/* ---------- the Ang picker: drag through all 1430, or type ---------- */
export function angPicker(start, go, { word = "Read" } = {}) {
  let a = clamp(start || 1, 1, ANG_MAX);
  const box = h("div", { class: "picker" });
  const num = h("input", { class: "pick-num", inputmode: "numeric", autocomplete: "off", "aria-label": "Ang number", maxlength: "4" });
  const name = h("p", { class: "pick-part" }), ticks = RAAGS.map(r => `<i style="left:${((r[2] - 1) / (ANG_MAX - 1) * 100).toFixed(2)}%"></i>`).join("");
  const rail = h("div", { class: "pick-rail" }, `<div class="ticks">${ticks}</div>`), range = h("input", { type: "range", min: "1", max: String(ANG_MAX), step: "1", "aria-label": "Ang" }); rail.appendChild(range);
  const cta = btn("cta", "", () => go(a));
  const paint = typing => {
    if (!typing) num.value = paNum(a);
    range.value = a; range.style.setProperty("--p", (a - 1) / (ANG_MAX - 1) * 100 + "%");
    const r = partOf(a); name.innerHTML = `<b class="pa">${isRaag(r) ? "ਰਾਗੁ " : ""}${esc(r[0])}</b> ${esc(r[1])}`; cta.textContent = `${word} Ang ${a}`;
  };
  const step = d => { a = clamp(a + d, 1, ANG_MAX); paint(); };
  range.addEventListener("input", () => { a = +range.value; paint(); });
  num.addEventListener("focus", () => num.select());
  num.addEventListener("input", () => { const n = parseInt(latinNum(num.value).replace(/\D/g, ""), 10); num.value = isNaN(n) ? "" : paNum(n); if (n >= 1 && n <= ANG_MAX) { a = n; paint(true); } });
  num.addEventListener("blur", () => paint());
  num.addEventListener("keydown", e => { if (e.key === "Enter") { num.blur(); go(a); } });
  const top = h("div", { class: "pick-top" });
  top.append(btn("ic", ico("minus"), () => step(-1), { "aria-label": "One Ang back" }), h("label", { class: "pick-lab" }, "<small>ਅੰਗ</small>"), btn("ic", ico("plus"), () => step(1), { "aria-label": "One Ang on" }));
  top.children[1].appendChild(num);
  box.append(top, name, rail, cta); paint();
  return box;
}

/* ---------- Library ---------- */
let openPart = "";
function fold(id, pa, en, fill) {
  const w = h("div", { class: "fold" }), on = openPart === id;
  const b = btn("row big", `<span class="r-t"><b class="pa">${esc(pa)}</b><span>${esc(en)}</span></span>${ico("chev-r")}`, () => { openPart = openPart === id ? "" : id; const el = $("scrLibrary"), y = el.scrollTop; renderLibrary(el); el.scrollTop = y; const n = el.querySelector(".fold.open"); if (n && n.getBoundingClientRect().top < 0) n.scrollIntoView(); }, { "aria-expanded": on ? "true" : "false" });
  w.appendChild(b);
  if (on) { w.classList.add("open"); const c = h("div", { class: "fold-in" }); fill(c); w.appendChild(c); }
  return w;
}
const small = (pa, sub, run) => btn("row", `<span class="r-t"><b class="pa">${esc(pa)}</b><span>${esc(sub)}</span></span>`, () => read(run));
function renderLibrary(el) {
  el.innerHTML = "";
  const pg = h("div", { class: "page" }); pg.appendChild(header("Library")); el.appendChild(pg);
  const v = getHead("free"), start = v && v.mode === "ang" ? v.item : 1;
  pg.appendChild(h("h2", { class: "sub pa" }, "ਸ੍ਰੀ ਗੁਰੂ ਗ੍ਰੰਥ ਸਾਹਿਬ ਜੀ"));
  pg.appendChild(angPicker(start, a => read(() => { const hd = getHead("free"); return hd && hd.item === a && hd.ts > 1 ? E.enterCtx("free") : E.openTarget(angKey(a), 0); })));
  const f = h("div", { class: "folds" }); pg.appendChild(f);
  f.appendChild(fold("raag", "ਰਾਗ", RAAGS.length + " raags", c => { const g = h("div", { class: "grid" }); RAAGS.forEach(r => g.appendChild(small(r[0], r[1] + " · Ang " + r[2], () => E.openTarget(angKey(r[2]), 0)))); c.appendChild(g); }));
  f.appendChild(fold("nitnem", "ਨਿਤਨੇਮ", "Nitnem Banis", c => { const t = today(); BANIS.forEach(b => c.appendChild(baniRow(b, t))); }));
  f.appendChild(fold("sggs", "ਹੋਰ ਬਾਣੀਆਂ", "Banis inside Sri Guru Granth Sahib Ji", c => SGGS_BANIS.forEach(b => c.appendChild(small(b.pa, b.en + " · Ang " + b.ang, () => E.openTarget(angKey(b.ang), b.idx || 0))))));
  const dg = WORKS.find(w => w.id === "dg");
  if (dg) f.appendChild(fold("dg", dg.pa, dg.en + " · text only", c => {
    c.appendChild(small(dg.pa, "From where you left off", () => E.openText("dg")));
    const form = h("form", { class: "pageform" }, `<input inputmode="numeric" placeholder="Page 1 – ${dg.n}" aria-label="Page"><button class="cta sm">Read</button>`);
    form.addEventListener("submit", e => { e.preventDefault(); const p = parseInt(latinNum(form.firstChild.value), 10); if (p >= 1 && p <= dg.n) read(() => E.openText("dg", p, 0)); else toast("Type a page from 1 to " + dg.n + "."); });
    c.appendChild(form);
    dg.banis.forEach(b => c.appendChild(small(b.pa, b.en + " · page " + b.unit, () => E.openText("dg", b.unit, b.idx))));
    dg.toc.forEach(([n, p, i]) => c.appendChild(small(n, "Page " + p, () => E.openText("dg", p, i))));
  }));
  f.appendChild(fold("more", "ਭਾਈ ਗੁਰਦਾਸ · ਭਾਈ ਨੰਦ ਲਾਲ · ਅਰਦਾਸ", "Text only, no recording yet", c => { WORKS.filter(w => w.id !== "dg").forEach(w => c.appendChild(small(w.pa, w.en, () => E.openText(w.id)))); }));
  const d = SOURCES[DEFAULT_SOURCE];
  pg.appendChild(h("p", { class: "foot" }, `Text and audio from <a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.name)}</a>, Sehaj Paath by Bhagat Jaswant Singh Ji. Texts without a recording are from ${esc(sourceName("shabados"))}.`));
}

/* ---------- Search: the reader's own, in this app's clothes ---------- */
function renderSearch(el) {
  el.innerHTML = `<div class="page"><div id="searchBox"></div></div>`; const pg = el.firstChild; pg.prepend(header("Search"));
  openSearchPanel(el.querySelector("#searchBox"));
  const inp = el.querySelector("#searchInput");
  const hint = () => { if (inp) inp.placeholder = inp.placeholder.startsWith("What") ? "What does it say?" : "English or ਪੰਜਾਬੀ"; };   // short enough for a phone
  hint(); el.addEventListener("click", hint);
  el.querySelector("#searchMic").innerHTML = ico("mic");
  const any = btn("row big hukam", `${ico("home")}<span class="r-t"><b>Personal hukam</b><span>A shabad opened at random from Sri Guru Granth Sahib Ji</span></span>${ico("chev-r")}`, hukam);
  pg.appendChild(any); const see = () => { any.hidden = !!inp.value.trim(); }; inp.addEventListener("input", see); see();
  if (matchMedia("(hover:hover)").matches) inp.focus();
}

/* ---------- Yours ---------- */
function renderYours(el) {
  el.innerHTML = "";
  const pg = h("div", { class: "page" }); pg.appendChild(header("Yours")); el.appendChild(pg);
  const rows = h("div", { class: "rows" }), rv = favById(REVIEW), n = rv ? rv.items.length : 0;
  rows.appendChild(btn("row big", `<span class="r-t"><b>Review</b><span>${n ? n + (n === 1 ? " pankti" : " panktis") + " to come back to" : "Tap a word while reading and its pankti lands here"}</span></span>${ico("chev-r")}`, () => read(() => E.openFav(REVIEW))));
  getFavs().folders.filter(f => !isReview(f.id)).forEach(f => {
    const w = h("div", { class: "row-w" });
    w.appendChild(btn("row big", `<span class="r-t"><b class="pa">${esc(f.name)}</b><span>${f.items.length ? f.items.length + " saved" : "Empty"}</span></span>`, () => read(() => E.openFav(f.id))));
    w.appendChild(btn("ic edit", ico("edit"), () => import("rg/sheets.js").then(m => m.openName(f.name, "Name this folder", v => renameFolder(f.id, v), { remove: () => { const u = removeFolder(f.id); if (u) showFloat("Deleted " + f.name, [["Undo", () => restoreFolder(u)]], 7000); } })), { "aria-label": "Edit " + f.name }));
    rows.appendChild(w);
  });
  rows.appendChild(btn("row add", `${ico("plus")}<span class="r-t">New folder</span>`, () => { const f = addFolder(); rename(f.name, "Name this folder", v => renameFolder(f.id, v)); }));
  pg.appendChild(rows);
  const hs = h("section", { class: "blk hist" }, `<h2><span>History</span></h2>`), box = h("div"); hs.appendChild(box); pg.appendChild(hs);
  const paint = () => { const y = el.scrollTop; box.innerHTML = ""; renderHistory(box, { done: () => read(), rerender: paint, back: () => {} }); el.scrollTop = y; };
  paint();
}

/* ---------- what is playing, while you are elsewhere ---------- */
let played = false;
function paintMini() {
  const on = played && now !== "read" && !!player.key; $("mini").hidden = !on; body.classList.toggle("has-mini", on); if (!on) return;
  const hd = getHead(), key = hd && headKey(hd), it = key && peekItem(key), l = it && it.lines[hd.idx];
  $("miniText").textContent = l ? cleanText(l.text) : ""; $("miniPlace").textContent = [placeName(key), ctxName()].filter(Boolean).join(" · ");
}
bus.on("audio:play", () => { played = true; paintMini(); });
["audio:pause", "head", "ctx"].forEach(ev => bus.on(ev, paintMini));
$("miniOpen").onclick = () => { show("read"); E.recenter(); }; $("miniPlay").onclick = playToggle;
