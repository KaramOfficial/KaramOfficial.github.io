/* The small search's own matching (DESIGN 5g). No page, no state. Search's matcher
   (the reader's vendor/search-matcher.js) reads an index made for the whole Granth;
   here the same matcher is given an index of only the lines that are open. */

/* lines: [{ key, idx, text }]. The weight of a word goes by how rare it is among them,
   on the scale of the big index, since the matcher's own thresholds are set for that */
export function indexOf(PM, lines) {
  const words = {}, grams = {}, rows = [], add = (o, k, i) => (o[k] = o[k] || []).push(i);
  lines.forEach((l, i) => {
    const p = PM.foldHeardPairs(l.text); if (!p.length) return; const r = p.map(x => x.rec), j = r.join(""), g = new Set();
    rows[i] = { id: i, a: null, b: l.key, l: l.idx, t: l.text, f: p.map(x => x.pre), r };
    new Set(r).forEach(w => add(words, w, i)); for (let k = 0; k + 3 <= j.length; k++) g.add(j.substr(k, 3)); g.forEach(x => add(grams, x, i));
  });
  const N = Math.log(lines.length + 1) || 1, vocab = {}; for (const w in words) vocab[w] = [Math.log((lines.length + 1) / words[w].length) * 11 / N, words[w]];
  const m = new PM.Matcher(vocab, rows, grams); return text => m.search(text, 300).map(x => ({ key: lines[x.id].key, idx: lines[x.id].idx, eid: lines[x.id].eid, text: x.text, score: x.score, at: x.id }));
}
/* enough typed to look for: three English letters, or two sounds of Gurmukhi */
export const enough = text => /[a-z]/i.test(text) ? text.replace(/[^a-z]/gi, "").length > 2 : (text.match(/[\u0A05-\u0A39\u0A59-\u0A5E\u0A72-\u0A74]/g) || []).length > 1;
/* the good matches of a list, best first: near the best one, and never a guess */
export function good(hits) { const top = hits.reduce((n, h) => Math.max(n, h.score), 0); return hits.filter(h => h.score >= Math.max(0.65, top - 0.12)); }
