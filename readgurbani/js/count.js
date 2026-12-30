/* A tap on the goal's number, or on how many times another Bani was read, wherever it stands, opens one small pill by it: how many are
   done, one fewer, one more (DESIGN 5e). Listened for before anything under the number is,
   so the slide, the row or the title it stands in does nothing. */
import { bus } from "gr/util.js";
import { baniById } from "gr/config.js";
import { goal, changeDone, countOf, goalTimes, aimed, timesRead } from "rg/goal.js";
import { dayOf } from "rg/days.js";
import * as Rounds from "rg/rounds.js";
import { ico } from "rg/ui.js";
import { openSurface, closeSurface } from "rg/nav.js";

const box = document.createElement("div"); box.id = "count"; box.hidden = true; box.setAttribute("role", "group"); document.body.appendChild(box);
box.innerHTML = `<button class="ic" aria-label="One fewer done">${ico("minus")}</button><p role="status"></p><button class="ic" aria-label="One more done">${ico("plus")}</button>`;
const [less, more] = box.querySelectorAll("button"), said = box.querySelector("p"); let from = null, put = -Infinity, day = "", bani = "";      // of which day and Bani: a number says so itself; the page's title is the round on the page
function paint() {
  const G = goal(), now = day === dayOf(); if (!bani) { close(); return; } const g = aimed(day, bani), n = g ? countOf(day, bani) : timesRead(bani, day), of = g ? goalTimes(day, bani) : 0, t = `<b>${n}</b> ${of ? `of ${of} done` : "complete"}`; if (said.innerHTML !== t) said.innerHTML = t; less.disabled = n < 1; box.setAttribute("aria-label", baniById(bani).en + (now ? " today" : " that day"));
}
function open(el) {
  const G = goal(); day = el.dataset.day || dayOf(); bani = el.dataset.bani || (el.id === "ttName" && Rounds.ofBani()) || (G ? G.bani : ""); if (!bani) return; from = el; box.hidden = false; document.body.classList.add("counting"); paint();
  const r = el.getBoundingClientRect(), w = box.offsetWidth || 230, h = box.offsetHeight || 60, x = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)), under = r.bottom + 12 + h < innerHeight - 90;
  box.style.left = x + "px"; box.style.top = Math.max(10, under ? r.bottom + 12 : r.top - h - 12) + "px"; box.style.transformOrigin = `${r.left + r.width / 2 - x}px ${under ? 0 : h}px`; openSurface("count", close);
}
export function close() { if (box.hidden) return; box.hidden = true; from = null; document.body.classList.remove("counting"); closeSurface("count"); }
["click", "pointerup", "touchend", "dblclick"].forEach(ev => box.addEventListener(ev, e => e.stopPropagation()));      // nothing under it hears a press on it
less.onclick = () => changeDone(-1, day, bani); more.onclick = () => changeDone(1, day, bani); bus.on("goal", () => { if (!box.hidden) paint(); });
const at = e => e.target.closest && e.target.closest(".rd,.cnt");
addEventListener("click", e => { const el = at(e); const shut = performance.now() - put < 700;
  if (shut && !el && !e.target.closest("button, a, input, label")) { e.preventDefault(); e.stopPropagation(); return; }      // the tap that put it away does nothing else
  if (!el || !goal() && !el.dataset.bani) return; e.preventDefault(); e.stopPropagation(); if (from === el) close(); else if (!shut) open(el); }, true);
addEventListener("pointerdown", e => { put = -Infinity; if (!box.hidden && !box.contains(e.target)) { close(); put = performance.now(); } }, { capture: true, passive: true });
/* a hand's own scroll, not the page following the voice or a list drawn again */
addEventListener("wheel", () => close(), { capture: true, passive: true });
addEventListener("keydown", e => { if (!box.hidden && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } }, true);
