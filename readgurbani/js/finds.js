/* What was searched for (DESIGN 5n, SPEC 9.8), kept here and on the account (goalsync.js)
   {c, q: {words: [searched when, 1 or 0 taken away, said when]}}: what was said up to c is gone; of two words on one search the later wins. So two
   devices come to the same, and one taken away stays away */
import { bus, ls } from "gr/util.js";
const MOST = 60;
export function merge(a, b) {
  const c = Math.max(...[a, b].map(x => +(x && x.c) || 0)), q = {};
  for (const x of [a, b]) for (const [k, e] of Object.entries(x && x.q || {})) if (Array.isArray(e) && e.length === 3 && e.every(Number.isFinite) && e[2] > c && !(q[k] && (q[k][2] - e[2] || q[k][0] - e[0] || e[1] - q[k][1]) >= 0)) q[k] = e;
  return { c, q: Object.fromEntries(Object.keys(q).sort((x, y) => q[y][2] - q[x][2] || (x < y ? -1 : 1)).slice(0, MOST).sort().map(k => [k, q[k]])) };
}
let S = merge(ls.get("rg-finds", null), null);
export const findsState = () => S;
const put = x => { const m = merge(S, x); if (JSON.stringify(m) === JSON.stringify(S)) return; S = m; ls.set("rg-finds", S); bus.emit("finds"); };
export const takeFinds = put;
const now = () => Math.max(Date.now(), S.c + 1, ...Object.values(S.q).map(e => e[2] + 1)), say = (L, on) => { const t = now(); put({ q: Object.fromEntries(L.map(([k, w]) => [k, [w, on, t]])) }); };
export const finds = (n = 8) => Object.entries(S.q).filter(([, e]) => e[1]).sort((a, b) => b[1][0] - a[1][0]).slice(0, n).map(([k, e]) => [k, e[0]]);
/* one that was opened, or asked for with the keyboard's own Search */
bus.on("sought", s => { const k = String(s || "").trim().replace(/\s+/g, " ").toLowerCase().slice(0, 100); if (/[\p{L}\p{N}]/u.test(k)) say([[k, now()]], 1); });
/* both give back their Undo */
export const drop = x => { say([x], 0); return () => say([x], 1); };
export const clear = () => { const L = finds(MOST); put({ c: now() }); return () => say(L, 1); };
