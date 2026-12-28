/* A number typed in Search (SPEC 9.7; Karam, 28 December): the places that have it, each in its own text's limits. The Ang, the Bani's own count
   where it has one (a pauri, a chhand, an Ashtpadi), Bhai Gurdas Ji's Vaar and the Dasam Granth's page. Where a pauri begins is read from the
   Bani's own numbers as it is pressed, so nothing is loaded to show the list. */
import { paNum, latinNum } from "gr/util.js";
import { ANG_MAX, baniById } from "gr/config.js";
import { getItem, baniKey, angKey } from "gr/data.js";
import { workById } from "gr/texts.js";
import * as E from "gr/engine.js";
import { partOf } from "rg/raags.js";
import { fromSearch } from "rg/shabad.js";
/* [Bani, what it counts, how many, which of a line's numbers is that count] */
export const COUNTS = [["japji", "Pauri", 38, 0], ["jaap", "Chhand", 199, 0], ["tav", "Savaiya", 10, 0], ["anand", "Pauri", 40, 0], ["sukhmani", "Ashtpadi", 24, 1], ["asa", "Pauri", 24]];
const numbers = t => [...t.matchAll(/॥\s*([੦-੯]+)\s*(?=॥)/g)].map(m => +latinNum(m[1]));
/* the first pankti of number n: after the one before it ends (an Ashtpadi: its Salok); in Asa Di Vaar, under its own heading */
export function begins(lines, which, n) {
  let i = 0;
  if (which === undefined) { let k = 0; i = lines.findIndex(l => l.hdr && /^ਪਉੜੀ/.test(l.text) && ++k === n); if (i < 0) return -1; }
  else { const a = lines.map((l, j) => [j, numbers(l.text)[which]]).filter(x => x[1]), at = a.findIndex((x, j) => x[1] === n && (!a[j + 1] || a[j + 1][1] !== n)); if (at < 0) return -1; i = at ? a[at - 1][0] + 1 : 0; if (which) for (let j = a[at][0]; j > i; j--) if (lines[j].hdr && /^ਸਲੋਕੁ/.test(lines[j].text)) i = j; }
  while (lines[i + 1] && lines[i].hdr) i++; return i;
}
export const numberIn = q => { const m = /^\s*(?:ang\s*|ਅੰਗ\s*)?([0-9੦-੯]{1,4})\s*$/i.exec(q); return m ? +latinNum(m[1]) : null; };
/* [name, what, go] */
export function places(n) {
  const out = [], dg = workById("dg"), vg = workById("vbg");
  if (n >= 1 && n <= ANG_MAX) { const p = partOf(n); out.push(["ਅੰਗ " + paNum(n), "Sri Guru Granth Sahib Ji · " + p[1], () => E.openTarget(angKey(n), 0)]); }
  for (const [id, what, most, which] of COUNTS) if (n >= 1 && n <= most) out.push([baniById(id).pa, what + " " + n, async () => { const it = await getItem(baniKey(id)), i = begins(it.lines, which, n); return fromSearch(baniKey(id), Math.max(0, i)); }]);
  const v = vg && vg.units ? vg.units.findIndex(t => new RegExp("^Vaar " + n + "( |$)").test(t)) : -1; if (v >= 0) out.push([vg.pa, "Vaar " + n, () => E.openText("vbg", v + 1, 0)]);
  if (dg && n >= 1 && n <= dg.n) out.push([dg.pa, "Page " + n, () => E.openText("dg", n, 0)]);
  return out;
}
/* under the box, in place of its line of words: the Ang first, the others two in a row */
export function show(box, q, row) {
  const n = numberIn(q), on = n !== null, was = box.dataset.n || ""; if (String(on ? n : "") === was) return on; box.dataset.n = on ? n : ""; box.innerHTML = ""; if (!on) return false;
  const l = places(n); if (!l.length) { box.innerHTML = `<p class="search-status">Angs go from 1 to ${ANG_MAX}.</p>`; return true; }
  const g = document.createElement("div"); g.className = "grid"; l.forEach((x, i) => (i || !x[0].startsWith("ਅੰਗ") ? g : box).appendChild(row(...x))); if (g.children.length) box.appendChild(g); return true;
}
