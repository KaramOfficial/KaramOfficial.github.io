/* The other texts in Search (SPEC 9.11, DESIGN 5n): Bhai Gurdas Ji's Vaaran and Kabitt Savaiye, the Dasam Granth, Bhai Nand Lal Ji, Ardas. They have a thread of
   their own (worksworker.js), started as Search opens and gone with Search's, so what Search finds in the Granth and the Banis is found as before, as soon as
   before. Each of their panktis stands in that same list, before the first one that fits clearly less. Follow me knows nothing of them; the small search asks for them on one Shabad's page (pramaans.js).
   For anyone else who looks for a pankti: find(text) -> [{key, idx, text, score, where, …}], best first, and open(hit) opens it as its Shabad. */
import { BUILD } from "gr/config.js";
import { bus, esc, cleanText, latinNum, rlog } from "gr/util.js";
import { parseTextId, unitName } from "gr/texts.js";
import { peekItem } from "gr/data.js";
import { fromSearch, look } from "rg/shabad.js";
export const FILES = {"vbg":"1e9b7633c6","more":"2e2cbc4314","dg":"c1ed023abf"};      // each file and what is in it, by tools/works.mjs
const REAL = 0.6, EDGE = 0.05, MOST = 6;      // the reader's own measure of a match that is no guess; how much better one of these has to be to stand before one of Search's own; rows
const $ = id => document.getElementById(id), here = () => document.body.dataset.screen === "search";

/* ---------- its thread ---------- */
let w = null, n = 0, last = null; const wait = new Map();
export function wake() {
  if (w) return; w = new Worker(import.meta.resolve("rg/worksworker.js"), { type: "module" }); w.onerror = () => rest();
  w.onmessage = ({ data: d }) => { if (d.in) { last = null; bus.emit("works"); again(); return; } const ok = wait.get(d.id); wait.delete(d.id); if (ok) ok(d.hits); };
  w.postMessage({ base: new URL("/readgurbani/search/", location.href).href, vendor: new URL("/gurbani-reader/vendor/", location.href).href, v: BUILD, files: FILES });
}
export function rest() { if (w) w.terminate(); w = last = null; wait.forEach(ok => ok([])); wait.clear(); }
/* what fits, and only what is a real match: nothing while the texts are still on their way */
export function find(text, most = MOST) {
  if (last && last.text === text && last.most === most) return last.hits; try { wake(); } catch { return Promise.resolve([]); }
  const id = ++n, hits = new Promise(ok => { wait.set(id, ok); w.postMessage({ id, text, n: most }); }).then(L => L.filter(h => h.score >= REAL).map(h => ({ ...h, where: where(h) }))); last = { text, most, hits }; return hits;
}

/* ---------- where it is from ---------- */
const BY = { vbg: "Bhai Gurdas Ji", ks: "Bhai Gurdas Ji", dg: "Sri Dasam Granth Sahib Ji", gn: "Bhai Nand Lal Ji", dv: "Bhai Nand Lal Ji", jb: "Bhai Nand Lal Ji", zn: "Bhai Nand Lal Ji" };
function parts(h) {
  const { w: k, n: u } = parseTextId(h.key.slice(2)), name = unitName(k, u).replace(/ · \d+$/, ""), no = h.no && latinNum(h.no);
  if (k.id === "dg") { const t = k.toc.filter(([, p, i]) => p < u || p === u && i <= h.idx).pop(); return ["Page " + u, t && t[0]]; }
  if (k.id === "vbg") return [name, no && "Pauri " + no]; if (k.id === "ks") return [no ? "Kabitt " + no : "Kabitt Savaiye"]; return k.id === "dv" ? [k.en, name] : [k.en];
}
export function where(h) {
  const id = h.key.split(":")[1], one = parts(h), more = [...new Set(h.also.map(x => (x.key.split(":")[1] === id ? "" : (BY[x.key.split(":")[1]] || "") + " ") + parts(x)[0]))].map(x => x.trim()).filter(x => x !== one[0]);
  return [BY[id], ...one].filter(Boolean).join(" · ") + (more.length ? " · also in " + more.join(", ") : "");
}
/* it opens as its own Shabad, as Search's own do. Should the words stand elsewhere on that page by now (the reader's text put right since), it goes there */
export async function open(h) {
  rlog("info", "search.open", { text: h.key, line: h.idx }); import("rg/sheets.js").then(m => m.closeSheet()); await fromSearch(h.key, h.idx);
  const it = peekItem(h.key), l = it && it.lines[h.idx], at = it && !(l && l.text === h.text) ? it.lines.findIndex(x => x.text === h.text) : -1; if (at >= 0) await look(h.key, at);
}

/* ---------- in Search's list ---------- */
/* Search's own groups (each {best: {id, score}}) and these, in one order: Search's own as they came. From a few letters nobody can tell (the reader's own
   measure, len < 8): then these come after */
const mix = (g, hits, len) => { const L = [...g], under = len < 8 && g.length ? g[g.length - 1].best.score : 1; hits.map(h => ({ own: h, best: { id: h.key + "/" + h.idx, score: Math.min(h.score - EDGE, under) } })).forEach(x => { let i = L.findIndex(y => !y.own && y.best.score < x.best.score); if (i < 0) i = L.length; L.splice(i, 0, x); }); return L; };
/* Search has drawn its own rows; the others go between them */
export function put(L, len) {
  const box = $("searchResults"), st = $("searchStatus"); if (!box) return; box.querySelectorAll("[data-own]").forEach(x => x.remove()); const rows = [...box.children]; let i = 0, k = 0;
  for (const g of L) {
    if (!g.own) { i++; continue; } const h = g.own, b = document.createElement("button"); b.className = "search-hit"; b.dataset.own = h.key; b.onclick = () => open(h);
    b.innerHTML = `<span class="sh-text">${esc(cleanText(h.text))}</span><span class="sh-meta">${esc(h.where)}</span>`; box.insertBefore(b, rows[i] || null); k++;
  }
  if (k && st && len >= 8) st.textContent = L.length + (L.length === 1 ? " match" : " matches"); else if (k && st && !i) st.textContent = "Best guesses. A few more words would sharpen it:";
}
/* said: Search's groups with these among them, as soon as both are there, but the list waits for these no longer than can be felt */
export const join = (text, g, len) => Promise.race([find(text), new Promise(ok => setTimeout(ok, 250, []))]).then(hits => mix(g, hits, len), () => g);
/* typed: r is what Search's thread gave; the reader draws it, then these come */
let now = null, held = 0; addEventListener("pointerdown", () => { held = Date.now() + 5000; }, true); for (const e of ["pointerup", "pointercancel"]) addEventListener(e, () => { held = Date.now() + 350; }, true);
const typed = () => here() && now && $("searchInput") && $("searchInput").value.trim() === now.text;
export function found(text, r) {
  const by = new Map(); r.raw.forEach((x, i) => { const t = r.rows[i].t; if (!(by.get(t) >= x.score)) by.set(t, x.score); });
  now = { text, len: r.len, g: [...by].map(([t, score]) => ({ best: { id: t, score } })).sort((a, b) => b.best.score - a.best.score).slice(0, 10) }; again();
}
async function again() {
  const x = now; if (!typed()) return; const hits = await find(x.text).catch(() => []); await new Promise(ok => setTimeout(ok)); while (held > Date.now()) await new Promise(ok => setTimeout(ok, 60));      // never under a finger
  if (x === now && typed()) put(mix(x.g, hits, x.len), x.len);
}
bus.on("search:left", () => { now = null; });
