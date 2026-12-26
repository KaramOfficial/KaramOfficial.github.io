/* Your line of days (DESIGN.md 5). What counts comes from the reader's own
   History: real reading, idle time and fast scrolling left out. The rules are
   pure functions at the top; the storage is below them. */
import { ls } from "gr/util";
import { sessions, summary, addRange, rangeCount } from "gr/history";
import { getPaaths, getHead, paathById } from "gr/store";
import { BANIS } from "gr/config";
import { RAAGS, raagOf, raagEnd } from "r2/granth";

export const GOALS = [3, 5, 10, 20, 30];
const DAY = 864e5, SPARES = 2, MARKS = [7, 21, 40, 100, 365];
export const COUNT_MS = 60e3, COUNT_LINES = 8;                 // one real reading puts a day on the line
export const dayId = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const noon = id => { const [y, m, d] = id.split("-").map(Number); return new Date(y, m - 1, d, 12).getTime(); };
const next = id => dayId(noon(id) + DAY);

/* walk the days from the first one on the line to today.
   on: Set of day ids -> { run, best, spares, today, state: { id: "on" | "spare" } } */
export function walk(on, today) {
  const all = [...on].sort(), out = { run: 0, best: 0, spares: 1, today: on.has(today), state: {}, since: null };
  if (!all.length) return out;
  let earn = 0;
  for (let id = all[0]; id <= today; id = next(id)) {
    if (on.has(id)) {
      if (!out.run) out.since = id;
      out.run++; earn++; out.state[id] = "on"; out.best = Math.max(out.best, out.run);
      if (earn === 7) { earn = 0; out.spares = Math.min(SPARES, out.spares + 1); }
    } else if (id === today) break;                             // today is still open
    else if (out.run && out.spares) { out.spares--; out.state[id] = "spare"; }
    else { if (out.run) { out.spares = 1; earn = 0; } out.run = 0; out.since = null; }
  }
  return out;
}

/* ---------- what was read ---------- */
/* r2's own sessions, and the current reader's on this phone (read only) */
function allSessions() {
  const mine = sessions(), seen = new Set(mine.map(s => s.id)), h = R2.reader("history-v1");
  const theirs = h && Array.isArray(h.list) ? h.list.concat(h.cur && h.cur.id ? [h.cur] : []).filter(s => s && s.id && s.start && s.order && !seen.has(s.id)) : [];
  return mine.concat(theirs);
}
let cache = null, cacheAt = 0;
export function days(fresh) {
  if (cache && !fresh && Date.now() - cacheAt < 1500) return cache;
  const ms = {}, lines = {}, feed = ls.get("r2-feed", {}) || {}, kept = ls.get("r2-days", {}) || {};
  allSessions().forEach(s => { const d = dayId(s.start); ms[d] = (ms[d] || 0) + (s.act || 0); lines[d] = (lines[d] || 0) + summary(s).lines; });
  for (const [d, f] of Object.entries(feed)) { ms[d] = (ms[d] || 0) + (f.ms || 0); lines[d] = (lines[d] || 0) + (f.n || 0); }
  const on = new Set(Object.keys(kept));
  for (const d of Object.keys(ms)) if (ms[d] >= COUNT_MS || lines[d] >= COUNT_LINES) on.add(d);
  if (on.size !== Object.keys(kept).length) { const k = {}; on.forEach(d => { k[d] = 1; }); ls.set("r2-days", k); }   // once on the line, a day stays
  cache = { ms, lines, on }; cacheAt = Date.now(); return cache;
}
export const goal = () => ls.get("r2-goal", 5) || 5;
export const setGoal = g => ls.set("r2-goal", g);
export function now() {
  const d = days(), id = dayId(Date.now()), w = walk(d.on, id), ms = d.ms[id] || 0;
  return { ...w, id, ms, goal: goal(), pct: Math.min(100, Math.round(ms / (goal() * 60e3) * 100)), met: ms >= goal() * 60e3 };
}
/* time on a pankti in the feed */
export function feedCredit(ms, n = 1) {
  const f = ls.get("r2-feed", {}) || {}, id = dayId(Date.now()), t = f[id] || { ms: 0, n: 0 };
  f[id] = { ms: t.ms + ms, n: t.n + n };
  const ids = Object.keys(f).sort(); while (ids.length > 60) delete f[ids.shift()];
  ls.set("r2-feed", f); cache = null;
}

/* ---------- Nitnem today: each Bani's share of its panktis ---------- */
export function nitnemToday() {
  const id = dayId(Date.now()), got = {};
  allSessions().filter(s => dayId(s.end || s.start) === id).forEach(s => s.order.forEach(k => {
    if (!k.startsWith("b:") || !s.items[k]) return;
    const g = got[k] || (got[k] = { r: [], n: 0 }); g.n = Math.max(g.n, s.items[k].n || 0);
    s.items[k].r.forEach(([a, b]) => { g.r = addRange(g.r, a, b) || g.r; });
  }));
  const out = {}; BANIS.forEach(b => { const g = got["b:" + b.id], p = g && g.n ? rangeCount(g.r) / g.n : 0; out[b.id] = p >= .95 ? 100 : Math.floor(p * 100); });
  return out;
}
export const PARTS = [
  { id: "morning", name: "Morning", from: 2, to: 12, banis: ["japji", "jaap", "tav", "chaupai", "anand"] },
  { id: "evening", name: "Evening", from: 16, to: 21, banis: ["rehraas"] },
  { id: "night", name: "Night", from: 20, to: 26, banis: ["sohila"] },
];
export const inPart = (p, hr = new Date().getHours()) => (hr >= p.from && hr < p.to) || (hr + 24 >= p.from && hr + 24 < p.to);
/* the Bani this reader usually reads at this hour and has not read today (DESIGN.md 5, One next step) */
export function dueBani() {
  const t = nitnemToday(), lately = new Set();
  allSessions().filter(s => s.start > Date.now() - 8 * DAY).forEach(s => summary(s).banis.forEach(b => { if (b.pct > 30) lately.add(b.id); }));
  for (const p of PARTS) if (inPart(p)) { const b = p.banis.find(x => t[x] < 100 && lately.has(x)); if (b) return b; }
  return null;
}
export const baniOn = () => { const t = nitnemToday(); return PARTS.flatMap(p => p.banis).every(b => t[b] === 100); };

/* ---------- Sehaj Paath: how far, and when it will be done ---------- */
function paathAngs(id, since) {
  const a = new Set(); allSessions().filter(s => s.g === "paath:" + id && s.start > since).forEach(s => summary(s).angs.forEach(n => a.add(n))); return a;
}
export function paathNow(id) {
  const hd = getHead("paath:" + id), ang = hd && hd.mode === "ang" ? hd.item : 1, begun = !!(hd && (hd.ts || 0) > 1 && (hd.item > 1 || hd.idx > 0));
  const out = { ang, begun, pct: begun ? (ang - 1 + .01) / 1430 * 100 : 0, raag: raagOf(ang), left: raagEnd(raagOf(ang)) - ang + 1, done: null };
  const fortnight = paathAngs(id, Date.now() - 14 * DAY);
  if (begun && fortnight.size >= 3) {
    const first = Math.min(...allSessions().filter(s => s.g === "paath:" + id && s.start > Date.now() - 14 * DAY).map(s => s.start));
    const per = fortnight.size / Math.max(3, Math.ceil((Date.now() - first) / DAY));
    out.per = per; out.done = Date.now() + (1430 - ang) / per * DAY;
  }
  return out;
}

/* ---------- milestones: red marks on the line ---------- */
/* reached: { id: { t, name, say } }, kept once reached */
export function milestones() {
  const have = ls.get("r2-marks", null), first = !have, got = have || {}, fresh = [], t = Date.now(), n = now();
  const add = (id, name, say) => { if (got[id]) return; got[id] = { t: first ? 0 : t, name, say }; if (!first) fresh.push({ id, ...got[id] }); };
  MARKS.forEach(m => { if (n.best >= m) add("d" + m, m + " days", m === 40 ? "A chaliya: forty days of Gurbani." : m === 7 ? "A week of Gurbani, and a spare day earned." : m + " days on your line."); });
  if (baniOn()) add("nitnem", "A full day's Nitnem", "Every Nitnem Bani, morning to night.");
  getPaaths().list.forEach(p => {
    const angs = paathAngs(p.id, 0); if (!angs.size) return;
    RAAGS.forEach((r, i) => { const e = raagEnd(r); if (i > 1 && angs.has(e) && e < 1430) add(`r${p.id}:${r[0]}`, `${r[2]}, read`, `${r[3]} is read through in ${p.name}.`); });
    for (let a = 100; a < 1430; a += 100) if (angs.has(a)) add(`a${p.id}:${a}`, `${a} Angs`, `${a} Angs of ${p.name}.`);
    if (angs.has(1430) && angs.size > 700) add("p" + p.id, p.name + ", complete", "All 1430 Angs.");
  });
  if (first || fresh.length) ls.set("r2-marks", got);
  return { got, fresh };
}
/* what is nearest, said plainly */
export function nextMark() {
  const n = now(), m = MARKS.find(x => x > n.run), out = [];
  if (m) out.push({ name: m + " days", left: `${m - n.run} to go`, p: n.run / m });
  const p = getPaaths().list.map(x => ({ x, s: paathNow(x.id) })).filter(o => o.s.begun).sort((a, b) => a.s.left - b.s.left)[0];
  if (p) out.push({ name: p.s.raag[2] + ", read", left: `${p.s.left} ${p.s.left === 1 ? "Ang" : "Angs"} to go in ${p.x.name}`, p: 1 - p.s.left / Math.max(1, raagEnd(p.s.raag) - p.s.raag[0] + 1) });
  return out;
}
export { paathById, allSessions };
