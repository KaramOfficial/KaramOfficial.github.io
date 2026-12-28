/* What a day holds beside its sittings (SPEC 13): which Banis were read that day, as far
   as History alone can't say it, and for a goal since when it runs and how many it asked for.
     t: {day: {bani: [v, when]}}        v: 1 ticked by hand, -1 taken back, 2 read to its end here, 0 none of these (an Undo)
     g: {bani: {s: [day, when], n: {day: [times, when]}}}     since when; from which day how many times
   Every entry says when it was written and the later one wins, so any two devices end up with
   the same, whichever wrote first. A day is named by the date it began on; it begins at 2 in
   the morning. Nothing here is ever worked out from, or changes, a sitting or a place. */
import { bus, ls } from "gr/util.js";

export const DAY_FROM = 2, KEEP_DAYS = 800;
export function dayStart(now = Date.now()) { const d = new Date(now); if (d.getHours() < DAY_FROM) d.setDate(d.getDate() - 1); d.setHours(DAY_FROM, 0, 0, 0); return d.getTime(); }
const two = x => String(x).padStart(2, "0"), name = d => d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
export const dayOf = (now = Date.now()) => name(new Date(dayStart(now)));
/* the day's own noon, and its first moment; the day n days on. By the calendar, so a clock changed in spring or autumn loses no day */
export const noonOf = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12).getTime(); };
export const startOf = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, DAY_FROM).getTime(); };
export const dayOn = (k, n) => { const [y, m, d] = k.split("-").map(Number); return name(new Date(y, m - 1, d + n, 12)); };
/* a date or an hour in the phone's own words. Making the words' maker is slow, and Home says fourteen dates: each kind is made once */
const makers = new Map(); document.addEventListener("visibilitychange", () => makers.clear());      // the phone may have gone to another time zone
export const said = (t, o) => { const k = JSON.stringify(o); if (!makers.has(k)) makers.set(k, new Intl.DateTimeFormat([], o)); return makers.get(k).format(new Date(t)); };
export const isDay = k => /^\d{4}-\d\d-\d\d$/.test(k || "") && name(new Date(noonOf(k))) === k;

/* ---------- two copies into one ---------- */
const ok = e => Array.isArray(e) && e.length === 2 && Number.isFinite(e[1]), later = (a, b) => !ok(a) ? b : !ok(b) || a[1] > b[1] || a[1] === b[1] && JSON.stringify(a) >= JSON.stringify(b) ? a : b;      // written in the same instant: the same one of the two wins on every device
const obj = o => o && typeof o === "object" && !Array.isArray(o) ? o : {}, keys = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
const each = (a, b, f) => { const out = {}; for (const k of keys(a, b)) { const v = f(a[k], b[k], k); if (v && (Array.isArray(v) || Object.keys(v).length)) out[k] = v; } return out; };
const pairs = (a, b) => each(obj(a), obj(b), (x, y) => { const e = later(x, y); return ok(e) ? [e[0], e[1]] : null; });
export function merge(a, b, now = Date.now()) {
  a = obj(a); b = obj(b); const old = dayOn(dayOf(now), -KEEP_DAYS);
  return { t: each(obj(a.t), obj(b.t), (x, y, k) => isDay(k) && k >= old ? pairs(x, y) : null),
    g: each(obj(a.g), obj(b.g), (x, y) => { x = obj(x); y = obj(y); const s = later(x.s, y.s), n = pairs(x.n, y.n), o = {}; if (ok(s) && isDay(s[0])) o.s = [s[0], s[1]]; if (Object.keys(n).length) o.n = n; return o; }) };
}

/* ---------- here ---------- */
let D = merge(ls.get("rg-days", null), null);
const save = () => { ls.set("rg-days", D); bus.emit("days"); };
const when = e => Math.max(Date.now(), ok(e) ? e[1] + 1 : 0);             // later than what it replaces, also with a clock set back
export const markOf = (day, id) => { const e = obj(D.t[day])[id]; return ok(e) ? e : null; };
export function setMark(day, id, v, at) { const o = D.t[day] || (D.t[day] = {}); o[id] = [v, Math.max(at || 0, when(o[id]))]; save(); }
const G = id => D.g[id] || (D.g[id] = {});
export const sinceOf = id => { const e = obj(D.g[id]).s; return ok(e) ? e[0] : null; };
export function setSince(id, day) { if (!isDay(day)) return; const g = G(id); g.s = [day, when(g.s)]; save(); }
/* how many times a day it asked for on that day: the last change up to it; before the first one, what that said */
export function timesOn(id, day) { const n = obj(obj(D.g[id]).n), ks = Object.keys(n).sort(); if (!ks.length) return 0; const k = [...ks].reverse().find(x => x <= day) || ks[0]; return n[k][0]; }
export function setTimes(id, day, n, at) { const g = G(id), o = g.n || (g.n = {}); if (at && ok(o[day]) && o[day][1] >= at) return; o[day] = [n, at || when(o[day])]; save(); }
/* the account's side (goalsync.js) */
export const daysState = () => D;
export function takeDays(x) { const m = merge(D, x); if (JSON.stringify(m) === JSON.stringify(merge(D, null))) return false; D = m; ls.set("rg-days", D); bus.emit("nitnem"); bus.emit("goal"); return true; }
