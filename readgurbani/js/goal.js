/* The daily goal: one Bani, as many times a day as its reader chose, one round
   leading into the next (DESIGN 5e). A round is counted by what was gone through
   since the last one ended, by hand, with Follow me or by ear (today.js sends the
   stretches as they pass); a jump to the end is no round. A new day, at 2 in the
   morning, starts at none. */
import { bus, ls, clamp } from "gr/util.js";
import { player } from "gr/audio.js";
import { baniById } from "gr/config.js";
import { addRange, rangeCount } from "gr/history.js";
import { dayStart, closed, setKeen } from "rg/today.js";

export const GOAL_MAX = 108;
let g = ls.get("rg-goal", null), days = ls.get("rg-goal-days", {}) || {}, round = ls.get("rg-goal-round", null);
let set = ls.get("rg-goal-ts", g ? 1 : 0) || 0, others = ls.get("rg-goal-others", {}) || {};   // when the goal was last changed, and what the other devices counted (goalsync.js)
setKeen(!!g); bus.on("goal", () => setKeen(!!g));
const stamp = (now = Date.now()) => { const d = new Date(dayStart(now)); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export const goal = () => g && baniById(g.bani) ? { bani: g.bani, n: g.n, auto: g.auto !== false, done: countOf(stamp()) } : null;
const countOf = d => Math.max(0, [days, ...Object.values(others)].reduce((a, x) => a + ((x[d] && x[d][g.bani]) || 0), 0));
/* the last seven days, the oldest first */
export const goalWeek = () => [...Array(7)].map((_, i) => { const t = dayStart() - (6 - i) * 864e5 + 36e5 * 6; return { t, n: countOf(stamp(t)) }; });
export function setGoal(x) {
  set = Date.now(); ls.set("rg-goal-ts", set);
  if (!x) { g = null; round = null; ls.set("rg-goal", null); ls.set("rg-goal-round", null); bus.emit("goal"); return; }
  const was = g && g.bani; g = { ...(g || { n: 5, auto: true }), ...x }; g.n = clamp(Math.round(g.n) || 1, 1, GOAL_MAX);
  if (was !== g.bani) { round = null; ls.set("rg-goal-round", null); }
  ls.set("rg-goal", g); bus.emit("goal");
}
/* one more, or one fewer: read from a gutka, or counted by mistake */
export function addRound(by = 1, said = false) {
  if (!g) return; const d = stamp(), o = days[d] || (days[d] = {}); if (by < 0 && !countOf(d)) return; o[g.bani] = (o[g.bani] || 0) + by; if (!o[g.bani]) delete o[g.bani];
  Object.keys(days).sort().slice(0, -400).forEach(k => delete days[k]);
  ls.set("rg-goal-days", days); bus.emit("goal", said ? goal() : null);
}
/* for the account: this device's part, and what comes back */
export const goalState = () => ({ goal: { g: g && { bani: g.bani, n: g.n, auto: g.auto !== false }, ts: set }, days: Object.fromEntries(Object.keys(days).filter(k => Object.keys(days[k]).length).sort().slice(-60).map(k => [k, days[k]])) });
export function takeGoal(c, more_) {
  let news = JSON.stringify(others) !== JSON.stringify(more_); if (news) { others = more_; ls.set("rg-goal-others", others); }
  if (c && c.ts >= set && JSON.stringify(c.g) !== JSON.stringify(goalState().goal.g)) {
    if (!c.g || !g || c.g.bani !== g.bani) { round = null; ls.set("rg-goal-round", null); }
    g = c.g; ls.set("rg-goal", g); news = true;
  }
  if (c && c.ts > set) { set = c.ts; ls.set("rg-goal-ts", set); }
  if (news) bus.emit("goal");
}
let saveT = 0, tail = false;                         // tail: this round is counted and its last panktis still run
bus.on("went", (id, x, y, n) => {
  if (!g || id !== g.bani || !n || tail && x >= n - 4) return; tail = false;
  const d = stamp(); if (!round || round.bani !== id || round.d !== d) round = { bani: id, d, r: [] };
  round.r = addRange(round.r, x, y);
  const r = closed(round.r, Math.min(40, Math.ceil(n * 0.1))), read = rangeCount(r), end = y >= n - 3;   // it is the reading now that reaches the end, not an earlier look at it
  if (end && read >= n * 0.8) { tail = true; round = { bani: id, d, r: [] }; ls.set("rg-goal-round", round); addRound(1, true); return; }
  clearTimeout(saveT); saveT = setTimeout(() => ls.set("rg-goal-round", round), 1500);
});
/* by ear, one round runs into the next until the last of the day, which runs on as it always did */
const more = () => { const x = goal(); return x && x.auto && x.done + (tail ? 0 : 1) < x.n; };
const was = player.loopFn; player.loopFn = key => (was ? was(key) : false) || !!(g && key === "b:" + g.bani && more());
