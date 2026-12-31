/* A row that opens to the left (DESIGN 4c, 5k): under a finger, or by its three dots, it uncovers what can be done with it.
   Pulled past half its width, the last of those is done when the finger lets go. A row is .sw; what it uncovers is its
   .sw-acts, a button each. Up and down stays the page's (touch-action), and a touch that begins at the screen's edge is
   Android's Back. What a row does is not known here: letting go presses its button. */
const EDGE = 24, GO = 10, W = 88, soon = f => requestAnimationFrame(f);
let d = null, open = null, top0 = 0, ate = -1e9, leaving = 0, todo = [];
const acts = r => r.querySelector(":scope>.sw-acts"), wide = r => acts(r).childElementCount * W;
const put = (r, x) => r.style.setProperty("--sw", x + "px"), dots = r => r.querySelector(".sw-dots");
const say = (r, on) => { const b = dots(r); if (b) b.setAttribute("aria-expanded", on ? "true" : "false"); };
/* a card taller than most of the screen (a whole shabad in a folder) has its buttons where the finger is */
function level(r, y) { const b = r.getBoundingClientRect(), s = acts(r).style; if (b.height <= 240) { s.top = s.bottom = ""; return; } const t = Math.max(0, Math.min(b.height - 160, y - b.top - 80)); s.top = t + "px"; s.bottom = b.height - t - 160 + "px"; }
export const moving = () => !!(d && d.on);
export function shut() {
  const r = open; open = null; if (!r) return; stands(false); say(r, false); r.classList.remove("held", "open"); acts(r).classList.remove("full"); put(r, 0);
  setTimeout(() => { if (open !== r && !(d && d.r === r) && !r.classList.contains("gone")) r.classList.remove("sw-on"); }, 260);
}
/* a row stands open: the page scrolls by itself no further (roll.js) */
const stands = on => document.body.classList.toggle("row-open", on);
/* the finger is taken for something else (a hold): the row stays where it is */
export const drop = () => stop();
function show(r) { if (open && open !== r) shut(); open = r; stands(true); r.classList.remove("held"); r.classList.add("sw-on", "open"); acts(r).classList.remove("full"); put(r, -wide(r)); say(r, true); top0 = r.getBoundingClientRect().top; }
/* the row goes, its room closes, and only then is it taken away; while another is under the finger, or going, that waits,
   so that the list is not drawn again beneath either */
export function leave(r, done, also = []) {
  if (open === r) { open = null; stands(false); say(r, false); } leaving++; r.classList.remove("held"); r.classList.add("sw-on", "gone"); acts(r).classList.add("full"); put(r, -(r.offsetWidth + 40));
  setTimeout(() => {
    const all = [r, ...also]; all.forEach(x => { x.style.height = x.offsetHeight + "px"; }); void r.offsetHeight; all.forEach(x => { x.classList.add("closing"); x.style.height = "0px"; });
    setTimeout(() => { leaving--; todo.push(done); flush(); }, 210);
  }, 180);
}
function flush(now) { if (!now && (leaving || d)) return; const q = todo; todo = []; q.forEach(f => f()); }
addEventListener("pagehide", () => flush(true));

addEventListener("pointerdown", e => {
  if (open && !open.isConnected) { open = null; stands(false); } if (d) { if (!e.isPrimary) stop(); return; }
  const t = e.target.closest ? e.target : null, r = t && t.closest(".sw");
  if (open && t && t.closest(".sw-acts")) return;
  if (open && open !== r) { shut(); ate = performance.now(); return; }
  if (open && t.closest(".sw-dots")) return;
  if (!r || !e.isPrimary || document.body.classList.contains("ticking") || r.classList.contains("gone") || t.closest(".fav-grip,.sw-dots,input")) return;
  if (e.pointerType === "mouse") { if (open) { shut(); ate = performance.now(); } return; }
  const edge = e.clientX < EDGE || e.clientX > innerWidth - EDGE; if (edge && !open) return;
  d = { r, id: e.pointerId, x: e.clientX, y: e.clientY, base: open ? -wide(r) : 0, on: false, edge, now: 0, v: 0, lx: e.clientX, lt: e.timeStamp };
}, { capture: true, passive: true });
addEventListener("pointermove", e => {
  if (!d || e.pointerId !== d.id) return; let dx = e.clientX - d.x; const dy = e.clientY - d.y;
  if (!d.on) {
    if (Math.abs(dy) > GO && Math.abs(dy) >= Math.abs(dx)) { stop(); return; }
    if (Math.abs(dx) < GO || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (d.edge || dx > 0 && !d.base) { stop(); return; }
    d.on = true; d.x += dx < 0 ? -GO : GO; dx = e.clientX - d.x; if (open && open !== d.r) shut(); if (!d.base) level(d.r, d.y); d.r.classList.add("sw-on", "held"); try { d.r.setPointerCapture(d.id); } catch {}
  }
  const dt = e.timeStamp - d.lt; if (dt > 0) { d.v = d.v * .4 + (e.clientX - d.lx) / dt * .6; d.lx = e.clientX; d.lt = e.timeStamp; }
  const most = wide(d.r), hold = d.r.hasAttribute("data-hold"); d.now = Math.min(0, d.base + dx); if (hold && -d.now > most) d.now = -most - (-d.now - most) * .25; put(d.r, d.now);      // data-hold: what it would do is asked first, so a long pull does nothing by itself
  const full = !hold && -d.now > Math.max(d.r.offsetWidth / 2, wide(d.r) + 24), a = acts(d.r); if (full !== a.classList.contains("full")) { a.classList.toggle("full", full); if (full) try { navigator.vibrate && navigator.vibrate(8); } catch {} }
}, { passive: true });
/* taken by the browser (a scroll, Back, a second finger): as it was before the touch */
function stop() { const x = d; d = null; if (x) { if (x.base && !x.on) shut(); else if (x.on) { if (x.base) show(x.r); else { open = x.r; shut(); } } } soon(() => flush()); }
addEventListener("pointercancel", e => { if (d && e.pointerId === d.id) stop(); });
addEventListener("pointerup", e => {
  if (!d || e.pointerId !== d.id) return; const x = d, r = x.r; d = null; if (x.on || x.base) ate = performance.now();
  if (!r.isConnected) { open = null; flush(); return; } if (!x.on) { if (x.base) shut(); flush(); return; }
  const v = e.timeStamp - x.lt > 90 ? 0 : x.v, a = acts(r);
  if (a.classList.contains("full")) { open = r; ate = -1e9; a.lastElementChild.click(); ate = performance.now(); }
  else if (v < -.3 || v < .3 && -x.now > (x.base ? -x.base - 32 : W * .6)) show(r); else { open = r; shut(); }
  flush();
});
/* the press that closes a row, and the click a swipe may end in, do nothing else */
addEventListener("click", e => {
  const t = e.target, b = t.closest && t.closest(".sw-dots"), inside = t.closest && t.closest(".sw-acts");
  if (performance.now() - ate < 600 && !inside) { ate = -1e9; e.stopPropagation(); e.preventDefault(); return; }
  if (inside && t.closest("button") && t.closest("button") !== inside.lastElementChild) setTimeout(shut);      // done, and the row goes home
  if (b && !b.closest("[data-menu]")) { const r = b.closest(".sw"); if (open === r) shut(); else { level(r, 0); show(r); if (!e.detail) soon(() => acts(r).firstElementChild.focus({ preventScroll: true })); } }
}, true);
addEventListener("scroll", () => { if (open && !d && (!open.isConnected || Math.abs(open.getBoundingClientRect().top - top0) > 20)) shut(); }, { capture: true, passive: true });
addEventListener("keydown", e => { if (e.key === "Escape" && open) { const b = dots(open); shut(); if (b) b.focus({ preventScroll: true }); e.stopPropagation(); } }, true);
