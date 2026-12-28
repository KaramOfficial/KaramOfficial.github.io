/* The reading page's own controls: taps, the title bar, the dock, the way
   back, notices, appearance, text size, rotation. Stands in for the reader's
   ui.js; what a tap means, how a line keeps its place and how a font is
   fitted are the reader's rules (its SPEC, cited as §), drawn anew. */

import { $, bus, fmtTime, paNum, rlog, cleanText, clamp, nextTap, TAP_GAP, TAP_SLOP, ls, previewText } from "gr/util.js";
import { player } from "gr/audio.js";
import { workById } from "gr/texts.js";
import { getItem, peekItem, parseKey, textTitle, lineAt } from "gr/data.js";
import { stream, sectionOf, scrolling, lineEl, lineAtY, relayout as streamRelayout, setLayout, vh, keepAnchor, lineTop, scrollToY, setFavCompact, replaceItem, textMode } from "gr/stream.js";
import { zone, placeLine, trackerReset, stopGlide } from "gr/camera.js";
import { settings, setSetting, GUR_FONTS, GUR_ASCII, activeCtx, getHead, setHead, setActiveCtx, clearView, headKey, paathById, favById, moveFav, removeFav, restoreFav, folderLoops, setFolderLoop, isReview, REVIEW, markWord, nextSpeed } from "gr/store.js";
import { FONT_SIZES, COLLECTION_SGGS, BANI_CHAIN, baniById } from "gr/config.js";
import * as E from "gr/engine.js";
import { switching, arrived } from "rg/switch.js";
import { keep } from "rg/keep.js";
import * as Rounds from "rg/rounds.js";
import * as One from "rg/shabad.js";
import { fmOn, fmAvailable, sayWord, stopWord, fmBack, fmTakes } from "gr/followme.js";
import { flog } from "gr/fmlog.js";

const body = document.body, root = document.documentElement;
const UI_SEL = "#top, #island, #way, #screens, #sheet, #scrim, #float, #toast, .stream-status, .fav-tools, .fav-acts, .fav-fold, .fav-pv, .rv-sort, .rv-jump, .sw-acts";
export const ico = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

/* ---------- this app's own choices, beside the reader's settings ---------- */
/* what a new reader begins with; kept is only what was chosen, so a later beginning reaches who chose nothing */
const chosen = ls.get("rg-own", {}) || {}; export const own = Object.assign({ focus: true, align: "left", openTo: "home", fmLight: "none", fmDim: "read" }, chosen);
export function setOwn(k, v) { own[k] = chosen[k] = v; ls.set("rg-own", chosen); if (k === "align") { const r = settleRef(); root.classList.toggle("centred", v === "centre"); settle(r); } paintFocus(); }
root.classList.toggle("centred", own.align === "centre");

/* ---------- notices (§7.5b, §7.5c) ---------- */
let toastT = 0;
export function toast(msg, ms = 3200) { const t = $("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), ms); }
bus.on("toast", m => toast(m));
bus.on("preview", l => { const p = $("pvPill"); if (l) p.textContent = l; p.classList.toggle("on", !!l); });
const notes = [];
function closeNote(n) { const i = notes.indexOf(n); if (i < 0) return; notes.splice(i, 1); clearTimeout(n.t); n.el.classList.add("out"); setTimeout(() => n.el.remove(), 260); }
/* "Go there" opens the page there, whatever lies over it (SPEC 7.1b): sheets.js knows how */
let goes = run => run(); export const onGo = f => { goes = f; };
export function showFloat(text, acts = [], ms = 8000, key = "") {
  let n = key ? notes.find(x => x.key === key) : null;
  const fresh = !n;
  if (fresh) { n = { el: document.createElement("div"), key }; n.el.className = "note in"; }
  n.keep = !ms || acts.some(([l]) => l === "Undo");
  const f = n.el, s = document.createElement("span"), card = Array.isArray(text); f.innerHTML = "";
  if (card) text.forEach(([c, t]) => { const d = document.createElement("span"); d.className = c; d.textContent = t; s.appendChild(d); }); else s.textContent = text;
  f.classList.toggle("place", card); f.appendChild(s);
  acts.forEach(([l, run]) => { const b = document.createElement("button"); b.className = "note-act"; b.textContent = l; b.onclick = () => { if (!notes.includes(n)) return; closeNote(n); l === "Go there" ? goes(run) : run(); }; f.appendChild(b); });      // once: pressed twice fast, Undo took back two
  const x = document.createElement("button"); x.className = "note-x"; x.setAttribute("aria-label", "Dismiss"); x.innerHTML = ico("close"); x.onclick = () => closeNote(n); f.appendChild(x);
  if (fresh) {
    $("float").prepend(f); notes.unshift(n);
    while (notes.length > 3) { let i = notes.length - 1; for (let j = i; j >= 0; j--) if (!notes[j].keep) { i = j; break; } closeNote(notes[i]); }
    requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove("in")));
  }
  clearTimeout(n.t); if (ms) n.t = setTimeout(() => closeNote(n), ms);
  return n;
}
export function hideFloat(key) { notes.filter(n => !key || n.key === key).forEach(closeNote); }

/* ---------- the controls: there on a tap, gone while you read (DESIGN 5b) ----------
   One state for all of them: body.bars-hidden (the name the engine knows). The full bar comes with the pill's arrow
   (body.dock-full), and leaves with it. */
let hidden = true, hideT = 0, foldT = 0;
const STAY = 4500, STAY_FULL = 7000;
const covered = () => body.classList.contains("sheet-open");
const full_ = () => body.classList.contains("dock-full");
export function setBars(show, { full = false } = {}) {
  clearTimeout(hideT); clearTimeout(foldT);
  if (show && hidden && !full) body.classList.remove("dock-full");
  if (full) body.classList.add("dock-full");
  hidden = !show; body.classList.toggle("bars-hidden", hidden); paintThemeColor();
  if (show) {
    paintTitle(); lightPlace(); E.parkIfDue();
    if (!player.paused && !fmOn()) hideT = setTimeout(() => { if (!covered()) setBars(false); }, full_() ? STAY_FULL : STAY);
  } else foldT = setTimeout(() => body.classList.remove("dock-full"), 360);
  paintWay(); E.evaluateSoon();
}
$("island").addEventListener("pointerdown", () => { if (!hidden && !player.paused) setBars(true); }, { passive: true });
$("moreBtn").onclick = () => setBars(true, { full: true });

/* ---------- one Bani runs on into the next ----------
   The Nitnem Banis are one long page. Heard, the place moves from Bani to Bani
   by itself; read by hand or with Follow me, the engine leaves it at the end of
   the first one. So it is handed on here: the Bani left behind stands at its
   end, and the one on the page is the one being read. */
const headOf = (key, idx) => { const it = peekItem(key), l = it && it.lines[idx]; return l && { mode: "bani", item: key.slice(2), idx, start: l.start, t: l.start, ts: Date.now(), pv: previewText(l.text) }; };
function handOn(at, hand) {
  const from = activeCtx(); if (!at || !at.key.startsWith("b:") || !from.startsWith("bani:") || One.viewing()) return;
  const p = Rounds.on(at.key) && Rounds.place(); if (p) { nextRound(p, at); return; }
  const to = at.key.slice(2), was = from.slice(5), here = headOf(at.key, at.idx); if (to === was || !here) return;
  const it = peekItem("b:" + was), h0 = getHead(from), el0 = h0 && lineEl("b:" + was, h0.idx);
  /* flung over the end of a Bani from far inside it: the way back is into that Bani */
  if (hand && h0 && h0.ts > 1 && (!el0 || Math.abs(lineTop(el0) - E.readingY()) > 2 * vh())) flung({ go: () => E.arriveIn(from, "b:" + was, h0.idx), on: () => E.arriveIn("bani:" + to, at.key, at.idx) });
  if (it && BANI_CHAIN.indexOf(to) > BANI_CHAIN.indexOf(was)) setHead(from, headOf("b:" + was, it.lines.length - 1), { follow: true });
  clearView(from); setActiveCtx("bani:" + to); setHead("bani:" + to, here, { follow: true });
}
/* read on into the next round of the goal: the place goes along. Flicked there from far
   off it is a jump like any other */
const tooFar = el => !el || Math.abs(lineTop(el) - E.readingY()) > 2 * vh();
function nextRound(p, at) {
  const far = tooFar(p.el), here = { pos: Rounds.pos(), idx: at.idx }, h = headOf(at.key, at.idx); if (!h) return; setHead(activeCtx(), h, { follow: true });
  if (far || here.pos > p.pos && !Rounds.wasRead(p.pos)) flung({ go: () => goRound(p), on: () => goRound(here) });     // out of a round not read: back into it, at its pankti
}
async function goRound({ pos, idx }) {
  const h = getHead(), key = h && headKey(h), s = key && sectionOf(key); if (!s || !Rounds.on(key)) return; Rounds.to(pos);
  const play = !player.paused; setHead(activeCtx(), headOf(key, idx)); clearView(activeCtx());
  if (play) { E.app.manualHold = false; trackerReset(); player.seek(s.item.lines[idx].start); } else await E.land(key, idx, { mark: true, smooth: true });
}
bus.on("round:cross", () => {
  if (E.handReading() && !covered()) { const p = Rounds.place(), at = lineAtY(E.readingY()); if (p && at && !tooFar(p.el)) nextRound(p, at); }
  const r = Rounds.label(); if (r && hidden && !covered()) whisper(placeName(headKey(getHead())) + " " + r.no + "/" + r.n);
});
/* paused, the place is where the voice stopped, until a hand moves the page: just
   over a Bani's end the page still shows the last lines of the one before */
let restAt = -1; bus.on("audio:pause", () => { restAt = performance.now(); if (player.el.paused && !player.switching) player.wantPlay = false; });      // stopped by a call or a pulled plug too: it waits for Play, and does not begin by itself when the place moves on
const atEye = () => (Rounds.look(), E.handReading()) && stream.sections.length && lastGesture > restAt ? lineAtY(E.readingY()) : null;
export function takeReading() { handOn(atEye(), true); E.takeReadingNow(); }
/* The pankti being read, lit: the saved place itself, wherever it is on the page. A scroll by hand puts the light out and any
   touch brings it back. It is this app's own: the reader's hangs on a choice about the voice. */
let litEl = null, unlit = false;
function paintLit() {
  const h = !unlit && E.handReading() ? getHead() : null, el = h ? lineEl(headKey(h), h.idx) : null;
  if (litEl && litEl !== el) litEl.classList.remove("lit"); if (el) el.classList.add("lit"); litEl = el;
}
["head", "ctx", "fm", "audio:play", "audio:pause", "audio:stopped", "stream:mounted", "stream:changed", "round"].forEach(ev => bus.on(ev, () => { if (ev === "audio:play") unlit = false; paintLit(); }));
function putOut() { if (!unlit) { unlit = true; paintLit(); } }
/* a tap while Follow me goes on: the pankti he is at, for a moment, whatever Settings light (SPEC 3.3g). A tapped word is the place by then */
let seenEl = null, seenT = 0;
function seen(n = 0) {
  clearTimeout(seenT); const el = n < 24 && fmOn() && player.paused ? $("stream").querySelector(".fm-line") : null;
  if (seenEl && seenEl !== el) { seenEl.classList.remove("out"); if (seenEl !== litEl) seenEl.classList.remove("lit"); } seenEl = el; if (!el) return;
  el.classList.add("lit"); el.classList.toggle("out", n > 18); seenT = setTimeout(seen, 110, n + 1);
}
function lightPlace() { if (!scrolling()) takeReading(); E.revealReading(); unlit = false; paintLit(); }
bus.on("fm:at", at => handOn(at));
/* a place saved before this was so: the page opens in the next Bani, under the last one's name */
bus.on("landed", (key, idx) => { if (key.startsWith("b:") && BANI_CHAIN.indexOf(key.slice(2)) > BANI_CHAIN.indexOf(activeCtx().slice(5))) handOn({ key, idx }); });

/* ---------- where am I ---------- */
export function placeName(key) {
  const k = key && parseKey(key); if (!k) return "";
  return k.kind === "ang" ? "ਅੰਗ " + paNum(k.id) : k.kind === "fav" ? (favById(k.id) || {}).name || "" : k.kind === "text" ? textTitle(k.id).pa : baniById(k.id).pa;
}
export function ctxName(ctx = activeCtx()) {
  if (ctx.startsWith("bani:")) return baniById(ctx.slice(5)).en;
  if (ctx.startsWith("paath:")) return (paathById(ctx.slice(6)) || {}).name || "";
  if (ctx.startsWith("fav:")) return isReview(ctx.slice(4)) ? "Panktis to review" : "Folder";
  if (ctx.startsWith("text:")) return (workById(ctx.slice(5)) || {}).en || "";
  return COLLECTION_SGGS;
}
let viewed = null, whisperT = 0;
export function paintTitle(key = E.viewedItemKey() || (getHead() && headKey(getHead()))) {
  if (!key) return;
  const r = Rounds.on(key) && Rounds.label(); $("ttPlace").textContent = placeName(key); { const t = One.viewing() ? "Shabad" : r ? r.no + "/" + r.n : ctxName(), e = $("ttName"); if (e.textContent !== t) e.textContent = t; e.classList.toggle("cnt", !!r && !One.viewing()); }
}
/* crossing into another Ang or Bani with the controls away: its name, softly, for a moment */
function trackView() {
  const k = E.viewedItemKey(); if (!k || k === viewed) return;
  const first = viewed == null; viewed = k; paintTitle(k);
  if (first || !hidden || k.startsWith("f:")) return;
  whisper(placeName(k));
}
function whisper(t) { const w = $("whisper"); w.textContent = t; w.classList.add("on"); clearTimeout(whisperT); whisperT = setTimeout(() => w.classList.remove("on"), 1800); }
bus.on("arrive", k => { viewed = null; trackView(); paintTitle(k); });
["ctx", "favs", "paaths", "round"].forEach(ev => bus.on(ev, () => paintTitle()));

/* ---------- the way back (§5.5, §6.4, SPEC 6.1): one small row over the dock ----------
   "Back to the line" while the audio is somewhere else. Undo and Redo only after a real jump. */
const NEAR = 12, OFFER = 4500, OFFER_TAP = 6000;
let rec = { show: false }, called = false, calledT = 0, offer = false, offerT = 0, byScroll = 0;
function call() { called = true; clearTimeout(calledT); calledT = setTimeout(() => { called = false; paintWay(); }, STAY); }
/* a tap that moved the audio: Undo goes back to the very moment it was at, on the same line too */
let wayBack = null, ownJump = false;
function setOffer(on, ms = OFFER) { clearTimeout(offerT); offer = on; if (!on && !(wayBack && wayBack.go)) wayBack = null; if (on) offerT = setTimeout(() => setOffer(false), ms); paintWay(); }
/* a far move by hand is a jump (the reader's SPEC 5.5): the place goes along at once,
   the pankti left behind is on Undo, and Undo and Redo are called up. Out of one Bani
   into another the two are walked here, since each Bani has a place of its own */
let wayOn = null, jumped = false;
export function flung(b) { if (b) { wayBack = b; wayOn = null; } jumped = true; setOffer(true); }
/* how far the last jump went, once the place has settled */
export function lastJump() {
  const h = E.app.hist[activeCtx()], from = h && h.undo[h.undo.length - 1], to = E.headRef(); if (!from || !to) return null;
  return from.key !== to.key || Math.abs(from.idx - to.idx) > NEAR ? from : null;
}
bus.on("recenter", r => { if (r.show && !rec.show) call(); rec = r; paintWay(); paintFocus(); });
bus.on("ctx:entered", () => { wayBack = wayOn = null; jumped = false; });            // another reading has ways of its own
bus.on("hand:jump", () => { byScroll = Date.now(); flung(); });
bus.on("hist", () => {
  if (!ownJump) wayBack = wayOn = null;
  if (E.walking()) { jumped = true; setOffer(true); return; }
  jumped = false; if (!["read", "search"].includes(body.dataset.screen)) return;        // opened from Home or the Library: nothing was lost
  const t = Date.now(); setTimeout(() => { if (byScroll < t && lastJump()) { jumped = true; setOffer(true); } }, 900);
});
function paintWay() {
  const on = !covered(), fm = fmOn(), far = fm && fmTakes && player.paused ? taken : rec.show && (!hidden || called || fm);      // Follow me: the page is with the light until a hand takes it, however long the pankti
  const open = offer || !hidden && jumped, u = on && !fm && open && (E.canUndo() || !!wayBack), r = on && !fm && open && (E.canRedo() || !!wayOn), c = on && far;
  if ($("undoBtn").hidden === u) $("undoBtn").hidden = !u;
  if ($("redoBtn").hidden === r) $("redoBtn").hidden = !r;
  if ($("recenterBtn").hidden === c) $("recenterBtn").hidden = !c;
  const t = on && fm && !!there; if ($("thereBtn").hidden === t) $("thereBtn").hidden = !t;
  const w = on && !hidden && !fm && !c && One.viewing(), wb = $("wholeBtn");
  if (w) { const k = One.wholeName() || "a:"; wb.textContent = "See in " + (k.startsWith("b:") ? baniById(k.slice(2)).en : "Sri Guru Granth Sahib Ji"); } if (wb.hidden === w) wb.hidden = !w;
}
$("wholeBtn").onclick = () => One.seeWhole();
/* Follow me: a finger that scrolls takes the page, and it stays taken (Karam, 28 December): this is the way back to the light */
let taken = false; bus.on("fm:hand", v => { taken = v; paintWay(); });
$("recenterBtn").onclick = () => { if (fmOn() && taken && fmBack()) return; takeReading(); E.recenter(); };
/* Follow me hears him clearly somewhere else in what he reads, further than his pace explains (R 13.3, "What a move costs"): the light stays, and
   this chip goes there. It goes by itself: he reads on here, or nothing more is heard there. Swiped away, that part isn't offered again */
let there = null; const noThere = [];
async function offerThere(o) {
  if (o && noThere.some(x => x.key === o.key && Math.abs(x.li - o.li) < 2 * NEAR)) o = null; const fresh = o && !there; there = o; if (!o) { paintWay(); return; }
  const it = await getItem(o.key).catch(() => null), l = it && it.lines[o.li], at = getHead(); if (there !== o || !l) return;
  const b = $("thereBtn"), w = cleanText(l.text).replace(/[;,.॥।੦-੯]+/g, " ").trim().split(/\s+/).slice(0, 3).join(" "); b.lastElementChild.textContent = w + "…"; b.classList.toggle("on", !at || headKey(at) !== o.key || at.idx < o.li);
  if (fresh) flog("offer.shown", { at: o.key + ":" + o.li }); paintWay();
}
$("thereBtn").onclick = () => { const o = there; there = null; paintWay(); if (o) { o.take(); E.fmHead(o.key, o.li); } };      // his own press: the place goes along at once
/* a far move of the light, by that press or because he read on there: the pankti left is on Undo, as after any far jump */
{ let was = null; bus.on("fm:at", at => { const p = was; was = at; if (p && at && p.key === at.key && Math.abs(p.idx - at.idx) > NEAR) E.noteJumpFrom({ key: p.key, idx: p.idx }); }); }
/* one press, one move: the engine's own Undo and Redo, one after the other when
   pressed fast, and a step that would land where the reader already stands is
   passed over, so a press is never spent on the same line */
let stepping = Promise.resolve();
export function step(back) {
  stepping = stepping.then(() => {
    const h = E.app.hist[activeCtx()], L = h && (back ? h.undo : h.redo), at = E.headRef(); if (!L) return;
    while (at && L.length && L[L.length - 1].key === at.key && L[L.length - 1].idx === at.idx) L.pop();
    if (L.length) return back ? E.undo() : E.redo(); bus.emit("hist");
  }).catch(() => {});
  return stepping;
}
$("undoBtn").onclick = async () => {
  const b = wayBack; wayBack = null; if (!b) return step(true);
  if (b.go) { await b.go(); wayOn = b.on; setOffer(true); return; }
  clearTimeout(markT); if (b.unmark) { b.unmark(); dropReviewNote(); }
  if (b.pushed) await step(true); else setOffer(false);
  if (player.key === b.key && !player.paused) E.seekTo(b.t, { jump: false });
};
$("redoBtn").onclick = async () => { const f = wayOn; wayOn = null; if (!f) return step(false); await f(); setOffer(true); };
{ let x0 = null, dx = 0; const w = $("way");
  const end = () => { if (x0 == null) return; x0 = null; w.style.translate = ""; w.classList.remove("held"); if (Math.abs(dx) > 44) { if (there) { noThere.push(there); there = null; } called = jumped = false; wayBack = wayOn = null; setOffer(false); if (!hidden) setBars(false); } };
  w.addEventListener("pointerdown", e => { x0 = e.clientX; dx = 0; });
  addEventListener("pointermove", e => { if (x0 == null) return; dx = e.clientX - x0; if (Math.abs(dx) > 6) { w.classList.add("held"); w.style.translate = dx + "px"; } }, { passive: true });
  ["pointerup", "pointercancel"].forEach(ev => addEventListener(ev, end));
  w.addEventListener("click", e => { if (Math.abs(dx) > 10) { e.stopPropagation(); e.preventDefault(); } }, true); }

/* ---------- the voice moves the ink ----------
   While the page follows the audio, the panktis around the one being sung step back (CSS, body.sung), or those
   before it (.sung-read); a hand on the page brings them all forward. Until it is chosen: what has been sung */
export const sungDim = () => own.sungDim || (own.focus && settings.hlMode !== "off" ? "read" : "none");
export function paintFocus() {
  const D = E.following() && sungDim(); putHere();
  /* and Follow me: what is lit and what steps back, as chosen in Settings */
  for (const [c, v] of [["sung", D === "rest"], ["sung-read", D === "read"], ["fl-line", own.fmLight === "line"], ["fl-none", own.fmLight === "none"], ["fd-rest", own.fmDim === "rest"], ["fd-none", own.fmDim === "none"]]) if (body.classList.contains(c) !== v) body.classList.toggle(c, v);
}
/* .fm-here: the pankti the voice is at while the page follows it, the one before still until the first word of it is sung; in Follow me the one a word was last heard in: the panktis before it have been read
   (R 13.5). The light can be on in the next one by then */
let putHere = () => {};
const sungTo = (it, t, D) => { const i = lineAt(it, t), l = it.lines[i], w = l && l.words[0]; return D === "read" && i > 0 && w && t < Math.min(w.end, l.start + 1.5) && lineEl(player.key, i - 1) ? i - 1 : i; };
{ let at = null, el = null; const put = putHere = () => { const D = sungDim(), it = E.following() && (D === "read" || D === "rest" && settings.hlMode === "off") && peekItem(player.key), e = it ? lineEl(player.key, sungTo(it, player.currentTime, D)) : at && lineEl(at.key, at.idx) || null; if (e === el && (!e || e.classList.contains("fm-here"))) return; el && el.classList.remove("fm-here"); el = e; e && e.classList.add("fm-here"); };
  bus.on("fm:at", a => { at = a; put(); }); bus.on("fm", f => { if (!f || !f.on) { at = null; put(); } }); ["stream:changed", "stream:mounted"].forEach(ev => bus.on(ev, put)); }

/* ---------- the reader's hand ---------- */
let lastGesture = -Infinity, touchY = null, pinch = 0;
let handHeld = 0;
/* a page on its way to a pankti is not being read yet: a wheel still turning, or a
   finger still down, neither stops it there nor moves the place (arrive.js) */
export function holdHand() { const t = handHeld = performance.now() + 6000; return () => { if (handHeld === t) handHeld = 0; }; }
function gesture() {
  if (performance.now() < handHeld) return; lastGesture = performance.now(); Rounds.free(); E.userGesture(); if (E.handReading()) putOut();
  if (switching()) { const hd = getHead(); if (hd && lineEl(headKey(hd), hd.idx)) arrived(); else E.app.landingUntil = Infinity; }   // still the old page: it saves nothing
}
const away = e => e.target.closest && e.target.closest("#screens, #sheet, #scrim, .fav-grip, #island, #fdList, #way, #count");
const gap = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
addEventListener("touchstart", e => { touchY = e.touches[0] ? e.touches[0].clientY : null; pinch = e.touches.length === 2 && !away(e) ? gap(e) : 0; E.setHandDown(true); }, { passive: true });
["touchend", "touchcancel"].forEach(ev => addEventListener(ev, e => { if (e.touches.length < 2) pinch = 0; if (!e.touches.length) E.setHandDown(false); }, { passive: true }));
addEventListener("touchmove", e => {
  if (away(e)) return;
  if (Sw && Sw.moving()) return;                                  // a row under the finger, not the page
  if (pinch && e.touches.length === 2) {                          // two fingers: the text itself grows or shrinks
    if (activeCtx() === "fav:" + REVIEW) return;                  // Review is a list: its size is its own (DESIGN 5k)
    const r = gap(e) / pinch; if (r > 1.16 || r < 0.86) { stepFont(r > 1 ? 1 : -1, true); pinch = gap(e); }
    return;
  }
  const y = e.touches[0] ? e.touches[0].clientY : null;
  if (touchY != null && y != null && Math.abs(y - touchY) > 6) gesture();
}, { passive: true });
addEventListener("wheel", e => { if (!away(e)) gesture(); }, { passive: true });
let lastY = scrollY, raf = 0, idle = 0, ranAt = -Infinity;
addEventListener("scroll", () => { ranAt = performance.now(); if (!raf) raf = requestAnimationFrame(() => {
  raf = 0;
  const dy = scrollY - lastY; lastY = scrollY;
  if (Math.abs(dy) > 2 && !covered() && performance.now() - lastGesture < 450) { if (!hidden) setBars(false); }
  trackView(); if (dy) { E.handMoved(); if (E.handReading()) E.scheduleViewSave(); } E.evaluate();      // one flick after another: the place is taken where the page comes to rest, not on the way there
  clearTimeout(idle); idle = setTimeout(() => { if (!covered()) { handOn(atEye(), true); Rounds.rest(); } if (!E.following()) E.scheduleViewSave(); }, 250);
}); }, { passive: true });

/* ---------- taps (§7.2, §12.9, §13.11): the reader's, but for one case ----------
   While the audio plays and the page follows it, each does its work one tap
   sooner (Karam, 26 Dec): one tap on a word plays from it at once, two play it
   slower and put it in Review. The second tap is on the same word, so it leaves
   no second place behind. A verse marker nobody sings, a tap beside the words,
   and every tap while paused, by hand or in Follow me are as in the reader. */
let braked = false;                                                 // the finger came down on a page still running from a flick: it stops the page, and is no tap on a word
addEventListener("pointerdown", () => { braked = !E.following() && performance.now() - ranAt < 90; }, { capture: true, passive: true });
const live = () => !player.paused && settings.autoScroll && !fmOn();
function playHere(key, idx, wi) {
  const h = E.headRef(), at = { key: player.key, t: player.currentTime, pushed: !(h && h.key === key && h.idx === idx) };
  ownJump = true; E.playFrom(key, idx, wi); ownJump = false;
  wayBack = at; setOffer(true, OFFER_TAP); fullForReading(); setBars(false);
  return at;
}
/* a word the audio has already sung: going back to it means it is worth another look, so it goes into Review too */
function passed(key, idx, wi) {
  if (key !== player.key) { const L = stream.sections.map(s => s.key), a = L.indexOf(key), b = L.indexOf(player.key); return a >= 0 && b >= 0 && a < b; }
  const it = peekItem(key), l = it && it.lines[idx], w = l && l.words[wi]; return !!w && w.end <= player.currentTime;
}
let tap = { key: null, idx: -1, wi: 0, x: 0, y: 0, n: 0, t: 0 }, byHand = true, markT = 0;
const inRun = () => tap.n > 0 && performance.now() - tap.t < TAP_GAP;
const inStream = e => { const t = e.target, el = t && (t.nodeType === 1 ? t : t.parentElement); return !!(el && el.closest("#stream")); };
document.addEventListener("selectstart", e => { if (inRun() && inStream(e)) e.preventDefault(); });
document.addEventListener("mousedown", e => { if (e.detail > 1 && inStream(e)) e.preventDefault(); });
document.addEventListener("dblclick", e => { if (inStream(e)) e.preventDefault(); });
let liteEl = null, liteT = 0;
function lite(el) { liteEl && liteEl.classList.remove("lite"); liteEl = el; if (!el) return; el.classList.add("lite"); clearTimeout(liteT); liteT = setTimeout(() => el.classList.remove("lite"), 900); }
document.addEventListener("click", e => {
  /* asked of the way the press came, not of where its target is now: a button that draws itself again as it is
     pressed (the theme) has thrown the pressed icon away by then, and that was taken for a tap on the page */
  if (body.dataset.screen !== "read" || e.composedPath().some(n => n.matches && n.matches(UI_SEL))) return;
  const bl = e.target.closest("#stream .bani-link"); if (bl) { E.openBani(bl.dataset.b); return; }
  if (fmTakes) seen();
  if (E.handReading()) lightPlace();                              // whatever else this tap does: say a word, bring the controls or put them away
  const lineE = e.target.closest("#stream p.line"), hit = lineE && (e.target.closest(".w,.p") || beside(lineE, e, live() || fmOn() ? 9 : 22));
  if (!hit) { tap.n = 0; E.clearMark(); empty(e); return; }
  Rounds.touch(lineE); const key = lineE.closest("section.item").dataset.k, idx = +lineE.dataset.i, wEl = hit.closest(".w"), wi = wEl ? +wEl.dataset.w : 0;
  if (braked && live()) { tap.n = 0; return; }
  tap = nextTap(tap, { key, idx, wi, mk: !!hit.closest(".p.mk"), x: e.clientX, y: e.clientY }, performance.now());
  E.clearMark();
  if (tap.n >= 2) { try { getSelection().removeAllRanges(); } catch {} }
  clearTimeout(markT);
  if (fmOn() || E.handReading()) {
    if (tap.n === 1 && wEl && wEl.dataset.w != null) {            // one word, alone, and into Review once no second tap comes
      byHand = player.paused || !settings.autoScroll; lite(wEl); if (!player.paused) player.pause();
      sayWord(key, idx, wi, wEl, { free: true });
      markT = setTimeout(() => toReview(key, idx, wi), TAP_GAP);
      return;
    }
    stopWord();
  }
  if (tap.n === 1) tap.live = live() && !tap.mk && !!wEl && wEl.dataset.w != null;
  if (tap.live) {
    if (tap.n === 1) {
      const was = passed(key, idx, wi), at = playHere(key, idx, wi); lite(wEl);
      if (was) markT = setTimeout(async () => { const r = await toReview(key, idx, wi); if (r && !r.dup) at.unmark = () => r.word != null ? markWord(REVIEW, r.e.id, r.word, false) : removeFav(REVIEW, r.e.id); }, TAP_GAP);
    }
    else if (tap.n === 2) { lite(null); E.playFrom(tap.key, tap.idx, tap.wi, { preview: true }); toReview(tap.key, tap.idx, tap.wi); }
    return;
  }
  const w = tap.mk ? undefined : tap.wi;
  if (tap.n === 1) { byHand = player.paused || !settings.autoScroll; lite(tap.mk ? null : wEl); toggle(); }
  else if (tap.n === 2) { lite(null); E.playFrom(tap.key, tap.idx, tap.wi); fullForReading(); setBars(!settings.autoScroll); if (byHand) toReview(tap.key, tap.idx, w); }
  else if (tap.n === 3) { E.playFrom(tap.key, tap.idx, tap.wi, { preview: true }); if (!byHand) toReview(tap.key, tap.idx, w); }
});
function toggle() { if (!covered()) setBars(hidden); }
/* a finger that lands between two words, or just off the end of one, means that word */
function beside(p, e, reach = 22) {
  const lh = parseFloat(getComputedStyle(p).lineHeight) || 40; let best = null, d = reach;
  p.querySelectorAll(".w,.p").forEach(w => { for (const r of w.getClientRects()) { if (Math.abs(e.clientY - (r.top + r.bottom) / 2) > lh / 2) continue; const x = Math.max(r.left - e.clientX, e.clientX - r.right, 0); if (x < d) { d = x; best = w; } } });
  return best;
}
/* empty space: once, the controls; twice, full screen, and twice again out of it */
let gapTap = { t: -Infinity, x: 0, y: 0 };
function empty(e) {
  const t = performance.now(), two = t - gapTap.t < TAP_GAP && Math.hypot(e.clientX - gapTap.x, e.clientY - gapTap.y) <= TAP_SLOP;
  gapTap = { t: two ? -Infinity : t, x: e.clientX, y: e.clientY };
  if (two && canFull) { const on = !isFull(); toggleFull(); setBars(!on); } else toggle();
}
const peek = eid => import("rg/sheets.js").then(m => m.openPeek(REVIEW, eid));
async function toReview(key, idx, wi) {
  const r = await E.addReview(key, idx, wi).catch(() => null); if (!r) return null;
  const el = lineEl(key, idx); if (el) { el.classList.remove("marked"); void el.offsetWidth; el.classList.add("marked"); setTimeout(() => el.classList.remove("marked"), 1200); }
  const open = ["Open", () => peek(r.e.id)];
  if (r.word != null) showFloat("Marked in Review", [open, ["Undo", () => markWord(REVIEW, r.e.id, r.word, false)]], 5000, "review");
  else if (r.dup) showFloat("Already in Review", [open, ["Remove", () => { const u = removeFav(REVIEW, r.e.id); if (u) showFloat("Removed from Review", [["Undo", () => restoreFav(REVIEW, u)]], 6000); }]], 5000, "review");
  else showFloat("Added to Review", [open, ["Undo", () => removeFav(REVIEW, r.e.id)]], 5000, "review");
  return r;
}
const dropReviewNote = () => { const n = notes.find(x => x.key === "review"); if (n) closeNote(n); };

/* ---------- the dock ---------- */
export function playToggle() { if (player.paused) fullForReading(); E.togglePlay(); }
$("playBtn").onclick = playToggle;
const skip = async d => {
  await keep(); if (One.viewing()) return One.step(d); takeReading(); const r = Rounds.step(d); if (!r) return E.skipSection(d);
  const from = { pos: Rounds.pos(), idx: getHead().idx }; await goRound(r); flung({ go: () => goRound(from), on: () => goRound(r) });
};
/* the round before or after, from its beginning (the place sheet) */
export function toRound(d) { const r = Rounds.near(d), from = { pos: Rounds.pos(), idx: getHead().idx }, here = r && { pos: r.pos, idx: 0 }; if (r) goRound(here).then(() => flung({ go: () => goRound(from), on: () => goRound(here) })); }
$("prevSecBtn").onclick = () => skip(-1);
$("nextSecBtn").onclick = () => skip(1);
function paintPlay() {
  const p = player.paused, h = p ? "#i-play" : "#i-pause";
  $("playUse").setAttribute("href", h); $("miniUse").setAttribute("href", h); $("playBtn").setAttribute("aria-label", p ? "Listen" : "Pause");
  body.classList.toggle("playing", !p);
}
const seek = $("seek"); let seeking = false;
const dur = () => { const k = player.key || (getHead() && headKey(getHead())), it = k && peekItem(k); return player.duration || (it && it.duration) || 0; };
function paintSeek(t) {
  if (seeking) return;
  const d = dur(), p = d ? clamp(t / d, 0, 1) : 0;
  seek.value = Math.round(p * 1000); seek.style.setProperty("--p", (p * 100).toFixed(2) + "%");
  $("tCur").textContent = fmtTime(t); $("tDur").textContent = fmtTime(d);
}
seek.addEventListener("input", () => { seeking = true; $("tCur").textContent = fmtTime(seek.value / 1000 * dur()); seek.style.setProperty("--p", seek.value / 10 + "%"); });
seek.addEventListener("change", () => { const d = dur(); seeking = false; if (d) E.seekTo(seek.value / 1000 * d); });
const paintSpeed = () => { $("speedBtn").textContent = $("speedMini").textContent = settings.speed + "×"; $("speedMini").setAttribute("aria-label", "Speed " + settings.speed + "×. Change it"); };
/* the pill's speed goes straight to the next one and round again, as in the reader; the full bar's opens the panel */
$("speedMini").onclick = () => { setSetting("speed", nextSpeed()); setBars(true); };
/* a folder needs no saving: its loop takes the bookmark's place (§12.6) */
export const folderOfCtx = () => activeCtx().startsWith("fav:") ? activeCtx().slice(4) : null;
function paintLoop() { const id = folderOfCtx(); $("loopBtn").hidden = !id; $("saveBtn").hidden = !!id; if (id) $("loopBtn").setAttribute("aria-pressed", folderLoops(id) ? "true" : "false"); }
$("loopBtn").onclick = () => { const id = folderOfCtx(); if (!id) return; const on = !folderLoops(id); setFolderLoop(id, on); toast(on ? "Loop on: the folder repeats" : "Loop off: stops at the end"); };
["ctx", "favs", "favs:loop"].forEach(ev => bus.on(ev, paintLoop));
$("followBtn").classList.toggle("none", !fmAvailable);
/* Follow me hears another place clearly: offered on the place card, never gone to by itself. One put away is not offered again until it is started anew (R 13.4) */
{ let card = null; const no = new Set();
  bus.on("fm", f => { if (!f.on) { no.clear(); noThere.length = 0; offerThere(null); } });
  bus.on("fm:offer", o => {
    if (o && o.here) { offerThere(o); return; } if (there) offerThere(null);
    if (!o) { if (card) { if (!card.took && !notes.includes(card.n)) no.add(card.key); card = null; hideFloat("fm-offer"); } return; }
    const say = async c => { const it = await getItem(o.key).catch(() => null), l = it && it.lines[o.li], e = c.n.el.querySelector(".pl-line"); if (l && e) e.textContent = cleanText(l.text); };
    if (card && card.key === o.key) { card.take = o.take; if (notes.includes(card.n)) say(card); return; } if (no.has(o.key)) return;
    const c = card = { key: o.key, take: o.take }; c.n = showFloat([["pl-top", "You seem to be here"], ["pl-sec", placeName(o.key)], ["pl-line", ""]], [["Go there", () => { c.took = true; c.take(); }]], 0, "fm-offer"); say(c);
  }); }
bus.on("fm", f => { const was = body.classList.contains("fm-dock"); body.classList.toggle("fm-dock", !!f.on); if (f.on && !was) { setBars(true); flog("app", { readgurbani: window.RG.version }); }      // told at each change of state too: put away, the bars stay away
  paintThemeColor(); paintWay(); paintFocus(); });

bus.on("audio:play", () => { paintPlay(); if (!hidden) setBars(true); paintMedia(); paintFocus(); });
bus.on("audio:pause", () => { paintPlay(); paintMedia(); if (body.dataset.screen === "read") setBars(true); paintFocus(); });
bus.on("audio:stopped", () => { paintPlay(); setBars(true); });
bus.on("audio:progress", t => { paintSeek(t); mediaPosition(); putHere(); });
bus.on("audio:loading", on => body.classList.toggle("audio-loading", !!on));
bus.on("audio:blocked", n => { paintPlay(); if (n === "NotAllowedError") toast("Tap play to start the audio."); else if (n === "NotSupportedError") toast("The audio couldn't load. Check your connection, then tap play."); });

/* ---------- shabads stand apart ----------
   In Lines a title looks like any line. Here a title is set as one, with air
   before it; done as each Ang arrives, the line being read held still (§3.2). */
let laying = false, Sw = null; const backNow = new Set();
/* a folder's rows (DESIGN 5k): the reader's own buttons, moved behind a swipe and three dots */
function dressFolder(el, it) {
  if (!Sw) import("rg/swipe.js").then(m => { Sw = m; }, () => {});
  el.querySelectorAll(".fav-card").forEach(c => {
    const t = c.querySelector(".fav-tools"), a = document.createElement("div"); a.className = "sw-acts";
    [["dl", "download", "Download"], ["del", "trash", "Remove"]].forEach(([k, i, w]) => { const b = t.querySelector(".fav-" + k); b.removeAttribute("aria-label"); b.innerHTML = ico(i) + `<span>${w}</span>`; a.appendChild(b); });
    t.insertAdjacentHTML("beforeend", `<button class="sw-dots" aria-label="Download or remove" aria-expanded="false">${ico("dots")}</button>`); c.querySelector(".fav-meta").after(a);
    c.classList.add("sw"); if (backNow.has(c.dataset.e)) c.classList.add("back");
  });
  if (!isReview(it.id)) return;
  const n = it.lines.length, en = el.querySelector(".en-title"), no = el.querySelector(".fav-empty"); if (en) en.textContent = n ? n + (n === 1 ? " pankti" : " panktis") : ""; if (no) no.textContent = "Tap a word while reading and its pankti lands here.";
}
function setTitles(sec) {
  const it = sec.item; if (sec.dressed === sec.el.firstChild) return;
  sec.dressed = sec.el.firstChild;
  sec.el.querySelectorAll(".p,.w").forEach(w => { const t = w.textContent.trim(); if (t.length <= 12 && /[॥।\]\[]/.test(t) && /^[॥।\]\[0-9੦-੯]+$/.test(t)) { w.classList.add("dn"); if (t.length <= 5) w.classList.add("whole"); } });   // ] and [ are the dandis of the hand-written fonts
  if (it.kind === "fav") { dressFolder(sec.el, it); return; }
  /* each line by its own number, not by where it stands: on the page of one Shabad the Ang's other lines are gone, and
     counted from there the Ang's first titles fell on the Shabad's first panktis (Karam, 27 December: ਜਪ ਤਪ ਕਾ ਬੰਧੁ) */
  sec.el.querySelectorAll("p.line").forEach((el, n) => { const i = +el.dataset.i, l = it.lines[i], is = !!(l && l.hdr && !l.mool); el.classList.toggle("title", is); el.classList.toggle("opens", is && n > 0 && !it.lines[i - 1].hdr); });
}
const dress = () => { const todo = stream.sections.filter(s => s.dressed !== s.el.firstChild); if (!todo.length) return; const go = () => todo.forEach(setTitles); if (laying || stream.sections.length === todo.length) go(); else keepAnchor(go); };
["stream:mounted", "stream:changed"].forEach(ev => bus.on(ev, dress));
function relayout(line) { laying = true; try { streamRelayout(line); dress(); if (Rounds.on()) keepAnchor(Rounds.again_, line || lineAtY(vh() * 0.35)); } finally { laying = false; } }

/* ---------- text size, font, appearance ---------- */
export function applyFont() { root.style.setProperty("--reader-fs", FONT_SIZES[settings.fontIdx] + "px"); }
const num = n => parseFloat(getComputedStyle(root).getPropertyValue(n)) || 1;
const shown = i => Math.min(FONT_SIZES[i] * num("--gs"), (innerWidth - 64) / 6 / num("--gw"));   // §3.4 the longest word always fits
export function stepFont(d, quiet) {
  const cur = shown(settings.fontIdx); let i = settings.fontIdx;
  do i += d; while (i >= 0 && i < FONT_SIZES.length && Math.abs(shown(i) - cur) < 0.5);
  if (i < 0 || i >= FONT_SIZES.length) { if (d > 0 && !quiet) toast(innerWidth < innerHeight ? "The largest that fits. Turn the phone for bigger." : "The largest size."); return; }
  const ref = settleRef(); setSetting("fontIdx", i); applyFont(); relayout(ref.line); settle(ref);
}
/* the fonts to choose from (Karam, r1.37). The reader's "noto" is Noto Sans here, Learn Shudh Gurbani's letter; the reader
   keeps Anek for its Advanced mode and has no Legacy, so these two are this app's own choice (own.anek, own.akhar), with "noto"
   underneath. The theme Legacy begins in its own letter and keeps what is picked in it apart (own.inLegacy) */
export const FONTS = [["noto", "Noto Sans"], ["anek", "Anek"], ["legacy", "Legacy"], ...GUR_FONTS.filter(([id]) => ["santlipi", "mukta", "riyasti", "utara"].includes(id))];
const FACE = { noto: "Noto Sans Gurmukhi", anek: "Anek Gurmukhi", santlipi: "Sant Lipi", mukta: "Mukta Mahee", riyasti: "Riyasti Hastlikhat", utara: "Utara", legacy: "AnmolUniBani" };
/* the letter of the page */
export const fontNow = () => theme() === "legacy" ? FACE[own.inLegacy] ? own.inLegacy : "legacy" : settings.gurFont !== "noto" && FACE[settings.gurFont] ? settings.gurFont : own.akhar ? "legacy" : own.anek ? "anek" : "noto";
const face = () => `"${FACE[fontNow()]}"`; let worn = "noto", wanted = worn;      // the letter on the page now, and the one on its way
export function pickFont(id) {
  if (theme() === "legacy") { setOwn("inLegacy", id); return switchFont(); }
  const to = id === "anek" || id === "legacy" ? "noto" : id, same = settings.gurFont === to; setOwn("anek", id === "anek"); setOwn("akhar", id === "legacy"); setSetting("gurFont", to); if (same) switchFont();
}
/* the Legacy letter's rows: as in the old app, or as far apart as the other letters' (Karam, 28 December: "I want that as a setting, because I want to be able to see the difference") */
root.classList.toggle("even", own.rows === "even");
export function setRows(v) { const ref = settleRef(); setOwn("rows", v); root.classList.toggle("even", v === "even"); relayout(ref.line); settle(ref); }
let ik = null, fontSeq = 0;
function fitIk() {                                                 // §1.5 ੴ fitted to each font's own drawing
  const fam = getComputedStyle(root).getPropertyValue("--gur-font").trim(), gs = num("--gs"), ascii = GUR_ASCII.has(fontNow());
  ik = ik || document.createElement("canvas").getContext("2d"); ik.font = "600 100px " + fam;
  const all = ik.measureText(ascii ? "<>" : "ੴ"), b = ik.measureText(ascii ? "<" : "ੴ"), ref = ik.measureText(ascii ? "k" : "ਕ");
  const A = all.actualBoundingBoxAscent, B = b.actualBoundingBoxAscent, fA = all.fontBoundingBoxAscent, fD = all.fontBoundingBoxDescent, la = ref.actualBoundingBoxAscent;
  if (!(A > 0 && B > 0 && la > 0 && fA > 0)) return;
  const s = Math.min(1.6, Math.max(1, 1.48 * la / B)), over = s * A - ((2.05 / gs * 100 - (fA + fD)) / 2 + fA);
  root.style.setProperty("--ik-s", s.toFixed(3)); root.style.setProperty("--ik-pad", (over > 0 ? (over + 25) / 100 : 0).toFixed(3) + "em");
}
async function switchFont() {
  const seq = ++fontSeq, f = face(); wanted = fontNow();
  { try { await document.fonts.load("500 24px " + f, GUR_ASCII.has(wanted) ? "a" : "ੳ"); } catch {} }
  if (seq !== fontSeq) return;
  const ref = settleRef(); worn = wanted; textMode.ascii = GUR_ASCII.has(worn); applyAppearance(); fitIk(); relayout(ref.line); settle(ref);
}
/* ---------- the theme: one for the whole app (DESIGN 2) ----------
   Gursevak, Legacy, Sepia, each light and dark, and Night in three levels. The reader next door knows day, night and neither:
   Dark and Sepia (1 light, 2 dark) are kept beside them, and Legacy beside Light or Dark. */
export const THEMES = [["gursevak", "Gursevak"], ["legacy", "Legacy"], ["sepia", "Sepia"], ["night", "Night"]], SHADES = ["Light", "Dark"], LEVELS = ["Dim", "Medium", "Bright"];
export const theme = () => settings.appearance === "night" ? "night" : settings.appearance !== "day" && !own.dark && own.sepia ? "sepia" : own.legacy ? "legacy" : "gursevak";
export const shade = () => { const t = theme(); return t === "night" ? settings.nightLift : t === "sepia" ? own.sepia - 1 : settings.appearance !== "day" && own.dark ? 1 : 0; };
export function setTheme(t, n = 0) {
  const base = t === "gursevak" || t === "legacy"; setOwn("legacy", t === "legacy"); setOwn("dark", base && n === 1); setOwn("sepia", t === "sepia" ? n + 1 : 0);
  if (t === "night") setSetting("nightLift", n); setSetting("appearance", t === "night" ? "night" : base && !n ? "day" : "auto"); applyAppearance(); if (fontNow() !== wanted) switchFont(); paintMedia();
}
const stepsOf = t => t === "night" ? LEVELS : SHADES, themeName = () => THEMES.find(([t]) => t === theme())[1];
export const themeIcon = () => ({ gursevak: shade() ? "moon" : "sun", legacy: "pothi", sepia: "flame", night: "night" })[theme()];

/* one button, wherever it stands, and nothing else comes up (Karam, r1.7): each press is the next look, a theme's light, its
   dark, then the next theme, and round again. The sign says which theme is on, the dots under it which step. */
const NEXT = THEMES.flatMap(([t]) => stepsOf(t).map((_, n) => [t, n]));
const dots = (names, at) => `<span class="lv-dots" aria-hidden="true">${names.map((_, i) => `<i class="${i === at ? "on" : ""}"></i>`).join("")}</span>`;
export function nextTheme() {
  const t = theme(), n = shade(); setTheme(...NEXT[(NEXT.findIndex(([x, y]) => x === t && y === n) + 1) % NEXT.length]);
  if (body.dataset.screen === "read" && !hidden) setBars(true, { full: full_() });
}
const paintThemes = () => document.querySelectorAll(".theme-btn").forEach(paintThemeBtn);
export function paintThemeBtn(b) { const s = stepsOf(theme()); b.innerHTML = ico(themeIcon()) + dots(s, shade()); b.setAttribute("aria-label", "Theme: " + themeName() + ", " + s[shade()].toLowerCase() + ". Next one"); }
$("themeBtn").onclick = nextTheme;
export function applyAppearance() {
  const now = theme(), n = shade(), night = now === "night", sepia = now === "sepia";
  root.classList.toggle("dark", !night && !sepia && n === 1); root.classList.toggle("legacy", now === "legacy"); root.classList.toggle("night", night);
  root.classList.toggle("sepia", sepia); root.classList.toggle("sepia-2", sepia && n === 1);
  root.classList.toggle("night-2", night && n === 1); root.classList.toggle("night-3", night && n === 2);
  root.classList.toggle("no-vis", !settings.vishraam);
  Object.keys(FACE).forEach(id => root.classList.toggle("gf-" + id, id !== "noto" && worn === id));
  body.classList.toggle("falloff-full", settings.falloff === "full"); body.classList.toggle("falloff-partial", settings.falloff === "partial");
  paintThemeColor(); placeVeils(); paintThemes(); bus.emit("theme");
}
/* the phone's own bar takes the colour of what is under it: the title bar's only while that is there. It isn't while the
   voice plays and only the pill is up, and it is while the small search stands in its place */
const topUp = () => body.classList.contains("finding") || !hidden && (player.paused || full_() || body.classList.contains("fm-dock"));
export const strip = () => body.dataset.screen === "home" ? "--hero" : body.dataset.screen === "read" ? (topUp() ? "--bar" : "--paper") : "--ground";
export function paintThemeColor() {
  const m = document.querySelector('meta[name="theme-color"]'), v = strip();
  if (m) m.content = getComputedStyle(root).getPropertyValue(v).trim() || "#ffffff";
}
function placeVeils() { const z = zone(); $("veilTop").style.height = Math.max(0, z.top - 4) + "px"; $("veilBot").style.height = Math.max(0, vh() - z.bottom - 4) + "px"; }
bus.on("zone", () => requestAnimationFrame(placeVeils));

export const sizeClass = () => innerWidth >= 761 && innerHeight >= 500 ? "wide" : "narrow";
export const currentLayout = () => sizeClass() === "wide" ? settings.layoutWide : settings.layoutNarrow;
export function setLayoutChoice(l) { const ref = settleRef(); setSetting(sizeClass() === "wide" ? "layoutWide" : "layoutNarrow", l); setLayout(currentLayout()); relayout(ref.line); settle(ref); }
bus.on("setting", n => {
  if (n === "speed") { player.setRate(settings.speed); paintSpeed(); }
  if (n === "autoScroll") { if (settings.autoScroll) { E.app.manualHold = false; trackerReset(); } E.evaluate(); }
  if (["appearance", "nightLift", "falloff", "vishraam"].includes(n)) applyAppearance();
  if (n === "gurFont") switchFont();
  if (n === "paraHead" && stream.layout === "para") { const r = settleRef(); relayout(r.line); settle(r); }
  if (n === "hlMode" || n === "autoScroll") paintFocus();
});

/* ---------- the line you see stays where it is (§9.5) ---------- */
function settleRef() {
  const h = getHead();
  if (E.following() && h && lineEl(headKey(h), h.idx)) return { line: { key: headKey(h), idx: h.idx }, head: true, off: 0 };
  const z = zone(), at = lineAtY(z.top + 2), el = at && lineEl(at.key, at.idx);
  return { line: at, head: false, off: el ? lineTop(el) - z.top : 0 };
}
let still = null, stillT = 0, doneT = 0, resizing = false;
function settle(ref) {
  const t0 = performance.now();
  const place = () => {
    if (!ref || !ref.line || lastGesture > t0) return;
    if (ref.head && E.following()) placeLine(ref.line.key, ref.line.idx);
    else { const el = lineEl(ref.line.key, ref.line.idx); if (el) scrollToY(scrollY + lineTop(el) - zone().top - ref.off); }
    E.evaluate();
  };
  place(); setTimeout(place, 300); setTimeout(place, 900);
  clearTimeout(doneT); doneT = setTimeout(() => { resizing = false; still = settleRef(); }, 1100);
}
addEventListener("scroll", () => { clearTimeout(stillT); stillT = setTimeout(() => { if (!resizing) still = settleRef(); }, 180); }, { passive: true });
let rT = 0, rRef = null, lastW = innerWidth, liteR = 0;
addEventListener("resize", () => {
  if (!rRef && Math.abs(innerWidth - lastW) <= 2 && currentLayout() === stream.layout) { clearTimeout(liteR); liteR = setTimeout(placeVeils, 200); return; }
  if (!rRef) { rRef = E.following() || !still || !still.line ? settleRef() : still; resizing = true; clearTimeout(stillT); stopGlide(); E.cancelLanding(); }
  clearTimeout(rT);
  rT = setTimeout(() => {
    const ref = rRef, wide = Math.abs(innerWidth - lastW) > 2; rRef = null; lastW = innerWidth;
    if (currentLayout() !== stream.layout) { setLayout(currentLayout()); relayout(ref && ref.line); } else if (wide) relayout(ref && ref.line);
    trackerReset(); settle(ref); placeVeils();
  }, 400);
});

/* ---------- a folder's cards: remove, fold, order, download, drag (§12) ---------- */
const folderAt = el => { const s = el.closest("section.item"); return s && s.dataset.k.startsWith("f:") ? s.dataset.k.slice(2) : null; };
document.addEventListener("click", e => {
  const at = s => e.target.closest && e.target.closest(s); let t;
  if ((t = at(".fav-del"))) {
    const c = t.closest(".fav-card"), id = folderAt(t); if (!c || !id || c.classList.contains("gone")) return;
    const eid = c.dataset.e, near = (x, to) => { do x = x[to]; while (x && x.matches(".gone")); return x; }, hd = near(c, "previousElementSibling"), nx = near(c, "nextElementSibling");
    const go = () => { const u = removeFav(id, eid); if (u) takenOut(id, u); }; if (Sw) Sw.leave(c, go, hd && hd.matches(".rv-group") && !(nx && nx.matches(".fav-card")) ? [hd] : []); else go();      // the last of its day takes the day's name along
  } else if ((t = at(".fav-fold, .fav-fold-all, .fav-pv"))) {
    const on = t.classList.contains("fav-pv") ? false : !settings.favCompact;
    if (on !== settings.favCompact) { setSetting("favCompact", on); setFavCompact(on, t.closest(".fav-card")); }
  } else if ((t = at(".rv-sort [data-sort]"))) setSetting("reviewSort", t.dataset.sort);
  else if ((t = at(".rv-jump [data-g]"))) {
    const h = [...document.querySelectorAll("#stream .rv-group")].find(x => x.dataset.g === t.dataset.g);
    if (h) { E.userGesture(); scrollToY(h.getBoundingClientRect().top + scrollY - 76); }
  } else if ((t = at(".fav-dl, .fav-dl-all"))) {
    const id = folderAt(t), c = t.closest(".fav-card"); if (!id) return;
    const u = { progress: m => showFloat(m, [], 0, "download"), done: m => showFloat(m, [], 3500, "download"), fail: m => { hideFloat("download"); toast(m, 4500); } };
    import("gr/download.js").then(m => m.downloadFav(id, c ? c.dataset.e : null, u)).catch(() => u.fail("The download couldn't start. Check your connection."));
  }
});
/* the last one taken out, here or on another device: the reader's engine draws no empty list, and its row stayed (until r1.62) */
bus.on("favs", async () => {
  const c = activeCtx(), id = c.startsWith("fav:") && c.slice(4), key = "f:" + id, f = id && favById(id); if (!f || f.items.length || !sectionOf(key)) return;
  const it = await getItem(key).catch(() => null); if (it && !it.lines.length && sectionOf(key)) replaceItem(key, it, null);
});
/* several taken out one after another: one line, and one Undo for all of them */
let bin = null;
function takenOut(id, u) {
  if (!bin || bin.id !== id || !notes.includes(bin.n)) bin = { id, all: [] }; const b = bin, k = b.all.push(u);
  b.n = showFloat((k > 1 ? k + " removed from " : "Removed from ") + (favById(id) || {}).name, [["Undo", () => { b.all.forEach(x => backNow.add(x.e.id)); setTimeout(() => backNow.clear(), 900); [...b.all].reverse().forEach(x => restoreFav(id, x)); }]], 6000, "taken-out");
}
let drag = null;
document.addEventListener("pointerdown", e => {
  const g = e.target.closest && e.target.closest(".fav-grip"); if (!g || drag) return;
  const card = g.closest(".fav-card"), fid = folderAt(g); if (!card || !fid) return;
  e.preventDefault();
  const cards = [...card.parentElement.querySelectorAll(":scope > .fav-card")], sy = scrollY;
  const rects = cards.map(c => { const r = c.getBoundingClientRect(); return { top: r.top + sy, h: r.height }; }), from = cards.indexOf(card);
  drag = { pid: e.pointerId, card, cards, rects, from, to: from, gap: cards.length > 1 ? Math.max(0, rects[1].top - rects[0].top - rects[0].h) : 8, py0: e.clientY + sy, py: e.clientY, fid };
  try { g.setPointerCapture(e.pointerId); } catch {}
  card.classList.add("lifted"); card.parentElement.classList.add("sorting"); gesture(); dragFrame();
});
function dragFrame() {
  const d = drag; if (!d) return;
  const edge = 90, v = d.py < edge ? -Math.ceil((edge - d.py) / 6) : d.py > innerHeight - edge - 40 ? Math.ceil((d.py - (innerHeight - edge - 40)) / 6) : 0;
  if (v) scrollToY(scrollY + v);
  const dy = d.py + scrollY - d.py0, r = d.rects[d.from], mid = r.top + dy + r.h / 2, span = r.h + d.gap;
  d.card.style.transform = `translateY(${dy}px)`;
  d.to = d.rects.reduce((n, o, i) => n + (i !== d.from && o.top + o.h / 2 < mid ? 1 : 0), 0);
  d.cards.forEach((c, i) => { if (i === d.from) return; const s = d.from < d.to && i > d.from && i <= d.to ? -span : d.to < d.from && i >= d.to && i < d.from ? span : 0; c.style.transform = s ? `translateY(${s}px)` : ""; });
  requestAnimationFrame(dragFrame);
}
document.addEventListener("pointermove", e => { if (drag && e.pointerId === drag.pid) drag.py = e.clientY; }, { passive: true });
["pointerup", "pointercancel"].forEach(ev => document.addEventListener(ev, e => {
  if (!drag || e.pointerId !== drag.pid) return;
  const d = drag; drag = null; d.card.classList.remove("lifted"); d.card.parentElement.classList.remove("sorting");
  if (d.to !== d.from) moveFav(d.fid, d.from, d.to); else d.cards.forEach(c => { c.style.transform = ""; });
}));

/* ---------- full screen (§7.9), screen kept on (§4.7) ---------- */
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export const canFull = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
try { localStorage.removeItem("gurbani-reader:rg-strip"); } catch {}         // measures that r1.26 to r1.29 kept
let left = false, ours = false;
function goFull() { try { const p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root); p && p.catch && p.catch(() => {}); } catch {} }
export function toggleFull() { if (isFull()) { left = true; try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {} } else { left = false; goFull(); } }
["fullscreenchange", "webkitfullscreenchange"].forEach(ev => document.addEventListener(ev, () => { root.classList.toggle("is-full", isFull()); $("topFull").setAttribute("aria-label", isFull() ? "Leave full screen" : "Full screen"); if (!isFull()) { if (ours) left = true; ours = false; } }));
function fullForReading() { if (left || isFull() || !canFull || !settings.autoScroll || !matchMedia("(pointer:coarse)").matches || body.dataset.screen !== "read") return; ours = true; goFull(); }
$("topFull").hidden = !canFull; $("topFull").onclick = () => { const on = !isFull(); toggleFull(); if (on) setBars(false); };
/* said once: the quick way in */
export function hintFull() { if (own.toldFull || !canFull || !matchMedia("(pointer:coarse)").matches) return; setOwn("toldFull", 1); setTimeout(() => { if (body.dataset.screen === "read") toast("Tap an empty spot twice for full screen.", 5000); }, 2500); }
let lock = null, asking = false;
export async function keepAwake() {
  if (lock || asking || !navigator.wakeLock || document.visibilityState !== "visible" || body.dataset.screen !== "read") return;
  asking = true;
  try { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } catch { lock = null; } finally { asking = false; }
}
export function letSleep() { if (lock) { const l = lock; lock = null; l.release().catch(() => {}); } }
document.addEventListener("visibilitychange", keepAwake);
["pointerdown", "keydown"].forEach(ev => addEventListener(ev, keepAwake, { passive: true }));

/* ---------- the phone's media notification ---------- */
const MS = navigator.mediaSession;
function paintMedia() {
  if (!MS) return;
  const key = player.key || (getHead() && headKey(getHead())); if (!key) return;
  const ctx = activeCtx(), paath = ctx.startsWith("paath:") && key.startsWith("a:"), it = peekItem(key), h = getHead(), l = it && h && headKey(h) === key ? it.lines[h.idx] : null;
  const w = l ? cleanText(l.text).split(" ") : [];
  try {
    MS.metadata = new MediaMetadata({ title: paath ? ctxName() : placeName(key), artist: (paath ? placeName(key) + " · " : "") + w.slice(0, 14).join(" ") + (w.length > 14 ? " …" : ""), album: "ReadGurbani", artwork: [{ src: `${location.origin}/readgurbani/icons/cover-${{ gursevak: shade() ? "dark" : "512", legacy: "legacy", sepia: shade() ? "sepia-2" : "sepia", night: "night" }[theme()]}.png`, sizes: "512x512", type: "image/png" }] });
    MS.playbackState = player.paused ? "paused" : "playing";
  } catch {}
}
let mpT = 0;
function mediaPosition() { if (!MS || !MS.setPositionState || Date.now() - mpT < 1000) return; mpT = Date.now(); try { const d = player.duration; if (d) MS.setPositionState({ duration: d, playbackRate: player.el.playbackRate || 1, position: Math.min(player.currentTime, d) }); } catch {} }
bus.on("head", paintMedia);
if (MS) Object.entries({ play: () => E.togglePlay(), pause: () => player.pause(), seekbackward: () => E.nudge(-5), seekforward: () => E.nudge(5), previoustrack: () => skip(-1), nexttrack: () => skip(1), seekto: d => d && d.seekTime != null && E.seekTo(d.seekTime) })
  .forEach(([a, f]) => { try { MS.setActionHandler(a, f); } catch {} });

/* ---------- keyboard ---------- */
addEventListener("keydown", e => {
  if (body.dataset.screen !== "read" || body.classList.contains("sheet-on") || (e.target.matches && e.target.matches("input, textarea, select"))) return;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (["arrowdown", "arrowup", "pagedown", "pageup", "home", "end"].includes(k)) gesture();
  if (mod && k === "z") { e.preventDefault(); step(!e.shiftKey); }
  else if (mod && k === "y") { e.preventDefault(); step(false); }
  else if (e.key === " " && !e.shiftKey && !mod && !(e.target.closest && e.target.closest("button"))) { e.preventDefault(); E.togglePlay(); }
});

export function initUI() {
  worn = wanted = fontNow(); textMode.ascii = GUR_ASCII.has(worn); applyFont(); applyAppearance(); paintSpeed(); paintPlay(); paintLoop(); player.setRate(settings.speed); setLayout(currentLayout()); fitIk();
  const f = face();
  document.fonts.load("600 24px " + f, GUR_ASCII.has(fontNow()) ? "<>k" : "ੴਕ").then(fitIk).catch(() => {});
  setBars(true);
  rlog("info", "rg", window.RG);
}
