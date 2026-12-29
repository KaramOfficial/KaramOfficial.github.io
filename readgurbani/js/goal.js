/* The daily goals (DESIGN 5e; README, "Longer notes"): which Banis, how many a day each, what was counted. Only that. */
import { bus, ls, clamp } from "gr/util.js";
import { player } from "gr/audio.js";
import { baniById } from "gr/config.js";
import { getHead } from "gr/store.js";
import { peekItem } from "gr/data.js";
import { addRange, rangeCount } from "gr/history.js";
import { dayStart, closed, setKeen, today, lenOf, setCounts } from "rg/today.js";
import { dayOf, dayOn, noonOf, sinceOf, setSince, timesOn, setTimes } from "rg/days.js";
import * as Rounds from "rg/rounds.js";

const MAX = 108, OLD = 6 * 3600e3;                                // a round left longer than this over a day's edge is not gone on with
/* {bani: {n, at, ts}}. n: how many a day, 0 once it is stopped; at: since when it is one, which is its place among them; ts: the last change.
   old: the one goal of r1.72 and before, not yet spoken of with the account */
let changed = ls.get("rg-goal-ts", ls.get("rg-goal", null) ? 1 : 0) || 0, L = ls.get("rg-goals", null);
if (!L || typeof L !== "object") { const g = ls.get("rg-goal", null); L = g && g.bani ? { [g.bani]: { n: g.n, at: changed, ts: changed, old: 1 } } : {}; ls.set("rg-goals", L); }
let days = ls.get("rg-goal-days", {}) || {}, others = ls.get("rg-goal-others", {}) || {};      // {day:{bani:n}}: counted here, and by each other device
/* {bani: {d, r:[[from,to]], at, tail}}: gone by of each goal's round under way since its last one; tail: it is counted, its last panktis still run */
let R = ls.get("rg-goal-rounds", null); if (!R || typeof R !== "object") { const r = ls.get("rg-goal-round", null); R = r && r.bani ? { [r.bani]: r } : {}; }
export { dayOf };
const isOn = id => !!(id && L[id] && L[id].n > 0 && baniById(id)), ids = () => Object.keys(L).filter(isOn).sort((a, b) => L[a].at - L[b].at || (a < b ? -1 : 1));
export const countOf = (d, id = now_()) => Math.max(0, [days, ...Object.values(others)].reduce((a, x) => a + ((x[d] && x[d][id]) || 0), 0));
const gap = n => Math.min(40, Math.ceil(n * 0.1)), stale = (r, now = Date.now()) => r.d !== dayOf(now) && now - (r.at || 0) > OLD;
/* how much of a goal's round under way has gone by, in percent, from its first panktis on; 0 before them, at its beginning (there it is to begin) and once it is counted */
function partNow(id) {
  const r = R[id]; if (!r || r.tail || !r.r.length || stale(r)) return 0;
  const n = lenOf(id), h = getHead("bani:" + id); return n && !(h && h.ts > 1 && !h.idx) ? clamp(Math.round(rangeCount(closed(r.r, gap(n))) / n * 100), 1, 99) : 0;
}
/* round: the one to read now; part: how far it is */
function state(id) {
  if (!isOn(id)) return null; const n = L[id].n, done = countOf(dayOf(), id); return { bani: id, n, done, round: Math.min(n, done + 1), reached: done >= n, part: done >= n ? 0 : partNow(id), tail: !!(R[id] && R[id].tail) };
}
/* the one to read now, of all: the one under way, else the first not yet read in full; all read, the first */
function now_() {
  const I = ids(); if (I.length < 2) return I[0]; const left = I.filter(id => countOf(dayOf(), id) < L[id].n), at = id => R[id] && (R[id].tail || R[id].r.length) && !stale(R[id]) ? R[id].at || 0 : 0;
  return left.sort((a, b) => at(b) - at(a) || I.indexOf(a) - I.indexOf(b))[0] || I[0];
}
export const goal = (id = now_()) => state(id);
export const goals = () => ids().map(state);
/* any day (SPEC 13)
   since: the first day of it, as he set it; else the first day it was counted on; else the day it was set.
   A day's number is what the goal asked for on that day. */
export function goalSince(id = now_()) {
  const set_ = L[id] ? L[id].at : changed, first = [days, ...Object.values(others)].flatMap(x => Object.keys(x).filter(d => x[d][id] > 0)).sort()[0], set = set_ > 1 ? dayOf(set_) : dayOf();
  return sinceOf(id) || (first && first < set ? first : set);
}
export const goalTimes = (day, id = now_()) => isOn(id) && day === dayOf() ? L[id].n : timesOn(id, day) || (isOn(id) ? L[id].n : 0);
export const goalTotal = (id = now_()) => { const s = goalSince(id), all = new Set([days, ...Object.values(others)].flatMap(x => Object.keys(x))); return [...all].filter(d => d >= s).reduce((a, d) => a + countOf(d, id), 0); };
export const goalWeek = (id = now_()) => [...Array(7)].map((_, i) => { const day = dayOn(dayOf(), i - 6); return { day, t: noonOf(day), n: countOf(day, id), of: goalTimes(day, id) }; });
const isIn = () => ids();
/* the Banis counted on a day, the goals first, in their order: also on a day before it was a goal, or after */
export const countedOn = day => { const ids = new Set([days, ...Object.values(others)].flatMap(x => Object.keys(x[day] || {}))); const I = isIn(); return [...ids].filter(id => baniById(id) && countOf(day, id) > 0).sort((a, b) => (I.indexOf(a) + 1 || 999) - (I.indexOf(b) + 1 || 999)); };
/* every day there is a count of */
export const goalDays = () => [...new Set([days, ...Object.values(others)].flatMap(x => Object.keys(x)))].filter(d => countedOn(d).length);
export function setGoalSince(day, id = now_()) { if (!isOn(id) || !(day <= dayOf())) return; setSince(id, day); news(); }
/* a goal from before r1.42 is written down as it is, once: from its first day on, that many */
function noteTimes() { ids().forEach(id => { if (!timesOn(id, dayOf())) setTimes(id, goalSince(id), L[id].n, Math.max(1, L[id].ts)); }); }
noteTimes(); setCounts(countOf, () => { const g = goal(); return goals().filter(x => !x.reached).sort((a, b) => (b.bani === g.bani) - (a.bani === g.bani)); });      // those still to be read today, the one under way first
const keepRounds = () => ls.set("rg-goal-rounds", R), saveRound = (id, r) => { if (r) R[id] = r; else delete R[id]; keepRounds(); };
const news = () => { setKeen(ids().length > 0); bus.emit("goal"); };
/* rg-goal: the first of them, as a device from before r1.73 knows one goal only */
const first = () => { const id = ids()[0]; return id ? { bani: id, n: L[id].n } : null; };
const save = () => { ls.set("rg-goals", L); ls.set("rg-goal", first()); ls.set("rg-goal-ts", changed); };
/* x: { bani, n }: a goal more, or another number for one there is (without n: 5, or what it was); { n }: for the one to read now; null: that one is stopped */
export function setGoal(x) {
  if (!x) { stopGoal(); return; } const id = x.bani || now_(); if (!baniById(id)) return;
  const was = isOn(id), n0 = was ? L[id].n : 0, n = clamp(Math.round(x.n || n0 || (L[id] && L[id].was) || 5) || 1, 1, MAX); changed = Math.max(Date.now(), changed + 1);
  L[id] = { n, at: was ? L[id].at : x.at || changed, ts: changed };
  /* what was read of it today before the goal was set belongs to its first round */
  if (!was) { const t = today()[id]; saveRound(id, t && !t.done && t.r && t.r.length ? { bani: id, d: dayOf(), r: t.r, at: Date.now() } : null); } save();
  if (!was || n !== n0 || !timesOn(id, dayOf())) { if (!sinceOf(id) && !timesOn(id, dayOf())) setSince(id, goalSince(id)); setTimes(id, dayOf(), n); } news();
}
/* its counts, its start and its numbers stay: begun again it goes on from them. What it was is given back, for Undo */
export function stopGoal(id = now_()) {
  if (!isOn(id)) return null; const was = { bani: id, n: L[id].n, at: L[id].at }; changed = Math.max(Date.now(), changed + 1); L[id] = { n: 0, at: was.at, ts: changed, was: was.n }; saveRound(id, null); save(); news(); return was;
}
/* one more, or one fewer: read from a gutka, or taken back */
export function addRound(by = 1, d = dayOf(), id = now_()) {
  if (!id || by < 0 && !countOf(d, id)) return; const o = days[d] || (days[d] = {});
  o[id] = (o[id] || 0) + by; if (!o[id]) delete o[id]; if (!Object.keys(o).length) delete days[d]; Object.keys(days).sort().slice(0, -400).forEach(k => delete days[k]);
  ls.set("rg-goal-days", days); news();
}
/* the number done, changed by hand (count.js): at the end of a round not yet counted, one
   more is that round, and one fewer takes it back; anywhere else the numbers move along */
export function changeDone(by, day = dayOf(), id = now_()) {
  if (day !== dayOf() || !isOn(id)) { addRound(by, day, id); return; }      // another day, or a goal that is over: the open page and the round under way have nothing to do with it
  if (by < 0 && !countOf(dayOf(), id)) return; const h = getHead("bani:" + id), it = peekItem("b:" + id), end = !!(h && it && h.idx >= it.lines.length - 4), tail = !!(R[id] && R[id].tail), here = Rounds.on("b:" + id);
  if (end && by > 0 && !tail) { saveRound(id, { bani: id, d: dayOf(), r: [], at: Date.now(), tail: true }); if (here) Rounds.counted(Rounds.pos()); }
  else if (end && by < 0 && tail) { saveRound(id, null); if (here) Rounds.unread(); } else if (here) Rounds.shift(by);
  addRound(by, dayOf(), id);
}
/* what went by; pos: which round on the page */
let saveT = 0; const parts = new Set();
bus.on("went", (id, x, y, n, pos) => {
  if (!isOn(id) || !n) return;
  const now = Date.now(), d = dayOf(now); let r = R[id];
  if (!r || stale(r, now)) r = { bani: id, r: [] };
  if (Rounds.on("b:" + id) && pos < Rounds.pos() && Rounds.wasRead(pos)) return;          // the last of a round counted as it was gone out of
  if (r.tail) { if (x >= n - 4) return; r = { bani: id, r: [] }; }
  r = { bani: id, d, r: addRange(r.r, x, y), at: now };
  if (y >= n - 3 && rangeCount(closed(r.r, gap(n))) >= n * 0.8) { saveRound(id, { bani: id, d, r: [], at: now, tail: true }); if (Rounds.on("b:" + id)) Rounds.counted(pos); addRound(1, d, id); return; }
  R[id] = r; parts.add(id); clearTimeout(saveT); saveT = setTimeout(() => { keepRounds(); const P = [...parts]; parts.clear(); P.forEach(k => bus.emit("goal:part", k)); }, 1500);
});
addEventListener("pagehide", keepRounds);
/* one judge of a round (DESIGN 5e): how many panktis before this one did not go by. The page asks it for the number below, and says here when it is gone over into */
const missed = (id, y) => { const r = R[id], n = lenOf(id); return !r || r.tail || stale(r) ? y : y - closed(r.r, gap(n)).reduce((a, [x, z]) => a + Math.max(0, Math.min(z + 1, y) - x), 0); };
bus.on("round:over", id => { if (!isOn(id)) return; saveRound(id, { bani: id, d: dayOf(), r: [], at: Date.now(), tail: true }); addRound(1, dayOf(), id); });
bus.on("at", Rounds.settle);

/* for one week from r1.94: the Japji Sahib of 28 December that r1.93 showed as read and did not count */
bus.on("booted", () => { const d = "2026-12-28", r = R.japji, h = getHead("bani:japji"); if (r && !r.tail && r.d === d && countOf(d, "japji") === 8 && rangeCount(closed(r.r, 39)) >= 308) { saveRound("japji", h && h.idx ? { ...r, r: [[0, h.idx]] } : null); addRound(1, d, "japji"); } });

/* the account's side (goalsync.js) */
const partOf = id => { const r = R[id]; return isOn(id) && r && r.r.length ? { d: r.d, c: countOf(r.d, id), r: r.r, at: r.at } : null; };
export const goalState = () => {
  const P = Object.fromEntries(ids().map(id => [id, partOf(id)]).filter(([, p]) => p)), top = Object.keys(P).sort((a, b) => P[b].at - P[a].at)[0], g = first();
  return { goal: { g: g && { ...g, auto: true }, ts: changed, m: 1 }, goals: Object.fromEntries(Object.entries(L).map(([k, v]) => [k, [v.n, v.at, v.ts]])), days: Object.fromEntries(Object.keys(days).filter(k => Object.keys(days[k]).length).sort().slice(-400).map(k => [k, days[k]])),
    part: top ? { bani: top, ...P[top] } : null, parts: P };
};
/* c: the one goal an older device writes and reads (m: written by one that knows several, for those that don't); all: every goal, the later change of each wins */
export function takeGoal(c, more, part, all, ps) {
  let any = JSON.stringify(others) !== JSON.stringify(more); if (any) { others = more; ls.set("rg-goal-others", others); }
  const L0 = JSON.stringify(L), stop = (id, ts) => { L[id] = { n: 0, at: L[id].at, ts, was: L[id].n }; };
  /* the one goal this device had, from before: replaced since, there it is not one more */
  if (c || all) for (const id in L) if (L[id].old) { const ts = Math.max(c ? c.ts : 0, ...Object.values(all || {}).map(e => e[2])); if (ts > L[id].ts && !(all && all[id]) && !(c && c.g && c.g.bani === id)) delete L[id]; else delete L[id].old; }
  for (const id in all || {}) { const [n, at, ts] = all[id]; if (baniById(id) && (!L[id] || ts > L[id].ts)) L[id] = { n, at, ts, ...(n ? {} : { was: L[id] && L[id].n }) }; }
  const told = Math.max(0, ...Object.values(all || {}).map(e => e[2])); let past = 0;
  if (c && !(c.m && all) && c.ts >= changed && c.ts > told) {      // set or stopped on a device from before r1.73, where the one replaces the other, and no newer device has seen it yet
    const f = first(), x = c.g && { bani: c.g.bani, n: c.g.n };
    if (JSON.stringify(x) !== JSON.stringify(f)) { if (f && (!x || x.bani !== f.bani)) stop(f.bani, c.ts); if (x) { L[x.bani] = { n: x.n, at: isOn(x.bani) ? L[x.bani].at : c.ts, ts: c.ts }; setTimes(x.bani, dayOf(c.ts), x.n, c.ts); } past = all ? 1 : 0; }      // from which day it asks for that many
  }
  if (c && c.ts + past > changed) changed = c.ts + past;             // said again by this one, as one that knows several
  if (JSON.stringify(L) !== L0) { any = true; for (const id in R) if (!isOn(id)) delete R[id]; keepRounds(); noteTimes(); } save();
  /* the same round, begun on another device: what went by there went by */
  const took = [], take = p => {
    const id = p.bani, r0 = R[id]; if (!isOn(id) || p.d !== dayOf() || p.c !== countOf(p.d, id) || r0 && r0.at > p.at && r0.tail) return;
    const mine = r0 && !r0.tail ? r0.r : [], r = p.r.reduce((a, [x, y]) => addRange(a, x, y), mine);
    if (JSON.stringify(r) !== JSON.stringify(mine)) { saveRound(id, { bani: id, d: p.d, r, at: Math.max(p.at, (r0 && r0.at) || 0) }); took.push(id); }
  };
  if (part) take(part); for (const id in ps || {}) take({ bani: id, ...ps[id] }); took.forEach(id => bus.emit("goal:part", id));
  if (any) news();
}

/* the page and the voice */
Rounds.init(id => state(id), ids, missed); setKeen(ids().length > 0);
const was = player.loopFn; player.loopFn = key => (was ? was(key) : false) || Rounds.more(key);
