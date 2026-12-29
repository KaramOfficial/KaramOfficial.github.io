/* Before anything is typed in Search: what was searched for lately (DESIGN 5n) */
import { bus, esc } from "gr/util.js";
import { h } from "rg/screens.js";
import { ico, showFloat } from "rg/ui.js";
import { finds, drop, clear } from "rg/finds.js";

const btn = (cls, html, run, more = {}) => h("button", { class: cls, on: { click: run }, ...more }, html), undo = (said, back) => showFloat(said, [["Undo", back]], 7000, "finds");
let box = null, run = null;
function draw() {
  if (!box) return; const L = finds(); box.innerHTML = ""; if (!L.length) return;
  const t = h("h2", {}, "<span>Recent</span>"), c = h("div", { class: "day-c" }); t.appendChild(btn("textbtn", "Clear", () => undo("Recent searches cleared", clear())));
  L.forEach(x => { const q = x[0], r = h("div", { class: "row-w" }); r.append(btn("row", `<span class="r-t${/[\u0A00-\u0A7F]/.test(q) ? " gb" : ""}">${esc(q)}</span>`, () => run(q)), btn("ic", ico("close"), () => undo("Removed", drop(x)), { "aria-label": "Remove " + q })); c.appendChild(r); });
  box.append(t, c);
}
bus.on("finds", () => { if (box && box.isConnected) draw(); });
export function recent(el, go) { box = el; run = go; draw(); }
