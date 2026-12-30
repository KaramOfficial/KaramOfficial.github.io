/* One Shabad on the page, from Search or as a personal hukam (DESIGN 5f; README, "Longer notes"): the reading page with all around it taken out.
   Nothing here is a place: what the borrowed reading stood at is put back when the page is left, or at the next opening. */
import { viewOf } from "rg/keep.js";
import { bus, ls } from "gr/util.js";
import { activeCtx, setActiveCtx, getHead, setHead, headKey, getView, setView, clearView } from "gr/store.js";
import * as S from "gr/stream.js";
import { getItem, peekItem, nextKey, prevKey } from "gr/data.js";
import { player } from "gr/audio.js";
import * as E from "gr/engine.js";
import { shabadRange, leadsTo, isT } from "rg/shabad-range.js";
import * as Rounds from "rg/rounds.js";
import { parseTextId } from "gr/texts.js";
import { baniById } from "gr/config.js";

let view = null, found = null, results = false, snap = null, seq = 0, mine = false, coming = false, leaving = null;
let hooks = { settled() {} }; export const init = h => { hooks = h; };
/* one Shabad is on the page, or on its way */
export const viewing = () => !!view || coming;
export const parts = () => view && !coming ? view.parts : null;
/* the page was reached from Search: Back goes there */
export const fromResults = () => results;
export let last = null;                                           // the search as it was: { q, y }

/* read on over a page's edge: an Ang, and a page of the Dasam Granth */
const paged = key => /^(a|t:dg):/.test(key), text_ = key => key[0] === "t" && parseTextId(key.slice(2)).w;
/* which lines */
export async function partsOf(key, idx) {
  const ang = paged(key), before = [], after = [];
  if (ang) { for (let k = prevKey(key), n = 0; k && n < 2; n++, k = prevKey(k)) before.push(k); for (let k = nextKey(key), n = 0; k && n < 3; n++, k = nextKey(k)) after.push(k); }
  const got = async ks => { const r = await Promise.all(ks.map(k => getItem(k).catch(() => null))), i = r.indexOf(null); return i < 0 ? r : r.slice(0, i); };
  const [it, up, down] = await Promise.all([getItem(key), got(before), got(after)]), items = [...up.reverse(), it, ...down];
  const F = items.flatMap(x => x.lines.map((l, i) => ({ key: x.key, idx: i, text: l.text.replace(/।/g, "॥"), hdr: l.hdr, group: ang ? l.groupTitle : l.groupStart || /^t:(vbg|ks)/.test(key) && i && /[੦-੯]\s*।\s*$/.test(x.lines[i - 1].text) })));
  const at = F.findIndex(x => x.key === key && x.idx === Math.min(idx, it.lines.length - 1));
  const [a, b] = shabadRange(F, at, { start: ang && !!prevKey(items[0].key), end: ang && !!nextKey(items[items.length - 1].key) }), parts = [];
  for (let i = a; i <= b; i++) { const p = parts[parts.length - 1]; if (p && p.key === F[i].key) p.to = F[i].idx; else parts.push({ key: F[i].key, from: F[i].idx, to: F[i].idx }); }
  return parts;
}
/* a personal hukam before it is opened */
export async function wholeAt(key, idx) {
  const lines = async k => (await getItem(k)).lines.map((l, i) => ({ key: k, idx: i, text: l.text, hdr: l.hdr })), near = async k => k ? lines(k) : [], L = await lines(key); let F = L;
  if (/^(salok|pauri)$/.test(leadsTo(L, idx))) {
    const [a] = shabadRange(L, idx), up = !L.slice(0, a).some(isT), down = !L.some((l, i) => i >= idx && isT(l) && leadsTo(L, i) === "pauri");
    F = [...await near(up && prevKey(key)), ...L, ...await near(down && nextKey(key))];
  }
  const [a, b] = shabadRange(F, F.findIndex(x => x.key === key && x.idx === idx)); let i = a; while (i < b && isT(F[i])) i++;
  return isT(F[i]) || i === b && b < F.length - 1 ? null : { key: F[a].key, open: F[a].idx, at: F[i] };
}
/* its lines are all the text there is, for the page, the audio and Follow me */
let hushed = false, late = 0;
const text = parts => { S.stream.only = parts; clearTimeout(late); if (!hushed) { hushed = true; bus.emit("fm:text", false); } }, hear = () => { clearTimeout(late); if (hushed) { hushed = false; bus.emit("fm:text", true); } };
const has = (key, idx) => view.parts.some(p => p.key === key && idx >= p.from && idx <= p.to);

/* the page, cut to them */
let above = null, below = null;
function post(vh) { const p = document.createElement("p"); p.className = "post"; p.style.top = vh + "vh"; p.setAttribute("aria-hidden", "true"); document.body.appendChild(p); return p; }
function cut(sec) {
  const box = sec.el.querySelector(".lines"), p = view.parts.find(x => x.key === sec.key); if (!box || !p || box.dataset.cut) return;
  above = above || post(-200); below = below || post(200); box.dataset.cut = "1";
  [...sec.el.children].forEach(x => { if (x !== box) x.remove(); });
  const els = [...box.querySelectorAll("p.line")]; let i = -1;
  [...box.childNodes].forEach(n => {
    const is = q => n.nodeType === 1 && n.matches(q); if (is("p.line")) i = +n.dataset.i;
    const at = is(".section-head") ? i + 1 : i; if (at < p.from || at > p.to || at === p.to && is(".pbrk")) n.remove();
  });
  sec.lineEls = els.map((e, j) => j < p.from ? above : j > p.to ? below : e);
}
function ink() {
  document.querySelectorAll("#stream .line.found").forEach(x => x.classList.remove("found"));
  const el = found && S.lineEl(found.key, found.idx); if (el && el !== above && el !== below) el.classList.add("found");
}
bus.on("stream:mounted", key => { if (view) { const s = S.sectionOf(key); if (s) cut(s); } ink(); });
bus.on("stream:changed", () => {
  if (view) { S.stream.ended.head = S.stream.ended.tail = true; S.keepAnchor(() => S.stream.sections.forEach(cut), view.at); }
  ink();
});

/* in */
export function fromSearch(key, idx) {
  const box = document.getElementById("searchInput"), scr = document.getElementById("scrSearch");
  results = true; last = { q: box ? box.value || box.dataset.heard : "", heard: !!box && !box.value, y: scr ? scr.scrollTop : 0 }; return open(key, idx, { key, idx });
}
/* a personal hukam: from its beginning, the tab on the pankti it is known by */
export function hukam(x) {
  results = document.body.dataset.screen === "search"; last = null; return open(x.key, x.open, x.at);
}
/* another pankti looked for from here (find.js): its own Shabad again */
export const look = (key, idx) => open(key, idx, { key, idx });
/* the tab, on a pankti of a page that is whole */
export function mark(key, idx) { found = { key, idx }; ink(); }
async function open(key, idx, tab) {
  const my = ++seq; coming = true;
  try {
    if (leaving) await leaving;
    const parts = await partsOf(key, idx).catch(() => null); if (my !== seq) return;
    if (!parts) { if (view) return; found = null; results = coming = false; return E.openTarget(key, idx); }      // no connection: the engine says so
    if (!player.paused) player.pause();
    const ctx = key[0] === "a" ? "free" : E.ctxOfKey(key);
    if (!snap) { snap = { active: activeCtx(), ctx, head: getHead(ctx), view: getView(ctx) }; ls.set("rg-shabad", snap); }
    if (tab) found = { key: tab.key, idx: tab.idx }; view = { parts, at: { key, idx } }; mine = true; text(parts);
    Rounds.stand(true); E.app.landingUntil = Infinity;             // the reading before this one saves nothing from this page
    await S.open(key); if (my !== seq) return;
    await E.enterCtx(ctx, { target: { key, idx } }); if (my !== seq) return;
    document.body.classList.toggle("popup-open", ctx !== "free");  // looked up, so it is no sitting of that Bani
    const i = parts.findIndex(p => p.key === key), grow = async (p, run, side) => { for (let n = 0; n < 3 && view && my === seq && !S.hasItem(p.key); n++) { S.stream.ended[side] = false; await run(); } if (view) S.stream.ended[side] = true; };
    for (const p of parts.slice(i + 1)) await grow(p, S.append, "tail");
    for (const p of parts.slice(0, i).reverse()) await grow(p, S.prepend, "head");
  } finally { if (my === seq) { mine = false; coming = false; hear(); hooks.settled(); if (view) import("rg/pin.js").then(m => m.look(), Boolean); } }
}
/* Next and Previous: the Shabad after this one; its own beginning, then the one before */
export async function step(dir, straight) {
  if (!view || coming) return; const a = view.parts[0], z = view.parts[view.parts.length - 1], h = getHead();
  if (dir < 0 && !straight && h && !(headKey(h) === a.key && h.idx <= a.from + 2)) return open(a.key, a.from);
  const n = dir > 0 ? (z.to + 1 < peekItem(z.key).lines.length ? { key: z.key, idx: z.to + 1 } : { key: a.key[0] !== "b" && nextKey(z.key), idx: 0 }) : a.from ? { key: a.key, idx: a.from - 1 } : { key: a.key[0] !== "b" && prevKey(a.key), idx: Infinity };
  if (!n.key) return; if (dir > 0) return open(n.key, n.idx);
  const it = await getItem(n.key).catch(() => null); if (!it || !view) return; const p = (await partsOf(n.key, Math.min(n.idx, it.lines.length - 1)))[0]; return open(p.key, p.from);
}
/* is there one before it, and after */
export function beside() {
  if (!view) return null; const a = view.parts[0], z = view.parts[view.parts.length - 1], it = peekItem(z.key), on = a.key[0] !== "b", w = text_(a.key);
  return { whole: w ? [w.unitEn, w.en] : on ? ["Ang", "Sri Guru Granth Sahib Ji"] : ["Bani", baniById(a.key.slice(2)).en], prev: a.from > 0 || on && !!prevKey(a.key), next: !it || z.to + 1 < it.lines.length || on && !!nextKey(z.key) };
}
/* what the account is told meanwhile (sync-store.js) */
export const placeFor = (id = activeCtx()) => snap && id === snap.ctx ? snap.head : getHead(id);

/* out */
const start = ctx => ({ ...E.defaultHead(ctx), ts: 1 });
function putBack(s) { setHead(s.ctx, s.head || start(s.ctx)); if (s.view) setView(s.ctx, s.view); else clearView(s.ctx); }
function finish(back) {
  const s = snap; seq++; view = snap = null; mine = coming = false; ls.set("rg-shabad", null); document.body.classList.remove("popup-open"); Rounds.stand(false);
  if (back) putBack(s);
  text(null); late = setTimeout(hear, 4000);      // at the landing that follows, or without one
  S.stream.ended.head = S.stream.ended.tail = false; S.relayout(); return s;
}
/* the page is left: the reading that was on it comes back behind */
export function leave() {
  results = false; if (!view) { found = null; ink(); if (coming) { seq++; coming = false; } return; }
  if (!player.paused) player.pause();
  if (activeCtx() === snap.ctx) { E.app.landingUntil = 0; E.takeReadingNow(); }      // a scroll made here is not left over for the page behind
  const s = finish(true); found = null; ink(); E.app.landingUntil = Infinity;
  viewOf(s.active); leaving = E.enterCtx(s.active).catch(() => {}).then(() => { leaving = null; });
}
/* the same pankti in the whole Granth (or Bani); its tab stays on it */
export function seeWhole() {
  if (!view) return; if (!player.paused) player.pause();
  const h = getHead(), f = !found || !has(found.key, found.idx) ? { key: headKey(h), idx: h.idx } : found; finish(true); E.app.landingUntil = Infinity; return E.openTarget(f.key, f.idx).then(hooks.settled);
}
/* closed on a Shabad: the places are put back before the page opens */
export function recover() { const s = ls.get("rg-shabad", null); if (!s) return; ls.set("rg-shabad", null); putBack(s); setActiveCtx(s.active); }

/* anything that goes elsewhere (another Ang, the next Shabad, Undo) goes there in the whole */
bus.on("ctx:entered", ctx => { if (view && !mine) finish(ctx !== snap.ctx); });
/* the title's sheet goes on to another Bani without entering it anew: that one is read, not looked up */
bus.on("landed", key => { if (view && !mine && !view.parts.some(p => p.key === key)) finish(activeCtx() !== snap.ctx); if (!coming) hear(); });
/* nothing goes out of it by itself (SPEC 9.1): only what he does (another Ang, Undo) */
bus.on("head", (id, h, o) => {
  if (!snap || id !== snap.ctx) return;
  if (o && o.remote && !o.reset) { snap.head = { ...h }; ls.set("rg-shabad", snap); return; }      // newer, from another device
  if (view && !mine && !document.body.classList.contains("fm-on") && !(o && (o.follow || o.remote)) && !has(headKey(h), h.idx)) finish(false);
});

/* its end */
bus.on("audio:time", () => {
  if (!view || mine || player.paused) return;
  const a = view.parts[0], z = view.parts[view.parts.length - 1], it = peekItem(z.key), next = it && it.lines[z.to + 1];
  const over = !view.parts.some(p => p.key === player.key) || player.key === z.key && it && player.currentTime >= (next ? next.start : it.duration) - (next ? 0.05 : 0.2);
  if (over) rest();
});
bus.on("audio:stopped", () => { if (view && !mine) rest(); });
function rest() {
  const a = view.parts[0], first = peekItem(a.key), t = first && first.lines[a.from].start; if (!first) return; mine = true; player.pause(); player.park(a.key, first.segs, t);
  setHead(snap.ctx, { ...start(snap.ctx), ...(a.key[0] === "a" ? { item: +a.key.slice(2) } : {}), idx: a.from, start: t, t, ts: Date.now() }); mine = false;
}
