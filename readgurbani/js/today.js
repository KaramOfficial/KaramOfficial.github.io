/* Today's Nitnem: which Banis are this reader's, how much of each has been read
   today, which are finished, and which comes first now, with the reason.
   What was read is the reader's own History. Kept here: the set, the ticks made
   by hand (read from a gutka, heard elsewhere) and each Bani's length. */
import { bus, ls } from "gr/util.js";
import { peekItem, getItem, baniKey } from "gr/data.js";
import { BANIS } from "gr/config.js";
import { sessions, addRange, rangeCount } from "gr/history.js";
import { getHead } from "gr/store.js";

/* ---------- the day: from 2 in the morning to 2 in the morning ----------
   Sohila read after midnight still belongs to the evening before it, and
   Japji Sahib at amritvela to the day it begins. */
export const DAY_FROM = 2;
export function dayStart(now = Date.now()) { const d = new Date(now); if (d.getHours() < DAY_FROM) d.setDate(d.getDate() - 1); d.setHours(DAY_FROM, 0, 0, 0); return d.getTime(); }
export const dayId = (now = Date.now()) => new Date(dayStart(now)).toDateString();
/* morning till noon; the afternoon has no Bani of its own, so what the morning left stands first */
export function part(d = new Date()) { const t = d.getHours(); return t < DAY_FROM || t >= 21 ? "night" : t < 12 ? "morning" : t < 17 ? "afternoon" : "evening"; }
const PARTS = ["morning", "evening", "night"], PART_OF = { rehraas: "evening", sohila: "night" };
export const partOfBani = id => PART_OF[id] || "morning";

/* ---------- whose Nitnem: the usual seven until changed ---------- */
const ORDER = BANIS.map(b => b.id), USUAL = ["japji", "jaap", "tav", "chaupai", "anand", "rehraas", "sohila"];
let mine = ls.get("rg-nitnem-set", null); if (!Array.isArray(mine)) mine = USUAL;
export const mySet = () => ORDER.filter(id => mine.includes(id));
export function setMine(id, on) { mine = on ? [...new Set([...mine, id])] : mine.filter(x => x !== id); ls.set("rg-nitnem-set", mine); bus.emit("nitnem"); }

/* ---------- ticks by hand, for this day only ---------- */
let hand = ls.get("rg-nitnem-day", null);
const book = () => { const d = dayId(); if (!hand || hand.day !== d) hand = { day: d, on: {}, off: {} }; return hand; };
const keep = () => { ls.set("rg-nitnem-day", hand); bus.emit("nitnem"); };
export function tick(ids, on = true) {
  const b = book(), was = JSON.stringify(b);
  ids.forEach(id => { if (on) { b.on[id] = 1; delete b.off[id]; } else { delete b.on[id]; b.off[id] = Date.now(); } });
  keep(); return () => { hand = JSON.parse(was); keep(); };
}
export const askedToday = () => !!book().asked;
export function noted() { book().asked = 1; keep(); }

/* read: every pankti gone through today, over all of today's sittings, each once.
   A sitting across the day's edge belongs to the day that holds most of it.
   Finished: all but a few panktis, or the end reached with no more than a fifth
   passed over, or ticked by hand. A tick taken back starts that Bani again */
export function today(list = sessions(), now = Date.now()) {
  const d0 = dayStart(now), b = book(), got = {}, out = {};
  list.filter(s => s.start + (s.act || 0) / 2 >= d0).forEach(s => Object.entries(s.items || {}).forEach(([k, it]) => {
    const id = k.slice(2); if (!k.startsWith("b:") || !it.r.length || b.off[id] && s.start <= b.off[id]) return;
    const g = got[id] || (got[id] = { n: 0, r: [], at: 0 }); g.n = Math.max(g.n, it.n || 0); g.at = Math.max(g.at, s.end);
    it.r.forEach(([x, y]) => { g.r = addRange(g.r, x, y); });
  }));
  for (const id in got) {
    const { n, r, at } = got[id]; if (!n) continue;
    const read = rangeCount(r), end = r[r.length - 1][1] >= n - 3, done = read >= n * 0.95 || end && read >= n * 0.8;
    out[id] = { pct: done ? 100 : Math.min(99, Math.round(read / n * 100)), done, at };
  }
  for (const id in b.on) out[id] = { pct: 100, done: true, hand: !(out[id] && out[id].done), at: 0 };
  return out;
}

/* ---------- what comes first, and why ----------
   The Banis come in their parts of the day. First the part it is now, unless a
   Bani of another part is half read; then what is still open from earlier; then
   what is ahead. A part all read goes to the end, in one line. */
export function plan(t = today(), p = part()) {
  const set = mySet(), at = PARTS.indexOf(p === "afternoon" ? "morning" : p);
  const g = PARTS.map((id, i) => { const ids = set.filter(b => partOfBani(b) === id); return { part: id, ids, open: ids.filter(b => !(t[b] && t[b].done)), past: i < at || i === at && p === "afternoon", ahead: i > at }; }).filter(x => x.ids.length);
  const half = g.flatMap(x => x.open).filter(b => t[b] && t[b].pct >= 3).sort((a, b) => t[b].at - t[a].at)[0];
  const rank = x => !x.open.length ? 9 : x.open.includes(half) ? 0 : x.part === PARTS[at] ? 1 : x.past ? 2 : 3;
  g.sort((a, b) => rank(a) - rank(b));
  const lead = g[0] && g[0].open.length ? g[0] : null, first = lead ? half || lead.open[0] : null;
  return { groups: g, first, half, done: set.filter(b => t[b] && t[b].done).length, all: set.length };
}
/* after one Bani, the next: the first still open after it in the set, else what comes first now */
export function nextBani(id, t = today()) {
  const s = mySet(), open = b => !(t[b] && t[b].done), i = s.indexOf(id);
  return (t[id] && t[id].done && i >= 0 && s.slice(i + 1).find(b => partOfBani(b) === partOfBani(id) && open(b))) || plan(t).first;
}
/* the morning gone by with nothing read here: it may have been read elsewhere, so ask, once */
export function askMorning(t = today(), p = part()) {
  const m = mySet().filter(b => partOfBani(b) === "morning");
  return p !== "morning" && m.length > 0 && !askedToday() && !m.some(b => t[b]) ? m : null;
}

/* ---------- a Bani's length, and whether its saved place is its end ---------- */
const lens = ls.get("rg-lens", {}) || {}, asked = new Set();
function know(key) { const it = peekItem(key), id = key.slice(2); if (it && lens[id] !== it.lines.length) { lens[id] = it.lines.length; ls.set("rg-lens", lens); } }
["stream:mounted", "landed"].forEach(ev => bus.on(ev, k => { if (k.startsWith("b:")) know(k); }));
/* true, false, or null while the length is still being fetched (then "today:len" follows) */
export function atEnd(id, hd = getHead("bani:" + id)) {
  if (!hd || !(hd.ts > 1)) return false;
  know(baniKey(id));
  if (lens[id]) return hd.idx >= lens[id] * 0.96;
  if (!asked.has(id)) { asked.add(id); getItem(baniKey(id)).then(() => { know(baniKey(id)); bus.emit("today:len"); }).catch(() => asked.delete(id)); }
  return null;
}
