/* The latest version, safely: all of it is fetched first, and only then is the page opened again on it. If a file does not
   come, the version that runs stays. (Karam, 27 December: "Its not even loading now when I clicked get latest".) What the
   new page will ask for is read from its own list, and from what the reader's files ask for in turn. */
import { bus } from "gr/util.js";
const APP = "/readgurbani/", READER = "/gurbani-reader/"; let busy = false;
export const page = { reload: () => location.reload() };
const inTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("too slow")), ms))]);
const text = async (u, cache) => { const r = await fetch(u, { cache }); if (!r.ok) throw new Error(r.status + " " + u); return r.text(); };
const file = u => inTime(text(u, "default"), 20000).catch(() => inTime(text(u, "reload"), 20000));      // once more, past whatever the phone had kept
export async function filesOf() {
  const [app, reader] = await Promise.all([text(APP, "no-store"), text(READER + "index.html", "no-store")]);
  const v = (/readgurbani:([\w.-]+)/.exec(app) || [])[1], t = (/reader-build:([\w.-]+)/.exec(reader) || [])[1], [theirs, ours] = [...app.matchAll(/"((?:[\w-]+ )+[\w-]+)"\.split\(" "\)/g)].map(m => m[1].split(" "));
  if (!v || !t || !ours) throw new Error("no list");
  return { css: APP + "css/app.css?v=" + v, js: [...ours.map(n => APP + "js/" + n + ".js?v=" + v), ...theirs.map(n => READER + "js/" + n + ".js?v=" + t)] };
}
export async function getLatest() {
  if (busy) return; busy = true; bus.emit("toast", "Getting the latest…");
  try {
    const { css, js } = await inTime(filesOf(), 20000), seen = new Set(js); let next = js; await file(css);
    while (next.length) { const got = await Promise.all(next.map(async u => [u, await file(u)])); next = []; for (const [u, s] of got) if (u.startsWith(READER)) for (const m of s.matchAll(/["']\.\/([\w-]+\.js\?v=[\w.-]+)["']/g)) { const x = READER + "js/" + m[1]; if (!seen.has(x)) { seen.add(x); next.push(x); } } }
    page.reload();
  } catch { bus.emit("toast", "It didn't all arrive, so this version stays. Try again in a while."); }
  finally { busy = false; }
}
