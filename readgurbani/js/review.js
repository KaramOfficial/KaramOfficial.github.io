/* Review in sets (SPEC 14.10 to 14.16, DESIGN 5k; Karam, 30 December: "list becomes long and scary for review", "Maybe 20 or 30 or 50 at once", "maybe done ones go to a learned / done / reviewed section"), and the rows of
   every folder. The page is the reader's own: it is given a folder of twenty instead of all of them (folders.js asks `now`), so Play, loop, Follow me and the place work as in any folder. A set is held as it was begun: what is
   learned or removed leaves it, and nothing moves up from the next. What is learned, hard or asked for again stands on the saved pankti itself (the reader's noteFavs, §12.13), and so goes to the account with it. */
import { bus, ls, esc } from "gr/util.js";
import { favById, removeFav, folderOrder, folderLoops, entryWords, markWord, noteFavs, isReview, REVIEW, settings, activeCtx, getHead, setHead } from "gr/store.js";
import { peekItem, getItem, forgetItem, itemPlace } from "gr/data.js";
import { sectionOf, replaceItem, scrollToY } from "gr/stream.js";
import { player } from "gr/audio.js";
import * as E from "gr/engine.js";
import { folder, ico, showFloat, setBars } from "rg/ui.js";
import { openSurface, closeSurface } from "rg/nav.js";
import * as Sw from "rg/swipe.js";

folder.sw = Sw; const KEY = "f:" + REVIEW, CTX = "fav:" + REVIEW, SET = 20, TOP = 50, body = document.body, h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const SORTS = [["new", "By day"], ["ang", "By source"], ["hard", "Hard"]], FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="s" d="M6 21V4.500h12.500l-3 4.250 3 4.250H6"/></svg>';
const css = document.createElement("style"); css.textContent = `
.fav-card>.sw-acts{padding:0;gap:0}.fav-card>.sw-acts button,.fav-card>.sw-acts button:last-child{background:none;border-radius:99px;gap:5px;color:var(--ink-2)}
.fav-card>.sw-acts svg{width:48px;height:48px;padding:13px;border-radius:50%;flex:none;background:var(--tile);color:var(--act);box-shadow:0 1px 5px rgba(16,22,56,.12)}
.fav-card>.sw-acts button:last-child svg{background:var(--act);color:var(--on-act)}
.fav-card>.sw-acts [aria-pressed=true] svg{background:var(--gold);color:#12306b}.sepia .fav-card>.sw-acts [aria-pressed=true] svg{color:var(--on-act)}.night .fav-card>.sw-acts [aria-pressed=true] svg{background:var(--wash);color:var(--mark)}
.night .fav-card>.sw-acts button:last-child svg{background:var(--wash);color:var(--mark)}.sw-acts [aria-pressed=true] path{fill:currentColor}
.fav-card>.sw-acts.full{align-items:center;padding-left:14px}.fav-card>.sw-acts.full button:last-child{flex-direction:row;height:52px;gap:0;background:var(--act);color:var(--on-act);font-size:16px}.fav-card>.sw-acts.full button:last-child svg{background:none;box-shadow:none;color:inherit}
.night .fav-card>.sw-acts:not(.full) button:last-child{background:none;color:inherit}.night .fav-card>.sw-acts.full button:last-child{background:var(--wash);color:var(--mark)}
.rv-card .fav-place{display:flex;align-items:center;gap:7px}.rv-card .flag{width:20px;height:20px;padding:3px;border-radius:6px;background:var(--gold);color:#12306b;flex:none}.rv-card .flag path{fill:currentColor}.sepia .rv-card .flag{color:var(--on-act)}.night .rv-card .flag{background:var(--wash);color:var(--mark)}
.rv-menu{position:absolute;z-index:6;right:0;top:44px;min-width:200px;padding:6px 0;border-radius:18px;background:var(--tile);box-shadow:var(--float);animation:fade .14s}.rv-menu.up{top:auto;bottom:44px}
.fav-tools .rv-menu button{display:flex;align-items:center;justify-content:flex-start;gap:16px;width:100%;height:52px;padding:0 20px;font:600 16px/1.3 var(--ui);color:var(--ink);text-align:left}.fav-tools .rv-menu button+button{border-top:1px solid var(--rule)}.rv-menu svg{width:22px;height:22px}
#tick{display:none}.ticking #top{transform:none!important;visibility:visible!important}.ticking #top>:not(#tick){display:none}.ticking #tick{display:flex;flex-wrap:wrap;align-items:center;flex:1;min-width:0}.ticking #island{visibility:hidden}
#tick b{flex:1;min-width:0;font-size:19px;font-weight:700;color:var(--act);padding-left:6px;white-space:nowrap}#tick .tk-all{height:40px;padding:0 18px;margin-right:8px;border-radius:99px;background:var(--wash);color:var(--act);font-weight:600;font-size:15.5px}
.tk-do{flex:0 0 100%;display:flex}.tk-do button{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 0 6px;border-radius:14px;font:600 13px/1.3 var(--ui);color:var(--act)}.tk-do svg{width:24px;height:24px}.tk-do [aria-pressed=true] path{fill:currentColor}.tk-do button[hidden]{display:none}
#tick button:active{background:var(--wash)}#tick .tk-all:active{opacity:.6}
.ticking .rv-card{padding-left:44px}.ticking .rv-card.on{background:var(--wash);box-shadow:-20px 0 var(--wash),20px 0 var(--wash)}.ticking .rv-card .fav-tools{visibility:hidden}
.tk{display:none}.ticking .tk{display:flex;align-items:center;justify-content:center;position:absolute;left:0;top:19px;width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--ink-3);color:#0000}.tk svg{width:18px;height:18px}.ticking .on>.tk{box-shadow:none;background:var(--act);color:var(--on-act)}.night.ticking .on>.tk,.night .ticking .on>.tk{background:var(--mark);color:var(--ground)}
.rv-end{padding:30px 0 8px}.rv-end h3{font-size:22px;font-weight:700;line-height:1.3;color:var(--act)}.rv-end p{margin-top:2px;font-size:15px;line-height:22px;color:var(--ink-2)}.rv-end .cta{margin:16px 0 0}.rv-end .row{margin-top:14px;border:0;font-weight:600;font-size:17px}.rv-end .row>svg{width:22px;height:22px;color:var(--act)}.rv-end .row small{margin-left:auto;font-size:15.5px;font-weight:450;color:var(--ink-2)}.rv-end .row>svg:last-child{width:20px;height:20px;color:var(--ink-3)}`;
document.head.appendChild(css);

/* ---------- the set ---------- */
/* st: { sort, ids: the set as it was begun, t: when, learned: that list is shown instead, was: the place to come back to from it } */
let st = { sort: ["new", "ang"].includes(settings.reviewSort) ? settings.reviewSort : "new", ids: [], t: 0, ...(ls.get("rg-review", null) || {}), learned: null };
const keep = () => ls.set("rg-review", { sort: st.sort, ids: st.ids, t: st.t, seen: st.seen, nums: st.nums }), all = () => (favById(REVIEW) || { items: [] }).items, marks = e => entryWords(e).length + (e.n || 0);
export const left = f => ((f || favById(REVIEW) || {}).items || []).filter(e => !e.done);
/* hard: those he called so, the last first; then those marked and asked for most, two at least, up to fifty in all */
const hardest = L => { const own = L.filter(e => e.hard).sort((a, b) => b.hard - a.hard), rest = L.filter(e => !e.hard && marks(e) > 1).sort((a, b) => marks(b) - marks(a) || (b.ts || 0) - (a.ts || 0)); return [...own, ...rest.slice(0, Math.max(0, TOP - own.length))]; };
const inOrder = (L, sort = st.sort) => sort === "hard" ? hardest(L) : folderOrder({ id: REVIEW, items: L }, sort), learned = () => all().filter(e => e.done).sort((a, b) => b.done - a.done);
/* what follows the set, in the order chosen; from the beginning again after the last */
function after() { const f = st.learned ? learned() : inOrder(left()), whole = st.learned || st.sort === "hard" ? f : inOrder(all()), ids = (st.learned || st).ids, at = Math.max(-1, ...ids.map(i => whole.findIndex(e => e.id === i))), next = whole.slice(at + 1).filter(e => f.includes(e) && !ids.includes(e.id)); return next.slice(0, SET); }
const begin = L => { (st.learned || st).ids = L.slice(0, SET).map(e => e.id); if (!st.learned) { st.t = Date.now(); keep(); } };
/* the panktis of the page now, and how they are laid out. What was saved since the set was begun comes in on top of it (by day), so that nothing saved is missing and the place is kept; so many that it would be more than twice as long begin
   it anew. A set worked through goes on into the next */
const SIZE = 2 * SET, lines = e => e ? e.parts.reduce((n, p) => n + Math.abs(p.to - p.from) + 1, 0) : 1;
export function now() {
  const L = st.learned ? learned() : inOrder(left()), get = () => (st.learned || st).ids.map(i => L.find(e => e.id === i)).filter(Boolean); let anew = false;
  if (!st.learned && st.sort === "new" && st.ids.length) { const add = L.filter(e => e.ts > st.t && !st.ids.includes(e.id)); if (add.length) { if (add.length + get().length > SIZE) { begin(L); anew = true; } else { st.ids = [...add.map(e => e.id), ...st.ids]; st.t = Date.now(); keep(); } } }
  let S = get(); if (!S.length && L.length) { const n = after(); begin(n.length ? n : L); anew = true; S = get(); } if (!st.learned) place(S, anew); return { items: S, sort: st.learned || st.sort === "hard" ? "own" : st.sort, of: L.length };
}
/* the place in it goes with its pankti; the page itself sees to that while it shows (the reader's rebuildFolders). seen: the set as it was laid out last */
function place(S, anew) {
  const hd = getHead(CTX), was = st.seen || [], ids = S.map(e => e.id); if (was.join() === ids.join()) return; st.seen = ids; keep(); if (!hd || !S.length || !anew && (!was.length || sectionOf(KEY))) return;
  const by = new Map(all().map(e => [e.id, e])), up = (I, k) => I.slice(0, k).reduce((n, i) => n + lines(by.get(i)), 0); let n = hd.idx, k = 0; if (anew) n = 0; else { while (k < was.length && n >= lines(by.get(was[k]))) n -= lines(by.get(was[k++])); let to = ids.indexOf(was[k]); while (to < 0 && ++k < was.length) { to = ids.indexOf(was[k]); n = 0; } n = to < 0 ? 0 : up(ids, to) + n; }
  if (n !== hd.idx) setHead(CTX, { ...hd, idx: n, start: 0, t: 0, ...(n && !anew ? null : { pv: S[0].pv || "" }) }, { rebuilt: true });
}
/* for History every pankti laid out has a number of its own, over all the sets, orders and Learned, so that a sitting of several sets counts them all, each once (the reader's lineInfo, R 14.3). They begin again
   once nothing was laid out for six hours: that sitting is over */
export function numbers(L) {
  let N = st.nums; const t = Date.now(); if (!N || t - N.t > 216e5 || N.ids.length > 2000) N = st.nums = { ids: [], t }; N.t = t; const of = new Map(N.ids.map((x, i) => [x, i])), per = {}; const at = L.map(l => { const k = per[l.eid] = (per[l.eid] || 0) + 1, id = k > 1 ? l.eid + "+" + k : l.eid; if (!of.has(id)) { of.set(id, N.ids.length); N.ids.push(id); } return of.get(id); }); keep(); return { at, n: N.ids.length };
}
/* another set on the page: from its top */
async function laid() { forgetItem(KEY); const it = await getItem(KEY); if (sectionOf(KEY)) replaceItem(KEY, it, null); if (player.key === KEY) player.segs = it.segs; }
let mine = false;
async function show(eid, y) {
  if (!player.paused && player.key === KEY) player.pause(); mine = true;
  try { await laid(); const it = peekItem(KEY), idx = Math.max(0, eid && it ? it.lines.findIndex(l => l.eid === eid) : 0); await E.enterCtx(CTX, { target: { key: KEY, idx } }); if (y) { E.cancelLanding(); scrollToY(y); } } finally { mine = false; } setBars(true);
}
/* a set opened at its first pankti shows its head: how many of how many, and the order */
bus.on("landed", (k, i) => { if (k === KEY && !i && player.paused) { E.cancelLanding(); scrollToY(0); } });
const next = () => { const n = after(); begin(n.length ? n : st.learned ? learned() : inOrder(left())); return show(); };
const order = s => { if (s === st.sort) return; st.sort = s; begin(inOrder(left())); return show(); };
/* the small search looks through all that is left, not this set alone (SPEC 14.18): the set's own first */
export const rest = () => { const S = now().items; return st.learned ? S : [...S, ...inOrder(left(), st.sort === "hard" ? "new" : st.sort).filter(e => !S.includes(e))]; };
/* the set that has this one, before it is opened there (Home, Yours, a notice's list) */
export async function turn(eid) {
  const L = left(), was = st.learned, own = L.some(e => e.id === eid); if (was) close(false); if (!own) { if (was) await laid(); return; } let I = inOrder(L), i = I.findIndex(e => e.id === eid); if (i < 0) { st.sort = "new"; I = inOrder(L); i = I.findIndex(e => e.id === eid); st.ids = []; }
  if (st.ids.includes(eid)) { if (was) await laid(); return; } if (!player.paused && player.key === KEY) player.pause(); begin(I.slice(i - i % SET)); await laid();
}

/* ---------- Learned ---------- */
function openLearned() { const hd = getHead(CTX), it = peekItem(KEY), l = hd && it && it.lines[hd.idx]; st.learned = { ids: [], eid: l && l.eid, y: scrollY }; begin(learned()); openSurface("learned", () => close()); show(); }
function close(go = true) { const w = st.learned; if (!w) return; st.learned = null; closeSurface("learned"); if (go) return show(w.eid, w.y); forgetItem(KEY); const hd = getHead(CTX), i = now().items.findIndex(e => e.id === w.eid); if (hd) setHead(CTX, { ...hd, idx: Math.max(0, i), start: 0, t: 0 }, { rebuilt: true }); }
bus.on("ctx:entered", () => { if (st.learned && !mine) { const back = activeCtx() === CTX; close(false); if (back) show(); } });

/* ---------- its rows ---------- */
let bin = null;
/* learned, or back to Review: the row goes as one that is removed; several in a row are one line and one Undo */
function away(c, on) {
  const eid = c.dataset.e, near = (x, to) => { do x = x[to]; while (x && x.matches(".gone")); return x; }, hd = near(c, "previousElementSibling"), nx = near(c, "nextElementSibling"), t = Date.now();
  Sw.leave(c, () => { if (!noteFavs(REVIEW, [[eid, { done: on ? t : 0 }]])) return; if (!bin || bin.on !== on || !bin.n.el.isConnected) bin = { on, ids: [] }; const b = bin; b.ids.push([eid, t]); const k = b.ids.length;
    b.n = showFloat((k > 1 ? k + " " : "") + (on ? k > 1 ? "learned" : "Learned" : k > 1 ? "back in Review" : "Back in Review"), [["Undo", () => { b.ids.forEach(x => folder.back.add(x[0])); setTimeout(() => folder.back.clear(), 900); noteFavs(REVIEW, b.ids.map(([i, d]) => [i, { done: on ? 0 : d }])); }]], 6000, "learned");
  }, hd && hd.matches(".rv-group") && !(nx && nx.matches(".fav-card")) ? [hd] : []);
}
function act(html, label, f, on) { const b = h("button", "", html + `<span>${label}</span>`); b.type = "button"; if (on != null) b.setAttribute("aria-pressed", String(on)); b.addEventListener("click", e => { e.stopPropagation(); f(b); }); return b; }
folder.dress = (el, it) => {
  const rv = isReview(it.id), E_ = rv ? new Map(all().map(e => [e.id, e])) : null;
  el.querySelectorAll(".fav-card").forEach(c => {
    const t = c.querySelector(".fav-tools"), a = h("div", "sw-acts"), B = [["dl", "download", "Download"], ["del", "trash", "Remove"]].map(([k, i, w]) => { const b = t.querySelector(".fav-" + k); b.removeAttribute("aria-label"); b.innerHTML = ico(i) + `<span>${w}</span>`; return b; });
    if (rv) {
      const e = E_.get(c.dataset.e), g = t.querySelector(".fav-grip"), p = c.querySelector(".fav-place"); if (g) g.remove(); if (e) p.textContent = itemPlace(e.parts[0].key); if (e && e.hard) p.insertAdjacentHTML("afterbegin", FLAG.replace("<svg", '<svg class="flag"'));
      if (!st.learned) a.appendChild(act(FLAG, "Hard", () => noteFavs(REVIEW, [[c.dataset.e, { hard: e && e.hard ? 0 : Date.now() }]]), !!(e && e.hard)));
      a.appendChild(st.learned ? act(ico("undo"), "Review", () => away(c, false)) : act(ico("check"), "Learned", () => away(c, true)));
      const m = h("div", "rv-menu"); m.hidden = true; m.setAttribute("role", "menu"); B.forEach(b => { b.setAttribute("role", "menuitem"); m.appendChild(b); }); t.appendChild(m); c.dataset.menu = "1";
    } else B.forEach(b => a.appendChild(b));
    t.insertAdjacentHTML("beforeend", `<button class="sw-dots" aria-label="Download or remove"${rv ? ' aria-haspopup="menu"' : ""} aria-expanded="false">${ico("dots")}</button>`); c.querySelector(".fav-meta").after(a);
    c.classList.add("sw"); if (folder.back.has(c.dataset.e)) c.classList.add("back");
  });
  if (rv) { head(el, it); if (ticks) { const I = new Set(it.lines.map(l => l.eid)); ticks.forEach(i => I.has(i) || ticks.delete(i)); ticks.size ? paint() : untick(); } return; }
  const hd = el.querySelector(".book-head"); let a = hd && hd.querySelector(".fav-acts"); if (!hd) return; if (!a) { a = h("div", "fav-acts"); hd.querySelector(".rule").before(a); }      // the folder itself: its name, and away with it (DESIGN 5m)
  [["edit", "Rename", "nameIt"], ["trash", "Delete", "deleteIt"]].forEach(([i, w, f]) => { const b = h("button", "", ico(i) + w); b.onclick = () => import("rg/goalsheet.js").then(m => m[f](it.id)); a.appendChild(b); });
};
const many = n => n + (n === 1 ? " pankti" : " panktis");
/* its head: how many of how many, the order; and what stands under the last of them */
function head(el, it) {
  const n = it.lines.length, N = now().of, L = learned().length, q = s => el.querySelector(s), en = q(".en-title"), no = q(".fav-empty"), sort = q(".rv-sort"), dl = q(".fav-dl-all"), jump = q(".rv-jump"), old = q(".rv-end"); if (jump) jump.remove(); if (old) old.remove();
  if (st.learned) q(".pa-title").textContent = "Learned"; if (dl) dl.setAttribute("aria-label", n < N ? `Download these ${n}` : "Download all");
  if (en) en.textContent = st.learned ? many(N) + ", the last learned first" : !N ? "" : st.sort === "hard" ? (N > 1 ? `The ${N} hardest` : "The hardest") + (N > SET ? `, ${SET} at a time` : "") : n < N ? `${n} of ${N}` : many(N);
  if (sort && st.learned) sort.remove(); else if (sort) { sort.innerHTML = SORTS.map(([v, l]) => `<button role="radio" data-rv="${v}" aria-checked="${v === st.sort}">${l}</button>`).join(""); sort.onclick = e => { const b = e.target.closest("[data-rv]"); if (b) { e.stopPropagation(); order(b.dataset.rv); } }; }
  else if (no && !st.learned && all().length) { const s = h("div", "rv-sort"); s.setAttribute("role", "radiogroup"); s.setAttribute("aria-label", "Order"); s.innerHTML = SORTS.map(([v, l]) => `<button role="radio" data-rv="${v}" aria-checked="${v === st.sort}">${l}</button>`).join(""); s.onclick = e => { const b = e.target.closest("[data-rv]"); if (b) { e.stopPropagation(); order(b.dataset.rv); } }; no.before(s); }
  if (no) no.textContent = st.learned ? "Nothing here yet." : st.sort === "hard" && left().length ? "Pull a pankti to the left and press Hard, and it stands here. So do those with several marked words." : L ? "All of it is learned. Tap a word while reading and its pankti lands here." : "Tap a word while reading and its pankti lands here.";
  const end = h("div", "rv-end"), more = after().length, last = !more && N > n; end.addEventListener("click", e => e.stopPropagation());
  if (n && (more || last)) { end.append(h("h3", "", n === SET ? "That’s all " + SET : n === 1 ? "That’s the one" : `That’s these ${n}`)); if (folderLoops(REVIEW)) end.append(h("p", "", "Play goes round these until you go on")); const b = h("button", "cta", last ? "From the beginning" : "Next " + more); b.addEventListener("click", next); end.append(b); }
  if (st.learned || L) { const b = h("button", "row", st.learned ? ico("undo") + "Back to Review" : ico("check") + `Learned<small>${L}</small>` + ico("chev-r")); b.addEventListener("click", () => st.learned ? close() : openLearned()); end.append(b); }
  if (end.childNodes.length) el.appendChild(end);
}
/* the three dots: Download and Remove */
let menu = null, y0 = 0; const shut = () => { if (!menu) return; menu.hidden = true; body.classList.remove("row-open"); menu.parentElement.querySelector(".sw-dots").setAttribute("aria-expanded", "false"); menu = null; };
document.addEventListener("pointerdown", e => { if (menu && !(e.target.closest && e.target.closest(".rv-menu,.sw-dots"))) { shut(); ate = performance.now(); } }, true); let ate = -1e9;
addEventListener("click", e => {
  if (performance.now() - ate < 600) { ate = -1e9; e.stopPropagation(); e.preventDefault(); return; } const b = e.target.closest && e.target.closest(".sw[data-menu] .sw-dots"); if (!b) { if (menu) setTimeout(shut); return; } e.stopPropagation();
  const m = b.parentElement.querySelector(".rv-menu"), was = menu; shut(); if (was === m) return; menu = m; m.hidden = false; body.classList.add("row-open"); b.setAttribute("aria-expanded", "true"); y0 = scrollY; m.classList.toggle("up", b.getBoundingClientRect().bottom + 200 > innerHeight); if (!e.detail) m.firstElementChild.focus({ preventScroll: true });
}, true);
addEventListener("scroll", () => { if (menu && Math.abs(scrollY - y0) > 20) shut(); }, { passive: true }); addEventListener("keydown", e => { if (menu && e.key === "Escape") { const d = menu.parentElement.querySelector(".sw-dots"); shut(); d.focus({ preventScroll: true }); e.stopPropagation(); } }, true);

/* ---------- several at once ---------- */
/* a pankti held for half a second is ticked, and a press ticks more; the title bar has what can be done with them (Karam, 30 December: hold to choose several, "like Gmail"). With Follow me on a hold is the voice's, as everywhere (pin.js) */
let ticks = null, bar = null, wait = 0, from = null, eaten = -Infinity, ran = -Infinity, finger = false; const HOLD = 480, SLIP = 9, cardsOn = () => [...document.querySelectorAll("#stream .rv-card:not(.gone)")], still = () => { clearTimeout(wait); wait = 0; };
/* the rows grow narrower, so taller, and back: the one under the finger, or the first in sight, stays where it is */
function steady(c, f) { c = c || cardsOn().find(x => x.getBoundingClientRect().bottom > 120); const t = c && c.getBoundingClientRect().top; f(); if (c && c.isConnected) { const d = c.getBoundingClientRect().top - t; if (Math.abs(d) > 1) scrollToY(scrollY + d); } }
function tick(c) {
  if (!ticks) { if (!c) return; ticks = new Set(); shut(); Sw.shut(); if (!bar) build(); steady(c, () => body.classList.add("ticking")); openSurface("ticks", untick); setBars(true); }
  if (c) { const id = c.dataset.e; ticks.has(id) ? ticks.delete(id) : ticks.add(id); } if (!ticks.size) return untick(); paint();
}
export function untick() { if (!ticks) return; ticks = null; closeSurface("ticks"); steady(null, () => body.classList.remove("ticking")); cardsOn().forEach(c => { c.classList.remove("on"); c.removeAttribute("role"); c.removeAttribute("aria-checked"); c.removeAttribute("tabindex"); }); }
const chosen = () => all().filter(e => ticks && ticks.has(e.id));
function paint() {
  const C = cardsOn(), n = ticks.size, whole = C.every(c => ticks.has(c.dataset.e)); C.forEach(c => { const on = ticks.has(c.dataset.e); c.classList.toggle("on", on); c.setAttribute("role", "checkbox"); c.setAttribute("aria-checked", String(on)); c.tabIndex = 0; if (!c.querySelector(":scope>.tk")) c.insertAdjacentHTML("afterbegin", `<i class="tk">${ico("check")}</i>`); });
  bar.querySelector("b").textContent = n + " chosen"; const w = bar.querySelector(".tk-all"); w.textContent = whole ? "None" : "All " + C.length; const h_ = bar.querySelector("[data-t=hard]"), L = bar.querySelector("[data-t=learned]"); h_.hidden = !!st.learned; h_.setAttribute("aria-pressed", String(chosen().every(e => e.hard))); L.innerHTML = st.learned ? ico("undo") + "Review" : ico("check") + "Learned";
}
function build() {
  bar = h("div", "", `<button class="ic tk-x" aria-label="Done choosing">${ico("close")}</button><b role="status"></b><button class="tk-all"></button><div class="tk-do" role="toolbar" aria-label="With the chosen ones"><button data-t="learned"></button><button data-t="hard">${FLAG}Hard</button><button data-t="dl">${ico("download")}Download</button><button data-t="del">${ico("trash")}Remove</button></div>`); bar.id = "tick"; document.getElementById("top").appendChild(bar);
  bar.addEventListener("click", e => { e.stopPropagation(); const b = e.target.closest("button"); if (!b || !ticks) return; if (b.matches(".tk-x")) return untick(); if (b.matches(".tk-all")) { const C = cardsOn(); if (C.every(c => ticks.has(c.dataset.e))) return untick(); C.forEach(c => ticks.add(c.dataset.e)); return paint(); } all_[b.dataset.t](); });
}
const all_ = {
  learned() { const on = !st.learned, t = Date.now(), I = chosen(), was = I.map(e => [e.id, { done: e.done || 0 }]), n = I.length; untick(); if (!noteFavs(REVIEW, was.map(([i], k) => [i, { done: on ? t - k : 0 }]))) return; showFloat(on ? n > 1 ? n + " learned" : "Learned" : n > 1 ? n + " back in Review" : "Back in Review", [["Undo", () => noteFavs(REVIEW, was)]], 6000, "learned"); },
  hard() { const I = chosen(), off = I.every(e => e.hard), t = Date.now(), was = I.map(e => [e.id, { hard: e.hard || 0 }]), n = I.length; untick(); if (noteFavs(REVIEW, I.map((e, k) => [e.id, { hard: off ? 0 : e.hard || t - k }]))) showFloat(off ? n > 1 ? n + " not hard any more" : "Not hard any more" : n > 1 ? n + " called hard" : "Called hard", [["Undo", () => noteFavs(REVIEW, was)]], 6000, "learned"); },
  del() { const I = chosen().map(e => e.id); untick(); I.forEach(i => { const u = removeFav(REVIEW, i); if (u) folder.out(REVIEW, u); }); },
  dl() { const I = chosen().map(e => e.id); untick(); const u = { progress: m => showFloat(m, [], 0, "download"), done: m => showFloat(m, [], 3500, "download"), fail: m => showFloat(m, [], 4500, "download") }; import("gr/download.js").then(m => m.downloadFav(REVIEW, I, u)).catch(() => u.fail("The download couldn't start. Check your connection.")); }
};
addEventListener("scroll", () => { ran = performance.now(); }, { passive: true });
addEventListener("pointerdown", e => {
  still(); eaten = -Infinity; finger = e.pointerType !== "mouse"; const c = e.target.closest && e.target.closest("#stream .rv-card"); if (!c || ticks || !e.isPrimary || e.button > 0 || body.matches(".fm-on,.finding,.sheet-open") || e.target.closest("button,.sw-acts") || c.matches(".open,.gone") || performance.now() - ran < 90) return;
  from = { x: e.clientX, y: e.clientY }; wait = setTimeout(() => { wait = 0; eaten = Infinity; try { navigator.vibrate && navigator.vibrate(10); } catch {} if (c.isConnected) { Sw.drop(); tick(c); } }, HOLD);
}, { capture: true, passive: true });
addEventListener("pointermove", e => { if (wait && e.isPrimary && Math.hypot(e.clientX - from.x, e.clientY - from.y) > SLIP) still(); }, { capture: true, passive: true });
addEventListener("pointerup", () => { still(); if (eaten === Infinity) eaten = performance.now() + 400; }, { capture: true, passive: true });
addEventListener("pointercancel", () => { still(); eaten = -Infinity; }, { capture: true, passive: true });
addEventListener("contextmenu", e => { if (finger && (wait || eaten > -Infinity) && e.target.closest && e.target.closest("#stream .rv-card")) e.preventDefault(); }, { capture: true });
/* while choosing, a press on the page ticks or unticks and does nothing else */
addEventListener("click", e => {
  if (performance.now() < eaten) { eaten = -Infinity; e.stopPropagation(); e.preventDefault(); return; } if (!ticks || !e.target.closest || !e.target.closest("#stream")) return; const c = e.target.closest(".rv-card"); e.stopPropagation(); e.preventDefault(); if (c) tick(c);
}, true);
addEventListener("keydown", e => { if (!ticks) return; if (e.key === "Escape") { untick(); e.stopPropagation(); return; } const c = (e.key === " " || e.key === "Enter") && e.target.matches && e.target.matches(".rv-card") && e.target; if (c) { e.preventDefault(); e.stopPropagation(); tick(c); } }, true);
bus.on("fm", f => { if (f && f.on) untick(); }); bus.on("ctx:entered", untick);

/* a word pressed on this page is marked, or its mark goes (Karam: "let me click a highlighted word in review to remove it's highlight also let's me highlight a non highlighted one") */
export function word(idx, wi) {
  const l = (peekItem(KEY) || { lines: [] }).lines[idx], e = l && all().find(x => x.id === l.eid); if (!e || e.parts.length > 1 || e.parts[0].to !== e.parts[0].from) return; const on = !entryWords(e).includes(wi); if (!markWord(REVIEW, e.id, wi, on) || on) return;
  showFloat("Mark taken off", [["Undo", () => markWord(REVIEW, e.id, wi, true)]], 5000, "review");
}
/* asked for again while reading: it counts for Hard, and what was learned comes back */
export const again = e => noteFavs(REVIEW, [[e.id, { n: (e.n || 0) + 1, done: 0 }]]);
/* the last one of the page gone, here or elsewhere: the reader's engine draws no empty list, and its row stayed */
bus.on("favs", async () => { const c = activeCtx(), id = c.startsWith("fav:") && c.slice(4), key = "f:" + id; if (!id || !favById(id) || !sectionOf(key)) return; const it = await getItem(key).catch(() => null); if (it && !it.lines.length && sectionOf(key)) replaceItem(key, it, null); });
