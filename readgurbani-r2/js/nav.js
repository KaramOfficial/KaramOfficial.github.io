/* Back. Newest layer last: { id, back } an open thing (the page over Today,
   a tab, a sheet), { ctx } a reading left for another inside the page. The
   browser's history holds one entry of ours while there is a layer, so with
   none left Back leaves the app. The engine calls setCtxBack and
   noteCtxSwitch; the rest is r2's. */
let layers = [], armed = false, trimming = false, backing = false, enter = null, valid = () => true, settleT = 0;
const arm = () => { if (!armed && !trimming) try { history.pushState({ r2: 1 }, ""); armed = true; } catch {} };
function settle() {
  clearTimeout(settleT);
  settleT = setTimeout(() => { if (layers.length || !armed || trimming) return; trimming = true; armed = false; try { history.back(); } catch { trimming = false; } }, 0);
}
function pop() {
  let l;
  while ((l = layers.pop())) {
    if (l.id) { l.back(); break; }
    if (valid(l.ctx) && enter) { backing = true; Promise.resolve(enter(l.ctx)).finally(() => { backing = false; }); break; }
  }
  if (layers.length) arm();
}
window.addEventListener("popstate", () => { armed = false; if (trimming) { trimming = false; if (layers.length) arm(); return; } pop(); });
export function setCtxBack(fn, ok) { enter = fn; valid = ok || valid; }
export function noteCtxSwitch(from, to) {
  if (backing || !from || from === to || !layers.some(l => l.id === "page")) return;
  const i = layers.map(l => l.ctx).lastIndexOf(to);
  layers = i >= 0 ? layers.filter((l, j) => !(l.ctx && j >= i)) : layers.concat({ ctx: from });
}
export function openSurface(id, back) { layers = layers.filter(l => l.id !== id); layers.push({ id, back }); arm(); }
export function closeSurface(id) { const n = layers.length; layers = layers.filter(l => l.id !== id); if (n !== layers.length && !layers.length) settle(); }
export function clearLayers() { layers = []; settle(); }
export function back() { if (armed) { try { history.back(); return; } catch {} } pop(); }
/* a reload leaves our entry behind with nothing to go back to */
if (history.state && history.state.r2) armed = true;
