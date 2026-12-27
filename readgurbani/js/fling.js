/* A fling is a look, not reading (Karam, 26 December), an intended difference from
   the reader, where the place goes wherever the page comes to rest (its SPEC 5.2).
   Only a real fling: two dozen panktis or more gone by at over three a second,
   which nobody reads, that end more than two screens from the pankti being read.
   Then the place stays where it was, on this device and on the account, until the
   new spot is being read: eight seconds on it, or the first ordinary scroll on from
   it. Then it moves there, and Undo still leads back. Play, or a tap that plays,
   counts at once. (Until r1.17 it was counted in screens and wanted eight panktis at
   a set pace: with large text a quick reader's own scrolling could hold the place.)
   While a page is flung, or a place is held, the engine is told what it is told
   while it lands (app.landingUntil): nothing is saved. */
import { bus } from "gr/util.js";
import { getHead, headKey, activeCtx } from "gr/store.js";
import { stream, lineEl, lineAtY, lineTop } from "gr/stream.js";
import * as E from "gr/engine.js";
import { switching } from "rg/switch.js";

const FAR = 2, MANY = 24, PACE = 3, REST = 1200, LOOK = 8000, SEEN = 2500;      // screens; panktis; panktis a second; ms still, as one flick follows another; ms on a spot that is reading; ms before a scroll on from it is
let run = null, hold = null, restT = 0, lookT = 0, ask = { take() {}, offer() {} };
export const init = a => { ask = a; };
export const held = () => !!hold;
const stand = on => { if (on) E.app.landingUntil = Infinity; else if (E.app.landingUntil === Infinity && !switching()) E.app.landingUntil = 0; };
export const guard = () => { if (hold || run) stand(true); };
const far = h => { const el = lineEl(headKey(h), h.idx); return !el || Math.abs(lineTop(el) - E.readingY()) > FAR * innerHeight; };
/* how many panktis lie between two on the page; one no longer on it is far away */
function between(a, b) {
  let n = 0; const at = x => { let s = 0; for (const q of stream.sections) { if (q.key === x.key) return s + x.idx; s += q.item.lines.length; } return NaN; };
  n = Math.abs(at(b) - at(a)); return n >= 0 ? n : Infinity;
}
/* every scroll frame; hand: a finger or a wheel is behind it */
export function moved(hand) {
  if (!E.handReading()) { if (run) { run = null; clearTimeout(restT); if (!hold) stand(false); } return; }
  const now = Date.now(); if (!run) { if (!hand) return; run = { t: now, end: now, at: lineAtY(E.readingY()) }; }
  run.end = now; clearTimeout(restT); clearTimeout(lookT); stand(true);
}
/* the page is still */
export function rested() {
  if (!run) { if (hold) stand(true); else ask.take(false); return; }
  if (quick(3)) { clearTimeout(restT); restT = setTimeout(judge, REST); } else judge();
}
const quick = min => { const at = lineAtY(E.readingY()); if (!run.at || !at) return false; const n = between(run.at, at); return n >= min && n > PACE * (run.end - run.t) / 1000; };
function judge() {
  if (!run) return; const flew = quick(MANY); run = null; clearTimeout(restT);
  const h = getHead(), at = E.handReading() && stream.sections.length ? lineAtY(E.readingY()) : null;
  if (!h || !at || !(h.ts > 1) || !far(h)) { drop(); stand(false); ask.take(false); return; }
  if (flew) { const first = !hold; hold = { t: Date.now() }; look(); stand(true); if (first) ask.offer(back); return; }
  if (!hold) { stand(false); ask.take(false); return; }
  if (Date.now() - hold.t >= SEEN) { settle(); return; }
  look(); stand(true);
}
/* it stays on the page in front of the reader: that is reading */
function look() { clearTimeout(lookT); lookT = setTimeout(() => { if (hold && !run) { if (document.visibilityState !== "hidden" && !document.body.classList.contains("sheet-open")) settle(); else look(); } }, LOOK); }
const drop = () => { hold = null; clearTimeout(lookT); };
function settle() { drop(); stand(false); ask.take(true); }
/* asked for now: the page is being left, or the controls come up */
export function judgeNow() { if (run) judge(); }
/* Play was pressed here: this is where it is read */
export function accept() { judgeNow(); if (hold) settle(); }
export function back() { const h = getHead(); if (h) E.land(headKey(h), h.idx, { mark: true }); }
function clear() { run = null; drop(); clearTimeout(restT); stand(false); }
/* landed anywhere: the engine forgets the scroll that was not taken, as it does when a place comes from another device */
bus.on("landed", () => { if (!run && !hold) return; clear(); bus.emit("head", activeCtx(), getHead(), { remote: true, reset: true }); });
bus.on("audio:play", clear); bus.on("fm", f => { if (f && f.on) clear(); });
["visibilitychange", "pagehide"].forEach(ev => (ev === "pagehide" ? window : document).addEventListener(ev, judgeNow));
document.addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest("#island, #top, #way, #sheet, #float")) judgeNow(); }, { capture: true, passive: true });
