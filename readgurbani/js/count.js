/* A tap on the goal's number, wherever it stands, opens one small pill by it: how many are
   done, one fewer, one more (DESIGN 5e). Listened for before anything under the number is,
   so the slide, the row or the title it stands in does nothing. */
import { $, bus } from "gr/util.js";
import { baniById } from "gr/config.js";
import { goal, changeDone } from "rg/goal.js";
import { ico } from "rg/ui.js";
import { openSurface, closeSurface } from "rg/nav.js";

const box = document.createElement("div"); box.id = "count"; box.hidden = true; box.setAttribute("role", "group"); document.body.appendChild(box);
box.innerHTML = `<button class="ic" aria-label="One fewer done">${ico("minus")}</button><p role="status"></p><button class="ic" aria-label="One more done">${ico("plus")}</button>`;
const [less, more] = box.querySelectorAll("button"), said = box.querySelector("p"); let from = null, put = 0;
function paint() {
  const G = goal(); if (!G) { close(); return; } const t = `<b>${G.done}</b> of ${G.n} done`; if (said.innerHTML !== t) said.innerHTML = t; less.disabled = G.done < 1; box.setAttribute("aria-label", baniById(G.bani).en + " today");
}
function open(el) {
  if (!goal()) return; from = el; box.hidden = false; document.body.classList.add("counting"); paint();
  const r = el.getBoundingClientRect(), w = box.offsetWidth || 230, h = box.offsetHeight || 60, x = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)), under = r.bottom + 12 + h < innerHeight - 90;
  box.style.left = x + "px"; box.style.top = Math.max(10, under ? r.bottom + 12 : r.top - h - 12) + "px"; box.style.transformOrigin = `${r.left + r.width / 2 - x}px ${under ? 0 : h}px`; openSurface("count", close);
}
export function close() { if (box.hidden) return; box.hidden = true; from = null; document.body.classList.remove("counting"); closeSurface("count"); }
["click", "pointerup", "touchend", "dblclick"].forEach(ev => box.addEventListener(ev, e => e.stopPropagation()));      // nothing under it hears a press on it
less.onclick = () => changeDone(-1); more.onclick = () => changeDone(1); bus.on("goal", () => { if (!box.hidden) paint(); });
const at = e => e.target.closest && e.target.closest(".rd,.cnt");
addEventListener("click", e => { const el = at(e); if (!el || !goal()) return; e.preventDefault(); e.stopPropagation(); if (from === el) close(); else if (performance.now() - put > 700) open(el); }, true);
addEventListener("pointerdown", e => { put = 0; if (!box.hidden && !box.contains(e.target)) { close(); if (at(e)) put = performance.now(); } }, { capture: true, passive: true });
/* a hand's own scroll, not the page following the voice or a list drawn again */
addEventListener("wheel", () => close(), { capture: true, passive: true });
addEventListener("keydown", e => { if (!box.hidden && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } }, true);
