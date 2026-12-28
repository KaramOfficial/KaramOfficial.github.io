/* Search's own thread, and its words kept on the phone (SPEC 9.6). The reader's matcher (its vendor/, unedited) over the reader's index: the same
   answers, but nothing on the page waits for them. The index is 7.8 MB as it travels; it comes once, and is kept in a store of its own
   ("rg-search-…", the version in its name) which is taken whole or not at all, so two versions never mix. No imports: a worker has no import map.
   In: {base, vendor, v} first, where things are; {id, text, n} asks (no text: only be ready); {id, keep} fetches what isn't kept, and says when it is. */
let BASE = "", VENDOR = "", V = "", all = ""; const NAME = "rg-search-", DAY = 864e5;
const get = (u, o) => fetch(u, o).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r; });
/* the store that holds every file, if there is one */
let store; const kept = () => store || (store = (async () => { try { for (const k of await caches.keys()) if (k.startsWith(NAME)) { const c = await caches.open(k); if (await c.match(all)) return c; } } catch {} return null; })());
const json = async f => { const c = await kept(), r = c && await c.match(BASE + f).catch(() => null); return (r || await get(BASE + f)).json(); };

/* ---------- ready ---------- */
let ready = null, whole = null, shards = [], matcher = null; const rows = [], got = {}, pause = () => new Promise(r => setTimeout(r));
async function load() {
  for (const f of ["transliterate", "skeleton", "matcher"]) (0, eval)(await get(VENDOR + "search-" + f + ".js?v=" + V).then(r => r.text()));
  /* the sound of a word is worked out once, not each time it stands in the Granth: from its first letters or in English, the first search is there in half the time */
  const S = self.PanktiSkeleton, f = S.skelGur, m = new Map(); S.skelGur = w => { let r = m.get(w); if (r === undefined) m.set(w, r = f(w)); return r; };
  const [man, vocab, tri] = await Promise.all(["manifest", "vocab", "trigrams"].map(n => json(n + ".json"))); let next = 0;
  shards = man.shards.map(s => { const o = { file: s.file, from: next, to: next + s.panktis - 1 }; next += s.panktis; return o; });
  matcher = new self.PanktiMatcher.Matcher(vocab, rows, tri);
}
const shard = f => got[f] || (got[f] = json(f).then(l => { l.forEach(r => { rows[r.id] = r; }); matcher._skel = null; }).catch(e => { delete got[f]; throw e; }));
/* the rest of the text and the sounds of its words, a part at a time, so a search asked for meanwhile is answered between two */
const rest = () => whole || (whole = (async () => { for (const s of shards) { await shard(s.file); for (let i = s.from; i <= s.to; i++) if (rows[i] && rows[i].f) rows[i].f.forEach(self.PanktiSkeleton.skelGur); await pause(); } matcher.skeletonIndex(); })().catch(() => { whole = null; }));

async function find(text, n) {
  const PM = self.PanktiMatcher, heard = PM.foldHeard(text), need = new Set();
  if (PM.hasLatinToken(text)) shards.forEach(s => need.add(s.file)); else matcher.candidates(heard).forEach(i => { const s = shards.find(x => i >= x.from && i <= x.to); if (s) need.add(s.file); });
  await Promise.all([...need].map(shard));
  const raw = matcher.search(text, n).filter(r => rows[r.id]); return { raw, rows: raw.map(r => ({ id: r.id, t: rows[r.id].t })), len: heard.join("").length };
}

/* ---------- kept ---------- */
async function keep() {
  const c = await kept(), a = c && await (await c.match(all)).json(); if (a && Date.now() - a.at < DAY) return;
  const man = await get(BASE + "manifest.json", { cache: "no-cache" }), tag = (man.headers.get("etag") || man.headers.get("last-modified") || "1").replace(/\W/g, ""), mark = x => x.put(all, new Response(JSON.stringify({ at: Date.now(), tag })));
  if (a && a.tag === tag) return mark(c);
  const x = await caches.open(NAME + tag), files = (await man.clone().json()).shards.map(s => s.file); await x.put(BASE + "manifest.json", man);
  for (const f of ["vocab.json", "trigrams.json", ...files]) if (!await x.match(BASE + f)) await x.put(BASE + f, await get(BASE + f, { cache: a ? "no-cache" : "default" }));
  await mark(x); for (const k of await caches.keys()) if (k.startsWith(NAME) && k !== NAME + tag) await caches.delete(k);
}

self.onmessage = async ev => {
  const { id, text, n, keep: k, base, vendor, v } = ev.data; if (base) { BASE = base; VENDOR = vendor; V = v; all = base + "@all"; return; }
  try {
    if (k) { await keep(); self.postMessage({ id, ok: true }); return; }
    ready = ready || load().catch(e => { ready = null; throw e; }); await ready;
    self.postMessage({ id, ...(text ? await find(text, n || 30) : { ok: true }) }); if (!text) rest();
  } catch (e) { self.postMessage({ id, err: String(e && e.message || e) }); }
};
