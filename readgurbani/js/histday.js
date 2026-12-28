/* History by day (DESIGN 5i, SPEC 13): what was read on each day, how long, and where. All of it from the
   reader's own sittings, which are only read here, and from the ticks and counts of days.js and goal.js. */
import { esc, paNum, cleanText } from "gr/util.js";
import { BANIS, baniById } from "gr/config.js";
import { getItem, peekItem, itemPlace } from "gr/data.js";
import { getHead, headKey, favById, isReview, paathById, activeCtx } from "gr/store.js";
import { workById } from "gr/texts.js";
import { sessions, kindOf, rangeCount, removeSession, restoreSession, clearHistory, restoreHistory } from "gr/history.js";
import * as E from "gr/engine.js";
import { ico, showFloat, ctxName, flung } from "rg/ui.js";
import { h, dayField, nitnemList, howFar, refold, toDay, read, openBani } from "rg/screens.js";
import { dayState, partOfBani, mySet, keepDone } from "rg/today.js";
import { dayOf, dayOn, noonOf, daysState, said } from "rg/days.js";
import { goal, countOf, countedOn, goalTimes, goalSince, goalDays } from "rg/goal.js";

const btn = (cls, html, run, more = {}) => h("button", { class: cls, on: { click: run }, ...more }, html);
const PARTS = [["morning", "Morning"], ["evening", "Evening"], ["night", "Night"]], ORDER = BANIS.map(b => b.id);
export const long = ms => { const m = Math.round(ms / 60e3); return m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + m % 60 + " min" : ""); };
const clock = t => said(t, { hour: "numeric", minute: "2-digit" });
export const dayName = day => { const d = new Date(noonOf(day)), now = dayOf(); return day === now ? "Today" : day === dayOn(now, -1) ? "Yesterday" : said(d, { weekday: "long", month: "short", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };

/* ---------- a day ---------- */
/* every sitting under its day, once for a whole list of days */
export function byDay(list = sessions()) { const m = new Map(); list.forEach(s => { const d = dayOf(s.start + (s.act || 0) / 2); m.has(d) ? m.get(d).push(s) : m.set(d, [s]); }); return m; }
export const timeOf = list => (list || []).reduce((a, s) => a + (s.act || 0), 0);
/* its Nitnem: the Banis that are this reader's, and any other that was read then, in its part of the day */
export function nitnemOf(day, all = sessions()) {
  const t = dayState(day, all), mine = mySet(), ids = ORDER.filter(id => mine.includes(id) || t[id] && t[id].done), done = id => !!(t[id] && t[id].done);
  return { t, groups: PARTS.map(([part, name]) => ({ part, name, ids: ids.filter(id => partOfBani(id) === part) })).filter(g => g.ids.length), done: mine.filter(done).length, all: mine.length, any: ids.some(done), isDone: done };
}
/* the days there is something of, newest first; today, and one that was looked up or stands open, also when empty */
function days(map) {
  const now = dayOf(), T = daysState().t, set = new Set([...map.keys(), ...Object.keys(T).filter(d => Object.values(T[d]).some(e => e[0] > 0)), ...goalDays()].filter(d => d <= now));
  if (set.size) set.add(now); picked.forEach(d => set.add(d)); open.forEach(k => { if (k.startsWith("day:")) set.add(k.slice(4)); }); return [...set].sort().reverse();
}

/* ---------- a reading that day: where it was ----------
   A place is a run of Angs next to each other (or a folder, a text) with five panktis of it read at least; fewer went by. The
   newest sitting's last one is where he stood. */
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
/* its whole text: four at a time, and none any more once the list is gone from sight */
const waits = []; let busy = 0;
function next() { while (busy < 4 && waits.length) { const [el, key, put] = waits.shift(); if (!el.isConnected || document.body.dataset.screen !== "yours") continue; busy++; getItem(key).then(put, () => {}).then(() => { busy--; next(); }); } }
function line(el, p) { const put = it => { const l = it && it.lines[p.idx]; if (l) el.textContent = cleanText(l.text); }; el.textContent = pvOf(p); const it = peekItem(p.key); if (it) put(it); else { waits.push([el, p.key, put]); requestAnimationFrame(next); } }
function nameOf(g, list) {
  const k = kindOf(g), was = (list.find(s => s.name) || {}).name;
  if (k === "paath") return (paathById(g.slice(6)) || {}).name || was || "ਸਹਜ ਪਾਠ"; if (k === "text") return (workById(g.slice(5)) || {}).en || "Text";
  if (k === "fav") return isReview(g.slice(4)) ? "Review" : (favById(g.slice(4)) || {}).name || was || "Folder"; return ctxName("free");
}
/* there, with the way back: where that reading stood is on Undo */
const there = (g, p) => read(async () => {
  if (g.startsWith("fav:")) { if (favById(g.slice(4))) await E.openFav(g.slice(4)); return; }
  const c = g.startsWith("paath:") && !paathById(g.slice(6)) ? "free" : g, hd = getHead(c), same = hd && headKey(hd) === p.key && Math.abs(hd.idx - p.idx) <= 12;
  if (same) { await E.enterCtx(c); return; } await E.openTarget(p.key, p.idx, c); if (hd && hd.ts > 1 && activeCtx() === c) flung();
});

/* ---------- what folds (DESIGN 5i) ----------
   One fold for all of History. It is filled when it opens and empty once it is shut; the style moves it, so a press halfway
   turns it round from where it is. Nothing else is drawn again. */
const open = new Set(), picked = new Set(), SHUT = 400; let many = 14;
function folds(w, head, key, fill) {
  const box = h("div", { class: "fd-b" }), c = h("div", { class: "fd-in" }); let t = 0; box.appendChild(c); w.append(head, box);
  const say = on => { head.setAttribute("aria-expanded", on ? "true" : "false"); c.inert = !on; };
  w.turn = on => {
    clearTimeout(t); say(on);
    if (on) { open.add(key); if (!c.firstChild) fill(c); void w.offsetHeight; w.classList.add("open"); }
    else { open.delete(key); w.classList.remove("open"); t = setTimeout(() => { if (open.has(key)) return; c.textContent = ""; if (key.startsWith("day:")) ["nit:", "small:"].forEach(k => open.delete(k + key.slice(4))); }, SHUT); }
  };
  head.addEventListener("click", () => w.turn(!open.has(key))); head.dataset.k = key; w.classList.add("fd"); if (open.has(key)) { w.classList.add("open"); fill(c); } say(open.has(key)); return w;
}
const sum = html => `<span class="sum"><span>${html}</span></span>`, TICK = '<svg class="tk" aria-hidden="true"><use href="#i-check"/></svg>', NONE = '<i class="no" aria-hidden="true"></i>';
const name_ = s => `<b class="${/[\u0A00-\u0A7F]/.test(s) ? "pa" : ""}">${esc(s)}</b>`, of_ = (n, all) => n >= all ? TICK : `${n}/${all}`;
function remove(list, day, said) {
  keepDone(day); const gone = list.map(s => removeSession(s.id)).filter(Boolean); if (gone.length) showFloat(said, [["Undo", () => [...gone].reverse().forEach(restoreSession)]], 8000, "hist");
}
function nitnemRow(box, day, list, N) {
  const ms = timeOf(list), now = dayOf(), parts = N.groups.map(g => { const n = g.ids.filter(N.isDone).length; return `<span class="np">${g.name} ${n === g.ids.length ? TICK : g.ids.length === 1 ? NONE : `<b>${n}/${g.ids.length}</b>`}</span>`; }).join("");
  box.appendChild(folds(h("div"), h("button", { class: "row fd-h" }, `<span class="dt"><b class="pa">ਨਿਤਨੇਮ</b><small>${N.done} of ${N.all}</small>${ms ? `<span class="tm">${long(ms)}</span>` : ""}${ico("chev-r")}</span>${sum(parts)}`), "nit:" + day, c => {
    const f = h("div", { class: "fold-in" }); nitnemList(f, day, N.groups, N.t); if (ms) f.appendChild(btn("textbtn", ico("trash") + "Remove the reading time", () => remove(list, day, "Nitnem\u2019s time is out of " + (day === now ? "today" : dayName(day))), { "data-k": "rm:" + day })); c.appendChild(f);
  }));
}
/* a counted Bani: today's goal is the round he is on, as everywhere */
const mine = (day, id) => { const G = goal(); return day === dayOf() && G && G.bani === id ? G : null; };
function counted(day, id) { const G = mine(day, id), n = countOf(day, id), of = goalTimes(day, id); return G ? { n: G.reached ? Math.max(G.done, G.n) : G.round, of: G.n, full: G.reached, any: G.done || G.part, part: G.part } : { n, of, full: of && n >= of, any: n, part: 0 }; }
function goalRow(box, day, id) {
  const c = counted(day, id), b = baniById(id), sign = c.of ? `<b>${c.n}</b>/${c.of}` : `<b>${c.n}</b> ${c.n === 1 ? "time" : "times"}`;
  box.appendChild(btn("row day-r", `<span class="dt"><b class="pa">${esc(b.pa)}</b><span class="tm num"><span class="cnt" data-day="${day}" data-bani="${id}">${sign}</span>${howFar(c.part)}</span></span>`, () => read(() => openBani(id)), { "aria-label": `${b.en}, ${countOf(day, id)}${c.of ? " of " + c.of : ""} read` }));
}
function readingRow(box, day, g, list) {
  const P = placesOf(list), m = P.main, name = nameOf(g, list), w = h("div", { class: "day-w" }), r = btn("row day-r", `<span class="dt"><b class="${/[\u0A00-\u0A7F]/.test(name) ? "pa" : ""}">${esc(name)}</b><span class="tm">${long(timeOf(list))}</span></span><span class="gb pk"></span><small>${m ? esc(where(m)) + " · " : ""}${clock((m ? m.s : list[0]).start)}</small>`, () => m && there(g, m), { "data-k": day + g });
  if (m) line(r.querySelector(".pk"), m); w.append(r, btn("ic day-m", ico("dots"), () => more(day, g, name, list, P), { "aria-label": "More of " + name + ", " + dayName(day), "data-k": "more:" + day + g })); box.appendChild(w);
}
/* the dots: the other places of that day, and out of the day with it */
function more(day, g, name, list, P) {
  import("rg/sheets.js").then(S => S.open("reading", name, b => {
    b.appendChild(h("p", { class: "sh-sub" }, `${esc(dayName(day))} · ${long(timeOf(list))}`));
    const rows = (t, ps) => { if (!ps.length) return; b.appendChild(h("h3", {}, t)); const c = h("div", { class: "rows" }); ps.forEach(p => { const r = btn("row pk", `<span class="r-t"><b class="gb"></b><span>${esc(where(p))} · ${clock(p.s.start)}</span></span>`, () => { S.shut(); there(g, p); }); line(r.querySelector("b"), p); c.appendChild(r); }); b.appendChild(c); };
    rows(P.read.length > 1 ? "Read that day" : "Read", P.read); rows("Passed by", P.passed.slice(0, 12));
    b.appendChild(btn("textbtn", ico("trash") + "Take it out of " + (day === dayOf() ? "today" : "this day"), () => { S.shut(); remove(list, day, name + " is out of " + (day === dayOf() ? "today" : dayName(day))); }));
  }));
}

/* to a day: listed though nothing is there, and open. In History it opens before the eye; from Home it is open already */
export function goDay(d) {
  const here = document.body.dataset.screen === "yours", row = () => document.querySelector(`#scrYours [data-day-head="${d}"]`); picked.add(d); const i = days(byDay()).indexOf(d), far = i >= many; if (far) many = i + 1;
  if (!here) { open.add("day:" + d); toDay(d); return; }
  if (far || !row()) refold("pick", () => {}); const w = row(); if (!w) return; w.turn(true); toDay(d, true);
}
/* ---------- seven days at a look: how long, and Nitnem round the date (DESIGN 5j) ---------- */
function sevenDays(map) {
  const now = dayOf(), G = goal(), ds = [...Array(7)].map((_, i) => { const day = dayOn(now, i - 6), l = map.get(day) || []; return { day, ms: timeOf(l), N: nitnemOf(day, l) }; }), max = Math.max(1, ...ds.map(d => d.ms)), b = G && baniById(G.bani), w = h("div", { class: "seven", role: "group", "aria-label": "Seven days" });
  ds.forEach(({ day, ms, N }) => { const t = new Date(noonOf(day)), full = N.all && N.done >= N.all;
    w.appendChild(btn("s-d" + (day === now ? " now" : ""), `<span class="s-t"><i${ms ? ` class="on" style="--h:${(ms / max).toFixed(3)}"` : ""}></i></span><small>${said(t, { weekday: "short" })}</small><span class="dd${full ? " full" : ""}">${N.done && !full ? `<i class="ring" style="--p:${Math.round(N.done / N.all * 100)}"></i>` : ""}<span>${t.getDate()}</span></span>`, () => goDay(day), { "data-k": "wk:" + day, "aria-label": `${dayName(day)}: ${ms ? long(ms) : "no time"}, Nitnem ${N.done} of ${N.all}${G ? `, ${b.en} ${countOf(day)} of ${goalTimes(day)}` : ""}` })); });
  return w;
}
/* the same on Home, once there is something in it */
export function weekBlock() {
  const map = byDay(), ds = [...Array(7)].map((_, i) => dayOn(dayOf(), -i)), ms = ds.reduce((a, d) => a + timeOf(map.get(d)), 0);
  if (ms < 60e3 && !ds.some(d => countedOn(d).length || nitnemOf(d, map.get(d) || []).any)) return null;
  const s = h("section", { class: "blk" }, `<h2><span>Seven days</span>${ms >= 60e3 ? `<small>${long(ms)}</small>` : ""}</h2>`); s.appendChild(sevenDays(map)); return s;
}

/* ---------- a day: one entry, and all of it inside ---------- */
const passing = l => timeOf(l) < 12e4 && l.reduce((a, x) => a + Object.values(x.items || {}).reduce((c, it) => c + rangeCount(it.r), 0), 0) < 8;
function dayRow(day, list, G) {
  const ms = timeOf(list), N = nitnemOf(day, list), groups = new Map(); list.forEach(x => groups.has(x.g) ? groups.get(x.g).push(x) : groups.set(x.g, [x]));
  const nit = groups.get("nitnem") || [], reads = [...groups].filter(([g]) => g !== "nitnem"), small = reads.filter(([, l]) => passing(l)), big = reads.filter(x => !small.includes(x)), had = countedOn(day), goals = G && !had.includes(G.bani) && day >= goalSince() ? [G.bani, ...had] : had;
  const line = [...(N.any || nit.length ? [name_("ਨਿਤਨੇਮ") + (N.done ? " " + of_(N.done, N.all) : "")] : []), ...goals.map(id => [id, counted(day, id)]).filter(([, c]) => c.any).map(([id, c]) => name_(baniById(id).pa) + " " + (c.full ? TICK : c.of ? c.n + "/" + c.of : c.n)), ...(big.length || N.any || nit.length || had.length ? big : small).map(([g, l]) => name_(nameOf(g, l)))];
  const head = h("button", { class: "row fd-h" + (line.length ? "" : " bare") }, `<span class="dt"><b>${esc(dayName(day))}</b>${ms >= 3e4 ? `<span class="tm">${long(ms)}</span>` : ""}${ico("chev-r")}</span>${line.length ? sum(line.map(x => `<span>${x}</span>`).join("")) : ""}`);
  return folds(h("section", { class: "day", "data-day-head": day }), head, "day:" + day, c => {
    if (!line.length) open.add("nit:" + day);      // nothing yet: right to the Banis, to tick
    nitnemRow(c, day, nit, N); goals.forEach(id => goalRow(c, day, id)); big.forEach(([g, l]) => readingRow(c, day, g, l));
    if (small.length) c.appendChild(folds(h("div"), h("button", { class: "row fd-h day-q" }, `<span class="dt"><span class="quiet">${small.length} short ${small.length === 1 ? "stop" : "stops"}</span>${ico("chev-r")}</span>`), "small:" + day, x => small.forEach(([g, l]) => readingRow(x, day, g, l))));
  });
}

/* ---------- all of it ---------- */
export function renderDays(el) {
  const all = sessions(), map = byDay(all), ds = days(map), G = goal(), head = h("h2", {}, "<span>History</span>");
  head.appendChild(dayField("Pick a day", "", goDay)); el.appendChild(head);
  if (!ds.length) { el.appendChild(h("p", { class: "hist-empty" }, "What you read, listen to or follow gathers here, day by day.")); return; }
  el.appendChild(sevenDays(map));
  ds.slice(0, many).forEach(day => el.appendChild(dayRow(day, map.get(day) || [], G)));
  if (ds.length > many) el.appendChild(btn("row add", `<span class="r-t">Earlier days</span>`, () => refold("earlier", () => { many += 14; }), { "data-k": "earlier" }));
  if (all.length) { el.appendChild(btn("textbtn hist-clear", "Clear the reading times", () => { map.forEach((l, d) => keepDone(d)); const u = clearHistory(); showFloat("History is cleared", [["Undo", () => restoreHistory(u)]], 9000, "hist"); }, { "data-k": "clear" })); el.appendChild(h("p", { class: "foot" }, "Time counts only while you read, listen or follow. Ticks and counts add none, and stay when the times are cleared.")); }
}
