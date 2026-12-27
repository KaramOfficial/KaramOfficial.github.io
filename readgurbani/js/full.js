/* In and out of full screen the pankti stays where it is on the glass (DESIGN 5h).
   Android takes its two bars away and gives them back in steps: first the page is
   made taller and begins higher up, by the height of the clock's strip; a tenth of a
   second later the page is told how deep the camera's strip is. The page used to
   follow the second step and not the first, so the text went up, then part of the
   way down. (Karam's video, 27 December: 128, then 81 back.) Here the text is set lower
   by exactly what the page moved up, in the same frame, by layout and not by scrolling:
   so nothing is scrolled, no place moves, and it holds at the page's two ends as well.
   No page can draw between Android moving it and Android telling it, so the text is not
   on the glass at all while that goes on: it fades out as full screen is asked for,
   and fades back in at the same height once nothing has moved for a moment. */
import { ls } from "gr/util.js";

const root = document.documentElement, KEEP = "rg-strip";
/* how far down the glass the page begins with the phone's bars there. grown: how much taller
   full screen is; inset: the camera's strip in full screen; back: the height of Android's own
   buttons, once known. On a phone with a camera in the screen the strip is the clock's */
export function strip(grown, inset, back) {
  if (grown <= 0) return 0; if (inset > 0) { const rest = grown - inset; return rest > 60 ? grown - (back || 48) : inset; }
  return grown >= 72 ? grown - (back || 48) : Math.min(24, grown);
}
/* what the page has to be told: safe: the camera's strip; lift: what the text needs on top of the title bar's own room */
const barTop = safe => Math.max(6, safe - 12);
export function plan({ on, up, inset, plain }) { const safe = on ? inset : plain; return { safe, lift: on ? up - (barTop(safe) - barTop(plain)) : 0 }; }

let known = ls.get(KEEP, {}) || {};                                  // width -> { h: height with the bars, up, inset }
let on = false, leaving = 0, waiting = 0, plain = 0, freeT = 0, asked = 0, hT = 0;
/* full screen was asked for: the page can grow before it is told that it is in it */
export const asking = () => { asked = performance.now() + 1500; };
/* the text goes, then comes back when the phone has settled: nothing it does meanwhile can be seen */
const STILL = 170, KNOWN = 90, MOST = 1400;                // the camera's strip is told last; once it is known nothing waits for it
let veiled = false, seen = "", stillAt = 0, till = 0, measure = null, before = null;
const wants = () => !!measure && /Android/i.test(navigator.userAgent);
function veil() { stillAt = performance.now(); till = stillAt + MOST; seen = ""; before = null; if (veiled) return; veiled = true; root.classList.add("fs-turn"); }
function watch() {
  if (!veiled) return; const t = performance.now(), m = measure(), sure = (known[innerWidth] || {}).up != null, k = m.slice(0, sure ? 2 : 3).join(); if (k !== seen) { seen = k; stillAt = t; }
  if (t < till && (t - stillAt < (sure ? KNOWN : STILL) || waiting || before != null && before === m[0] && t < till - MOST + 800)) { setTimeout(watch, 30); return; }
  unveil();
}
function unveil() { veiled = false; root.classList.remove("fs-turn"); }
/* run: asks the phone for it, and gives back its promise. Asked first, inside the tap itself and
   with nothing before it, as the original reader does. The fade goes alongside; refused, the text is there at once */
export function turn(run) {
  const p = run(); if (!wants()) return; veil(); before = measure()[0]; watch(); if (p && p.catch) p.catch(unveil);
}
export function initFull({ isFull, changed }) {
  if (!matchMedia("(pointer:coarse)").matches || !window.ResizeObserver) return;
  const probe = document.createElement("i"); probe.className = "strip"; probe.setAttribute("aria-hidden", "true"); document.body.appendChild(probe);
  const inset = () => probe.getBoundingClientRect().height, here = () => known[innerWidth] || (known[innerWidth] = { h: isFull() ? 0 : innerHeight });
  const set = (k, v) => { const t = v == null ? "" : v.toFixed(2) + "px"; if (root.style.getPropertyValue(k) !== t) v == null ? root.style.removeProperty(k) : root.style.setProperty(k, t); };
  const settle = () => { clearTimeout(freeT); freeT = setTimeout(() => { if (!on) { set("--safe-t", null); set("--lift", null); plain = inset(); } }, 1200); };      // the page's own measures again
  function look() {
    const k = here(), big = k.h && innerHeight > k.h + 10, full = isFull() || performance.now() < asked;
    if (!full && performance.now() > leaving && !on) { clearTimeout(hT); hT = setTimeout(() => { if (!isFull() && !on && innerHeight > k.h - 120 && known[innerWidth] === k) k.h = innerHeight; }, 500); return; }      // much lower is the keyboard
    if (on && full && k.h && innerHeight < k.h - 40) return;          // the keyboard, in full screen
    const next = !!big && (full || performance.now() < leaving);
    if (next) {
      if (k.up == null) { const i = inset(); if (i > plain + 1 || waiting && performance.now() > waiting) { k.up = strip(innerHeight - k.h, i, 0); k.inset = i; ls.set(KEEP, known); } else { if (!waiting) { waiting = performance.now() + 450; setTimeout(look, 480); } return; } }
      on = true; waiting = 0; const p = plan({ on, up: k.up, inset: k.inset, plain }); set("--safe-t", p.safe); set("--lift", p.lift); clearTimeout(freeT); changed(); return;
    }
    waiting = 0; if (on) { on = false; set("--safe-t", plain); set("--lift", 0); settle(); changed(); }
  }
  plain = isFull() ? 0 : inset(); measure = () => [isFull(), innerHeight, inset()];
  new ResizeObserver(() => { const k = here(), i = inset(); if (isFull() && on && i > plain + 1 && Math.abs(i - k.inset) > 1) { k.up = null; look(); } else if (isFull()) look(); else if (!on && !leaving) plain = i; }).observe(probe);
  addEventListener("resize", look);
  ["fullscreenerror", "webkitfullscreenerror"].forEach(ev => document.addEventListener(ev, unveil));
  ["fullscreenchange", "webkitfullscreenchange"].forEach(ev => document.addEventListener(ev, () => { if (wants() && !veiled) { veil(); watch(); } asked = 0; if (!isFull()) { leaving = performance.now() + 700; setTimeout(() => { leaving = 0; look(); }, 720); } look(); }));
  look();
}
