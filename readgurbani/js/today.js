/* Today's Nitnem: which Banis are this reader's, how much of each has been read today, which are complete, and which comes first now. Kept here: the set,
   what went by today and each Bani's length */
import { bus, ls, previewText } from "gr/util.js";
import { peekItem, getItem, baniKey } from "gr/data.js";
import { after, pos as round, posOf, sent, standing } from "rg/rounds.js";              // sent: the page went there by itself, and no hand has moved it since; after: the next Bani; round: which of the goal's rounds is on the page
import { BANIS } from "gr/config.js";
import { sessions, addRange, rangeCount } from "gr/history.js";
import { getHead, setHead, getView, clearView, activeCtx } from "gr/store.js";
import { player } from "gr/audio.js";
import { stream, lineAtY, lineEl } from "gr/stream.js";
import { readingY, handReading, app as E_app } from "gr/engine.js";
import { DAY_FROM, dayStart, dayOf, dayOn, startOf, markOf, setMark } from "rg/days.js";

/* the day: from 2 in the morning to 2 in the morning
   Sohila read after midnight still belongs to the evening before it, and
   Japji Sahib at amritvela to the day it begins. */
export { DAY_FROM, dayStart };
export const dayId = (now = Date.now()) => new Date(dayStart(now)).toDateString();
/* morning till noon; the afternoon has no Bani of its own, so what the morning left stands first */
export function part(d = new Date()) { const t = d.getHours(); return t < DAY_FROM || t >= 21 ? "night" : t < 12 ? "morning" : t < 16 ? "afternoon" : "evening"; }
const PARTS = ["morning", "evening", "night"], PART_OF = { rehraas: "evening", sohila: "night" };
export const partOfBani = id => PART_OF[id] || "morning";

/* whose Nitnem: the usual seven until changed */
const ORDER = BANIS.map(b => b.id), USUAL = ["japji", "jaap", "tav", "chaupai", "anand", "rehraas", "sohila"];
let mine = ls.get("rg-nitnem-set", null); if (!Array.isArray(mine)) mine = USUAL;
export const mySet = () => ORDER.filter(id => mine.includes(id));
export function setMine(id, on) { mine = on ? [...new Set([...mine, id])] : mine.filter(x => x !== id); ls.set("rg-nitnem-set", mine); bus.emit("nitnem"); }

/* ticks by hand, for any day (days.js)
   hand: what of today went by under the eye (below). Until r1.41 the day's ticks were kept with
   it, and gone the next day: those of the day it says are taken over once. */
let hand = ls.get("rg-nitnem-day", null);
if (hand && (hand.on || hand.off)) {
  const d = hand.day && !isNaN(new Date(hand.day)) ? dayOf(new Date(hand.day).setHours(12)) : null;
  if (d) { for (const id in hand.on || {}) if (!markOf(d, id)) setMark(d, id, 1); for (const id in hand.off || {}) if (!markOf(d, id)) setMark(d, id, -1, +hand.off[id] || 0); }
  delete hand.on; delete hand.off; ls.set("rg-nitnem-day", hand);
}
const book = () => { const d = dayId(); if (!hand || hand.day !== d) hand = { day: d }; return hand; };
export function tick(ids, on = true, day = dayOf()) {
  const now = day === dayOf(), b = now ? book() : {}, was = ids.map(id => { const m = markOf(day, id); return [id, m ? m[0] : 0, b.went && b.went[id]]; });
  ids.forEach(id => { setMark(day, id, on ? 1 : -1); if (!on && b.went) delete b.went[id]; });
  if (now) ls.set("rg-nitnem-day", hand); bus.emit("nitnem");
  return () => { was.forEach(([id, v, w]) => { setMark(day, id, v); if (w && now && day === dayOf()) (book().went = hand.went || {})[id] = w; }); if (now) ls.set("rg-nitnem-day", hand); bus.emit("nitnem"); };
}

/* what History lets go: stretches quicker than 1.2 seconds a pankti. By hand the page is also followed as it moves, up to three panktis a second */
let went_ = 0, eye = null, spare = 40;
function went(key, x, y, n, pos = round()) {
  const b = book(), W = b.went || (b.went = {}), id = key.slice(2), m = markOf(dayOf(), id); if (W[id] && m && m[0] === -1 && !(W[id].t > m[1])) delete W[id];      // taken back since, here or on another device: it begins again
  const g = W[id] || (W[id] = { n, r: [], t: Date.now() }); g.n = n || g.n; g.r = addRange(g.r, x, y);
  bus.emit("went", id, x, y, g.n, pos, near(key, y));
  clearTimeout(went_); went_ = setTimeout(() => { ls.set("rg-nitnem-day", hand); keepDone(); }, 1500);
}
/* a Bani's end (SPEC 13.3): the page rests with the whole last pankti well above the lower edge, having come there by reading on. ends: {bani: the
   pankti at the reading line then}, until it is begun again: once for each time */
const ends = ls.get("rg-ends", {}) || {}, saveEnds = () => ls.set("rg-ends", ends), low = () => innerHeight - Math.max(110, innerHeight / 7);
export const ended = id => ends[id] != null;
export function setEnd(id, idx) { if (idx == null) delete ends[id]; else ends[id] = idx; saveEnds(); bus.emit("end", id); }
let armed = "", from = null, leap = "", stillT = 0;      // armed: the Bani at the reading line, its last pankti still below; from: where the page was sent to; leap: a fling went through it
const near = (key, idx) => !!from && from.key === key && idx - from.idx < 3;
export const leapt = id => leap === id, noLeap = () => { leap = ""; };
function sees(rest) {
  const at = lineAtY(readingY()); if (!at || !at.key.startsWith("b:") || standing()) return; if (from && from.key === at.key) from.idx = Math.min(from.idx, at.idx);
  const it = peekItem(at.key), n = it ? it.lines.length : 0, el = n && lineEl(at.key, n - 1); if (!el) return;
  if (el.getBoundingClientRect().bottom > low()) { armed = at.key; return; }
  if (rest && (armed === at.key || from && from.key === at.key && !near(at.key, at.idx))) { armed = ""; bus.emit("ended", at.key.slice(2), round(), at.idx); }
}
function still() { follow(); if (!sent() && handReading() && !document.body.classList.contains("sheet-open")) sees(true); bus.emit("still"); }
function follow() {
  if (!stream.sections.length || !stream.sections[0].key.startsWith("b:")) { eye = null; return; }      // an Ang: nothing to do while it scrolls
  if (document.body.classList.contains("sheet-open") || !handReading()) { eye = null; return; }
  clearTimeout(stillT); if (!sent()) stillT = setTimeout(still, 400);           // and once more where it came to rest
  if (eye && Date.now() - eye.t < 250) return;
  if (sent()) eye = null; else { sees(); passed(lineAtY(readingY())); }
}
function passed(at, pos = round()) {
  const now = Date.now(), was = eye; if (!at || !at.key.startsWith("b:")) { eye = null; return; }
  if (was && was.key === at.key && was.idx === at.idx && was.pos === pos) { spare = Math.min(40, spare + Math.min(60, (now - was.t) / 1000) * 3); was.t = now; return; }
  eye = { key: at.key, idx: at.idx, t: now, pos }; bus.emit("at", at.key.slice(2)); if (ended(at.key.slice(2)) && (at.idx <= 5 || was && was.key + was.pos !== at.key + pos && far(was, at, pos) >= 0)) setEnd(at.key.slice(2)); if (!was) return;
  spare = Math.min(40, spare + Math.min(60, (now - was.t) / 1000) * 3);
  const d = far(was, at, pos), ok = d > 0 && d <= spare; if (ok) { spare -= d; by(was, at, pos); } else if (d > 0) leap = at.key.slice(2);
  if (d > 0 && at.key !== was.key && !near(was.key, was.idx)) bus.emit("past", was.key.slice(2), was.pos);
}
/* how many panktis on from one place to another, over an end too; -1: back, or elsewhere */
function far(was, at, pos) {
  const from = peekItem(was.key); if (!peekItem(at.key) || !from) return -1;
  return at.key === was.key && pos === was.pos ? at.idx - was.idx : (at.key === was.key ? pos === was.pos + 1 : after(was.key) === at.key) ? from.lines.length - was.idx + at.idx : -1;
}
function by(was, at, pos) {
  const n = peekItem(was.key).lines.length; if (at.key === was.key && pos === was.pos) went(at.key, was.idx, at.idx, n); else { went(was.key, was.idx, n - 1, n, was.pos); went(at.key, 0, at.idx, peekItem(at.key).lines.length); }
}
addEventListener("scroll", follow, { passive: true }); bus.on("landed", (key, idx) => { eye = null; armed = ""; from = { key, idx }; if (!key.startsWith("b:")) return; if (idx <= 5 && ended(key.slice(2))) setEnd(key.slice(2)); bus.emit("at", key.slice(2)); sees(); }); bus.on("fm:at", a => { if (a) passed(a, posOf(a)); else eye = null; });
addEventListener("pagehide", () => { if (hand) ls.set("rg-nitnem-day", hand); });

/* heard with the screen off: if the audio moved on by as much as the time that passed, without a jump, all of that was heard */
let ear = null;
const lineOf = (it, t) => { let i = it.lines.findIndex(l => l.start > t); return Math.max(0, (i < 0 ? it.lines.length : i) - 1); };
function listen() {
  const was = ear, key = player.key, it = key && key.startsWith("b:") ? peekItem(key) : null;
  ear = it && !player.paused ? { key, t: player.currentTime, at: Date.now(), n: it.lines.length, dur: player.duration, rate: player.el.playbackRate || 1 } : null;
  if (!was || !it) return;
  const t = player.currentTime, on = after(was.key) === key, again = key === was.key && t < was.t - 1 && player.loops, moved = again ? was.dur - was.t + t : key === was.key ? t - was.t : on ? was.dur - was.t + t : -1, due = (Date.now() - was.at) / 1000 * was.rate;
  if (moved <= 0 || Math.abs(moved - due) > Math.max(4, due * 0.08)) return;
  const from = peekItem(was.key), a = from ? lineOf(from, was.t) : was.n - 1;
  if (key === was.key && !again) went(key, a, lineOf(it, t), was.n); else { went(was.key, a, was.n - 1, was.n, again ? round() - 1 : round()); went(key, 0, lineOf(it, t), it.lines.length); }
}
setInterval(listen, 5000); document.addEventListener("visibilitychange", listen); bus.on("audio:pause", () => { listen(); ear = null; }); bus.on("round:ear", listen);

/* how far, and what is complete where the end was not seen here (DESIGN 5a): in the reader on the same phone, or before r1.113. A sitting belongs to
   the day that holds most of it. Gaps up to a tenth of the Bani (40 panktis at most) are closed */
export const closed = (r, gap) => r.reduce((a, [x, y]) => { const l = a[a.length - 1]; if (l && x - l[1] - 1 <= gap) l[1] = Math.max(l[1], y); else a.push([x, y]); return a; }, []);
/* the reader's History is long: it is read once, and again when the reader has written to it or the app is come back to */
let theirs = null; const reader = () => { if (!theirs) { const h = window.readerHistory && window.readerHistory(); theirs = h && Array.isArray(h.list) ? h.list.concat(h.cur && h.cur.items ? [h.cur] : []).filter(s => s && s.id && s.items) : []; } return theirs; };
addEventListener("storage", e => { if (!e.key || e.key === "gurbani-reader:history-v1") theirs = null; }); document.addEventListener("visibilitychange", () => { theirs = null; });
/* a round of the goal read or counted is that Bani read (goal.js says how many) */
let countOn = () => 0, toRead = () => [], aimed = () => false; export const setCounts = (f, g, on) => { countOn = f; toRead = g; aimed = on; };
export const today = (list = sessions(), now = Date.now()) => dayState(dayOf(now), list);
export function dayState(day, list = sessions()) {
  const b = day === dayOf() ? book() : {}, got = {}, out = {}, from = startOf(day), till = startOf(dayOn(day, 1)), then = s => { const m = s.start + (s.act || 0) / 2; return m >= from && m < till; };
  const put = (id, n, r, at) => { const g = got[id] || (got[id] = { n: 0, r: [], at: 0, on: false }); g.n = Math.max(g.n, n || 0); g.at = Math.max(g.at, at); r.forEach(([x, y]) => { g.r = addRange(g.r, x, y); }); return g; };
  list.filter(then).concat(reader().filter(s => then(s) && !list.some(x => x.id === s.id))).forEach(s => Object.entries(s.items || {}).forEach(([k, it]) => {
    const id = k.slice(2); if (!k.startsWith("b:") || !it.r.length) return; const m = markOf(day, id); if (m && m[0] === -1 && s.start <= m[1]) return;
    const g = put(id, it.n, it.r, s.end), nx = after(k), next = nx && s.items[nx];
    if (it.n && it.r[it.r.length - 1][1] >= it.n - 2 && next && next.r.length && next.r[0][0] <= 1) g.on = true;
  }));
  for (const id in b.went || {}) {
    const m = markOf(day, id); if (m && m[0] === -1 && !(b.went[id].t > m[1])) continue;
    const W = b.went, g = put(id, W[id].n, W[id].r, 0), nx = after("b:" + id), next = nx && W[nx.slice(2)];
    if (W[id].r[W[id].r.length - 1][1] >= W[id].n - 2 && next && next.r[0][0] <= 1) g.on = true;
  }
  for (const id in got) {
    const { n, at, on } = got[id]; if (!n) continue;
    const r = closed(got[id].r, Math.min(40, Math.ceil(n * 0.1))), read = rangeCount(r), end = r[r.length - 1][1] >= n - 3, done = day < "2026-12-30" && read >= n * 0.95 || end && read >= n * 0.8 || on && read >= n * 0.25;
    out[id] = { pct: done ? 100 : Math.min(99, Math.round(read / n * 100)), done, at, r: got[id].r };
  }
  BANIS.forEach(({ id }) => {
    const m = markOf(day, id), v = m ? m[0] : 0, o = out[id];
    if (v === 1) out[id] = { pct: 100, done: true, hand: !(o && o.done), at: 0 };
    else if (v === 2 && !(o && o.done)) out[id] = { at: 0, ...o, pct: 100, done: true };
    else if (v !== -1 && !(o && o.done) && countOn(day, id) > 0) out[id] = { at: 0, ...o, pct: 100, done: true, counted: true };
  });
  return out;
}
/* A Bani read to its end is written down for its day. What passed under the eye is kept for today only, and
   History keeps no more than its last four hundred sittings: without this a Bani read today could be half read tomorrow */
export function keepDone(day = dayOf()) {
  const t = dayState(day); for (const id in t) { const o = t[id], m = markOf(day, id); if (o.done && !o.hand && !o.counted && !(m && m[0] > 0)) setMark(day, id, 2); }
}
let doneT = 0; bus.on("history", () => { clearTimeout(doneT); doneT = setTimeout(keepDone, 800); }); bus.on("booted", () => { keepDone(); keepDone(dayOn(dayOf(), -1)); });

/* what comes first, and why (README, "Longer notes") */
const partAt = p => PARTS.indexOf(p === "afternoon" ? "morning" : p), begun = s => !!s && s.pct >= 3;
export const waits = (id, t = today(), p = part()) => PARTS.indexOf(partOfBani(id)) > partAt(p) && !begun(t[id]);
const placeAt = id => { const h = getHead("bani:" + id); return h && h.ts || 0; };       // of two half read, the one read last
export function plan(t = today(), p = part()) {
  const set = mySet(), at = partAt(p);
  const g = PARTS.map((id, i) => { const ids = set.filter(b => partOfBani(b) === id); return { part: id, ids, open: ids.filter(b => !(t[b] && t[b].done)), past: i < at || i === at && p === "afternoon", ahead: i > at }; }).filter(x => x.ids.length);
  const half = g.flatMap(x => x.open).filter(b => begun(t[b])).sort((a, b) => placeAt(b) - placeAt(a))[0];
  const rank = x => !x.open.length ? 9 : x.open.includes(half) ? 0 : x.part === PARTS[at] ? 1 : x.past ? 2 : 3;
  g.sort((a, b) => rank(a) - rank(b));
  const open = g.flatMap(x => x.open), now = open.filter(b => !waits(b, t, p)), aims = toRead().filter(x => !waits(x.bani, t, p)), aim = aims.map(x => x.bani);
  const some = [...aims.filter(x => x.part >= 3).map(x => x.bani), ...ORDER.filter(b => !set.includes(b) && !aim.includes(b) && begun(t[b]) && !t[b].done)].sort((a, b) => placeAt(b) - placeAt(a));
  const more = [...new Set([...some, ...aim])], first = half || now[0] || more[0] || null;
  return { first, half, now, more, later: open.filter(b => !now.includes(b)), done: set.filter(b => t[b] && t[b].done).length, all: set.length };
}
/* after one Bani, the next: the first still open after it in the set, else what comes first now */
export function nextBani(id, t = today()) {
  const s = mySet(), open = b => !(t[b] && t[b].done), i = s.indexOf(id);
  return (t[id] && t[id].done && i >= 0 && s.slice(i + 1).find(b => partOfBani(b) === partOfBani(id) && open(b))) || plan(t).first;
}
/* a Bani's length, and whether its saved place is its end */
const lens = ls.get("rg-lens", {}) || {}, asked = new Set();
function know(key) { const it = peekItem(key), id = key.slice(2); if (it && lens[id] !== it.lines.length) { lens[id] = it.lines.length; ls.set("rg-lens", lens); } }
["stream:mounted", "landed"].forEach(ev => bus.on(ev, k => { if (k.startsWith("b:")) know(k); }));
/* how many panktis it has; 0 while that is still being fetched (then "today:len" follows) */
export function lenOf(id) {
  know(baniKey(id));
  if (!lens[id] && !asked.has(id)) { asked.add(id); getItem(baniKey(id)).then(() => { know(baniKey(id)); bus.emit("today:len"); }).catch(() => asked.delete(id)); }
  return lens[id] || 0;
}
/* true, false, or null while the length is still being fetched */
export function atEnd(id, hd = getHead("bani:" + id)) {
  if (!hd || !(hd.ts > 1)) return false;
  const n = lenOf(id); return n ? hd.idx >= Math.min(n * 0.96, n - 3, ends[id] ?? n) : null;      // where he stood when the end was in view, or in the last three
}
/* a Bani read on another device: its place comes from the newest sitting, when it is later than the place kept here. A few panktis' glance is no reading */
const mark3 = ls.get("history-dev", null);
export async function bringPlaces() {
  const best = {};
  sessions().filter(s => !("live" in s) && !String(s.id).endsWith(mark3)).concat(reader()).forEach(s => Object.entries(s && s.items || {}).forEach(([k, it]) => {
    if (k.startsWith("b:") && it.r && rangeCount(it.r) >= 5 && !(best[k] && best[k].at >= s.end)) best[k] = { at: s.end, idx: it.last, own: String(s.id).endsWith(mark3) };
  }));
  let any = false;
  for (const k in best) {
    const id = "bani:" + k.slice(2), b = best[k], later = () => { const h = getHead(id); return !h || !(h.ts > 1) || b.at > h.ts + 60e3 && h.idx !== b.idx && (!b.own || Math.abs(h.idx - b.idx) > 25); };
    if (!later()) continue;
    const it = await getItem(k).catch(() => null), l = it && it.lines[b.idx], end = !!l && fromStart(k.slice(2), today(), { idx: b.idx, ts: b.at }); if (end && (b.own || id === activeCtx() && document.body.dataset.screen === "read")) continue;      // completed: nothing to go back to
    if (!l || !later() || id === activeCtx() && !player.paused) continue;
    setHead(id, { mode: "bani", item: k.slice(2), idx: b.idx, start: l.start, t: l.start, ts: b.at, pv: previewText(l.text) }, { remote: true }); any = true;
    if (id === activeCtx() && document.body.dataset.screen === "read") import("gr/sync.js").then(m => m.offerPlace());
  }
  if (any) bus.emit("today:len");
}
let bringT = 0; const bring = () => { clearTimeout(bringT); bringT = setTimeout(bringPlaces, 400); };
bus.on("history", bring); bus.on("booted", bring);
/* pressed, a Bani opens where it was left; a completed one (SPEC 7.1c), or one ticked since that place was left, from the beginning. The place stays,
   so a tick taken back gives it again */
const ticked = (id, h) => !aimed(id) && [dayOf(), dayOf(h.ts)].some(d => { const m = markOf(d, id); return !!m && m[0] === 1 && m[1] > h.ts; });
const farthest = (x, h) => !!x && x.done && !x.counted && !!(x.r && x.r.length) && h.ts >= dayStart() && h.idx >= x.r[x.r.length - 1][1] - 1;
export function fromStart(id, t = today(), h = getHead("bani:" + id)) { return !!h && h.ts > 1 && (farthest(t[id], h) || atEnd(id, h) === true && (!!(t[id] && t[id].done) || h.ts < dayStart()) || ticked(id, h)); }
/* …and is not offered as one: a place in it from another sitting or device (sync.js asks) */
E_app.placeless = (ctx, idx, at) => ctx.startsWith("bani:") && fromStart(ctx.slice(5), today(), { idx, ts: at });
/* begun again: from its first pankti, with nothing behind it on Undo */
export function begin(id) {
  const it = peekItem(baniKey(id)), l = it && it.lines[0], c = "bani:" + id; if (!l) return; if (!player.paused) player.pause();
  delete E_app.hist[c]; clearView(c); setEnd(id); setHead(c, { mode: "bani", item: id, idx: 0, start: l.start, t: l.start, ts: Date.now(), pv: previewText(l.text) });
}
/* read, and not begun again: its place says nothing more, so the next Bani has the say */
export function over(id, t = today()) { const h = getHead("bani:" + id); return fromStart(id, t) || !!(h && h.idx <= 2 && t[id] && t[id].done); }
/* where a Bani opens: 0 when it was never opened or was read to its end */
export function placeOf(id, t = today()) {
  const h = getHead("bani:" + id), v = getView("bani:" + id); if (!h || !(h.ts > 1) || fromStart(id, t)) return { idx: 0 };
  return v && v.key === "b:" + id && v.at > h.ts && Math.abs(v.idx - h.idx) > 6 ? { idx: v.idx } : { idx: h.idx, pv: h.idx ? h.pv : null };
}
