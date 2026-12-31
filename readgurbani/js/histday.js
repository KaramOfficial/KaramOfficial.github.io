/* History by day (DESIGN 5i, SPEC 13): from the reader's sittings, only read here, and the counts of days.js and goal.js */
import { bus, esc, paNum, cleanText } from "gr/util.js";
import { BANIS, baniById } from "gr/config.js";
import { getItem, peekItem, itemPlace } from "gr/data.js";
import { getHead, headKey, favById, isReview, paathById, activeCtx } from "gr/store.js";
import { workById } from "gr/texts.js";
import { sessions, kindOf, rangeCount, removeSession, restoreSession, clearHistory, restoreHistory } from "gr/history.js";
import * as E from "gr/engine.js";
import { ico, showFloat, ctxName, flung } from "rg/ui.js";
import { h, dayField, nitnemList, refold, toDay, read, openBani, timesOf } from "rg/screens.js";
import { dayState, partOfBani, mySet, keepDone } from "rg/today.js";
import { dayOf, dayOn, noonOf, daysState, said } from "rg/days.js";
import { gone } from "rg/paaths.js";
import { goal, goals, countOf, countedOn, goalTimes, goalSince, goalDays, aimed } from "rg/goal.js";
import { noted, run as asOne } from "rg/note.js";

const btn = (cls, html, run, more = {}) => h("button", { class: cls, on: { click: run }, ...more }, html);
const PARTS = [["morning", "Morning"], ["evening", "Evening"], ["night", "Night"]], ORDER = BANIS.map(b => b.id);
export const long = ms => { const m = Math.round(ms / 60e3); return m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + m % 60 + " min" : ""); };
const clock = t => said(t, { hour: "numeric", minute: "2-digit" });
export const dayName = day => { const d = new Date(noonOf(day)), now = dayOf(); return day === now ? "Today" : day === dayOn(now, -1) ? "Yesterday" : said(d, { weekday: "long", month: "short", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };

/* a day */
/* every sitting under its day, once for a whole list of days */
export function byDay(list = sessions()) { const m = new Map(); list.forEach(s => { const d = dayOf(s.start + (s.act || 0) / 2); m.has(d) ? m.get(d).push(s) : m.set(d, [s]); }); return m; }
/* the time of sittings; with their day, 13 minutes for each Japji Sahib counted for its goal instead of what was measured (SPEC 13.12) */
export function timeOf(list, day) {
  const L = list || [], id = "japji", key = "b:" + id, sum = l => l.reduce((a, s) => a + (s.act || 0), 0), all = sum(L), n = day && aimed(day, id) ? countOf(day, id) : 0; if (!n) return all;
  const own = L.filter(s => s.items && s.items[key]), T = sum(own) || 1, G = day === dayOf() && goal(id), read = own.some(s => (s.items[key].r || []).some(r => r[1] > s.items[key].n - 6));
  return all + n * 13 * 60e3 - (read ? own.reduce((a, s) => { const l = k => rangeCount(s.items[k].r || []), m = Math.max(1, l(key)) * Math.max(1, n * s.act / T); return a + s.act * m / Object.keys(s.items).reduce((c, k) => k === key ? c : c + l(k), m); }, 0) * n / (n + (G ? G.part / 100 : 0)) : 0);
}
/* its Nitnem: this reader's Banis, and any other read then in its part of the day */
export function nitnemOf(day, all = sessions()) {
  const t = dayState(day, all), mine = mySet(), ids = ORDER.filter(id => mine.includes(id) || t[id] && t[id].done), done = id => !!(t[id] && t[id].done);
  return { t, groups: PARTS.map(([part, name]) => ({ part, name, ids: ids.filter(id => partOfBani(id) === part) })).filter(g => g.ids.length), done: mine.filter(done).length, all: mine.length, any: ids.some(done), isDone: done };
}
/* the days there is something of, newest first; the last seven also when empty, from the first of all on */
/* the hukams (hukams.js), once that is here */
let Hk = null; export const withHukams = x => { Hk = x; };
function days(map) {
  const now = dayOf(), T = daysState().t, set = new Set([...map.keys(), ...(Hk ? Hk.days() : []), ...Object.keys(T).filter(d => Object.values(T[d]).some(e => e[0] > 0)), ...goalDays()].filter(d => d <= now)); const first = [...set].sort()[0];
  if (first) for (let i = 0; i < 7; i++) { const d = dayOn(now, -i); if (d >= first) set.add(d); } if (set.size) set.add(now); picked.forEach(d => set.add(d)); return [...set].sort().reverse();
}

/* where a reading was that day: runs of five panktis read at least; the newest sitting's last is where he stood */
const ENOUGH = 5;
export function placesOf(list) {
  const out = [];
  [...list].sort((a, b) => b.start - a.start).forEach(s => {
    const runs = []; (s.order || Object.keys(s.items || {})).forEach((k, at) => {
      const it = s.items[k]; if (!it || !it.r.length) return; const n = rangeCount(it.r), ang = k.startsWith("a:") ? +k.slice(2) : null, big = it.r.reduce((x, y) => y[1] - y[0] > x[1] - x[0] ? y : x), on = it.r.find(([x, y]) => it.last >= x && it.last <= y), idx = on && on[1] - on[0] >= ENOUGH - 1 ? it.last : big[1];
      const near = ang != null && runs.find(r => r.lo != null && ang >= r.lo - 1 && ang <= r.hi + 1); if (near) { near.lo = Math.min(near.lo, ang); near.hi = Math.max(near.hi, ang); near.n += n; if (n >= ENOUGH) Object.assign(near, { key: k, idx, at }); } else runs.push({ lo: ang, hi: ang, n, key: k, idx, at, s });
    });
    out.push(...runs.sort((a, b) => b.at - a.at));
  });
  const read_ = out.filter(p => p.n >= ENOUGH); return { main: read_[0] || out[0] || null, read: read_, passed: out.filter(p => p.n < ENOUGH) };
}
const where = p => p.lo != null ? "ਅੰਗ " + paNum(p.lo) + (p.hi > p.lo ? " – " + paNum(p.hi) : "") : p.key.startsWith("f:") ? p.n + (p.n === 1 ? " pankti" : " panktis") : itemPlace(p.key);
const pvOf = p => [p.s.to, p.s.from].map(x => x && x.key === p.key && x.idx === p.idx && x.pv).find(Boolean) || "";
/* its whole text: four at a time, none once the list is gone from sight */
const waits = []; let busy = 0;
function next() { while (busy < 4 && waits.length) { const [el, key, put, idx, pv] = waits.shift(); if (!el.isConnected || document.body.dataset.screen !== "yours") continue; busy++; (key[0] === "f" ? import("rg/folders.js").then(m => m.at(key, idx, pv)) : getItem(key)).then(put, () => {}).then(() => { busy--; next(); }); } }
/* in a day's row a pankti only says where: its first words, whole ones */
const cut = new WeakMap(), wide = new Map(); let pen = null, face = "";
/* how much of a pankti goes in a row (README) */
const span = (w, font) => { const k = font + "|" + w; let x = wide.get(k); if (x == null) { pen = pen || document.createElement("canvas").getContext("2d"); if (face !== font) pen.font = face = font; x = pen.measureText(w).width; if (wide.size > 4000) wide.clear(); wide.set(k, x); } return x; };
function fit(els) {
  els.map(e => { const t = cut.get(e), room = t ? e.clientWidth : 0; if (!room) return null; const c = getComputedStyle(e); return { e, t, room, font: c.font || '500 15.5px "Noto Sans Gurmukhi"', more: parseFloat(c.wordSpacing) || 0 }; }).filter(Boolean).map(({ e, t, room, font, more }) => {
    const W = t.split(" "), gap = span(" ", font) + more, dots = gap + span("…", font); let x = 0, n = 0, i = 0; for (; i < W.length; i++) { x += (i ? gap : 0) + span(W[i], font); if (x > room) break; if (x + dots <= room) n = i + 1; }
    if (i === W.length) return [e, t]; n = Math.max(1, n); while (n > 1 && !/[\u0a05-\u0a39\u0a72\u0a73]/.test(W[n - 1])) n--; return [e, W.slice(0, n).join(" ") + " …"];
  }).forEach(([e, t]) => { if (e.textContent !== t) e.textContent = t; });
}
const eye = window.ResizeObserver && new ResizeObserver(seen => fit(seen.map(s => s.target)));  // before it is painted, and again when its width changes
document.fonts && document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", () => { wide.clear(); fit([...document.querySelectorAll(".d2 .pk")]); });
function words(el, t) { el.textContent = t; if (el.closest("button.pk")) el.setAttribute("aria-label", "Open at " + (t || "that place")); if (!eye || !el.closest(".d2")) return; cut.set(el, t); eye.unobserve(el); eye.observe(el); }
/* first: at a beginning it is the first pankti there, no title (ੴ where the Bani opens with it) */
const known = new Map();  // a row's pankti once its text was read: the next opening needs no text at all (a folder's can change)
export function pankti(el, key, idx, pv, first) { const k = key + "/" + idx + (first ? "*" : "") + (el.closest(".d2") ? "" : "+"), had = known.get(k); if (had) { words(el, had); return; } const put = it => { const L = it && it.lines; let i = idx; if (first && L) while (L[i + 1] && L[i].hdr && !/^ੴ/.test(L[i].text)) i++; if (!L || !L[i]) return; const n = noted(key, i, it); const t = cleanText(asOne(n, !!el.closest(".d2"))); words(el, t); if (!n.need && !key.startsWith("f:")) known.set(k, t); if (n.need) getItem(n.need).then(() => { if (el.isConnected) put(it); }, () => {}); }; words(el, pv); const it = peekItem(key); if (it) put(it); else { waits.push([el, key, put, idx, pv]); requestAnimationFrame(next); } }
const line = (el, p) => pankti(el, p.key, p.idx, pvOf(p));
function nameOf(g, list) {
  const k = kindOf(g), was = (list.find(s => s.name) || {}).name;
  if (k === "paath") return (paathById(g.slice(6)) || {}).name || was || "ਸਹਜ ਪਾਠ"; if (k === "text") return (workById(g.slice(5)) || {}).en || "Text";
  if (k === "fav") return isReview(g.slice(4)) ? "Review" : (favById(g.slice(4)) || {}).name || was || "Folder"; return ctxName("free");
}
/* there, with the way back: where that reading stood is on Undo */
const there = (g, p) => read(async () => {
  if (g.startsWith("fav:")) { if (favById(g.slice(4))) await E.openFav(g.slice(4)); return; }
  const c = g.startsWith("paath:") && (!paathById(g.slice(6)) || gone(g.slice(6))) ? "free" : g, hd = getHead(c), same = hd && headKey(hd) === p.key && Math.abs(hd.idx - p.idx) <= 12;
  if (same) { await E.enterCtx(c); return; } await E.openTarget(p.key, p.idx, c); if (hd && hd.ts > 1 && activeCtx() === c) flung();
});

/* the rows */
const open = new Set(), picked = new Set(); let many = 14, turned = "";
const fold = k => () => { turned = k; refold(k, () => { open.has(k) ? open.delete(k) : open.add(k); }); turned = ""; };
const TICK = '<svg class="tk" aria-hidden="true"><use href="#i-check"/></svg>', NONE = '<i class="no" aria-hidden="true"></i>';
/* Nitnem's day at a glance: today and yesterday by name, older days by number */
function glance(N, near, day) {
  return N.groups.map(g => { const done = g.ids.filter(N.isDone);
    if (!near) return `<span class="np">${g.name} ${done.length === g.ids.length ? TICK : g.ids.length === 1 ? NONE : `<b>${done.length} of ${g.ids.length}</b>`}</span>`;
    const L = g.ids.map(id => { const x = N.t[id], on = N.isDone(id), pct = !on && x ? x.pct : 0, more = on ? timesOf(id, day, x, 2) : ""; return `<span class="${on ? "on" : pct ? "half" : ""}">${on ? TICK : pct ? `<i class="ring" style="--p:${pct}"></i>` : NONE}${esc(baniById(id).pa)}${pct ? `<small>${pct}%</small>` : more && `<small>${more}</small>`}</span>`; }).join(""); return `<span class="np-l">${g.name}</span><span class="np-b${/class="cnt"/.test(L) ? " wide-n" : ""}">${L}</span>`; }).join("");
}
function remove(list, day, said) {
  keepDone(day); const gone = list.map(s => removeSession(s.id)).filter(Boolean); if (gone.length) showFloat(said, [["Undo", () => [...gone].reverse().forEach(restoreSession)]], 8000, "hist");
}
function nitnemRow(box, day, list, N) {
  const k = "nit:" + day, on = open.has(k), ms = timeOf(list, day), now = dayOf(), empty = day !== now && !ms && !N.any && !box.dataset.some;
  const b = btn("row day-n" + (on ? " on" : ""), empty && !on ? `<span class="r-t quiet">Nothing here yet</span>${ico("chev-r")}` : `<span class="dt"><b class="pa">ਨਿਤਨੇਮ</b><small>${N.done} of ${N.all}</small>${ms ? `<span class="tm">${long(ms)}</span>` : ""}${ico("chev-r")}</span>${on ? "" : `<span class="${day >= dayOn(now, -1) ? "np-near" : "np-far"}">${glance(N, day >= dayOn(now, -1), day)}</span>`}`, fold(k), { "data-k": k, "aria-expanded": on ? "true" : "false" });
  const w = h("div", { class: "day-f" + (on ? " open" : "") + (turned === k ? " just" : "") }); w.appendChild(b); box.appendChild(w); if (!on) return;
  const c = h("div", { class: "fold-in" }); nitnemList(c, day, N.groups, N.t); if (timeOf(list)) c.appendChild(btn("textbtn", ico("trash") + "Remove the reading time", () => remove(list, day, "Nitnem\u2019s time is out of " + (day === now ? "today" : dayName(day))), { "data-k": "rm:" + day })); w.appendChild(c);
}
/* a row has two presses: its pankti's, and the rest's */
export function entry(box, top, info, act, more, go, under = "") {
  const w = h("div", { class: "day-w" }), r = btn("row day-r", `<span class="dt">${top}</span>${under}`, act, more), p = go && btn("gb pk", "", go); w.appendChild(r); box.appendChild(w);
  if (info) { const l = h("div", { class: "d2" }); if (p) l.appendChild(p); l.appendChild(h("small", {}, info)); w.appendChild(l); } return p;
}
function goalRow(box, day, id) {
  const G = goal(id), now = day === dayOf(), mine = now && !!G, n = countOf(day, id), of = goalTimes(day, id), b = baniById(id), sign = mine ? `<b>${G.reached ? Math.max(G.done, G.n) : G.round}</b>/${G.n}` : of ? `<b>${n}</b>/${of}` : `<b>${n}</b> ${n === 1 ? "time" : "times"}`;
  const hd = mine && G.part && getHead("bani:" + id), p = entry(box, `<b class="pa">${esc(b.pa)}</b><span class="tm num"><span class="cnt" data-day="${day}" data-bani="${id}">${sign}</span></span>`, mine && `Daily goal${G.part ? `<span class="pt" data-g="${id}"><i> · </i>${G.part}%</span>` : ""}`,
    e => e.currentTarget.querySelector(".cnt").click(), { "aria-label": `${b.en}, ${n}${of ? " of " + of : ""} read. Change the count` }, hd && (() => read(() => openBani(id))));
  if (p) pankti(p, "b:" + id, hd.idx, hd.pv || b.pa);
}
function readingRow(box, day, g, list) {
  const P = placesOf(list), m = P.main, name = nameOf(g, list), k = day + g, p = entry(box, `<b class="${/[\u0A00-\u0A7F]/.test(name) ? "pa" : ""}">${esc(name)}</b><span class="tm">${long(timeOf(list))}</span>`, (m ? esc(where(m)) + " · " : "") + clock((m ? m.s : list[0]).start),
    () => details(day, g, name, list, P), { "data-k": k, "aria-label": `${name}, ${long(timeOf(list))}${m ? ", " + where(m) : ""}. Details` }, m && (() => there(g, m)));
  if (m) line(p, m);
}
/* a reading's details: on from there, that day's other places, and out of the day with it */
function details(day, g, name, list, P) {
  import("rg/sheets.js").then(S => S.open("reading", name, b => {
    b.appendChild(h("p", { class: "sh-sub" }, `${esc(dayName(day))} · ${long(timeOf(list))}`)); if (P.main) b.appendChild(btn("cta", "Open where you left off", () => { S.shut(); there(g, P.main); }));
    const rows = (t, ps) => { if (!ps.length) return; b.appendChild(h("h3", {}, t)); const c = h("div", { class: "rows" }); ps.forEach(p => { const r = btn("row pk", `<span class="r-t"><b class="gb"></b><span>${esc(where(p))} · ${clock(p.s.start)}</span></span>`, () => { S.shut(); there(g, p); }); line(r.querySelector("b"), p); c.appendChild(r); }); b.appendChild(c); };
    rows(P.read.length > 1 ? "Read that day" : "Read", P.read); rows("Passed by", P.passed.slice(0, 12)); if (Hk) Hk.was(b, P.main, S.shut);
    b.appendChild(btn("textbtn", ico("trash") + "Take it out of " + (day === dayOf() ? "today" : "this day"), () => { S.shut(); remove(list, day, name + " is out of " + (day === dayOf() ? "today" : dayName(day))); }));
  }));
}

/* to a day, listed though nothing is there, to tick or count */
export function goDay(d) {
  const go = () => { const map = byDay(); picked.add(d); const i = days(map).indexOf(d); if (i >= many) many = i + 1; if (!map.has(d) && !nitnemOf(d, []).any && !countedOn(d).length) open.add("nit:" + d); };
  if (document.body.dataset.screen === "yours") refold("pick", go); else go(); toDay(d);
}
/* the last days at a look: time, then Nitnem, then the goals (DESIGN 5j) */
/* five days on a phone, more where there is room */
const lastN = () => innerWidth >= 900 ? 14 : innerWidth >= 560 ? 7 : 5, WORDS = { 5: "five", 7: "seven", 14: "fourteen" };
let drawnN = lastN(); addEventListener("resize", () => { if (lastN() !== drawnN) { drawnN = lastN(); bus.emit("history"); } });
const brief = ms => { const m = Math.round(ms / 60e3); if (!ms) return ""; if (m < 60) return Math.max(1, m) + "m"; const x = Math.round(m / 30); return (x >> 1) + (x % 2 ? "½" : "") + "h"; };
/* a number, and its part of the day's as a line under it; all of Nitnem is a tick */
const mark = (n, of, pct, tick, live) => { const full = of && n >= of; return `<b${full ? ' class="all"' : ""}>${full && tick ? ico("check") : n || ""}</b>${of ? `<i${full ? ' class="all"' : ""}${live ? ` data-goal="${live}"` : ""} style="--p:${full ? 100 : Math.round(pct)}"></i>` : ""}`; };
/* the goals of those days: his own now first, then any other Bani counted on one of them. A day before a goal began says nothing about it */
function goalRows(ds) {
  const ids = [...new Set([...goals().map(G => G.bani), ...[...ds].reverse().flatMap(countedOn)])];
  return ids.map(id => { const G = goal(id), mine = !!G, since = mine ? goalSince(id) : "", last = [...ds].reverse().find(d => countOf(d, id) > 0), times = mine ? G.n : goalTimes(last, id);
    return { id, name: baniById(id), note: mine ? times + " a day" : times ? "was " + times + " a day" : "", days: ds.map((d, i) => { const n = countOf(d, id), of = goalTimes(d, id), on = n > 0 || mine && d >= since, live = mine && i === ds.length - 1 && id; return { on, n, of, live, pct: of ? (n + (live && !G.reached ? G.part / 100 : 0)) / of * 100 : 0 }; }) }; });
}
function lastDays(map, most = 99) {
  const now = dayOf(), LAST = lastN(), WORD = WORDS[LAST], ds = [...Array(LAST)].map((_, i) => dayOn(now, i + 1 - LAST)), T = ds.map(d => timeOf(map.get(d), d)), N = ds.map(d => nitnemOf(d, map.get(d) || [])), all = goalRows(ds), rows = all.slice(0, most), max = Math.max(...T), sum = Math.round(T.reduce((a, x) => a + x, 0) / 60e3), hr = Math.floor(sum / 60);
  const w = h("div", { class: "lastd" + (max ? "" : " no-time"), role: "group", "aria-label": `The last ${WORD} days` }), g = h("div", { class: "s-g" }), row = (k, x) => `<span class="s-o${k < 2 ? " s-1" : ""}">${x}</span>`;
  ds.forEach((d, i) => { const t = new Date(noonOf(d)), of = N[i].all, n = N[i].done;
    g.appendChild(btn("s-d" + (d === now ? " now" : ""), `<span class="s-t"><b>${brief(T[i])}</b><i style="--h:${max ? (T[i] / max).toFixed(3) : 0}"></i></span><small>${said(t, { weekday: "short" })}</small><small class="dd">${t.getDate()}</small>${row(0, mark(n, of, of ? n / of * 100 : 0, true))}${rows.map((r, k) => { const x = r.days[i]; return row(k + 1, x.on ? mark(x.n, x.of, x.pct, false, x.live) : ""); }).join("")}`, () => goDay(d), { "data-k": "wk:" + d,
      "aria-label": `${dayName(d)}: ${T[i] ? long(T[i]) : "no time"}, Nitnem ${n} of ${of}${all.filter(r => r.days[i].on).map(r => `, ${r.name.en} ${r.days[i].n}${r.days[i].of ? " of " + r.days[i].of : ""}`).join("")}` })); });
  /* the names and the hairlines lie over the columns, on the same heights */
  g.appendChild(h("div", { class: "s-l", "aria-hidden": "true" }, `<span class="s-t">${sum ? `<b>${hr ? hr + " h" : sum + " min"}</b>${hr && sum % 60 ? `<b>${sum % 60} min</b>` : ""}` : ""}</span><small>${sum ? `in ${WORD} days` : ""}</small><small class="dd"></small>${[{ name: { pa: "ਨਿਤਨੇਮ" }, note: "of " + N[LAST - 1].all }, ...rows].map((r, k) => row(k, `<b class="pa">${esc(r.name.pa)}</b><small>${r.note}</small>`)).join("")}`));
  w.appendChild(g); if (all.length > rows.length) w.appendChild(h("p", { class: "s-more" }, `${all.length - rows.length} more in History`)); return w;
}
/* the same on Home, once there is something in it; three goals at most there */
export function weekBlock() {
  const map = byDay(), LAST = lastN(), ds = [...Array(LAST)].map((_, i) => dayOn(dayOf(), -i)), ms = ds.reduce((a, d) => a + timeOf(map.get(d), d), 0);
  if (ms < 60e3 && !ds.some(d => countedOn(d).length || nitnemOf(d, map.get(d) || []).any)) return null;
  const s = h("section", { class: "blk" }, `<h2><span>Last ${WORDS[LAST]} days</span></h2>`); s.appendChild(lastDays(map, 3)); return s;
}

/* all of it */
export function renderDays(el) {
  const all = sessions(), map = byDay(all), ds = days(map), all_ = goals(), head = h("h2", {}, "<span>History</span>");
  const only = Hk && Hk.head(head); if (!only) head.appendChild(dayField("Pick a day", "", goDay)); el.appendChild(head); if (only) { Hk.all(el); return; }
  if (!ds.length) { el.appendChild(h("p", { class: "hist-empty" }, "What you read, listen to or follow gathers here, day by day.")); return; }
  el.appendChild(lastDays(map));
  ds.slice(0, many).forEach(day => {
    const list = map.get(day) || [], ms = timeOf(list, day), s = h("section", { class: "day", "data-day-head": day }, `<h3>${esc(dayName(day))}${ms >= 3e4 ? `<small>${long(ms)}</small>` : ""}</h3>`), c = h("div", { class: "day-c" }), groups = new Map(); list.forEach(x => groups.has(x.g) ? groups.get(x.g).push(x) : groups.set(x.g, [x]));
    const counted = countedOn(day), aims = [...all_.map(G => G.bani).filter(id => !counted.includes(id) && (day === dayOf() || open.has("nit:" + day) && day >= goalSince(id))), ...counted], reads = [...groups].filter(([g]) => g !== "nitnem"), small = reads.filter(([, l]) => timeOf(l) < 12e4 && l.reduce((a, x) => a + Object.values(x.items || {}).reduce((c, it) => c + rangeCount(it.r), 0), 0) < 8), big = reads.filter(x => !small.includes(x));
    if (counted.length || reads.length || Hk && Hk.of(day).length) c.dataset.some = "1"; nitnemRow(c, day, groups.get("nitnem") || [], nitnemOf(day, list)); aims.forEach(id => goalRow(c, day, id)); if (Hk) Hk.rows(c, day); big.forEach(([g, l]) => readingRow(c, day, g, l));
    if (small.length) { const k = "small:" + day, on = open.has(k); c.appendChild(btn("row day-q", `<span class="r-t quiet">${small.length} short ${small.length === 1 ? "stop" : "stops"}</span>${ico("chev-r")}`, fold(k), { "data-k": k, "aria-expanded": on ? "true" : "false" })); if (on) small.forEach(([g, l]) => readingRow(c, day, g, l)); }
    s.appendChild(c); el.appendChild(s);
  });
  if (ds.length > many) el.appendChild(btn("row add", `<span class="r-t">Earlier days</span>`, () => refold("earlier", () => { many += 14; }), { "data-k": "earlier" }));
  if (all.length) { el.appendChild(btn("textbtn hist-clear", "Clear the reading times", () => { map.forEach((l, d) => keepDone(d)); const u = clearHistory(); showFloat("History is cleared", [["Undo", () => restoreHistory(u)]], 9000, "hist"); }, { "data-k": "clear" })); el.appendChild(h("p", { class: "foot" }, "Time counts only while you read, listen or follow; each Japji Sahib counted for your goal is 13 minutes. Ticks and counts stay when the times are cleared.")); }
}
