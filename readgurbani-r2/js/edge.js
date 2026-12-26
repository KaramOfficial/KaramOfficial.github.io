/* The line on the page: this Ang or Bani from top to bottom, blue as far as
   you are, red where a shabad begins. With the controls up it is slid to move
   (DESIGN.md 1 and 4). It is also the seek bar: there is no other. */
import { $, bus, clamp, cleanText, fmtTime, paNum } from "gr/util";
import { player } from "gr/audio";
import { peekItem, lineAt, itemPlace } from "gr/data";
import { lineAtY } from "gr/stream";
import { getHead, headKey, activeCtx, favById, REVIEW, settings } from "gr/store";
import * as E from "gr/engine";
import { buzz, gur } from "r2/dom";

const edge = $("edge"), fill = edge.querySelector(".fill"), dot = edge.querySelector(".dot"), ticks = edge.querySelector(".ticks"), bub = $("bubble");
let key = null, p = -1, held = false, want = null, T = 0;

const span = it => Math.max(.1, it.duration || (it.lines.length ? it.lines[it.lines.length - 1].end : 1));
/* what the line stands for now: the item heard, or the one on the screen */
export function itemNow() {
  if (!player.paused && player.key && E.following()) return player.key;
  return E.viewedItemKey() || (getHead() && headKey(getHead()));
}
function draw(q) {
  if (Math.abs(q - p) < .0005) return; p = q;
  const H = edge.clientHeight; fill.style.height = q * H + "px"; dot.style.top = q * H + "px";
}
function drawTicks(it) {
  const D = span(it); let html = "";
  const ss = it.sectionStarts || []; let last = -1;
  ss.forEach(i => { const y = it.lines[i] ? it.lines[i].start / D : 0; if (i && y - last > .008) { html += `<i style="top:${(y * 100).toFixed(2)}%"></i>`; last = y; } });
  const rv = favById(REVIEW);
  if (rv) rv.items.forEach(e => { const q = e.parts[0]; if (q && q.key === it.key && it.lines[q.from]) html += `<i class="m" style="top:${(it.lines[q.from].start / D * 100).toFixed(2)}%"></i>`; });
  ticks.innerHTML = html;
}
export function paintEdge() {
  if (held) return;
  const k = itemNow(), it = k && peekItem(k); if (!it || !it.lines.length) return;
  if (k !== key) { key = k; p = -1; drawTicks(it); bus.emit("r2:item", k); }
  let t;
  if (!player.paused && player.key === k && E.following()) t = player.currentTime;
  else { const at = lineAtY(E.readingY()); const l = at && at.key === k ? it.lines[at.idx] : null; t = l ? l.start : at && at.key !== k ? span(it) : 0; }
  draw(clamp(t / span(it), 0, 1));
}
let raf = 0;
export const edgeSoon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paintEdge(); }); };
let lastS = 0;
addEventListener("scroll", () => { const n = performance.now(); clearTimeout(T); T = setTimeout(edgeSoon, 140); if (n - lastS > 110) { lastS = n; edgeSoon(); } }, { passive: true });
["audio:progress", "stream:changed", "landed", "head", "audio:pause", "audio:play"].forEach(e => bus.on(e, edgeSoon));
bus.on("favs", () => { key = null; edgeSoon(); });
addEventListener("resize", () => { p = -1; edgeSoon(); });

/* sliding: the pankti under the thumb is shown before it is chosen */
function look(e) {
  const it = peekItem(key); if (!it) return;
  const r = edge.getBoundingClientRect(), q = clamp((e.clientY - r.top) / r.height, 0, 1), t = q * span(it), i = lineAt(it, t);
  if (want && want.i !== i && it.sectionStarts.includes(i)) buzz(5);
  want = { i, t: Math.max(t, it.lines[i].start) };
  draw(q);
  const l = it.lines[i];
  bub.querySelector(".pk").textContent = gur(cleanText(l.text).split(" ").slice(0, 7).join(" "));
  bub.querySelector(".nt").textContent = (it.segs.length ? fmtTime(t) + " of " + fmtTime(span(it)) : "ਪੰਕਤੀ " + paNum(i + 1)) + (it.kind === "fav" && l.src ? " · " + itemPlace(l.src.key) : "");
  bub.style.top = clamp(e.clientY, 60, innerHeight - 60) + "px";
}
edge.addEventListener("pointerdown", e => { if (!key) return; held = true; want = null; try { edge.setPointerCapture(e.pointerId); } catch {} edge.classList.add("held"); bub.classList.add("on"); look(e); bus.emit("r2:busy"); e.preventDefault(); });
edge.addEventListener("pointermove", e => { if (held) look(e); });
function drop(go) {
  if (!held) return; held = false; edge.classList.remove("held"); bub.classList.remove("on");
  const w = want, k = key; want = null; p = -1;
  if (!go || !w) return edgeSoon();
  if (player.key === k && !player.paused) { E.app.manualHold = false; E.seekTo(peekItem(k).lines[w.i].start > w.t - 2.5 ? peekItem(k).lines[w.i].start : w.t); if (!settings.autoScroll) E.recenter(); }
  else E.arriveIn(activeCtx(), k, w.i);
  bus.emit("r2:busy");
}
edge.addEventListener("pointerup", () => drop(true)); edge.addEventListener("pointercancel", () => drop(false));
edge.addEventListener("click", e => e.stopPropagation());
export const glint = () => { edge.classList.remove("glint"); void edge.offsetWidth; edge.classList.add("glint"); };
