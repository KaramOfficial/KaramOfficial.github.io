/* The rounds of a daily goal on the page (DESIGN 5e; README, "Longer notes"). Loaded before the engine: when the voice or Follow me goes from the
   end to the beginning, the next round has to be the real one before the engine moves the page. */
import { bus } from "gr/util.js";
import { BANI_CHAIN, baniById } from "gr/config.js";
import { activeCtx, getHead } from "gr/store.js";
import * as S from "gr/stream.js";
import { player } from "gr/audio.js";

let from = () => null, all = () => [], away = false; export const init = (f, ids) => { from = f; all = ids; sync(); };
/* one Shabad of the Bani is on the page (shabad.js): no rounds meanwhile */
export function stand(on) { away = on; sync(); }
let laps = [], at = 0, sec = null, id = "", eye = null;            // laps: {el, pos, no, read} from the top down; at: the real one
const order = [...BANI_CHAIN], key = () => "b:" + id, len = () => sec.item.lines.length;
/* the goal whose rounds are on the page; and the one they should be of: that of the Bani being read; else the one there is; else any on the page still to be read */
const mine = () => away || !sec ? null : from(id);
function ask() {
  if (away) return null; const here = k => { const G = k && from(k); return G && S.sectionOf("b:" + k) ? G : null; }, live = G => !!G && !(G.reached && !G.tail);
  const c = activeCtx(), a = here(c.startsWith("bani:") ? c.slice(5) : ""); if (live(a)) return a; const s = sec && here(id); if (s) return s;
  return all().map(here).find(live) || a;
}
/* the Bani after this one in the Nitnem order, whatever rounds there are */
export const after = k => { const i = order.indexOf(k.slice(2)); return i >= 0 && order[i + 1] ? "b:" + order[i + 1] : null; };
function again(on) {
  const want = !on ? order : order.includes(id) ? order.flatMap(x => x === id ? [x, x] : [x]) : [...order, null, id, id];
  if (want.join() !== BANI_CHAIN.join()) BANI_CHAIN.splice(0, BANI_CHAIN.length, ...want);
}
const real = () => laps[at];
export const on = k => !!sec && laps.length > 0 && (!k || k === key());
export const pos = () => sec ? real().pos : 0;
export const ofBani = () => sec ? id : "";
export const more = k => on(k) && left();
/* rounds to come after the real one, and nothing else of the page below it already */
const left = () => { const G = mine(); return !!G && G.bani === id && real().no < G.n && S.stream.sections[S.stream.sections.length - 1] === sec; };
export const label = () => { const G = on() && mine(); return G && real().no <= G.n ? { no: real().no, n: G.n } : null; };
export const sign = (no, n, k = id) => `<b class="rd" data-bani="${k}">${no}<i>/${n}</i></b>`;

/* which rounds, and their numbers
   One after the other, always: the real one is the day's count and one more, or, once it is counted, the count itself; those below go on from it. To go
   on into the next counts the one before, however he got there (goal.js; Karam, 29 December: "if I've completed one by jumping or by scrolling or
   whatever ... just count 10 as complete ... Show 11 then"). Where the count is changed elsewhere, or the day turns at 2, the page's numbers go along
   together, once none of them can be seen (his video, 27 December: a 6/15 turned into 5/15 before his eyes). */
const seen = () => !document.body.classList.contains("bars-hidden") || laps.some(l => { const t = l.el.getBoundingClientRect().top; return t < innerHeight && t > -160; });
export function settle(k) {
  const G = k === id && mine(); if (!G) return; const by = G.done + (real().read ? 0 : 1) - real().no; if (by && !(real().read && !G.done) && !seen()) shift(by);
}
/* back up in one that is counted, or at its end, it is that one still; at its beginning it is the next */
const due = (G, c, h) => c.read && G.done && h && h.item === id && h.idx > 2 ? G.done : G.done + 1;
export function fresh() {
  const G = mine(); if (!G) return; const c = real(), no = due(G, c, getHead("bani:" + id)); if (c.no === no) return; const read = no === G.done;
  S.keepAnchor(() => { alone(); c.no = no; c.read = read; number(G); }, S.lineAtY(innerHeight * 0.35)); bus.emit("round:in", id, read); soon();
}
export const wasRead = p => { const l = sec && laps.find(x => x.pos === p); return !!l && l.read; };
export function sync() {
  const G = ask(), s = G && S.sectionOf("b:" + G.bani);
  if (!s) { quit(); others(); return; }
  if (s !== sec) {
    quit(); if (G.reached && !G.tail) { others(); return; }
    id = G.bani; sec = s; plain(s); t0 = null; said = -1; laps = [{ el: s.el, pos: 0, no: G.done + 1, read: false }]; at = 0; again(false);
  }
  number(G);
}
/* no rounds any more: the Bani on the page is the plain one again */
function quit() {
  if (!sec) return; const s = sec, b = baniById(id), on = S.stream.sections.includes(s);
  if (on) S.keepAnchor(() => { alone(); const e = s.el.querySelector(":scope > .book-head .en-title"), p = s.el.querySelector(":scope > .ang-sep"); if (e) e.textContent = b.en; if (p) p.outerHTML = S.sepHTML(s.item); s.dressed = s.el.firstChild; }, S.lineAtY(innerHeight * 0.35));
  sec = null; laps = []; again(false); if (on && S.stream.sections[S.stream.sections.length - 1] === s) S.stream.ended.tail = !after("b:" + id); bus.emit("round");
}
function number(G = mine()) {
  if (!sec || !G) return;
  while (laps.length > at + 1 && laps[laps.length - 1].no > G.n) laps.pop().el.remove();
  const go = left() || laps.length > at + 1; again(go);
  if (go) { S.stream.mode = "chain"; S.stream.ended.tail = true; } else if (S.stream.ended.tail && after(key()) && S.stream.sections[S.stream.sections.length - 1] === sec) S.stream.ended.tail = false;
  laps.forEach((l, i) => paint(l, G)); others(); bus.emit("round");
}
/* another goal's Bani on the page, before or after this one: its heading says which round it is, as it will when it is reached */
function others() {
  S.stream.sections.forEach(s => {
    if (s === sec || !s.key.startsWith("b:")) return; const G = away ? null : from(s.key.slice(2)); if (!G || G.reached) { plain(s); return; }
    const b = baniById(G.bani), en = s.el.querySelector(":scope > .book-head .en-title"), sp = s.el.querySelector(":scope > .ang-sep"), t = sign(G.round, G.n, G.bani);
    if (en && en.innerHTML !== t) en.innerHTML = t; if (sp) round(sp, b, G.round, G, G.done); s.numbered = true; if (sp) s.dressed = s.el.firstChild;
  });
}
function plain(s) {
  if (!s.numbered) return; s.numbered = false; const b = baniById(s.key.slice(2)), e = s.el.querySelector(":scope > .book-head .en-title"), p = s.el.querySelector(":scope > .ang-sep"); if (e) e.textContent = b.en; if (p) { p.outerHTML = S.sepHTML(s.item); s.dressed = s.el.firstChild; }
}
/* what stands over a round, and under the last one once it is read */
function paint(l, G) {
  const b = baniById(id), en = l.el.querySelector(":scope > .book-head .en-title"), sp = l.el.querySelector(":scope > .ang-sep:not(.reached)"), ok = l.no > 0 && l.no <= G.n;
  if (en) { const t = ok ? sign(l.no, G.n, id) : b.en; if (en.innerHTML !== t) en.innerHTML = t; }
  if (sp) round(sp, b, l.no, G, Math.min(l.no - 1, G.done));
  let end = l.el.querySelector(":scope > .reached"); const want = l.read && G.reached && l === laps[at] || !!end && l.read && G.reached;
  if (want && !end) { end = document.createElement("div"); end.innerHTML = S.sepHTML(sec.item); end = end.firstChild; end.removeAttribute("id"); end.classList.add("reached"); round(end, b, G.n, G, G.n - 1); l.el.appendChild(end); void end.offsetWidth; }
  if (end) want ? round(end, b, G.n, G, G.n) : end.remove();
}
function round(el, b, no, G, done) {
  const ok = no > 0 && no <= G.n; el.classList.toggle("round", ok); el.style.setProperty("--day", Math.min(1, done / G.n).toFixed(4));
  const t = `<b>${b.pa}</b>` + (ok ? sign(no, G.n, G.bani) : "") + (el.classList.contains("reached") ? '<svg aria-hidden="true"><use href="#i-check"/></svg>' : ""), x = el.querySelector(".ang-sep-label");
  if (x.dataset.t !== t) { x.dataset.t = t; x.innerHTML = t; el.setAttribute("aria-label", b.en + (ok ? `, ${no} of ${G.n}` : "")); }
}
/* a copy of the Bani as it stands on the page, without what is lit in it. A mark left in it stays for good, for whoever put it there moves only his
   own: until r1.103 the pankti Follow me was at stood in the round to come too, and all before it, the round being read as well, was dimmed */
const MARKS = ["mark", "read", "lit", "out", "cur", "lite", "found", "playing", "fm-here", "fm-line", "fm-said", "fm-now", "fm-next", "fm-tap"];
function copy() {
  const el = real().el.cloneNode(true); el.querySelectorAll(":scope > .reached").forEach(x => x.remove());
  el.querySelectorAll("." + MARKS.join(",.")).forEach(x => x.classList.remove(...MARKS));
  const head = el.querySelector(":scope > .book-head,:scope > .ang-sep"), d = document.createElement("div"); d.innerHTML = S.sepHTML(sec.item); d.firstChild.removeAttribute("id"); if (head) head.replaceWith(d.firstChild); else el.prepend(d.firstChild);
  return el;
}
/* the round after the real one, ready before it is reached */
function below() {
  if (!sec || laps.length > at + 1 || !left()) return laps[at + 1];
  const last = laps[laps.length - 1], l = { el: copy(), pos: last.pos + 1, no: last.no + 1, read: false }; last.el.after(l.el); laps.push(l); number(); watch(l.el); return l;
}
function above() {
  if (at > 0) return laps[at - 1]; const G = mine(), c = real(); if (!G || c.no < 2 || S.stream.sections[0] !== sec) return null;
  const l = { el: copy(), pos: c.pos - 1, no: c.no - 1, read: true };
  S.keepAnchor(() => { const h = c.el.querySelector(":scope > .book-head"); if (h) { l.el.querySelector(":scope > .ang-sep").replaceWith(h); const d = document.createElement("div"); d.innerHTML = S.sepHTML(sec.item); d.firstChild.removeAttribute("id"); c.el.prepend(d.firstChild); } c.el.before(l.el); laps.unshift(l); at++; sec.first = false; number(); }, S.lineAtY(innerHeight * 0.35)); watch(l.el); return l;
}
/* one round is kept above; more go once the page is still, and the page does not move */
function tidy() {
  if (!sec || at < 2) return; const go = laps.splice(0, at - 1), h = go[0].el.querySelector(":scope > .book-head"); at = 1;
  S.keepAnchor(() => { go.forEach(l => l.el.remove()); if (h && S.stream.sections[0] === sec) { const s = laps[0].el.querySelector(":scope > .ang-sep"); if (s) s.replaceWith(h); } number(); }, S.lineAtY(innerHeight * 0.35));
}
export function rest() { if (!sec) return; look(); below(); tidy(); }

/* crossing over */
function take(i) {
  if (!sec || i === at || !laps[i]) return; const was = real().el; for (let j = at; j < i; j++) if (!laps[j].read) { laps[j].read = true; bus.emit("round:over", id); }
  at = i; bus.emit("round:in", id, real().read); const el = real().el;
  was.querySelectorAll(".mark,.read,.lit,.cur").forEach(x => x.classList.remove("mark", "read", "lit", "cur"));
  sec.el = el; sec.lineEls = null; sec.first = !!el.querySelector(":scope > .book-head"); sec.dressed = el.firstChild;
  number(); bus.emit("stream:mounted", key()); bus.emit("round:cross", real().no);
}
/* the round under the reading line, by hand; the voice and Follow me say it themselves */
export function look() {
  if (!sec || steered || laps.length < 2 || !player.paused || document.body.classList.contains("fm-on")) return;
  const y = innerHeight / 3; let i = laps.findIndex(l => l.el.getBoundingClientRect().bottom > y); if (i < 0) i = laps.length - 1; take(i);
}
function watch(el) {
  if (!eye && window.IntersectionObserver) eye = new IntersectionObserver(look, { rootMargin: "-33% 0px -66% 0px" });
  if (eye) { laps.forEach(l => eye.observe(l.el)); }
}
/* a word pressed in a copy: that round is the real one from here */
export function touch(el) { const i = sec ? laps.findIndex(l => l.el.contains(el)) : -1; if (i >= 0) { if (i !== at) said = -1; take(i); } }
/* which round the saved place is in: the engine knows one Bani only */
let headPos = 0; bus.on("head", (c, h, o) => { if (!sec || c !== "bani:" + id) return; if (h && !(o && o.remote) && document.body.classList.contains("fm-on")) lit(key(), h.idx); headPos = pos(); });      // Follow me sets the place before it lights it: over the end that is the next round's already
export const place = () => { const l = sec && laps.find(x => x.pos === headPos), h = getHead("bani:" + id); return l && l !== real() && h ? { pos: headPos, idx: h.idx, el: l.el.querySelectorAll("p.line")[h.idx] } : null; };
/* the round before or after, from its beginning */
export function near(dir) { const l = sec && (dir > 0 ? below() : above()); return l ? { pos: l.pos, no: l.no } : null; }
let t0 = null, jumped = true, ending = false;
bus.on("tracker:reset", () => { jumped = true; });
bus.on("audio:time", t => {
  if (!sec || player.key !== key() || player.paused && !player.wantPlay) { if (sec && ending && player.key === after(key())) bus.emit("past", id, pos()); ending = false; t0 = null; return; }        // paused, the audio is only put where the reader is
  if (!jumped && t0 > player.duration * 0.9 && t < player.duration * 0.1 && below()) { take(at + 1); tidy(); bus.emit("round:ear"); }
  t0 = t; jumped = false; ending = t > player.duration * 0.9;
});
/* the pankti Follow me is about to light (follow-stream.js): over the end it is the next round's first */
let said = -1; bus.on("fm:at", p => { if (!p) said = -1; });
export function lit(k, i) {
  if (!sec || k !== key()) { said = -1; return; } const was = said, end = len() - 12; said = i;
  if (was > end && i < 12 && below()) { take(at + 1); tidy(); } else if (was >= 0 && was < 12 && i > end && end > 12 && above()) take(at - 1);
}
/* the light runs ahead of the voice, so around a round's end the pankti heard last is the round before's still: the one of its copies nearest to the
   light. Its round's place in the order, and the pankti itself */
const holds = i => { const d = i - said, n = len() / 2, l = said < 0 ? null : d > n ? laps[at - 1] : d < -n ? laps[at + 1] : null; return l || real(); };
export const posOf = p => sec && p.key === key() ? holds(p.idx).pos : pos();
export const heardEl = p => { const l = sec && p.key === key() ? holds(p.idx) : null; return l && l !== real() ? l.el.querySelectorAll("p.line")[p.idx] : S.lineEl(p.key, p.idx); };
/* Next at a round's end, Previous at its beginning: where to, or null when it is inside the round */
export function step(dir) {
  const h = getHead(), ss = sec && sec.item.sectionStarts; if (!sec || activeCtx() !== "bani:" + id || !h || h.item !== id) return null;
  if (dir > 0) { if (ss.some(i => i > h.idx)) return null; if (below()) return { pos: laps[at + 1].pos, idx: 0 }; bus.emit("went", id, h.idx, len() - 1, len(), pos()); return null; }       // the day's last: this is its end
  return h.idx > 0 || !above() ? null : { pos: laps[at - 1].pos, idx: ss[ss.length - 1] };
}
/* sent to a round: that one is it, whatever passes on the way there, until a hand moves the page */
let steered = false; export const sent = () => steered; export const free = () => { steered = false; }; bus.on("landed", () => { steered = true; });
export const to = p => { steered = true; said = -1; take(laps.findIndex(l => l.pos === p)); };
/* the count was changed by hand: the page's numbers go along (count.js) */
export function shift(by) { if (sec) { laps.forEach(l => { l.no += by; }); number(); } }
export function unread() { if (sec) real().read = false; }
/* it has been read: which one */
export function counted(p) { const l = sec && laps.find(x => x.pos === p) || sec && real(); if (l) l.read = true; }

/* opening it */
/* gone to from anywhere: one round on the page, the one to read now */
bus.on("ctx:entered", ctx => {
  const G = away || !ctx.startsWith("bani:") ? null : from(ctx.slice(5)); if (!G) return; const s = S.sectionOf("b:" + G.bani); if (!s || G.reached && !G.tail) { if (G.reached) quit(); return; }
  if (s !== sec) sync(); if (!sec) return; alone(); const h = getHead(ctx);
  while (S.stream.sections[S.stream.sections.length - 1] !== sec) S.stream.sections.pop().el.remove();
  const c = real(); c.read = G.tail; c.no = due(G, c, h); c.read = c.no === G.done; bus.emit("round:in", id, c.read); number(); soon();
});
function alone() {
  const c = real(), h = laps[0].el.querySelector(":scope > .book-head"); laps.forEach(l => { if (l !== c) l.el.remove(); }); laps = [c]; at = 0; headPos = c.pos;
  c.el.querySelectorAll(":scope > .reached").forEach(x => x.remove()); const s = c.el.querySelector(":scope > .ang-sep"); if (h && s && S.stream.sections[0] === sec) { s.replaceWith(h); sec.first = true; } sec.lineEls = null;
}
let soonT = 0; const soon = () => { clearTimeout(soonT); soonT = setTimeout(rest, 900); };
bus.on("stream:changed", () => { const was = sec; sync(); if (sec && sec !== was) { headPos = 0; soon(); } });
/* gone on into another Bani: if that is a goal, the rounds are its own from here */
bus.on("ctx", c => { if (c !== "bani:" + id && S.stream.sections.length) setTimeout(() => { if (activeCtx() === c) { const G = ask(); if (G && G.bani !== id || G && !sec) { sync(); if (sec) soon(); } } }, 0); });
bus.on("goal", () => { sync(); if (sec) soon(); }); bus.on("audio:pause", soon);
/* the layout or the text size changed: the copies are made again from the real one */
export function again_() { if (!sec) return; laps.forEach(l => { if (l === real()) return; const n = copy(), h = l.el.querySelector(":scope > .book-head"); l.el.className = n.className; if (h) n.firstChild.replaceWith(h); l.el.replaceChildren(...n.childNodes); }); number(); }
