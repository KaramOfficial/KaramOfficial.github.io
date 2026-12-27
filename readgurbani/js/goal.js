/* The daily goal (DESIGN 5e): which Bani, how many a day, what was counted. Only
   that. Where the reader is in the Bani is the reader's own saved place, and the
   rounds on the page are rounds.js. today.js says what went by (by hand, with Follow
   me, by ear), and a round is counted here once its end is reached with four fifths
   of it gone by since the last. */
import { bus, ls, clamp } from "gr/util.js";
import { player } from "gr/audio.js";
import { baniById } from "gr/config.js";
import { getHead } from "gr/store.js";
import { peekItem } from "gr/data.js";
import { addRange, rangeCount } from "gr/history.js";
import { dayStart, closed, setKeen, today, lenOf } from "rg/today.js";
import * as Rounds from "rg/rounds.js";

const MAX = 108, OLD = 6 * 3600e3;                                // a round left longer than this over a day's edge is not gone on with
let g = ls.get("rg-goal", null), changed = ls.get("rg-goal-ts", g ? 1 : 0) || 0;
let days = ls.get("rg-goal-days", {}) || {}, others = ls.get("rg-goal-others", {}) || {};      // {day:{bani:n}}: counted here, and by each other device
let round = ls.get("rg-goal-round", null);                        // {bani, d, r:[[from,to]], at, tail}: gone by since the last one; tail: it is counted, its last panktis still run
export const dayOf = (now = Date.now()) => { const d = new Date(dayStart(now)), p = x => String(x).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); };
const countOf = (d, id = g && g.bani) => Math.max(0, [days, ...Object.values(others)].reduce((a, x) => a + ((x[d] && x[d][id]) || 0), 0));
const gap = n => Math.min(40, Math.ceil(n * 0.1)), stale = (r, now = Date.now()) => r.d !== dayOf(now) && now - (r.at || 0) > OLD;
/* how much of the round under way has gone by, in percent, from its first panktis on; 0 before them and once it is counted */
function partNow() {
  if (!round || round.bani !== g.bani || round.tail || !round.r.length || stale(round)) return 0;
  const n = lenOf(g.bani); return n ? clamp(Math.round(rangeCount(closed(round.r, gap(n))) / n * 100), 1, 99) : 0;
}
/* round: the one to read now; part: how far it is */
export function goal() {
  if (!g || !baniById(g.bani)) return null;
  const done = countOf(dayOf()); return { bani: g.bani, n: g.n, done, round: Math.min(g.n, done + 1), reached: done >= g.n, part: done >= g.n ? 0 : partNow(), tail: !!(round && round.tail) };
}
export const goalWeek = () => [...Array(7)].map((_, i) => { const t = dayStart() - (6 - i) * 864e5 + 6 * 3600e3; return { t, n: countOf(dayOf(t)) }; });
const saveRound = r => { round = r; ls.set("rg-goal-round", r); };
const news = () => { setKeen(!!g); bus.emit("goal"); };
export function setGoal(x) {
  changed = Date.now(); ls.set("rg-goal-ts", changed);
  const was = g && g.bani; g = x && { bani: x.bani || was, n: clamp(Math.round(x.n || (g && g.n) || 5) || 1, 1, MAX) };
  /* what was read of it today before the goal was set belongs to its first round */
  if (!g || was !== g.bani) { const t = g && today()[g.bani]; saveRound(t && !t.done && t.r && t.r.length ? { bani: g.bani, d: dayOf(), r: t.r, at: Date.now() } : null); } ls.set("rg-goal", g); news();
}
/* one more, or one fewer: read from a gutka, or taken back */
export function addRound(by = 1) {
  if (!g) return; const d = dayOf(), o = days[d] || (days[d] = {}); if (by < 0 && !countOf(d)) return;
  o[g.bani] = (o[g.bani] || 0) + by; if (!o[g.bani]) delete o[g.bani]; Object.keys(days).sort().slice(0, -400).forEach(k => delete days[k]);
  ls.set("rg-goal-days", days); news();
}
/* the number done, changed by hand (count.js): at the end of a round not yet counted, one
   more is that round, and one fewer takes it back; anywhere else the numbers move along */
export function changeDone(by) {
  if (!g || by < 0 && !countOf(dayOf())) return; const h = getHead("bani:" + g.bani), it = peekItem("b:" + g.bani), end = !!(h && it && h.idx >= it.lines.length - 4), tail = !!(round && round.tail);
  if (end && by > 0 && !tail) { saveRound({ bani: g.bani, d: dayOf(), r: [], at: Date.now(), tail: true }); Rounds.counted(Rounds.pos()); }
  else if (end && by < 0 && tail) { saveRound(null); Rounds.unread(); } else Rounds.shift(by);
  addRound(by);
}
/* what went by; pos: which round on the page */
let saveT = 0;
bus.on("went", (id, x, y, n, pos) => {
  if (!g || id !== g.bani || !n) return;
  const now = Date.now(), d = dayOf(now); let r = round;
  if (!r || r.bani !== id || stale(r, now)) r = { bani: id, r: [] };
  if (r.tail) { if (x >= n - 4) return; r = { bani: id, r: [] }; }
  r = { bani: id, d, r: addRange(r.r, x, y), at: now };
  if (y >= n - 3 && rangeCount(closed(r.r, gap(n))) >= n * 0.8) { saveRound({ bani: id, d, r: [], at: now, tail: true }); Rounds.counted(pos); addRound(); return; }
  round = r; clearTimeout(saveT); saveT = setTimeout(() => { ls.set("rg-goal-round", round); bus.emit("goal:part"); }, 1500);
});
addEventListener("pagehide", () => { if (round) ls.set("rg-goal-round", round); });

/* ---------- the account's side (goalsync.js) ---------- */
export const goalState = () => ({ goal: { g: g && { bani: g.bani, n: g.n, auto: true }, ts: changed }, days: Object.fromEntries(Object.keys(days).filter(k => Object.keys(days[k]).length).sort().slice(-60).map(k => [k, days[k]])),
  part: g && round && round.r.length ? { bani: round.bani, d: round.d, c: countOf(round.d), r: round.r, at: round.at } : null });
export function takeGoal(c, more, part) {
  let any = JSON.stringify(others) !== JSON.stringify(more); if (any) { others = more; ls.set("rg-goal-others", others); }
  if (c && c.ts >= changed) {
    const x = c.g && { bani: c.g.bani, n: c.g.n };
    if (JSON.stringify(x) !== JSON.stringify(g && { bani: g.bani, n: g.n })) { if (!x || !g || x.bani !== g.bani) saveRound(null); g = x; ls.set("rg-goal", g); any = true; }
    if (c.ts > changed) { changed = c.ts; ls.set("rg-goal-ts", changed); }
  }
  /* the same round, begun on another device: what went by there went by */
  if (part && g && part.bani === g.bani && part.d === dayOf() && part.c === countOf(part.d) && !(round && round.at > part.at && round.tail)) {
    const mine = round && round.bani === part.bani && !round.tail ? round.r : [], r = part.r.reduce((a, [x, y]) => addRange(a, x, y), mine);
    if (JSON.stringify(r) !== JSON.stringify(mine)) saveRound({ bani: part.bani, d: part.d, r, at: Math.max(part.at, (round && round.at) || 0) }), bus.emit("goal:part");
  }
  if (any) news();
}

/* ---------- the page and the voice ---------- */
Rounds.init(goal); setKeen(!!g);
const was = player.loopFn; player.loopFn = key => (was ? was(key) : false) || Rounds.more(key);
