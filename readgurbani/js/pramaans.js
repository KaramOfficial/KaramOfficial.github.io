/* Pramaans by hand (SPEC 3.12e, DESIGN 5q "By hand"; Karam, 30 December: "someone inside shabad mode can pin a pankti and can search for pramaans and display them manually as well"). In Shabad view the
   title bar's search has a round + beside each pankti: it stands on the pill then, with Follow me or without (over.js), and stays with this Shabad on this phone, as the pins do. */
import { bus, ls, esc, cleanText, paNum } from "gr/util.js";
import { getItem } from "gr/data.js";
import * as One from "rg/shabad.js";
import { ico, placeName } from "rg/ui.js";
import { choose } from "rg/over.js";

const css = document.createElement("style"); css.textContent = `
#fdList .fdr{display:flex;align-items:center}#fdList .fdr + .fdr{border-top:1px solid var(--rule)}#fdList .fdr .fd{flex:1;min-width:0;border:0;padding-right:6px}
#fdList .fdr .far,#fdList .fdr .far .gb,#fdList .fdr .far small{display:block}#fdList .fdr .far small{line-height:1.4;padding-bottom:3px}
#fdList .add{flex:none;width:52px;min-height:52px;padding:0;gap:0;border:0;align-items:center;justify-content:center;align-self:stretch}#fdList .add:active{background:none}
#fdList .add span{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--wash);color:var(--ink);transition:background .15s}#fdList .add svg{width:16px;height:16px}
#fdList .add[aria-pressed=true] span{background:var(--act);color:var(--on-act)}html:not(.night,.sepia) #fdList .add[aria-pressed=true] span{background:var(--gold);color:#12306b}html.night #fdList .add[aria-pressed=true] span{background:var(--wash);color:var(--mark)}`;
document.head.appendChild(css);

/* kept by the Shabad's first line: { "a:671/4": { p: [[key, idx], …] as they were added, t } } */
const KEY = "rg-pramaans", MOST = 200, EACH = 12, all = () => { const o = ls.get(KEY, null); return o && typeof o === "object" ? o : {}; };
let id = "", mine = [];
const is = (a, b) => a.key === b.key && a.idx === b.idx, now = () => { const P = One.parts(); return P ? P[0].key + "/" + P[0].from : ""; };
/* the Shabad on the page has its own; folded till he opens them, for he came to read */
export function look() { const n = One.viewing() && !One.parts() ? id : now(); if (n === id) return; id = n; const x = id && all()[id]; mine = x && Array.isArray(x.p) ? x.p.map(([key, idx]) => ({ key, idx })) : []; choose(mine, 0, false); }
["ctx:entered", "landed", "stream:changed", "stream:mounted"].forEach(e => bus.on(e, () => setTimeout(look, 0)));
function set(h, on) {
  look(); if (!id) return false; mine = mine.filter(p => !is(p, h)); if (on) mine = [...mine, { key: h.key, idx: h.idx }].slice(-EACH);
  const o = all(); if (mine.length) o[id] = { p: mine.map(p => [p.key, p.idx]), t: Date.now() }; else delete o[id];
  const ks = Object.keys(o); if (ks.length > MOST) ks.sort((a, b) => (o[a].t || 0) - (o[b].t || 0)).slice(0, ks.length - MOST).forEach(k => delete o[k]); ls.set(KEY, o);
  if (on) choose(mine, mine.length - 1, true); else choose(mine); return true;
}

/* the search's row: the pankti, a press opens it as ever; and the + or the check beside it. One of this Shabad's own is no Pramaan */
const own = h => (One.parts() || []).some(p => p.key === h.key && h.idx >= p.from && h.idx <= p.to);
export function row(b, h) {
  const r = document.createElement("div"), a = document.createElement("button"), c = document.createElement("span"); r.className = "fdr"; r.appendChild(b); look(); if (!id || own(h)) return r;
  const show = () => { const on = mine.some(p => is(p, h)); a.setAttribute("aria-pressed", String(on)); a.setAttribute("aria-label", on ? "Take this Pramaan off" : "Add as a Pramaan"); c.innerHTML = ico(on ? "check" : "plus"); };
  a.className = "add"; a.type = "button"; a.appendChild(c); show(); a.addEventListener("click", () => { set(h, !mine.some(p => is(p, h))); show(); }); r.appendChild(a); return r;
}
/* those there are, for the list before anything is typed */
export async function there() {
  look(); return (await Promise.all(mine.map(async p => { const it = await getItem(p.key).catch(() => null), l = it && it.lines[p.idx]; return l && { ...p, text: l.text, where: p.key[0] === "a" ? "" : placeName(p.key) }; }))).filter(Boolean);
}
/* Bhai Gurdas Ji's Vaaran and the others Search has (works.js): Pramaans are often theirs */
export const more = text => import("rg/works.js").then(w => w.find(text, 6)).catch(() => []);
export const rest = () => { if (document.body.dataset.screen !== "search") import("rg/works.js").then(w => w.rest(), () => {}); };
