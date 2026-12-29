/* Yours (DESIGN 5m): the goals, then Favourites; under them History (histday.js) */
import { esc } from "gr/util.js";
import { baniById } from "gr/config.js";
import { itemPlace } from "gr/data.js";
import { getFavs, favById, addFolder, renameFolder, isReview, REVIEW } from "gr/store.js";
import * as E from "gr/engine.js";
import { ico } from "rg/ui.js";
import { h, read, openBani, rename, howFar } from "rg/screens.js";
import { entry, pankti } from "rg/histday.js";
import { placeOf, today } from "rg/today.js";
import { goals } from "rg/goal.js";

const btn = (cls, html, run, more = {}) => h("button", { class: cls, on: { click: run }, ...more }, html);
const sheets = f => () => import("rg/goalsheet.js").then(f);
function part(pg, name, act, run) {
  const s = h("section", { class: "blk" }, `<h2><span>${name}</span></h2>`), c = h("div", { class: "day-c" }); if (act) s.firstChild.appendChild(btn("textbtn", ico("plus") + act, run)); s.appendChild(c); pg.appendChild(s); return c;
}
/* the day as so many parts: read, being read, still to read. More than thirty would be dots: then it is one line */
const parts = G => `<span class="prts" data-goal="${G.bani}" style="--n:${G.n > 30 ? G.n : 1};--d:${G.done + G.part / 100}">${[...Array(G.n > 30 ? 1 : G.n)].map((_, i) => `<i style="--i:${i}"></i>`).join("")}</span>`;
function goalRow(c, G, t) {
  const id = G.bani, b = baniById(id), at = placeOf(id, t), sign = `<span class="cnt" data-bani="${id}"><b>${G.reached ? Math.max(G.done, G.n) : G.round}</b>/${G.n}</span>`;
  const p = entry(c, `<b class="pa">${esc(b.pa)}</b><span class="tm num">${sign}</span>`, G.reached ? `<span class="full">${ico("check")}All read today</span>` : at.idx ? howFar(G.part, id) || "Continue" : "Begin",
    sheets(m => m.goal(id)), { "data-k": "gl:" + id, "aria-label": `${b.en}, ${G.done} of ${G.n} read today. Details` }, G.reached ? null : () => read(() => openBani(id)), parts(G));
  if (p) pankti(p, "b:" + id, at.idx, at.pv || (at.idx ? "" : b.pa), !at.idx);
}
function favRow(c, f) {
  const rv = isReview(f.id), n = f.items.length, e = f.items[n - 1], name = rv ? "Review" : f.name, open = () => read(() => E.openFav(f.id));
  const p = entry(c, `<b class="${/[\u0A00-\u0A7F]/.test(name) ? "pa" : ""}">${esc(name)}</b>${n ? `<span class="tm">${n}</span>` : ""}`, e ? esc(itemPlace(e.parts[0].key)) : `<span class="full">${rv ? "Tap a word while reading and its pankti lands here" : "Nothing saved yet"}</span>`,
    open, { "data-k": "fv:" + f.id, "aria-label": `${name}, ${n || "nothing"} saved` }, e && (() => read(() => E.openFavAt(f.id, e.id))));
  if (p) pankti(p, e.parts[0].key, e.parts[0].from, e.pv, true);
}
export function drawYours(pg) {
  const all = goals(), t = today(), add = sheets(m => m.fresh()), g = part(pg, "Daily goals", all.length && "Add", add); all.forEach(G => goalRow(g, G, t));
  if (!all.length) g.appendChild(btn("row gl-0", `<span class="r-t"><b class="lat">Read one Bani many times a day</b><span>Japji Sahib five times, for example</span><span class="textbtn">${ico("plus")}Choose a Bani</span></span>`, add));
  const f = part(pg, "Favourites", "New folder", () => { const x = addFolder(); rename(x.name, "Name this folder", v => renameFolder(x.id, v)); });
  favRow(f, favById(REVIEW) || { id: REVIEW, items: [] }); getFavs().folders.filter(x => !isReview(x.id)).forEach(x => favRow(f, x));
}
