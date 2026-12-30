/* TinyASR's thread (js/tinyworker.js) in Node: the real engine and the real files of tiny/, a store and a page made up around it.
   thread({ fetchFails, cut, old, store }) → { post, on, said, asked, store }. Used by test-tiny.mjs */
import fs from "fs"; import vm from "vm"; const R = new URL("..", import.meta.url);
export const memory = (S = new Map()) => ({ S, open() {
  const r = {}, later = f => setTimeout(f, 0);
  const transaction = () => { const t = {}, todo = [], ask = f => { const q = {}; todo.push(() => { q.result = f(); }); return q; };
    later(() => { try { todo.forEach(f => f()); } catch (e) { t.error = e; if (t.onabort) t.onabort(); return; } if (t.oncomplete) t.oncomplete(); });
    t.objectStore = () => ({ get: k => ask(() => S.get(k)), put: (v, k) => ask(() => { if (S.full) throw new Error("The current transaction exceeded its quota limitations."); S.set(k, v); }), delete: k => ask(() => { S.delete(k); }), clear: () => ask(() => { S.clear(); }), getAllKeys: () => ask(() => [...S.keys()]) }); return t; };
  r.result = { createObjectStore() {}, close() {}, transaction }; later(() => r.onsuccess && r.onsuccess()); return r;
} });
export function thread({ store = memory(), fails = () => false, relaxed = true } = {}) {
  const said = [], asked = [], T = { said, asked, store, on: () => {} }, self = {}, W = relaxed ? WebAssembly : { ...WebAssembly, instantiate: WebAssembly.instantiate, validate: b => b.byteLength !== 881201 && WebAssembly.validate(b) };
  const fetch = async u => { asked.push(u); const f = u.split("?")[0].replace("/readgurbani/", ""), how = fails(f); if (how === "net") throw new TypeError("Failed to fetch"); let b = fs.readFileSync(new URL(f, R)); if (how === "cut") b = b.subarray(0, 1000); return new Response(b); };
  vm.runInNewContext(fs.readFileSync(new URL("js/tinyworker.js", R), "utf8"), { self, fetch, indexedDB: store, WebAssembly: W, performance, setTimeout, TextEncoder, TextDecoder, Response, Blob, DecompressionStream, Uint8Array, Float32Array, Promise, Error, postMessage: m => { said.push(m); T.on(m); } });
  T.post = data => self.onmessage({ data }); T.until = async f => { for (let i = 0; i < 3000; i++) { const m = said.find(f); if (m) return m; await new Promise(r => setTimeout(r, 10)); } throw new Error("never: " + f); }; return T;
}
