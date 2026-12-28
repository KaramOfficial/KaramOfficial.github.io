/* The latest version, safely: all of it is fetched first, and only then is the page opened again on it. If a file does not
   come, the version that runs stays. (Karam, 27 December: "Its not even loading now when I clicked get latest".) What the
   new page will ask for is read from its own list, and from what the reader's files ask for in turn. The worker (sw.js) does
   this where there is one, and fetches only what changed; the rest of this file is for a browser without it. */
import { bus } from "gr/util.js";
const APP = "/readgurbani/", READER = "/gurbani-reader/"; let busy = false;
export const page = { reload: () => location.reload() };
const inTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("too slow")), ms))]);
const text = async (u, cache) => { const r = await fetch(u, { cache }); if (!r.ok) throw new Error(r.status + " " + u); return r.text(); };
const file = u => inTime(text(u, "default"), 20000).catch(() => inTime(text(u, "reload"), 20000));      // once more, past whatever the phone had kept
export async function filesOf() {
  const [app, reader] = await Promise.all([text(APP, "no-store"), text(READER + "index.html", "no-store")]);
  const v = (/readgurbani:([\w.-]+)/.exec(app) || [])[1], t = (/reader-build:([\w.-]+)/.exec(reader) || [])[1], F = JSON.parse((/ F = (\{.*\});/.exec(app) || [])[1] || "null");
  if (!v || !t || !F) throw new Error("no list");
  return { swap: F.swap, css: APP + "css/app.css?v=" + F.css, js: [...Object.keys(F.js).map(n => APP + "js/" + n + ".js?v=" + F.js[n]), ...F.reader.map(n => READER + "js/" + n + ".js?v=" + t)] };
}
/* the worker's answer: {ok, v, t}, all of that version being here, or why not; null where there is none, or none that answers */
export const ask = (what, ms = 60000) => new Promise(res => {
  const w = navigator.serviceWorker && navigator.serviceWorker.controller; if (!w || typeof MessageChannel === "undefined") return res(null);
  const c = new MessageChannel(), t = setTimeout(() => res(null), ms); c.port1.onmessage = e => { clearTimeout(t); c.port1.close(); res(e.data); }; w.postMessage({ rg: what }, [c.port2]);
});
export async function getLatest() {
  if (busy) return; busy = true; bus.emit("toast", "Getting the latest…");
  try {
    const got = await ask("latest"); if (got && got.ok) { page.reload(); return; } if (got && got.why === "net") throw 0;
    const { css, js, swap } = await inTime(filesOf(), 20000), seen = new Set(js); let next = js; await file(css);
    while (next.length) { const got = await Promise.all(next.map(async u => [u, await file(u)])); next = []; for (const [u, s] of got) if (u.startsWith(READER)) for (const m of s.matchAll(/["']\.\/([\w-]+\.js\?v=[\w.-]+)["']/g)) { const x = READER + "js/" + m[1]; if (!swap.includes(m[1].replace(/\.js.*/, "")) && !seen.has(x)) { seen.add(x); next.push(x); } } }
    try { await caches.delete("rg-app"); } catch {}      // the worker's own copy is older than what just came
    page.reload();
  } catch { bus.emit("toast", "It didn't all arrive, so this version stays. Try again in a while."); }
  finally { busy = false; }
}
