/* The page: controls that come when called, taps on words, the reader's hand,
   folders, media keys, full screen. The rules for what a tap does are the
   Gurbani reader's own (its spec 7.2, 12.9), kept as Karam set them. */
import { $, bus, nextTap, TAP_GAP, paNum, cleanText, rlog, ls } from "gr/util";
import { player } from "gr/audio";
import { peekItem, parseKey, nextKey, prevKey, itemPlace, textTitle } from "gr/data";
import { stream, lineEl, keepAnchor, setFavCompact, scrollToY, scrolling } from "gr/stream";
import { settings, setSetting, activeCtx, getHead, headKey, paathById, favById, isReview, REVIEW, markWord, removeFav, restoreFav, moveFav, folderLoops, setFolderLoop, entryWords } from "gr/store";
import { baniById } from "gr/config";
import { workById } from "gr/texts";
import * as E from "gr/engine";
import { sayWord, stopWord, fmOn, fmAvailable } from "gr/followme";
import { toast, showFloat } from "gr/ui";
import { back } from "gr/nav";
import { ico, buzz } from "r2/dom";
import { itemNow, edgeSoon } from "r2/edge";

const body = document.body;
export const covered = () => body.classList.contains("sheet-open");

/* ---------- names ---------- */
export function ctxName(ctx = activeCtx()) {
  if (ctx.startsWith("bani:")) return baniById(ctx.slice(5)).pa;
  if (ctx.startsWith("paath:")) { const p = paathById(ctx.slice(6)); return p ? p.name : "ਸਹਜ ਪਾਠ"; }
  if (ctx.startsWith("fav:")) { const f = favById(ctx.slice(4)); return isReview(ctx.slice(4)) ? "Review" : f ? f.name : ""; }
  if (ctx.startsWith("text:")) { const w = workById(ctx.slice(5)); return w ? w.pa : ""; }
  return "ਸ੍ਰੀ ਗੁਰੂ ਗ੍ਰੰਥ ਸਾਹਿਬ ਜੀ";
}
export function placeName(key) {
  const k = parseKey(key); if (!k) return "";
  if (k.kind === "ang") return "ਅੰਗ " + paNum(k.id);
  if (k.kind === "bani") return baniById(k.id).en;
  if (k.kind === "text") return textTitle(k.id).en;
  const f = favById(k.id); return f ? f.items.length + (f.items.length === 1 ? " pankti" : " panktis") : "";
}
function paintHead() {
  const k = itemNow(); if (!k) return;
  const ctx = activeCtx(), kd = parseKey(k);
  $("whereBtn").querySelector("b").textContent = kd && kd.kind === "bani" ? baniById(kd.id).pa : ctxName(ctx);
  $("whereBtn").querySelector("span").textContent = placeName(k);
  const solo = stream.mode === "solo"; $("prevItem").disabled = solo || !prevKey(k); $("nextItem").disabled = solo || !nextKey(k);
  $("prevItem").dataset.k = prevKey(k) || ""; $("nextItem").dataset.k = nextKey(k) || "";
  const it = peekItem(k); body.classList.toggle("no-audio", !!(it && !it.segs.length));
}
bus.on("r2:item", paintHead); ["ctx", "paaths", "favs", "landed"].forEach(e => bus.on(e, () => { paintHead(); paintTools(); }));
["prevItem", "nextItem"].forEach(id => $(id).onclick = () => { const k = $(id).dataset.k; if (k) E.gotoItem(k); stay(); });

/* ---------- called and sent away ---------- */
const HIDE = 3000;
let up = false, upT = 0;
export function call(show, { auto = !player.paused } = {}) {
  clearTimeout(upT); up = show;
  body.classList.toggle("bars-hidden", !show);
  if (show) { if (!scrolling()) E.takeReadingNow(); E.parkIfDue(); E.revealReading(); edgeSoon(); if (auto) upT = setTimeout(() => { if (!covered()) call(false); }, HIDE); }
  E.evaluateSoon(); chip();
}
const stay = () => { if (up) call(true); };
bus.on("r2:busy", () => { clearTimeout(upT); if (up && !player.paused) upT = setTimeout(() => call(false), HIDE); });
const toggle = () => call(!up);
$("dock").addEventListener("pointerdown", () => { clearTimeout(upT); });
$("dock").addEventListener("click", () => { if (up && !player.paused) { clearTimeout(upT); upT = setTimeout(() => { if (!covered()) call(false); }, HIDE); } });

/* the one small button over the text: back to the voice, or back from a far move */
let rec = { show: false }, calledT = 0, called = false, jumped = false;
const ring = () => { called = true; clearTimeout(calledT); calledT = setTimeout(() => { called = false; jumped = false; chip(); }, 6000); };
bus.on("recenter", r => { if (r.show && !rec.show) ring(); if (r.show !== rec.show) { rec = r; chip(); } });
bus.on("hist", () => { if (E.walking()) ring(); chip(); });
bus.on("hand:jump", () => { jumped = true; ring(); chip(); });
let fm = { on: false }; bus.on("fm", f => { fm = f; chip(); });
function chip() {
  const h = E.app.hist[activeCtx()] || { undo: [], redo: [] }, u = h.undo[h.undo.length - 1];
  const showU = !fm.on && u && (E.walking() || jumped || (up && E.handReading())), showR = !fm.on && h.redo.length && E.walking(), hd = getHead();
  const U = $("undoBtn"), R = $("recenterBtn"), D = $("redoBtn");
  U.hidden = !showU; R.hidden = !rec.show; D.hidden = !showR;
  if (showU) { const nm = itemPlace(u.key), here = itemNow(); U.textContent = u.key === here || !nm ? "Go back" : "Back to " + nm; }
  if (rec.show && hd) R.textContent = fm.on ? "Back to your voice" : !player.paused ? "Back to the voice" : "Back to " + (itemPlace(headKey(hd)) || "your place");
  $("chip").classList.toggle("on", !covered() && (showU || rec.show || showR) && (called || up));
}
$("undoBtn").onclick = () => E.undo(); $("redoBtn").onclick = () => E.redo();
$("recenterBtn").onclick = () => { E.takeReadingNow(); E.recenter(); };
$("backBtn").onclick = () => back();

/* ---------- the hand ---------- */
let gest = -1e9, ty = null, lastY = scrollY;
const handOn = () => performance.now() - gest < 450;
function hand() { gest = performance.now(); bus.emit("r2:hand"); E.userGesture(); }
const own = e => e.target.closest && e.target.closest("#home,#full,#sheet,#edge,.fav-grip");
addEventListener("touchstart", e => { ty = e.touches[0] ? e.touches[0].clientY : null; E.setHandDown(true); }, { passive: true });
["touchend", "touchcancel"].forEach(v => addEventListener(v, e => { if (!e.touches.length) E.setHandDown(false); }, { passive: true }));
addEventListener("touchmove", e => { if (own(e)) return; const y = e.touches[0] && e.touches[0].clientY; if (ty != null && y != null && Math.abs(y - ty) > 6) hand(); }, { passive: true });
addEventListener("wheel", e => { if (!own(e)) hand(); }, { passive: true });
let sr = 0, idleT = 0;
addEventListener("scroll", () => {
  if (sr) return;
  sr = requestAnimationFrame(() => {
    sr = 0; const dy = scrollY - lastY; lastY = scrollY; if (covered()) return;
    if (up && handOn() && Math.abs(dy) > 3) call(false);
    if (dy) E.handMoved();
    E.evaluate(); clearTimeout(idleT); idleT = setTimeout(() => { if (!E.following()) E.scheduleViewSave(); }, 250);
  });
}, { passive: true });

/* ---------- taps ---------- */
let tap = { key: null, idx: -1, wi: 0, x: 0, y: 0, n: 0, t: 0 }, byHand = true, markT = 0, lit = null, litT = 0;
const inRun = () => tap.n > 0 && performance.now() - tap.t < TAP_GAP, inPage = e => { const t = e.target, el = t && (t.nodeType === 1 ? t : t.parentElement); return el && el.closest("#stream"); };
document.addEventListener("selectstart", e => { if (inRun() && inPage(e)) e.preventDefault(); });
document.addEventListener("mousedown", e => { if (e.detail > 1 && inPage(e)) e.preventDefault(); });
document.addEventListener("dblclick", e => { if (inPage(e)) e.preventDefault(); });
function glow(el) { if (lit) lit.classList.remove("lite"); lit = el; if (!el) return; el.classList.add("lite"); clearTimeout(litT); litT = setTimeout(() => el.classList.remove("lite"), 900); }
$("content").addEventListener("click", e => {
  if (e.target.closest(".fav-tools,.fav-acts,.fav-fold,.fav-pv,.rv-sort,.rv-jump,.status")) return;
  const bl = e.target.closest(".bani-link"); if (bl) { E.openBani(bl.dataset.b); return; }
  const p = e.target.closest("p.line"), now = performance.now(); E.clearMark();
  if (!p) { tap.n = 0; toggle(); return; }
  const key = p.closest("section.item").dataset.k, idx = +p.dataset.i, w = e.target.closest(".w"), wi = w ? +w.dataset.w : 0, mk = !!e.target.closest(".mk");
  tap = nextTap(tap, { key, idx, wi, mk, x: e.clientX, y: e.clientY }, now);
  if (tap.n >= 2) try { getSelection().removeAllRanges(); } catch {}
  clearTimeout(markT);
  if (fmOn() || E.handReading()) {
    if (tap.n === 1 && w && w.dataset.w != null) {
      byHand = player.paused || !settings.autoScroll; glow(w); if (!player.paused) player.pause();
      sayWord(key, idx, wi, w, { free: true }); markT = setTimeout(() => toReview(key, idx, wi), TAP_GAP); return;
    }
    stopWord();
  }
  if (tap.n === 1) { byHand = player.paused || !settings.autoScroll; glow(mk ? null : w); toggle(); return; }
  if (tap.n === 2) { glow(null); full(); E.playFrom(tap.key, tap.idx, tap.wi); if (settings.autoScroll) call(false); if (byHand) toReview(tap.key, tap.idx, tap.mk ? undefined : tap.wi); return; }
  if (tap.n === 3) { E.playFrom(tap.key, tap.idx, tap.wi, { preview: true }); if (!byHand) toReview(tap.key, tap.idx, tap.mk ? undefined : tap.wi); }
});
/* the pen: a word or pankti goes to Review, and its mark shows on the page */
async function toReview(key, idx, wi) {
  const r = await E.addReview(key, idx, wi).catch(() => null); if (!r) return;
  buzz(8);
  const el = lineEl(key, idx); if (el && !r.dup) { el.classList.remove("marked"); void el.offsetWidth; el.classList.add("marked"); setTimeout(() => el.classList.remove("marked"), 900); }
  const open = () => E.openFavAt(REVIEW, r.e.id);
  if (r.word != null) showFloat("Word marked for Review", [["Open", open], ["Undo", () => markWord(REVIEW, r.e.id, r.word, false)]], 5000, "review");
  else if (r.dup) showFloat("Already in Review", [["Open", open], ["Remove", () => { const u = removeFav(REVIEW, r.e.id); if (u) showFloat("Taken out of Review", [["Undo", () => restoreFav(REVIEW, u)]], 6000, "review"); }]], 5000, "review");
  else showFloat("Kept for Review", [["Open", open], ["Undo", () => removeFav(REVIEW, r.e.id)]], 5000, "review");
}

/* ---------- titles in red, your marks in blue, on every page that arrives ---------- */
function dress(sec, marks) {
  const f = sec.el.firstElementChild; if (!f || (f.dataset.r2 && !marks)) return; f.dataset.r2 = "1";
  const els = sec.el.querySelectorAll("p.line");
  sec.item.lines.forEach((l, i) => { if (l.hdr && !l.mool && els[i]) els[i].classList.add("ttl"); });
  const rv = favById(REVIEW); if (!rv || sec.item.kind === "fav") return;
  if (marks) sec.el.querySelectorAll(".w.mine").forEach(w => w.classList.remove("mine"));
  rv.items.forEach(e => { const q = e.parts[0]; if (e.parts.length > 1 || !q || q.key !== sec.key || !els[q.from]) return; entryWords(e).forEach(n => { const w = els[q.from].querySelector(`.w[data-w="${n}"]`); if (w) w.classList.add("mine"); }); });
}
bus.on("stream:changed", () => { if (stream.sections.some(s => s.el.firstElementChild && !s.el.firstElementChild.dataset.r2)) keepAnchor(() => stream.sections.forEach(s => dress(s))); });
bus.on("favs", () => stream.sections.forEach(s => dress(s, true)));

/* ---------- the panel ---------- */
export const folderNow = () => { const c = activeCtx(); return c.startsWith("fav:") ? c.slice(4) : null; };
function paintPlay() {
  const on = !player.paused; $("playBtn").innerHTML = ico(on ? "pause" : "play"); $("playBtn").setAttribute("aria-label", on ? "Pause" : "Listen");
  const wasV = body.classList.contains("voiced"), v = on && settings.hlMode !== "off"; if (wasV !== v) body.classList.toggle("voiced", v);
}
export function paintTools() {
  $("speedBtn").textContent = settings.speed + "×";
  const f = folderNow(); $("keepBtn").textContent = f ? (folderLoops(f) ? "Loop on" : "Loop off") : "Keep"; $("keepBtn").classList.toggle("blue", !!f && folderLoops(f));
  $("followBtn").classList.toggle("gone", !fmAvailable);
}
bus.on("favs:loop", paintTools); bus.on("setting", n => { if (n === "speed") paintTools(); if (n === "hlMode") paintPlay(); });
export async function play() { full(); await E.togglePlay(); }
$("playBtn").onclick = play;
$("back5").onclick = () => E.nudge(-5); $("fwd5").onclick = () => E.nudge(5);
$("prevSecBtn").onclick = () => E.skipSection(-1); $("nextSecBtn").onclick = () => E.skipSection(1);
$("keepBtn").onclick = () => { const f = folderNow(); if (f) { const on = !folderLoops(f); setFolderLoop(f, on); toast(on ? "This repeats from the top" : "This stops at the end"); } else import("gr/sheets").then(m => m.keepSheet()); };
$("speedBtn").onclick = () => import("gr/sheets").then(m => m.listenSheet());
$("textBtn").onclick = () => import("gr/sheets").then(m => m.textSheet());
$("whereBtn").onclick = () => import("gr/sheets").then(m => m.goSheet());
$("searchBtn").onclick = () => import("gr/sheets").then(m => m.openSearch());
bus.on("audio:play", () => { paintPlay(); media(); if (!covered()) call(up, { auto: true }); });
bus.on("audio:pause", () => { paintPlay(); media(); if (!covered()) call(true, { auto: false }); });
bus.on("audio:stopped", () => { paintPlay(); if (!covered()) call(true, { auto: false }); bus.emit("r2:ended"); });
bus.on("audio:loading", on => body.classList.toggle("audio-loading", !!on));
bus.on("audio:blocked", n => { paintPlay(); toast(n === "NotAllowedError" ? "Tap Listen to start the sound." : "The recording couldn't load. Check your connection, then tap Listen."); });

/* ---------- full screen while listening (a setting; asked for inside the tap) ---------- */
let left = false, ours = false;
export const isFull = () => !!document.fullscreenElement;
export const canFull = !!document.fullscreenEnabled;
export function askFull() { try { document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {}); } catch {} }
export function setFull(on) { ls.set("r2-full", on); if (on) { left = false; } else if (isFull()) document.exitFullscreen().catch(() => {}); }
export const wantsFull = () => ls.get("r2-full", true);
function full() { if (left || isFull() || !canFull || !wantsFull() || !player.paused || !settings.autoScroll || !matchMedia("(pointer:coarse)").matches) return; ours = true; askFull(); }
document.addEventListener("fullscreenchange", () => { if (!isFull()) { if (ours) left = true; ours = false; } });

/* ---------- the screen stays on while the page is open ---------- */
let lock = null, asking = false;
async function awake() { if (lock || asking || !navigator.wakeLock || document.visibilityState !== "visible") return; asking = true; try { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } catch {} asking = false; }
document.addEventListener("visibilitychange", awake); addEventListener("pointerdown", awake, { passive: true }); awake();

/* ---------- the phone's own player ---------- */
function media() {
  if (!navigator.mediaSession) return;
  const h = getHead(), k = player.key || (h && headKey(h)); if (!k) return;
  const it = peekItem(k), l = it && h && headKey(h) === k ? it.lines[h.idx] : null, kd = parseKey(k);
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: kd.kind === "bani" ? baniById(kd.id).pa : itemPlace(k) || ctxName(), artist: l ? cleanText(l.text) : "", album: ctxName(), artwork: [{ src: R2.home + "icon-512.png", sizes: "512x512", type: "image/png" }] });
    navigator.mediaSession.playbackState = player.paused ? "paused" : "playing";
  } catch {}
}
bus.on("head", media);
let posT = 0;
bus.on("audio:progress", () => { if (Date.now() - posT < 1000 || !navigator.mediaSession || !navigator.mediaSession.setPositionState) return; posT = Date.now(); try { const d = player.duration; if (d) navigator.mediaSession.setPositionState({ duration: d, playbackRate: player.el.playbackRate || 1, position: Math.min(player.currentTime, d) }); } catch {} });
if (navigator.mediaSession) for (const [a, f] of Object.entries({ play: () => E.togglePlay(), pause: () => player.pause(), seekbackward: () => E.nudge(-5), seekforward: () => E.nudge(5), previoustrack: () => E.skipSection(-1), nexttrack: () => E.skipSection(1), seekto: d => d && d.seekTime != null && E.seekTo(d.seekTime) })) try { navigator.mediaSession.setActionHandler(a, f); } catch {}

/* ---------- keys ---------- */
addEventListener("keydown", e => {
  if (e.target.matches && e.target.matches("input,textarea,select")) return;
  const m = e.ctrlKey || e.metaKey;
  if (e.key === "Escape") { back(); return; }
  if (covered()) return;
  if (m && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? E.redo() : E.undo(); }
  else if (m && e.key.toLowerCase() === "y") { e.preventDefault(); E.redo(); }
  else if (e.key === " " && !e.shiftKey && !m && !e.target.closest("button")) { e.preventDefault(); E.togglePlay(); }
  else if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(e.key) || e.key === " ") hand();
});

/* ---------- folders on the page: take out, fold, order, save as sound, drag ---------- */
const fidOf = el => { const s = el.closest("section.item"); return s && s.dataset.k.startsWith("f:") ? s.dataset.k.slice(2) : null; };
$("content").addEventListener("click", e => {
  const c = s => e.target.closest(s); let b;
  if ((b = c(".fav-del"))) { const card = b.closest(".fav-card"), f = fidOf(b), u = removeFav(f, card.dataset.e); if (u) showFloat("Taken out", [["Undo", () => restoreFav(f, u)]], 6000); }
  else if ((b = c(".fav-fold, .fav-fold-all, .fav-pv"))) { const on = b.classList.contains("fav-pv") ? false : !settings.favCompact; if (on !== settings.favCompact) { setSetting("favCompact", on); setFavCompact(on, b.closest(".fav-card")); } }
  else if ((b = c(".rv-sort [data-sort]"))) setSetting("reviewSort", b.dataset.sort);
  else if ((b = c(".rv-jump [data-g]"))) { const g = [...document.querySelectorAll("#stream .rv-group")].find(x => x.dataset.g === b.dataset.g); if (g) { hand(); scrollToY(g.getBoundingClientRect().top + scrollY - 72); } }
  else if ((b = c(".fav-dl, .fav-dl-all"))) {
    const card = b.closest(".fav-card"), say = { progress: t => showFloat(t, [], 0, "download"), done: t => showFloat(t, [], 3500, "download"), fail: t => { showFloat(t, [], 5000, "download"); } };
    import("gr/download").then(m => m.downloadFav(fidOf(b), card ? card.dataset.e : null, say)).catch(() => say.fail("The download couldn't start. Check your connection."));
  }
});
let drag = null;
document.addEventListener("pointerdown", e => {
  const g = e.target.closest && e.target.closest(".fav-grip"); if (!g || drag) return;
  const card = g.closest(".fav-card"), fid = fidOf(g); if (!card || !fid) return; e.preventDefault();
  const cards = [...card.parentElement.querySelectorAll(":scope > .fav-card")], rects = cards.map(c => { const r = c.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; }), from = cards.indexOf(card);
  drag = { id: e.pointerId, card, cards, rects, from, to: from, y0: e.clientY + scrollY, y: e.clientY, fid, raf: 0 };
  try { g.setPointerCapture(e.pointerId); } catch {} card.classList.add("lifted"); card.parentElement.classList.add("sorting"); hand(); frame();
});
function frame() {
  const d = drag; if (!d) return; const H = innerHeight, v = d.y < 90 ? -Math.ceil((90 - d.y) / 6) : d.y > H - 130 ? Math.ceil((d.y - H + 130) / 6) : 0;
  if (v) scrollToY(scrollY + v);
  const dy = d.y + scrollY - d.y0, r = d.rects[d.from], mid = r.top + dy + r.h / 2; d.card.style.transform = `translateY(${dy}px)`;
  const to = d.rects.filter((o, i) => i !== d.from && o.top + o.h / 2 < mid).length;
  if (to !== d.to) { d.to = to; d.cards.forEach((c, i) => { if (i !== d.from) c.style.transform = d.from < to && i > d.from && i <= to ? `translateY(${-r.h}px)` : to < d.from && i >= to && i < d.from ? `translateY(${r.h}px)` : ""; }); }
  d.raf = requestAnimationFrame(frame);
}
document.addEventListener("pointermove", e => { if (drag && e.pointerId === drag.id) drag.y = e.clientY; }, { passive: true });
const drop = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; cancelAnimationFrame(d.raf); d.card.classList.remove("lifted"); d.card.parentElement.classList.remove("sorting"); if (d.to !== d.from) moveFav(d.fid, d.from, d.to); else d.cards.forEach(c => { c.style.transform = ""; }); };
document.addEventListener("pointerup", drop); document.addEventListener("pointercancel", drop);

export function initReader() { paintPlay(); paintTools(); paintHead(); chip(); }
export { chip, rlog };
