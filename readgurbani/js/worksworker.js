/* The other texts' own thread (works.js, SPEC 9.11): Bhai Gurdas Ji, the Dasam Granth, Bhai Nand Lal Ji and Ardas, read by the same matcher as Search's (the
   reader's vendor/, unedited). The app's own Search (searcher.js) knows nothing of it. Its index is made here from the words alone, a part at a time, so a
   question is answered between two; what has come so far is what it knows. In: {base, vendor, v, files} first; {id, text, n} asks. Out: {id, hits, all}, {in: file} */
let S = null, PM = null, SK = null, M = null, going = null, all = false; const STORE = "rg-texts", pause = () => new Promise(r => setTimeout(r));
const get = u => fetch(u).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r; });
/* a file's name says what is in it, so one that is kept is right for good; those of another day go */
async function file(f) {
  const u = `${S.base}${f}.json?v=${S.files[f]}`, c = await caches.open(STORE).catch(() => null), hit = c && await c.match(u).catch(() => null); if (hit) return hit.json();
  const r = await get(u); if (c) { const k = r.clone(); c.put(u, k).then(async () => { const now = Object.keys(S.files).map(n => `${S.base}${n}.json?v=${S.files[n]}`); for (const q of await c.keys()) if (!now.includes(q.url)) c.delete(q); }).catch(() => {}); } return r.json();
}

/* what the matcher reads, as gurbani-voice-search's build makes it for the Granth: each pankti's words, and for each word, sound and three letters the
   panktis that have it. The weight of a word goes by how rare it is, on the big index's scale, for which the matcher's own measures are set */
const rows = [], words = new Map(), grams = new Map(), sounds = new Map(), said = [], known = new Map(), ends = [], FULL = Math.log(65116), COMMON = 400;
const add = (m, k, i) => { const l = m.get(k); if (l) { if (l[l.length - 1] !== i) l.push(i); } else m.set(k, [i]); };
const word = w => { let k = known.get(w); if (k === undefined) { const f = PM.foldWord(w.replace(/[\u200B-\u200D\uFE00-\uFE0F]/g, "")), r = PM.reciteFold(f); known.set(w, k = r ? [f, r, SK.skelGur(f)] : null); } return k; };
function take(w, unit, L) {
  const from = rows.length; L.forEach((t, k) => {
    if (!t) return; const i = rows.length, W = t.split(/\s+/).map(word).filter(Boolean), r = W.map(x => x[1]), j = r.join("");
    rows.push({ id: i, a: null, b: null, l: k, u: w + ":" + unit, t, f: W.map(x => x[0]), r }); said.push(W.map(x => x[2]).filter(Boolean));
    r.forEach(x => add(words, x, i)); said[i].forEach(x => add(sounds, x, i)); for (let c = 0; c + 3 <= j.length; c++) add(grams, j.substr(c, 3), i);
  });
  /* which pauri (chhand, kabitt) it is in: the number at the end of it */
  let no = ""; for (let i = rows.length - 1; i >= from; i--) { const m = /[।॥]\s*([੦-੯]+)\s*[।॥]\s*$/.exec(rows[i].t); if (m) no = m[1]; ends[i] = no; }
}
function know() {
  const N = rows.length, by = FULL / Math.log(N + 1), weigh = m => { const o = {}; m.forEach((l, k) => { o[k] = [Math.log(1 + N / l.length) * by, l]; }); return o; }, tri = {}; grams.forEach((l, k) => { if (l.length <= COMMON) tri[k] = l; });
  const m = new PM.Matcher(weigh(words), rows, tri), v = weigh(sounds); m._skel = { words: said, vocab: v, vocabWords: Object.keys(v) }; M = m;
}
async function load() {
  if (!PM) { for (const f of ["transliterate", "skeleton", "matcher"]) (0, eval)(await get(`${S.vendor}search-${f}.js?v=${S.v}`).then(r => r.text())); PM = self.PanktiMatcher; SK = self.PanktiSkeleton; }
  for (const f in S.files) { if (load[f]) continue; const T = await file(f); for (const w in T) for (let u = 0, t = Date.now(); u < T[w].length; u++) { take(w, u + 1, T[w][u]); if (Date.now() - t > 24) { await pause(); t = Date.now(); } } load[f] = true; await pause(); know(); self.postMessage({ in: f }); await pause(); }
  all = true;
}
const start = () => going || (going = load().catch(() => { going = null; }));

/* the same words in more than one place are one answer, as in Search's list; a verse's number is no part of them */
function find(text, n) {
  const by = new Map(); for (const r of M ? M.search(text, 60) : []) { const p = rows[r.id], k = p.r.join(" "), g = by.get(k), at = { key: "t:" + p.u, idx: p.l, no: ends[r.id] }; if (g) g.also.push(at); else by.set(k, { ...at, text: p.t, score: r.score, also: [] }); }
  return [...by.values()].slice(0, n);
}
self.onmessage = ({ data: d }) => { if (d.files) { S = d; start(); return; } start(); let hits = []; try { hits = find(d.text, d.n || 8); } catch {} self.postMessage({ id: d.id, hits, all }); };
