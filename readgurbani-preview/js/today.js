/* Today's Nitnem: how much of each Bani has been read since midnight, whether
   it is finished, and which Bani comes next. The readings themselves are the
   reader's own History; nothing is counted twice and nothing is kept here but
   each Bani's length. */
import { bus, ls } from "gr/util.js";
import { peekItem, getItem, baniKey } from "gr/data.js";
import { BANI_CHAIN, chainNext } from "gr/config.js";
import { sessions, addRange, rangeCount } from "gr/history.js";
import { getHead } from "gr/store.js";

export const DAY = { morning: ["japji", "jaap", "tav", "chaupai", "anand"], evening: ["rehraas"], night: ["sohila"] };
export function part(d = new Date()) { const t = d.getHours(); return t >= 2 && t < 12 ? "morning" : t >= 12 && t < 20 ? "evening" : "night"; }
export const midnight = (now = Date.now()) => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); };

/* read: every pankti gone through today, over all of today's sittings, each once.
   A sitting across midnight belongs to the day that holds most of it. Finished:
   all but a few panktis, or the end reached with no more than a fifth passed over */
export function today(list = sessions(), now = Date.now()) {
  const d0 = midnight(now), got = {}, out = {};
  list.filter(s => (s.start + s.end) / 2 >= d0).forEach(s => Object.entries(s.items || {}).forEach(([k, it]) => {
    if (!k.startsWith("b:") || !it.r.length) return;
    const g = got[k.slice(2)] || (got[k.slice(2)] = { n: 0, r: [] }); g.n = Math.max(g.n, it.n || 0);
    it.r.forEach(([a, b]) => { g.r = addRange(g.r, a, b); });
  }));
  for (const id in got) {
    const { n, r } = got[id]; if (!n) continue;
    const read = rangeCount(r), end = r[r.length - 1][1] >= n - 3, done = read >= n * 0.95 || end && read >= n * 0.8;
    out[id] = { pct: done ? 100 : Math.min(99, Math.round(read / n * 100)), done };
  }
  return out;
}

/* ---------- a Bani's length, and whether its saved place is its end ---------- */
const lens = ls.get("rg-lens", {}) || {}, asked = new Set();
function know(key) { const it = peekItem(key), id = key.slice(2); if (it && lens[id] !== it.lines.length) { lens[id] = it.lines.length; ls.set("rg-lens", lens); } }
bus.on("stream:mounted", k => { if (k.startsWith("b:")) know(k); });
bus.on("landed", k => { if (k.startsWith("b:")) know(k); });
/* true, false, or null while the length is still being fetched (then "today:len" follows) */
export function atEnd(id, hd = getHead("bani:" + id)) {
  if (!hd || !(hd.ts > 1)) return false;
  know(baniKey(id));
  if (lens[id]) return hd.idx >= lens[id] * 0.96;
  if (!asked.has(id)) { asked.add(id); getItem(baniKey(id)).then(() => { know(baniKey(id)); bus.emit("today:len"); }).catch(() => asked.delete(id)); }
  return null;
}
/* after one Bani, the next: the one it runs on into, else the first still to
   read at this time of day */
export function nextBani(id, t = today(), p = part()) {
  const open = b => b && !(t[b] && t[b].done);
  if (t[id] && t[id].done) { let n = chainNext(id); while (n && DAY.morning.includes(n) && !open(n)) n = chainNext(n); if (n && DAY.morning.includes(n) && open(n)) return n; }
  return DAY[p].find(open) || null;
}
export { BANI_CHAIN };
