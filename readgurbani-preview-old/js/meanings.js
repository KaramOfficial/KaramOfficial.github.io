/* The English meaning of one pankti, for the pankti sheet. The translations
   are the reader's own (its Search by meaning, SPEC §7.14): 500 panktis a
   file, fetched only when a pankti is opened. meaning-map.json says which
   file holds which Ang or Bani; if the reader's set is ever rebuilt with
   another count, the map no longer fits and no meaning is shown, never a
   wrong one. */
const DOCS = "/gurbani-reader/meaning/";
let mapP = null; const shards = {};
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
function map() {
  return mapP || (mapP = Promise.all([json("/readgurbani-preview-old/meaning-map.json"), json(DOCS + "index.json")])
    .then(([m, ix]) => m.n === ix.docs.n ? { m, credit: ix.english } : null).catch(e => { mapP = null; throw e; }));
}
export async function meaningOf(key, idx) {
  const x = await map(); if (!x) return null;
  const list = key.startsWith("a:") ? x.m.a[+key.slice(2) - 1] : key.startsWith("b:") ? x.m.b[key.slice(2)] : null;
  for (const n of list || []) {
    const rows = await (shards[n] || (shards[n] = json(DOCS + "docs/" + n + ".json").catch(e => { delete shards[n]; throw e; })));
    const r = rows.find(d => d[0].some(([k, i]) => k === key && i === idx));
    if (r) {
      const dasam = !r[0].some(([k]) => k.startsWith("a:")) && ["jaap", "tav", "chaupai"].includes(key.slice(2));
      return { en: r[2].replace(/\s*\|\|.*$/, "").replace(/\s*~\s*$/, "").replace(/\s+\d+(\.\d+)+\.?$/, ""), by: dasam ? x.credit.dasam : x.credit.sggs };
    }
  }
  return null;
}
