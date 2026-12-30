/* TinyASR's own thread (SPEC 3.8): brings its files, keeps them on the phone, and turns sound into words. Nothing goes out: it only ever fetches the four
   files of /readgurbani/tiny/. They stand in a store of their own (not a cache: the reader next door clears those on this address when it changes).
   In: {do: "bring" | "load" | "drop"}, {do: "open", id}, {do: "hear", id, x}, {do: "close"}. Out: {is: "part", n, all}, {is: "kept"}, {is: "ready", ms, wasm}, {is: "words", id, ev, ms}, {is: "gone"},
   {is: "bad", at, why}. No imports: a worker has no import map. */
const HOME = "/readgurbani/tiny/", TAG = "c2e03f2", FILES = [["pa.tzf.gz", 38290793], ["vad.onnx.gz", 1936861], ["tinyasr-relaxed.wasm", 881201]], PLAIN = ["tinyasr.wasm", 885977], ALL = FILES.reduce((n, f) => n + f[1], 0);
const say = (is, more) => postMessage({ is, ...more });

/* ---------- kept ---------- */
const db = () => new Promise((ok, no) => { const r = indexedDB.open("rg-tiny", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onerror = r.onblocked = () => no(r.error || new Error("no store")); r.onsuccess = () => ok(r.result); });
async function store(mode, f) { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction("f", mode), r = f(t.objectStore("f")); t.oncomplete = () => ok(r && r.result); t.onabort = t.onerror = () => no(t.error); }); } finally { d.close(); } }
const name = f => TAG + "/" + f, read = f => store("readonly", s => s.get(name(f)));
async function fetched(f, size, part) {
  const r = await fetch(HOME + f + "?v=" + TAG, { cache: "no-store" }); if (!r.ok) throw new Error("HTTP " + r.status + " " + f);
  const b = new Uint8Array(size), g = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await g.read(); if (done) break; if (n + value.length > size) throw new Error("not the file: " + f); b.set(value, n); n += value.length; part(value.length); }
  if (n !== size) throw new Error("cut short: " + f); return b.buffer;
}
/* each file is written down once all of it is here; one that came before a break is not fetched again */
async function bring() {
  let got = 0, told = 0; const part = n => { got += n; if (got - told > 4e5 || got === ALL) { told = got; say("part", { n: got, all: ALL }); } }; const old = await store("readonly", s => s.getAllKeys());
  for (const [f, size] of FILES) {
    if (old.includes(name(f))) { part(size); continue; } let b = await fetched(f, size, part), as = f;
    if (/relaxed/.test(f) && !WebAssembly.validate(b)) { b = await fetched(...PLAIN, () => {}); if (!WebAssembly.validate(b)) throw new Error("no wasm"); }      // an older browser: the plain one, under the same name
    await store("readwrite", s => s.put(b, name(as)));
  }
  await store("readwrite", s => { old.filter(k => !k.startsWith(TAG)).forEach(k => s.delete(k)); }); say("kept");
}

/* ---------- the engine ---------- */
let x = null, M = 0, S = 0, now = 0; const mem = () => new Uint8Array(x.memory.buffer);
const put = b => { const p = x.tinyasr_alloc(b.length); mem().set(b, p); return p; }, str = p => { const m = mem(); let e = p; while (m[e]) e++; return new TextDecoder().decode(m.slice(p, e)); };
async function open(b) { const u = new Uint8Array(b); return u[0] === 0x1f && u[1] === 0x8b ? new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()) : u; }
async function load() {
  const t = performance.now(), [asr, vad, code] = await Promise.all(FILES.map(f => read(f[0]))); if (!asr || !vad || !code) throw Object.assign(new Error("not kept"), { at: "gone" });
  x = (await WebAssembly.instantiate(code, { env: { now: () => performance.now() / 1000 } })).instance.exports; const a = await open(asr), v = await open(vad), pa = put(a), pv = put(v), e = x.tinyasr_alloc(256); mem()[e] = 0;
  M = x.tinyasr_load(pa, a.length, pv, v.length, e, 256); x.tinyasr_dealloc(pa, a.length); x.tinyasr_dealloc(pv, v.length); const why = str(e); x.tinyasr_dealloc(e, 256); if (!M) throw new Error(why || "no model");
  say("ready", { ms: Math.round(performance.now() - t), wasm: code.byteLength === FILES[2][1] ? "relaxed" : "plain" });
}
const shut = () => { if (S) x.tinyasr_session_free(S); S = now = 0; };
function begin(id) {
  shut(); const l = new TextEncoder().encode("pa\0"), p = put(l), e = x.tinyasr_alloc(512); mem()[e] = 0; S = x.tinyasr_session_new(M, p, x.tinyasr_clock(), 1, 1, e, 512);      // greedy, and light on the phone: the fewest seconds behind, on a slow one above all
  const why = str(e); x.tinyasr_dealloc(p, l.length); x.tinyasr_dealloc(e, 512); if (!S) throw new Error(why || "no session"); now = id;
}
function hear(id, a) {
  if (!S || id !== now) return; const t = performance.now(), p = x.tinyasr_alloc(a.length * 4); new Float32Array(x.memory.buffer, p, a.length).set(a);
  const ev = JSON.parse(str(x.tinyasr_session_push(S, p, a.length))); x.tinyasr_dealloc(p, a.length * 4); say("words", { id, ev, ms: performance.now() - t });
}
let turn = Promise.resolve();
self.onmessage = e => { const m = e.data; turn = turn.then(async () => {
  try { if (m.do === "bring") await bring(); else if (m.do === "load") await load(); else if (m.do === "open") begin(m.id); else if (m.do === "hear") hear(m.id, m.x); else if (m.do === "close") shut(); else if (m.do === "drop") { await store("readwrite", s => s.clear()); say("gone"); } }
  catch (err) { say("bad", { at: err.at || m.do, why: String(err && err.message || err) }); }
}); };
