/* Review and the folders without their Angs (SPEC 14.9; README, "Longer notes"). A folder is one item, laid end to end from the panktis saved in it (the reader's buildFav), and every Ang and Bani behind
   them had to come in first: with 500 panktis some 400 files, for some 500 lines. Here the lines themselves are kept on the phone, with their word times and where their sound lies: what buildFav asks of an
   Ang, and nothing else of it. What is built is the same to the last number; only where it is read from is new. What isn't kept yet comes from its Ang as before, and is kept from then on. */
import * as data from "gr/data-own.js";
import { bus, previewText, cleanText } from "gr/util.js";
import { getFavs, favById, folderOrder, entryWords, isReview } from "gr/store.js";
import * as Rv from "rg/review.js";

/* one record for an Ang or Bani: { n: its lines, d: its length, segs, L: { idx: line }, at }. Of the line after a saved one only its start is there: a clip runs up to it */
let M = null, dbP = null, readP = null;
const db = () => dbP = dbP || new Promise((ok, no) => { const r = indexedDB.open("rg-folders", 1); r.onupgradeneeded = () => r.result.createObjectStore("k"); r.onerror = r.onblocked = () => no(r.error); r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; });
const read = () => readP = readP || db().then(d => new Promise((ok, no) => { const s = d.transaction("k").objectStore("k"), k = s.getAllKeys(), v = s.getAll(); v.onsuccess = () => ok(new Map(k.result.map((x, i) => [x, v.result[i]]))); v.onerror = k.onerror = () => no(v.error); })).catch(() => new Map()).then(m => M = m);
const write = f => db().then(d => { f(d.transaction("k", "readwrite").objectStore("k")); }).catch(() => {});      // no room, or none allowed: it lives as long as the app is open

const ids = () => getFavs().folders.map(f => f.id), ends = (p, n) => { const a = Math.min(p.from, n - 1); return [a, Math.min(Math.max(p.to, a), n - 1)]; };
/* what of each Ang is saved anywhere: key -> its parts */
function wanted(list = ids()) { const W = new Map(); for (const id of list) for (const e of (favById(id) || { items: [] }).items) for (const p of e.parts) { if (!W.has(p.key)) W.set(p.key, []); W.get(p.key).push({ from: p.from, to: p.to, pv: e.parts[0] === p ? e.pv : "", rv: e.parts.length === 1 && p.from === p.to }); } return W; }
/* is it all there? A pankti that isn't the one its entry was saved with is looked up again: a Bani that was given a line more moves the rest (the reader's moved.js) */
const DAY = 864e5, whole = (r, P) => !!r && P.every(p => { const [a, b] = ends(p, r.n); for (let i = a; i <= b; i++) if (!r.L[i] || r.L[i].text == null) return false; return (b + 1 >= r.n || !!r.L[b + 1]) && (!p.rv || !p.pv || r.at > Date.now() - DAY || [5, 6].some(n => previewText(r.L[a].text, n) === p.pv)); });
function take(it, P) {
  const L = {}, n = it.lines.length; for (const p of P) { const [a, b] = ends(p, n); for (let i = a; i <= b; i++) L[i] = it.lines[i]; if (it.lines[b + 1] && !(L[b + 1] && L[b + 1].text != null)) L[b + 1] = { start: it.lines[b + 1].start }; }
  const r = { n, d: it.duration, segs: it.segs, L, at: Date.now() }; M.set(it.key, r); return r;
}
/* from their Angs, so many at a time. The reader keeps the last 40 Angs in hand: those of the page aren't pushed out by these */
async function fetchAll(keys, W, many, go = () => true) {
  const todo = [...keys], got = []; const one = async () => { while (todo.length && go()) { const k = todo.shift(), had = data.peekItem(k), it = had || await data.getItem(k).catch(() => null); if (it && it.lines.length) { got.push([k, take(it, W.get(k))]); } if (!had) data.forgetItem(k); } };
  await Promise.all(Array.from({ length: many }, one)); if (got.length) write(s => got.forEach(([k, r]) => { try { s.put(r, k); } catch {} })); return !todo.length;
}
/* what is asked for as an item, as the reader keeps its own (data-keep.js) */
const made = new Map(); export const peek = k => (made.get(k) || {}).it || null, forget = k => { made.delete(k); };
export function item(k) { let h = made.get(k); if (!h) { h = {}; made.set(k, h); h.p = load(k.slice(2)).catch(() => null).then(it => it || data.getItem(k)).then(it => h.it = it).catch(e => { if (made.get(k) === h) made.delete(k); throw e; }); } return h.p; }
/* the folder, ready to be read. null: the reader's own way */
async function load(id) {
  const f = favById(id); if (!f) return null; await read(); const W = wanted(), set = isReview(id) ? Rv.now() : { items: f.items }, mine = new Set(set.items.flatMap(e => e.parts.map(p => p.key)));
  await fetchAll([...mine].filter(k => !whole(M.get(k), W.get(k))), W, 12);
  const items = {}; for (const k of mine) { const r = M.get(k); if (!r) continue; const lines = new Array(r.n); for (const i in r.L) lines[i] = r.L[i]; items[k] = { lines, duration: r.d, segs: r.segs }; } const it = data.buildFav({ ...f, items: set.sort === "new" ? [...set.items].reverse() : set.items }, items, set.sort)      /* it puts them in order again: those of one moment, or of none, by which was saved last */; if (isReview(id)) Object.defineProperty(it, "hist", { value: Rv.numbers(it.lines) }); return it;
}
/* one saved pankti with words marked in it, for a preview: a stand-in for its Ang with that line alone; null if it isn't kept */
export async function line(e) { await read(); const p = e.parts[0], r = M.get(p.key), l = r && whole(r, [{ from: p.from, to: p.from, rv: true, pv: e.pv }]) && r.L[p.from]; if (!l) return null; const lines = new Array(r.n); lines[p.from] = l; lines.findIndex = () => p.from; return { lines }; }

/* the pankti a folder is left at, for a preview: its line n, as the folder would have it (with the lines saved together with it), from what is kept or from that one Ang. Nothing else is waited for, whatever is kept by then and whatever the phone saves on
   (Karam, 30 December: "This was showing as full multiline before"). pv: how it began when it was left; should the order have changed since, it is the pankti that begins so. null: only the folder itself can tell */
export async function at(k, n, pv) {
  const f = favById(k.slice(2)); if (!f) return null; await read(); const own = (pv || "").replace(/ …$/, ""), E = isReview(f.id) ? Rv.now().items : folderOrder(f), near = []; let z = n;
  for (const e of E) for (const p of e.parts) { const c = Math.max(p.to, p.from) - p.from + 1; if (z >= 0 && z < c) near.push([e, p, z]); z -= c; }
  if (own) for (const e of E) if (e.pv && (e.pv.startsWith(own) || own.startsWith(e.pv.replace(/ …$/, "")))) near.push([e, e.parts[0], 0]);
  for (const [e, p, i] of near.slice(0, 4)) {
    const one = e.parts.length === 1 && p.from === p.to, P = [{ from: p.from, to: p.to, rv: one, pv: e.pv }]; if (!whole(M.get(p.key), P)) await fetchAll([p.key], wanted(), 1); const r = M.get(p.key), l = r && r.L[Math.min(p.from + i, r.n - 1)];
    if (l && l.text != null && cleanText(l.text).startsWith(own)) { const lines = [], to = Math.min(p.to, r.n - 1); for (let j = Math.min(p.from, r.n - 1); j <= to; j++) if (n - i + j - p.from >= 0 && r.L[j]) lines[n - i + j - p.from] = { ...r.L[j], eid: e.id, mw: one ? entryWords(e) : [] }; return { lines }; }
  }
  return null;
}

/* quietly, some seconds after the app has opened and after each pankti saved: what isn't kept yet, a few at a time; then the few looked at longest ago, once a week, should a word's time have been put right since; and
   what is saved nowhere any more goes. Not while Follow me listens, nor where the phone asks to save data */
let busy = null, timer = 0; const WEEK = 7 * DAY, quiet = () => !document.body.classList.contains("fm-on") && !document.hidden && !(navigator.connection && navigator.connection.saveData);
export const fill = () => busy = busy || (async () => {
  await read(); if (!quiet()) return false; const W = wanted(), gone = [...M.keys()].filter(k => !W.has(k)); if (gone.length) { gone.forEach(k => M.delete(k)); write(s => gone.forEach(k => s.delete(k))); }
  const done = await fetchAll([...W.keys()].filter(k => !whole(M.get(k), W.get(k))), W, 3, quiet); if (done) await fetchAll([...M].filter(([, r]) => r.at < Date.now() - WEEK).sort((a, b) => a[1].at - b[1].at).slice(0, 12).map(x => x[0]), W, 2, quiet); return done;
})().catch(() => false).then(x => { busy = null; if (x) { full = true; waits.splice(0).forEach(f => f()); } return x; });
/* all of it is kept: a preview of a folder can be looked up without a single Ang */
let full = false; const waits = []; export const ready = () => full ? Promise.resolve() : new Promise(ok => waits.push(ok));
const soon = (ms = 1500) => { clearTimeout(timer); timer = setTimeout(async () => { if (!await fill() && !document.hidden) soon(30000); }, ms); };
bus.on("favs", () => soon()); bus.on("fm", f => { if (!f.on) soon(5000); }); document.addEventListener("visibilitychange", () => { if (!document.hidden && !full) soon(3000); }); soon(2500);
export const turn = Rv.turn;
/* the words of all that is left in Review, for the small search: of each its own line where it is kept, else how it begins */
export async function words() { await read(); return Rv.rest().map(e => { const p = e.parts[0], r = M.get(p.key), l = r && r.L[Math.min(p.from, r.n - 1)], own = (e.pv || "").replace(/ …$/, ""); return { eid: e.id, text: l && l.text != null && cleanText(l.text).startsWith(own) ? l.text : own }; }); }
