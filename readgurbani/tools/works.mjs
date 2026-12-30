/* The other texts as Search reads them (SPEC 9.11): GR=<gurbani-reader> GS=<gurbani-voice-search> node tools/works.mjs
   search/vbg.json, more.json, dg.json: {work: [[pankti or 0, …] for each unit]}, every pankti at the place it has in the reader's data/texts. 0 is what Search
   passes over: a bare heading, a link to a Bani, and a pankti that one of the app's Banis has already (Rehraas Sahib and Chaupai Sahib, their spelling
   aside), so nothing is found twice. Writes each file's name, by what is in it, into js/works.js. To be run again when the reader's texts change;
   test-works.mjs says when that was forgotten. `node tools/works.mjs look` only says what is left out. */
import fs from "fs"; import crypto from "crypto"; const { GR, GS } = process.env, R = new URL("..", import.meta.url).pathname, src = fs.readFileSync(GR + "/js/data.js", "utf8");
const isHeader = await import("data:text/javascript;base64," + Buffer.from(src.slice(src.indexOf("const HEAD_STRONG"), src.indexOf("const isMool"))).toString("base64")).then(m => m.isHeader);
const WORKS = JSON.parse(/WORKS = (\[.*\]);/.exec(fs.readFileSync(GR + "/js/texts.js", "utf8"))[1]), only = t => t.replace(/[^\u0A05-\u0A39\u0A3E-\u0A4D\u0A59-\u0A5E\u0A70-\u0A75]/g, "");
export const FILES = { vbg: ["vbg"], more: ["ks", "gn", "dv", "jb", "zn", "ardas"], dg: ["dg"] };
/* the Banis' own panktis that are from the Dasam Granth */
const theirs = [...new Set(JSON.parse(fs.readFileSync(GS + "/data/shard-banis.json")).filter(r => r.src === "D" && !isHeader(r.t)).map(r => only(r.t)))].filter(t => t.length > 7), same = new Set(theirs);
function near(a, b, most) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; let low = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); low = Math.min(low, c[j]); } if (low > most) return false; p = c; } return p[b.length] <= most; }
const bag = t => { const m = new Uint8Array(128); for (const c of t) m[c.charCodeAt(0) & 127]++; return m; }, bags = theirs.map(bag);
const almost = n => { if (n.length < 16) return false; const g = bag(n); return theirs.some((b, i) => { const most = Math.floor(Math.max(n.length, b.length) * 0.2); if (Math.abs(n.length - b.length) > most) return false; let d = 0; for (let k = 0; k < 128; k++) d += Math.abs(g[k] - bags[i][k]); return d <= 2 * most && near(n, b, most); }); };
/* the same letters: the same pankti. Nearly the same: only in a passage that has one with the same letters, for much in the Dasam Granth is alike and is not one */
function had(L) { const n = L.map(t => typeof t === "string" ? only(t) : ""), is = n.map(x => same.has(x) ? 2 : almost(x) ? 1 : 0); for (let on = true; on;) { on = false; is.forEach((x, i) => { if (x === 1 && [-2, -1, 1, 2].some(d => is[i + d] === 2)) { is[i] = 2; on = true; } }); } return is.map(x => x === 2); }
export function build() {
  const out = {}, left = { had: [], head: 0, link: 0 }; for (const f in FILES) { out[f] = {}; for (const w of FILES[f]) out[f][w] = Array.from({ length: WORKS.find(x => x.id === w).n }, (_, i) => { const L = JSON.parse(fs.readFileSync(`${GR}/data/texts/${w}/${i + 1}.json`)).l, h = f === "dg" ? had(L) : []; return L.map((t, k) => {
    if (typeof t !== "string") { left.link++; return 0; } if (!only(t) || isHeader(t)) { left.head++; return 0; } if (h[k]) { left.had.push([`${w}:${i + 1}/${k}`, t]); return 0; } return t; }); }); }
  return { out, left };
}
export const name = s => crypto.createHash("sha256").update(s).digest("hex").slice(0, 10);
if (process.argv[1] && process.argv[1].endsWith("/works.mjs")) {
  const { out, left } = build(), F = {}; console.log("headings", left.head, "links", left.link, "in the Banis already", left.had.length);
  if (process.argv[2] === "look") left.had.forEach(x => console.log(x[0], same.has(only(x[1])) ? "=" : "~", x[1]));
  else { for (const f in out) { const s = JSON.stringify(out[f]); F[f] = name(s); fs.writeFileSync(`${R}search/${f}.json`, s); } const p = R + "js/works.js"; if (fs.existsSync(p)) fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace(/FILES = \{.*?\}/, () => "FILES = " + JSON.stringify(F))); console.log(F); }
}
