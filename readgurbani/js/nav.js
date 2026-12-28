/* Back (the phone's own, or a browser's). Stands in for the reader's nav.js
   with the same exports, for an app that has a Home:
     Home  ← a tab  ·  Home  ← the reading page ← another reading ← a sheet
   One stack, newest last; the browser's history holds one entry of ours while
   there is something to go back to, so Back on Home leaves the app. */
import { bus } from "gr/util.js";

let layers = [], armed = !!(history.state && history.state.rgBack), trimming = false, backing = false;
let ctxBack = null, ctxValid = () => true;
/* reading, or on a screen opened from the reading page (Search) */
const reading = () => layers.some(l => l.id === "read");

function arm() { if (armed || trimming) return; try { history.pushState({ rgBack: 1 }, ""); armed = true; } catch {} }
let settleT = 0;
function settleSoon() {
  clearTimeout(settleT);
  settleT = setTimeout(() => {
    if (layers.length || !armed || trimming) return;
    if (document.readyState !== "complete") { addEventListener("load", settleSoon, { once: true }); return; }      // opened again on an entry of ours: no step back while the page is still coming
    trimming = true; armed = false; try { history.back(); } catch { trimming = false; }
  }, 0);
}
function drop(pred) { const n = layers.length; layers = layers.filter(l => !pred(l)); if (layers.length !== n && !layers.length) settleSoon(); }
window.addEventListener("popstate", () => {
  armed = false;
  if (trimming) { trimming = false; if (layers.length) arm(); return; }
  goBack();
});
function goBack() {
  let l;
  while ((l = layers.pop())) {
    if (l.kind === "surface") { l.back(); break; }
    if (ctxValid(l.ctx) && ctxBack) { backing = true; Promise.resolve(ctxBack(l.ctx)).finally(() => { backing = false; }); break; }
  }
  bus.emit("back");
  if (layers.length) arm();
}
export function setCtxBack(enter, valid) { ctxBack = enter; ctxValid = valid || ctxValid; }
/* one reading left for another while reading (a Paath for a folder, say). From
   Home or a tab nothing is kept: Back from there is Home */
export function noteCtxSwitch(from, to) {
  if (backing || !from || from === to || !reading()) return;
  const i = layers.map(l => l.ctx || null).lastIndexOf(to);
  if (i >= 0) layers = layers.filter((l, j) => !(l.kind === "ctx" && j >= i));
  else layers.push({ kind: "ctx", ctx: from });
  if (layers.length) arm();
}
export function openSurface(id, back) { drop(l => l.id === id); layers.push({ kind: "surface", id, back }); arm(); }
export function closeSurface(id) { drop(l => l.kind === "surface" && l.id === id); }
/* the page changed screens by itself: only this one layer is left (or none) */
export function resetTo(id, back) { layers = []; if (id) openSurface(id, back); else settleSoon(); }
export function back() { if (armed) { try { history.back(); return; } catch {} } goBack(); }
export function backTarget() { return null; }
export function switchLayers(ls) { return ls; }
