/* The page's side of Search's thread (searcher.js, SPEC 9.6): started as Search opens, gone some minutes after its last use, so it holds no memory
   while he reads. Once a day, when the app has stood open for a while, it sees to it that the index is on the phone. */
import { SEARCH_BASE, BUILD } from "gr/config.js";
import { bus, ls } from "gr/util.js";
import { searchWith } from "gr/search.js";
import * as Works from "rg/works.js";
let w = null, n = 0, restT = 0; const wait = new Map(), REST = 240000;
function drop(why) { if (w) w.terminate(); w = null; Works.rest(); wait.forEach(p => p.no(new Error(why))); wait.clear(); }
function start() {
  if (w) return; w = new Worker(import.meta.resolve("rg/searcher.js"), { type: "module" }); w.postMessage({ base: new URL(SEARCH_BASE, location.href).href, vendor: new URL("/gurbani-reader/vendor/", location.href).href, v: BUILD }); w.onerror = () => drop("no worker");
  w.onmessage = e => { const p = wait.get(e.data.id); if (!p) return; wait.delete(e.data.id); e.data.err ? p.no(new Error(e.data.err)) : p.ok(e.data); };
}
const rest = () => { clearTimeout(restT); restT = setTimeout(() => { if (document.body.dataset.screen === "search" || wait.size) rest(); else drop("rest"); }, REST); };
const ask = m => new Promise((ok, no) => { start(); rest(); const id = ++n; wait.set(id, { ok, no }); w.postMessage({ id, ...m }); });
let is = false; const here = () => document.body.dataset.screen === "search";      // Follow me and the small search ask here too, and are told of the Granth and the Banis alone
searchWith({
  /* the words under the box are the ones that are there when it is ready; only a wait that can be felt is told */
  ready(say) { if (w && is) { if (here()) Works.wake(); return Promise.resolve(); } is = false; const t = setTimeout(() => say("Getting Search ready…"), 900); say("Type a few words, or tap the mic and recite."); return ask({}).then(() => { is = true; if (here()) Works.wake(); clearTimeout(t); say("Type a few words, or tap the mic and recite."); }, e => { clearTimeout(t); throw e; }); },
  find: (text, n) => { if (here()) Works.find(text); return ask({ text, n }).then(r => { if (here()) Works.found(text, r); return r; }, e => { is = false; throw e; }); },
});
const net = navigator.connection || {}, quiet = () => document.visibilityState === "visible" && !document.body.classList.contains("fm-on");
let tries = 0; const later = () => setTimeout(async () => {
  if (Date.now() - (ls.get("rg-words", 0) || 0) < 864e5 || net.saveData || navigator.onLine === false || !window.caches || ++tries > 20) return; if (!quiet()) return later();
  await ask({ keep: true }).then(() => ls.set("rg-words", Date.now())).catch(() => {});
}, 20000); later();
/* what Search by meaning had kept, some tens of MB, goes with it (r1.88); not where the Gurbani Reader next door has asked for it, whose it is too */
if (ls.get("meaning-ok-v1", false) === true) { try { if (window.readerHas("meaning-ok-v1") !== "true") indexedDB.deleteDatabase("gurbani-meaning"); localStorage.removeItem("gurbani-reader:meaning-ok-v1"); } catch {} }
