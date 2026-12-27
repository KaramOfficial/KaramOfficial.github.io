/* A fling is a look, not reading (Karam, 26 December), an intended difference from
   the reader, where the place goes wherever the page comes to rest (its SPEC 5.2).
   Here a quick scroll that ends more than two screens from the pankti being read
   leaves the place where it was, on this device and on the account. It moves once
   the new spot has been read on from: as many panktis as History takes for a
   reading (MIN_LINES, 8), no faster than it takes reading to be (PACE.hand, 1.2
   seconds each). Play, or a tap that plays, counts at once.
   While a page is flung, or a place is held, the engine is told what it is told
   while it lands (app.landingUntil): nothing is saved. */
import { bus } from "gr/util.js";
import { getHead, headKey, activeCtx } from "gr/store.js";
import { stream, lineEl, lineAtY, lineTop } from "gr/stream.js";
import { peekItem, nextKey } from "gr/data.js";
import { HIST } from "gr/history.js";
import * as E from "gr/engine.js";
import { switching } from "rg/switch.js";

const FAR = 2, SLOW = 4, REST = 1200;               // screens; seconds a screen; ms still, as one flick follows another
let run = null, hold = null, restT = 0, ask = { take() {}, offer() {} };
export const init = a => { ask = a; };
export const held = () => !!hold;
const stand = on => { if (on) E.app.landingUntil = Infinity; else if (E.app.landingUntil === Infinity && !switching()) E.app.landingUntil = 0; };
export const guard = () => { if (hold || run) stand(true); };
const far = h => { const el = lineEl(headKey(h), h.idx); return !el || Math.abs(lineTop(el) - E.readingY()) > FAR * innerHeight; };
/* panktis from a to b, over one edge between Angs or Banis at most */
function on(a, b) {
  if (!a || !b) return 0; if (a.key === b.key) return b.idx - a.idx;
  const n = k => { const it = peekItem(k); return it ? it.lines.length : 0; };
  return nextKey(a.key) === b.key ? n(a.key) - a.idx + b.idx : nextKey(b.key) === a.key ? -(n(b.key) - b.idx + a.idx) : 0;
}
/* every scroll frame; hand: a finger or a wheel is behind it */
export function moved(hand, dy) {
  if (!E.handReading()) { if (run) { run = null; clearTimeout(restT); if (!hold) stand(false); } return; }
  if (!run) { if (!hand) return; run = { t: Date.now(), d: 0 }; }
  if (Math.abs(dy) < 2 * innerHeight) run.d += Math.abs(dy);          // not what an Ang put in above pushed it by
  clearTimeout(restT); stand(true);
}
/* the page is still */
export function rested() {
  if (!run) { if (hold) stand(true); else ask.take(false); return; }
  if (quick(0.3)) { clearTimeout(restT); restT = setTimeout(judge, REST); } else judge();
}
const quick = min => { const s = run.d / innerHeight; return s > min && (Date.now() - run.t) / 1000 < s * SLOW; };
function judge() {
  if (!run) return; const flew = quick(1), again = quick(FAR); run = null; clearTimeout(restT);
  const h = getHead(), at = E.handReading() && stream.sections.length ? lineAtY(E.readingY()) : null;
  if (!h || !at || !(h.ts > 1) || !far(h)) { hold = null; stand(false); ask.take(false); return; }
  if (hold ? again : flew) { hold = { at, t: Date.now() }; stand(true); ask.offer(back); return; }
  if (!hold) { stand(false); ask.take(false); return; }
  const n = on(hold.at, at);
  if (n < 0) hold.at = at; else if (n >= HIST.MIN_LINES) { if ((Date.now() - hold.t) / 1000 >= n * HIST.PACE.hand) { settle(); return; } hold = { at, t: Date.now() }; }
  stand(true);
}
function settle() { hold = null; stand(false); ask.take(true); }
/* asked for now: the page is being left, or the controls come up */
export function judgeNow() { if (run) judge(); }
/* Play was pressed here: this is where it is read */
export function accept() { judgeNow(); if (hold) settle(); }
export function back() { const h = getHead(); if (h) E.land(headKey(h), h.idx, { mark: true }); }
function clear() { run = hold = null; clearTimeout(restT); stand(false); }
/* landed anywhere: the engine forgets the scroll that was not taken, as it does when a place comes from another device */
bus.on("landed", () => { if (!run && !hold) return; clear(); bus.emit("head", activeCtx(), getHead(), { remote: true, reset: true }); });
bus.on("audio:play", clear); bus.on("fm", f => { if (f && f.on) clear(); });
["visibilitychange", "pagehide"].forEach(ev => (ev === "pagehide" ? window : document).addEventListener(ev, judgeNow));
document.addEventListener("pointerdown", e => { if (e.target.closest && e.target.closest("#island, #top, #way, #sheet, #float")) judgeNow(); }, { capture: true, passive: true });
