/* Learn mode (SPEC 3.15): active-recall recitation with Follow me's mic.
   Hides everything after the spoken pankti; tapping the page flashes the next
   pankti briefly without saving a Review mark. Uses the confirmation head
   (`fm:at` / `fm:head`) to reveal a pankti only once it has been fully spoken
   and the head advances to the next one. Tracks progress per Bani in "rg-learn"
   with a daily cap (default 2 new panktis per Bani per day, set in Settings). */
import { bus, ls, cleanText, rlog } from "gr/util.js";
import { peekItem, getItem } from "gr/data.js";
import { stream, lineEl, lineAtY } from "gr/stream.js";
import { placeLine } from "gr/camera.js";
import { activeCtx, getHead, headKey } from "gr/store.js";
import * as E from "gr/engine.js";
import { start as fmStart, stop as fmStop, fmOn } from "gr/followme.js";
import { own, setOwn, setBars, toast, showFloat, placeName } from "rg/ui.js";
import { dayOf } from "rg/days.js";
import * as One from "rg/shabad.js";

const body = document.body, KEY = "rg-learn";
const css = document.createElement("style"); css.textContent = `
#learnX,#learnBtn{display:none}
.learning .dk-row #learnX{display:flex;align-items:center;gap:6px;flex:1;min-width:0;height:48px;border-radius:99px;padding:0 9px 0 14px;font-size:15px;font-weight:600;background:var(--act);color:var(--on-act)}
:root:not(.night,.sepia) #learnX{--act:var(--gold)}.night .learning #learnX{background:var(--wash);color:var(--mark)}
#learnX span{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
#learnX svg{width:14px;height:14px;flex:none}
#learnX .lrn-dot{width:8px;height:8px;border-radius:50%;background:currentColor;flex:none;animation:wait .8s ease-in-out infinite alternate}
#learnX.locked .lrn-dot{animation:none}
#learnX.capped .lrn-dot{display:none}
.learning :is(#followBtn,#prevSecBtn),.learning:not(.dock-full) #nextSecBtn{display:none}
body.learning:not(.dock-full) .dk-row{display:flex}body.learning:not(.dock-full) .dk-row :is(.ic,#speedMini){width:46px;flex:none}body.learning:not(.dock-full) #playBtn{margin:0 4px}
body.learning.bars-hidden:not(.finding) #island{transform:translateX(-50%);visibility:visible}
.dock-full:not(.learning,.rolling,.playing) #learnBtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:46px;border-top:1px solid var(--rule);margin-top:6px;font-size:15px;font-weight:600;color:var(--act)}
.dock-full:not(.learning,.rolling,.playing) #learnBtn ~ #rollBtn{margin-top:0}
#learnBtn svg{width:19px;height:19px}
#learnX:active{transform:scale(.96)}#learnBtn:active{opacity:.6}
body.learning #stream .line{transition:opacity .32s cubic-bezier(.2,.7,.2,1)}
body.learning #stream .line:not(.lrn-show):not(.lrn-peek){opacity:0!important;pointer-events:none!important}
body.learning #stream .line:not(.lrn-show):not(.lrn-peek)::before,body.learning #stream .line:not(.lrn-show):not(.lrn-peek)::after{opacity:0!important}
body.learning #stream .line.lrn-peek{opacity:.88!important;--here:var(--lit)}
body.learning #stream :is(.item.lrn-after,.ang-sep:not(.lrn-show),.section-head:not(.lrn-show),.reached){opacity:0!important;pointer-events:none!important}
@media (max-width:359px){#learnX .lrn-dot{display:none!important}}
@media (max-width:350px){body.learning:not(.dock-full) .dk-row :is(.ic,#speedMini){width:44px}.learning .dk-row #learnX{font-size:14px;padding:0 8px}}`;
document.head.appendChild(css);

const make = (id, label, html) => { const b = document.createElement("button"); b.id = id; b.type = "button"; b.setAttribute("aria-label", label); b.innerHTML = html; return b; };
const learnX = make("learnX", "Stop Learn mode", '<i class="lrn-dot" aria-hidden="true"></i><span>Learning</span><svg aria-hidden="true"><use href="#i-close"/></svg>');
const learnBtn = make("learnBtn", "Learn mode", '<svg aria-hidden="true"><use href="#i-mic"/></svg>Learn mode');
document.querySelector("#island .dk-row").prepend(learnX);
const island = document.getElementById("island"), rollBtn = document.getElementById("rollBtn");
if (rollBtn && rollBtn.parentNode === island) island.insertBefore(learnBtn, rollBtn); else island.appendChild(learnBtn);
learnBtn.hidden = activeCtx().startsWith("fav:");

/* ---------- persistent per-Bani learning store & sync ---------- */
export const maxPerDay = () => Math.max(1, +own.learnMax || 2);
export const isLearnPankti = l => !!(l && !l.link && !(l.hdr && !/^ੴ/.test(l.text)) && cleanText(l.text).trim());
const readStore = () => { const s = ls.get(KEY, null); return s && typeof s === "object" && s.banis && typeof s.banis === "object" ? s : { banis: {} }; };
const writeStore = st => { ls.set(KEY, st); bus.emit("learn"); };
const getRec = id => { const st = readStore(); return st.banis[id] ? { from: 0, ...st.banis[id] } : { from: 0, upTo: -1, day: dayOf(), todayN: 0, ts: 0, nextIdx: 0, nextText: "", lastFew: [], learned: 0, total: 0, done: false }; };

export function learnState() { return readStore(); }
export function mergeLearn(a, b) {
  const A = (a && a.banis) || {}, B = (b && b.banis) || {}, out = {};
  for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const x = A[id], y = B[id];
    if (!x || !y) { out[id] = { ...(x || y) }; continue; }
    const xUp = x.upTo ?? -1, yUp = y.upTo ?? -1;
    const win = yUp > xUp || (yUp === xUp && (y.ts || 0) > (x.ts || 0)) ? y : x;
    const xDay = x.day || "", yDay = y.day || "";
    const day = yDay > xDay ? yDay : xDay;
    const todayN = xDay === yDay ? Math.max(x.todayN || 0, y.todayN || 0) : (yDay > xDay ? (y.todayN || 0) : (x.todayN || 0));
    const from = xUp === yUp ? Math.min(x.from || 0, y.from || 0) : (win.from || 0);
    out[id] = { ...win, from, upTo: Math.max(xUp, yUp), day, todayN, ts: Math.max(x.ts || 0, y.ts || 0) };
  }
  return { banis: out };
}
export function takeLearn(remote) {
  if (!remote || typeof remote !== "object" || !remote.banis) return;
  const cur = readStore(), next = mergeLearn(cur, remote);
  if (JSON.stringify(cur) !== JSON.stringify(next)) { writeStore(next); hydrateMissing(next); }
}
function syncSnapshot(id, item, rec) {
  const d0 = dayOf();
  if (rec.day !== d0) { rec.day = d0; rec.todayN = 0; }
  const floor = Math.max(0, rec.from || 0), allReal = [];
  for (let i = 0; i < item.lines.length; i++) if (isLearnPankti(item.lines[i])) allReal.push(i);
  const real = allReal.filter(i => i >= floor), use = real.length ? real : allReal;
  const learnedIdxs = use.filter(i => i <= rec.upTo);
  rec.total = use.length;
  rec.learned = learnedIdxs.length;
  rec.done = use.length > 0 && learnedIdxs.length >= use.length;
  const nextIdx = use.find(i => i > rec.upTo);
  rec.nextIdx = nextIdx != null ? nextIdx : (use.length ? use[use.length - 1] : 0);
  rec.nextText = item.lines[rec.nextIdx] ? cleanText(item.lines[rec.nextIdx].text).trim() : "";
  rec.lastFew = learnedIdxs.slice(-3).map(i => cleanText(item.lines[i].text).trim());
  const st = readStore(); st.banis[id] = rec; writeStore(st);
  return rec;
}
function hydrateMissing(st = readStore()) {
  for (const [id, r] of Object.entries(st.banis || {})) {
    if (r && !r.nextText) getItem("b:" + id).then(item => { if (item && item.lines) syncSnapshot(id, item, getRec(id)); }).catch(() => {});
  }
}
hydrateMissing();

/* ---------- Learn mode runtime ---------- */
let on = false, learnKey = "", baniId = "", it = null, shownIdx = -1, capIdx = Infinity, atCap = false, peekT = 0, peekEls = [], tailT = 0, stoppingFm = false;
export const learning = () => on;

function computeCap(item, rec) {
  const d0 = dayOf();
  if (rec.day !== d0) { rec.day = d0; rec.todayN = 0; }
  let rem = Math.max(0, maxPerDay() - (rec.todayN || 0));
  if (rem === 0) return Math.max(-1, rec.upTo);
  for (let i = Math.max(0, rec.upTo + 1); i < item.lines.length; i++) {
    if (isLearnPankti(item.lines[i]) && --rem === 0) return i;
  }
  return item.lines.length - 1;
}
function clearPeek() {
  clearTimeout(peekT); peekT = 0;
  for (const el of peekEls) el.classList.remove("lrn-peek");
  peekEls = [];
}
function paintStream() {
  const secIdx = stream.sections.findIndex(s => s.key === learnKey);
  stream.sections.forEach((s, si) => {
    s.el.classList.toggle("lrn-after", on && secIdx >= 0 && si > secIdx);
    const nodes = s.el.querySelectorAll(".line, .ang-sep, .section-head");
    if (!on) { nodes.forEach(el => el.classList.remove("lrn-show", "lrn-peek")); return; }
    if (secIdx >= 0 && si < secIdx) { nodes.forEach(el => el.classList.add("lrn-show")); return; }
    if (si !== secIdx) return;
    s.el.querySelectorAll(":scope > .ang-sep").forEach(el => el.classList.add("lrn-show"));
    s.el.querySelectorAll("p.line").forEach(el => el.classList.toggle("lrn-show", +el.dataset.i <= shownIdx));
    s.el.querySelectorAll(".section-head").forEach(el => {
      const prev = el.previousElementSibling;
      el.classList.toggle("lrn-show", prev && prev.classList.contains("line") ? prev.classList.contains("lrn-show") : shownIdx >= 0);
    });
  });
}
function paintPill() {
  const locked = body.classList.contains("fm-following");
  learnX.classList.toggle("locked", locked);
  learnX.classList.toggle("capped", atCap);
  const label = learnX.querySelector("span");
  if (!label) return;
  if (baniId) {
    const rec = getRec(baniId), n = rec.day === dayOf() ? (rec.todayN || 0) : 0, lim = maxPerDay();
    label.textContent = atCap ? (rec.done ? "Learned" : `Learned · ${n}/${lim}`) : !locked ? "Listening" : `Learning · ${n}/${lim}`;
  } else label.textContent = atCap ? "Learned" : !locked ? "Listening" : "Learning";
}

function activeLine(key, item) {
  let idx = 0;
  const hd = getHead();
  if (hd && headKey(hd) === key) {
    const el = lineEl(key, hd.idx), r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (el && (!r || !r.height || (r.bottom > 48 && r.top < innerHeight - 60))) idx = hd.idx;
    else { const at = lineAtY(E.readingY()); idx = at && at.key === key ? at.idx : hd.idx; }
  } else {
    const at = lineAtY(E.readingY());
    idx = at && at.key === key ? at.idx : 0;
  }
  if (One.viewing() && stream.only) {
    const p = stream.only.find(x => x.key === key) || stream.only[0];
    if (p && p.key === key) idx = Math.max(p.from, Math.min(p.to, idx));
  }
  let t = Math.max(0, Math.min(item.lines.length - 1, idx));
  while (t < item.lines.length - 1 && !isLearnPankti(item.lines[t])) t++;
  return t;
}

export async function startLearn(forBani = "") {
  const fromPage = !forBani;
  const key = forBani ? "b:" + forBani : (E.viewedItemKey() || (getHead() && headKey(getHead())) || "");
  if (!key || key.startsWith("f:")) return;
  const item = peekItem(key) || await getItem(key).catch(() => null);
  if (!item || !item.lines || !item.lines.length) return;
  clearPeek(); clearTimeout(tailT); tailT = 0;
  on = true; atCap = false; learnKey = key; it = item; baniId = key.startsWith("b:") ? key.slice(2) : "";
  if (baniId) {
    const rec = getRec(baniId), d0 = dayOf();
    if (rec.day !== d0) { rec.day = d0; rec.todayN = 0; }
    const floor = Math.max(0, rec.from || 0);
    if (fromPage) {
      const t = activeLine(key, it);
      let nextUnlearned = it.lines.length;
      for (let i = Math.max(floor, (rec.upTo ?? -1) + 1); i < it.lines.length; i++) {
        if (isLearnPankti(it.lines[i])) { nextUnlearned = i; break; }
      }
      if (!rec.ts || t > nextUnlearned) {
        rec.from = t; rec.upTo = t - 1; rec.day = d0; rec.todayN = 0;
        shownIdx = t - 1;
      } else if (t <= (rec.upTo ?? -1)) {
        if (t < floor) rec.from = t;
        shownIdx = t - 1;
      } else if ((rec.todayN || 0) < maxPerDay()) {
        shownIdx = t - 1;
      } else {
        const learnedReal = [];
        for (let i = floor; i <= rec.upTo && i < it.lines.length; i++) if (isLearnPankti(it.lines[i])) learnedReal.push(i);
        shownIdx = learnedReal.length ? learnedReal[Math.max(0, learnedReal.length - 3)] - 1 : t - 1;
      }
      rec.ts = Date.now();
    } else {
      rec.ts = Date.now();
      const learnedReal = [];
      for (let i = floor; i <= rec.upTo && i < it.lines.length; i++) if (isLearnPankti(it.lines[i])) learnedReal.push(i);
      shownIdx = learnedReal.length <= 8 ? floor - 1 : learnedReal[Math.max(0, learnedReal.length - 3)] - 1;
    }
    syncSnapshot(baniId, it, rec);
    capIdx = computeCap(it, rec);
    if (capIdx < 0) capIdx = 0;
  } else {
    const t = activeLine(key, it);
    shownIdx = t - 1;
    capIdx = One.viewing() && stream.only ? stream.only[0].to : it.lines.length - 1;
  }
  body.classList.add("learning");
  paintStream(); paintPill();
  const goIdx = Math.max(0, Math.min(it.lines.length - 1, shownIdx + 1));
  const el = lineEl(learnKey, goIdx);
  if (!el) await E.land(learnKey, goIdx, { mark: false, smooth: false });
  else if (!fromPage) placeLine(learnKey, goIdx, { smooth: false });
  else if (el.getBoundingClientRect) {
    const r = el.getBoundingClientRect();
    if (r.height > 0 && (r.top < 56 || r.top > innerHeight * 0.62)) placeLine(learnKey, goIdx, { smooth: false });
  }
  if (!on) return;
  paintStream();
  setBars(false);
  if (fmOn()) { stoppingFm = true; fmStop("learn-restart"); stoppingFm = false; }
  await fmStart();
  if (on && !fmOn()) { stopLearn("no-mic"); return; }
  paintPill();
  if (!own.toldLearn) { setOwn("toldLearn", 1); toast("Recite from memory. Tap the page to peek.", 4000); }
  rlog("info", "learn.start", { key: learnKey, upTo: baniId ? getRec(baniId).upTo : shownIdx, cap: capIdx });
}

export function stopLearn(why = "close") {
  if (!on) return;
  on = false; atCap = false; clearTimeout(tailT); tailT = 0; clearPeek();
  body.classList.remove("learning");
  paintStream();
  if (fmOn() && !stoppingFm) { stoppingFm = true; fmStop("learn:" + why); stoppingFm = false; }
  rlog("info", "learn.end", { why, key: learnKey });
}

function reachCap() {
  if (atCap) return;
  atCap = true; clearTimeout(tailT); tailT = 0;
  stoppingFm = true; if (fmOn()) fmStop("learn-cap"); stoppingFm = false;
  paintPill(); setBars(true);
  const lim = maxPerDay(), rec = baniId ? getRec(baniId) : null;
  const msg = rec && rec.done ? `${placeName(learnKey)} learned in full` : `${lim} ${lim === 1 ? "pankti" : "panktis"} learned today`;
  showFloat(msg, [["Practice again", () => startLearn(baniId)]], 9000, "learn-cap");
}

function revealTo(targetIdx) {
  if (!on || !it) return;
  const to = Math.min(capIdx, it.lines.length - 1, targetIdx);
  if (to <= shownIdx) return;
  clearPeek();
  if (baniId) {
    const rec = getRec(baniId), d0 = dayOf();
    if (rec.day !== d0) { rec.day = d0; rec.todayN = 0; }
    for (let i = shownIdx + 1; i <= to; i++) {
      if (i > rec.upTo) {
        if (isLearnPankti(it.lines[i])) rec.todayN = (rec.todayN || 0) + 1;
        rec.upTo = i; rec.ts = Date.now();
      }
    }
    syncSnapshot(baniId, it, rec);
  }
  shownIdx = to;
  paintStream(); paintPill();
  const el = lineEl(learnKey, shownIdx);
  if (el && el.getBoundingClientRect) {
    const r = el.getBoundingClientRect();
    if (r.bottom > innerHeight - 100 || r.top < 60) placeLine(learnKey, shownIdx, { smooth: true });
  }
  if (shownIdx >= capIdx || (baniId && getRec(baniId).done)) reachCap();
}

function onConfirmLine(key, idx) {
  if (!on || atCap || !key) return;
  clearTimeout(tailT); tailT = 0;
  if (key !== learnKey) {
    const li = stream.sections.findIndex(s => s.key === learnKey), ki = stream.sections.findIndex(s => s.key === key);
    if (li >= 0 && ki > li) revealTo(capIdx);
    return;
  }
  if (idx - 1 > shownIdx) revealTo(idx - 1);
}

bus.on("fm:at", a => { if (a && !a.held) onConfirmLine(a.key, a.idx); });
bus.on("fm:head", h => {
  if (!on || atCap || !h) return;
  onConfirmLine(h.key, h.idx);
  if (!atCap && h.key === learnKey && h.idx === capIdx && shownIdx >= capIdx - 1 && h.total > 0) {
    if (h.left === 0) revealTo(capIdx);
    else if (h.left <= 1 && h.total >= 3) {
      clearTimeout(tailT);
      tailT = setTimeout(() => { tailT = 0; if (on && !atCap && shownIdx === capIdx - 1) revealTo(capIdx); }, 1100);
    }
  }
});
bus.on("fm:words", w => {
  if (!on || atCap || !w) return;
  if (tailT && w.final) {
    clearTimeout(tailT);
    tailT = setTimeout(() => { tailT = 0; if (on && !atCap && shownIdx === capIdx - 1) revealTo(capIdx); }, 950);
  }
});

function nextFlashRange() {
  const start = shownIdx + 1;
  if (!it || start >= it.lines.length || start > capIdx) return [];
  let end = start;
  while (end < it.lines.length - 1 && end < capIdx && !isLearnPankti(it.lines[end])) end++;
  const out = []; for (let i = start; i <= end; i++) out.push(i);
  return out;
}
document.addEventListener("click", e => {
  if (!on || body.dataset.screen !== "read") return;
  if (e.target && e.target.closest && e.target.closest("#top,#island,#way,#screens,#sheet,#scrim,#float,#toast,#count")) return;
  if (atCap) return;
  const idxs = nextFlashRange(); if (!idxs.length) return;
  e.stopImmediatePropagation(); e.preventDefault();
  clearPeek();
  peekEls = idxs.map(i => lineEl(learnKey, i)).filter(Boolean);
  peekEls.forEach(el => el.classList.add("lrn-peek"));
  if (peekEls[0] && peekEls[0].getBoundingClientRect) {
    const r = peekEls[0].getBoundingClientRect();
    if (r.bottom > innerHeight - 100 || r.top < 60) placeLine(learnKey, idxs[0], { smooth: true });
  }
  peekT = setTimeout(clearPeek, 1350);
}, true);

learnBtn.addEventListener("click", () => startLearn());
learnX.addEventListener("click", () => { stopLearn("x"); setBars(true); });
bus.on("fm", f => { paintPill(); if (on && f && !f.on && !atCap && !stoppingFm) stopLearn("fm"); });
["audio:play", "ctx:entered"].forEach(ev => bus.on(ev, () => { if (on) stopLearn(ev); }));
["stream:mounted", "stream:changed"].forEach(ev => bus.on(ev, () => { if (on) paintStream(); }));
bus.on("ctx", () => { learnBtn.hidden = activeCtx().startsWith("fav:"); });
bus.on("learn:max", () => {
  if (!on || !baniId || !it) return;
  capIdx = computeCap(it, getRec(baniId));
  if (atCap && shownIdx < capIdx) { atCap = false; fmStart(); }
  paintPill();
});
bus.on("fm:hold", hold => { if (on && hold) stopLearn("screen"); });
addEventListener("keydown", e => { if (on && e.key === "Escape" && !body.classList.contains("sheet-on")) { stopLearn("esc"); setBars(true); } });
if (typeof MutationObserver === "function") new MutationObserver(() => { if (on && body.dataset.screen !== "read") stopLearn("screen"); }).observe(body, { attributes: true, attributeFilter: ["data-screen"] });
