/* Home, Library, Search and Yours, and the way between them and the page. */

import { $, bus, esc, paNum, latinNum, cleanText, clamp } from "gr/util.js";
import { player } from "gr/audio.js";
import { BANIS, ANG_MAX, baniById } from "gr/config.js";
import { WORKS, SGGS_BANIS } from "gr/texts.js";
import { angKey, baniKey, getItem, peekItem } from "gr/data.js";
import { lineEl, lineAtY } from "gr/stream.js";
import { activeCtx, getHead, headKey, getFavs, favById, addFolder, renameFolder, removeFolder, restoreFolder, isReview, REVIEW, entryWords } from "gr/store.js";
import * as E from "gr/engine.js";
import { renderDays, weekBlock } from "rg/histday.js";
import { openSearchPanel, closeSearchPanel } from "gr/search.js";
import { SOURCES, DEFAULT_SOURCE, sourceName } from "gr/sources.js";
import { openSurface, closeSurface, resetTo } from "rg/nav.js";
import { ico, toast, showFloat, setBars, placeName, ctxName, playToggle, paintThemeColor, paintTitle, keepAwake, letSleep, takeReading, nextTheme, paintThemeBtn, hintFull, holdHand } from "rg/ui.js";
import { toPankti, toLatest } from "rg/arrive.js";
import * as One from "rg/shabad.js";
import * as Rounds from "rg/rounds.js";
import { keep as keepText, viewOf } from "rg/keep.js";
import { placeOf, today, dayState, dayId, plan, part, tick, mySet, setMine, nextBani, fromStart, over, waits, dayStart } from "rg/today.js";
import { goal, goals, goalWeek, goalTotal, setGoal, stopGoal, setGoalSince, changeDone, countOf, goalTimes, goalSince } from "rg/goal.js";
import { dayOf, noonOf, isDay, said } from "rg/days.js";
import { textOf, keepText as keepLine, later, load } from "rg/front.js";
import { RAAGS, partOf, isRaag } from "rg/raags.js";
import { under, begun, another, openPaath, paathRows, summary } from "rg/paaths.js";

const body = document.body;
export function h(tag, attrs = {}, html = "") {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === "on") Object.entries(v).forEach(([e, f]) => el.addEventListener(e, f)); else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v); }
  if (html) el.innerHTML = html;
  return el;
}
const btn = (cls, html, run, more = {}) => h("button", { class: cls, on: { click: run }, ...more }, html);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- which screen ---------- */
const TABS = ["home", "library", "search", "yours"], EL = { home: "scrHome", library: "scrLibrary", search: "scrSearch", yours: "scrYours" };
let now = "boot";
export const screen = () => now;
export function cover() {
  const on = now !== "read" || body.classList.contains("sheet-on"); body.classList.toggle("sheet-open", on); bus.emit("fm:hold", on);      // the engine's word for "the page is covered"
  document.documentElement.classList.toggle("still", on);                                                        // and a finger on what covers it doesn't move it
}
export function show(name, { keep = false } = {}) {
  const was = now; if (was === name) { if (name !== "read") $(EL[name]).scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" }); return; }
  if (was === "search") closeSearchPanel(); if (was === "read" && Find) Find.close();
  const back = was === "read" && name === "search" && One.fromResults(), one = was === "read" && One.viewing();
  if (one) One.leave(); else if (was === "read") { takeReading(); E.saveViewNow(); viewOf(); One.leave(); }                             // the pankti being read, before anything shows it
  if (name === "read") Rounds.fresh(); now = name; body.dataset.screen = name; cover();
  TABS.forEach(t => { $(EL[t]).classList.toggle("on", t === name); document.querySelector(`#tabs [data-tab="${t}"]`).setAttribute("aria-current", t === name ? "page" : "false"); });
  try { sessionStorage.setItem("gurbani-reader:screen", name); } catch {}
  if (name === "read") {
    if (!One.fromResults()) $("topBack").setAttribute("aria-label", "Home");
    if (One.fromResults()) onePage(); else if (keep) closeSurface("tab"); else resetTo("read", () => show("home"));
    keepAwake(); setBars(true); paintTitle(); hintFull(); keepText(); if (keep) toLatest();
  } else {
    if (was === "read" && name !== "home" && !one && !back) openSurface("tab", () => show("read", { keep: true }));
    else resetTo(name === "home" ? null : "tab", () => show("home"));
    if (name === "home") { at = ""; lucky = null; slid = 0; }   // the last place first, a new hukam, the Banis in order
    letSleep(); if (was === "read") Rounds.fresh(); $(EL[name]).scrollTop = 0; render(name); if (back) sameSearch();
  }
  paintMini(); paintThemeColor();
}
/* go somewhere, then the page: the run starts first, so the page never shows the
   old place. There is one way in, whatever was pressed: Home fades and, when a
   pankti was pressed (from), it travels to its own line on the page, which is
   there by then: the page always opens on what was pressed. */
let going = false;
export async function read(run, { from, key, idx } = {}) {
  if (going) return; going = true; const free = holdHand();
  try {
    const go = Promise.resolve(run && run()).then(() => key && toPankti(key, idx())).catch(() => {}).then(free);
    await Promise.race([go, new Promise(r => setTimeout(r, from ? 1500 : 700))]);
    if (calm() || !document.startViewTransition || now === "read") { show("read"); return; }
    let to = null; if (from) from.style.viewTransitionName = "pankti";
    const vt = document.startViewTransition(() => {
      if (from) { from.style.viewTransitionName = ""; to = meet(key, idx()); if (to) to.style.viewTransitionName = "pankti"; }
      show("read");
    });
    vt.finished.catch(() => {}).then(() => { if (to) to.style.viewTransitionName = ""; });
    await vt.ready.catch(() => {});
  } finally { going = false; if (from) from.style.viewTransitionName = ""; }
}
/* the pankti's own line where it can be seen, else the one at reading height */
function meet(key, idx) {
  const el = lineEl(key, idx), r = el && el.getBoundingClientRect(); if (r && r.bottom > 60 && r.top < innerHeight - 60) return el;
  const at_ = lineAtY(E.readingY()); return at_ && lineEl(at_.key, at_.idx);
}
document.querySelectorAll("#tabs [data-tab]").forEach(b => { b.onclick = () => show(b.dataset.tab); });
/* a page opened from a result: Back is the results, as they were */
const onePage = () => ($("topBack").setAttribute("aria-label", One.fromResults() ? One.last ? "Search results" : "Search" : "Home"), resetTo("read", () => show(One.fromResults() ? "search" : "home")));
One.init({ settled: () => { if (now === "read") { onePage(); paintTitle(); setBars(true); } } });
function sameSearch() {
  const inp = $("searchInput"), was = One.last; if (!inp || !was || !was.q) return; inp.value = was.q; inp.dispatchEvent(new Event("input", { bubbles: true }));
  let n = 0; const t = setInterval(() => { if (now !== "search" || ++n > 60) { clearInterval(t); return; } if ($("searchResults").children.length) { clearInterval(t); $("scrSearch").scrollTop = was.y; } }, 100);
}
$("topBack").onclick = () => show(One.fromResults() ? "search" : "home");
/* the small search found nothing here: the whole one, with the same words */
/* the reading page's small search: no first screen shows it, so it comes once the page stands, or with the first press on it */
let Find = null, coming = null; const everywhere = q => { show("search"); const i = $("searchInput"); if (i) { i.value = q; i.dispatchEvent(new Event("input", { bubbles: true })); } };
const finder = () => coming || (coming = import("rg/find.js").then(m => { Find = m; m.init(everywhere); return m; }, () => { coming = null; })), openFind = () => { if (Find) Find.open(); else finder().then(m => { if (m && now === "read") m.open(); }); };
$("topSearch").onclick = openFind; bus.on("booted", finder);
function render(n) { ({ home: renderHome, library: renderLibrary, search: renderSearch, yours: renderYours })[n]($(EL[n])); }
const again = n => { if (now === n && !document.activeElement.matches("#screens input")) redraw($(EL[n]), () => render(n)); };
/* A list drawn again keeps what the eye and the hand were on: its place, each row's own, and the key's. What changed
   goes over to its new state instead of standing there at once: a switch slides, a choice fades, a tick lands (DESIGN 7) */
const keyOf = b => b.dataset.k || ((b.closest("[role=group]") || b).getAttribute("aria-label") || "") + "|" + (b.getAttribute("aria-label") || b.textContent);
export function redraw(el, draw) {
  const ROWS = ".carousel,.chips,.fonts", y = el.scrollTop, side = [...el.querySelectorAll(ROWS)].map(r => r.scrollLeft), was = new Map(), foc = el.contains(document.activeElement) && document.activeElement !== el ? keyOf(document.activeElement) : null, all = () => el.querySelectorAll(".switch,.seg button,.tickbox");
  const st = b => b.getAttribute(b.matches(".switch") ? "aria-checked" : "aria-pressed"); all().forEach(b => was.set(keyOf(b), st(b)));
  draw(); el.scrollTop = y; const rows = [...el.querySelectorAll(ROWS)]; if (rows.length === side.length) rows.forEach((r, i) => { if (side[i]) { r.scrollLeft = side[i]; r.dataset.kept = "1"; } });
  const moved = [...all()].filter(b => was.has(keyOf(b)) && was.get(keyOf(b)) !== st(b)), sw = moved.filter(b => b.matches(".switch")), sg = moved.filter(b => b.closest(".seg"));
  moved.forEach(b => { if (b.matches(".tickbox") && st(b) === "true") b.classList.add("just"); });
  if (sw.length + sg.length) { sw.forEach(b => b.setAttribute("aria-checked", was.get(keyOf(b)))); sg.forEach(b => b.classList.toggle("on")); void el.offsetWidth; sw.forEach(b => b.setAttribute("aria-checked", was.get(keyOf(b)) === "true" ? "false" : "true")); sg.forEach(b => b.classList.toggle("on")); }
  if (foc && !el.contains(document.activeElement)) { const b = [...el.querySelectorAll("button,a,[tabindex]")].find(x => keyOf(x) === foc); if (b) b.focus({ preventScroll: true }); }
}
/* the same two buttons at the top of every screen: the theme, and Settings */
function tools(box) {
  const t = btn("ic theme-btn", "", nextTheme); paintThemeBtn(t);
  box.append(t, btn("ic", ico("gear"), () => import("rg/sheets.js").then(m => m.openSettings()), { "aria-label": "Settings" })); return box;
}
const header = title => { const r = h("div", { class: "ttl-row" }, `<h1 class="ttl">${title}</h1>`); r.appendChild(tools(h("div", { class: "tools" }))); return r; };
/* a new day starts at 2 in the morning (today.js), with the app open or not */
let dayWas = dayId() + part();      // and what Home puts forward changes with the part of the day
const newDay = () => { const d = dayId() + part(); if (d !== dayWas) { dayWas = d; slid = 0; again("home"); again("library"); again("yours"); } };
setInterval(newDay, 30e3); document.addEventListener("visibilitychange", newDay);
bus.on("today:len", () => again("home"));
bus.on("goal", () => { again("home"); again("yours"); });   // counted, or changed: the page says it itself (rounds.js)
/* the round under way has come further, every few seconds while it is heard: only the figure and the circle change. Home
   drawn again each time took a press that was under way with it, and its slides never got to turn (r1.40) */
bus.on("goal:part", id => {
  const G = goal(id), x = G && goalOf(id), el = EL[now] && $(EL[now]), f = el ? el.querySelectorAll(`.pt[data-g="${id}"]`) : []; if (!x || !el) return;
  if (!f.length || !G.part) { again("home"); again("yours"); return; }
  f.forEach(p => { p.outerHTML = howFar(G.part, id); }); el.querySelectorAll(`[data-goal="${id}"]`).forEach(r => r.style.setProperty("--p", x.pct));
});
bus.on("nitnem", () => { again("home"); again("library"); again("yours"); });
["paaths", "favs"].forEach(ev => bus.on(ev, () => { again("home"); again("yours"); if (ev === "paaths") again("library"); }));
/* a sitting begins or ends: Home is drawn again only when it would say something else */
bus.on("history", () => { if (now === "home" && drawn !== homeSays(nitnem(today()), weekBlock())) again("home"); again("yours"); });

/* ---------- a Bani for today: one that was read starts from its beginning ---------- */
export async function openBani(id) {
  await getItem(baniKey(id)).catch(() => null);                  // its length says whether its place is its end
  return fromStart(id) ? E.openTarget(baniKey(id), 0) : E.openBani(id);
}
/* a Bani and its day: the circle says how far it has been read today and, pressed,
   ticks it (read from a gutka, heard elsewhere) or takes the tick back */
function mark(ids, on, said, day) { const undo = tick(ids, on, day); showFloat(said, [["Undo", undo]], 6000, "nitnem"); }
const tickBtn = (b, done, pct = 0, day) => btn("tickbox", done ? ico("check") : pct ? `<i class="ring" style="--p:${pct}"></i>` : "<i></i>", () => done ? mark([b.id], false, b.en + " is open again", day) : mark([b.id], true, b.en + (day ? " ticked" : " ticked for today"), day), { "data-k": "tick:" + (day || "") + b.id, "aria-pressed": done ? "true" : "false", "aria-label": (done ? day ? "Read: " : "Read today: " : day ? "Tick as read: " : "Tick as read today: ") + b.en });
/* the goal's Bani: its circle is the day, the round under way with it, and pressed it counts one read elsewhere.
   Beside 5/15 stands how far that round is, as beside any Bani: 5/15 · 40% */
const goalOf = (id, day) => {
  if (day && day !== dayOf()) { const G = goal(id), done = countOf(day, id), n = goalTimes(day, id); return done || G && day >= goalSince(id) ? { bani: id, n: n || done, done, reached: !n || done >= n, part: 0, pct: n && done && done < n ? Math.max(3, done / n * 100) : 0, sign: n ? `${done}/${n}` : done + (done === 1 ? " time" : " times") } : null; }
  const G = goal(id); return G ? { ...G, pct: G.reached || !(G.done + G.part) ? 0 : Math.max(3, (G.done + G.part / 100) / G.n * 100), sign: `${G.reached ? Math.max(G.done, G.n) : G.round}/${G.n}` } : null;
};
const howFar = (p, id) => p ? `<span class="pt" data-g="${id}"><i> · </i>${p}%</span>` : "";      // how far that round is, wherever its number stands
function roundBtn(b, G, day) {
  return btn("tickbox", G.reached ? ico("check") : G.pct ? `<i class="ring" data-goal="${b.id}" style="--p:${G.pct}"></i>` : "<i></i>", () => {
    const by = G.reached ? -1 : 1, t = dayState(day || dayOf())[b.id], un = by > 0 && !(t && t.done) ? tick([b.id], true, day) : null; changeDone(by, day, b.id); const x = countOf(day || dayOf(), b.id), of = goalTimes(day || dayOf(), b.id); showFloat(b.en + ", " + x + (of ? " of " + of + " done" : " done"), [["Undo", () => { changeDone(-by, day, b.id); if (un) un(); }]], 6000, "goal");
  }, { "data-k": "tick:" + (day || "") + b.id, "aria-pressed": G.reached ? "true" : "false", "aria-label": `${b.en}, ${G.done} of ${G.n} read${day ? "" : " today"}. ${G.reached ? "Take one back" : "Count one read elsewhere"}` });
}
/* day: another day than today, in History */
export function baniRow(b, t, day) {
  const s = t[b.id], G = goalOf(b.id, day), done = G ? G.reached : !!(s && s.done), pct = G ? G.pct : s && !done ? s.pct : 0, n = G ? G.sign : "", w = h("div", { class: "row-w bani" + (done ? " is-done" : "") });
  w.append(G ? roundBtn(b, G, day) : tickBtn(b, done, pct, day), btn("row", `<span class="r-t"><b class="pa">${esc(b.pa)}</b><span>${esc(b.en)}</span></span>${n ? `<span class="st"><span class="cnt"${day ? ` data-day="${day}"` : ""} data-bani="${b.id}">${n}</span>${howFar(G.part, b.id)}</span>` : done ? `<span class="st">${s.hand ? "Ticked" : day ? "Read" : "Read today"}</span>` : pct ? `<span class="st">${pct}%</span>` : ico("chev-r")}`, () => read(() => openBani(b.id)), { "aria-label": b.en }));
  return w;
}
const NOW = { morning: "This morning", evening: "This evening", night: "Before sleep" };
/* Home: the Bani that comes first now, then the others in a row that slides, each
   with its tick or how far it is. What is read goes to the end of the row */
let slid = 0;
function nitnem(t) {
  const P = plan(t), first = P.first, box = h("section", { class: "blk nitnem" }, `<h2><span class="pa">ਨਿਤਨੇਮ</span><small>${P.done ? `${P.done} of ${P.all} today` : NOW[part()] || "Today"}</small></h2>`), chips = h("div", { class: "chips" });
  if (first) { const w = baniRow(baniById(first), t); w.classList.add("lead"); w.append(w.firstChild); box.appendChild(w); }     // its circle at the right hand
  const all = goals(), done = id => { const G = all.find(x => x.bani === id); return G ? G.reached : t[id] && t[id].done; };
  [...new Set([...all.map(G => G.bani).filter(id => !waits(id, t)), ...P.now, ...P.more, ...P.later, ...BANIS.map(b => b.id).filter(id => !mySet().includes(id) && !done(id)), ...mySet(), ...BANIS.map(b => b.id)])].filter(id => id !== first).forEach(id => {
    const b = baniById(id), g = goalOf(id), pct = g ? g.pct : !done(id) && t[id] ? t[id].pct : 0, n = g ? g.sign : pct ? pct + "%" : "";
    chips.appendChild(btn("chip pa" + (done(id) ? " done" : ""), (done(id) ? ico("check") : pct ? `<i class="ring"${g ? ` data-goal="${id}"` : ""} style="--p:${pct}"></i>` : "") + esc(b.pa) + (n ? g ? `<small><span class="cnt" data-bani="${id}">${n}</span>${howFar(g.part, id)}</small>` : `<small>${n}</small>` : ""), () => read(() => openBani(id)), { "aria-label": b.en + (done(id) ? ", read today" : g ? g.part ? `, this round ${g.part}% read` : "" : pct ? `, ${pct}% read today` : "") + (g ? `, ${g.done} of ${g.n} read today` : "") }));
  });
  chips.addEventListener("scroll", () => { if (chips.isConnected) slid = chips.scrollLeft; }, { passive: true }); requestAnimationFrame(() => { chips.scrollLeft = slid; });
  box.appendChild(chips); return box;
}
/* History: a day's Banis in full, by the part of the day (histday.js) */
export function nitnemList(c, day, groups, t) {
  const now = day === dayOf(), d = now ? undefined : day;
  groups.forEach(g => {
    const top = h("div", { class: "part" }, `<h3>${{ morning: "Morning", evening: "Evening", night: "Before sleep" }[g.part]}</h3>`), open = g.ids.filter(id => !(t[id] && t[id].done)); c.appendChild(top);
    if (open.length > 1) top.appendChild(btn("textbtn", "Tick all", () => mark(open, true, (g.part === "morning" ? "The morning" : "These") + " Banis are ticked" + (now ? " for today" : ""), d), { "data-k": "all:" + day + g.part }));
    g.ids.forEach(id => c.appendChild(baniRow(baniById(id), t, d)));
  });
  if (now) c.appendChild(btn("row add", `${ico("edit")}<span class="r-t">Choose your Banis</span>`, editNitnem));
}
/* a part that folds in History: what is pressed stays under the finger (data-k names it) */
export function refold(k, change) {
  const el = $(EL.yours), of = () => el.querySelector(`[data-k="${k}"]`), a = of(), y = a ? a.getBoundingClientRect().top : 0; redraw(el, () => { change(); render("yours"); }); const b = of(); if (b && a) el.scrollTop += b.getBoundingClientRect().top - y;
}
/* Home's days, and Pick a day: History at that day */
export function toDay(day) { if (now !== "yours") show("yours"); const el = $(EL.yours), x = el.querySelector(`[data-day-head="${day}"]`) || el.querySelector(".hist"); if (x) el.scrollTop += x.getBoundingClientRect().top - el.getBoundingClientRect().top - 24; }
/* the phone's own calendar behind a word: a day up to today */
export function dayField(label, value, done, more = {}) {
  const w = h("label", { class: "textbtn pick-day", ...more }, label), inp = h("input", { type: "date", max: dayOf(), "aria-label": more.title || label }); if (value) inp.value = value;
  inp.addEventListener("click", () => { try { inp.showPicker(); } catch {} }); inp.addEventListener("change", () => { const d = inp.value; if (!isDay(d) || d < "2020" || d > dayOf()) return;      // a year half typed
    inp.blur(); done(d); }); w.appendChild(inp); return w;
}
/* Yours: the goals: each with its circle, its days, how many, since when and stop; then the Banis to add one of (DESIGN 5e). One alone lies open;
   of several each is a line, and its own arrow opens it */
let openGoal = null;
function goalBox(c) {
  const all = goals(), pick = h("div", { class: "chips" + (all.length ? "" : " wrap") });
  BANIS.filter(b => !all.some(G => G.bani === b.id)).forEach(b => pick.appendChild(btn("chip pa", esc(b.pa), () => { openGoal = b.id; setGoal({ bani: b.id }); }, { "aria-label": b.en + (all.length ? ", as another goal" : "") })));
  if (!all.length) { c.appendChild(pick); return; }
  if (openGoal === null || openGoal && !all.some(G => G.bani === openGoal)) openGoal = goal().bani;
  all.forEach(G => {
    const w = h("div", { class: "gl" }), one = all.length === 1, on = one || openGoal === G.bani, row = baniRow(baniById(G.bani), today()), k = "gl:" + G.bani; w.appendChild(row); c.appendChild(w);
    if (!one) row.appendChild(btn("ic gl-o" + (on ? " on" : ""), ico("chev-r"), () => refold(k, () => { openGoal = on ? "" : G.bani; }), { "data-k": k, "aria-expanded": on ? "true" : "false", "aria-label": baniById(G.bani).en + ": its days and settings" }));
    if (on) goalMore(w, G, one);
  });
  if (!pick.children.length) return; c.appendChild(h("div", { class: "set gl-add" }, `<div><b>Add another goal</b></div>`)); c.appendChild(pick);
}
function goalMore(c, G, one) {
  const id = G.bani, days = goalWeek(id), max = Math.max(G.n, ...days.map(d => d.n)), on = said, since = goalSince(id), s0 = noonOf(since), far = new Date(s0).getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {};
  c.appendChild(h("p", { class: "goal-all" }, `<b>${goalTotal(id)}</b> read since ${esc(on(s0, { month: "short", day: "numeric", ...far }))}`));
  c.appendChild(h("div", { class: "week goal-week", role: "group", "aria-label": "Seven days", style: `--of:${(G.n / max).toFixed(3)}` }, `<i class="aim" aria-hidden="true"></i>` + days.map((d, i) => `<button class="cnt gd${i === 6 ? " now" : ""}${d.n >= (d.of || G.n) ? " full" : ""}" data-day="${d.day}" data-bani="${G.bani}" data-k="gd:${d.day}" aria-label="${on(d.t, { weekday: "long", month: "long", day: "numeric" })}: ${d.n} of ${d.of || G.n}"><b>${d.n || ""}</b><i style="--h:${(d.n / max).toFixed(3)}"></i><small>${on(d.t, { weekday: "short" })}</small><small class="dd">${new Date(d.t).getDate()}</small></button>`).join("")));
  const n = h("input", { class: "step-n", inputmode: "numeric", autocomplete: "off", maxlength: "3", "aria-label": "Times a day" }), st = h("div", { class: "step" }), row = h("div", { class: "set" }, "<div><b>Times a day</b></div>");
  n.value = G.n; n.addEventListener("focus", () => n.select()); n.addEventListener("change", () => { const v = parseInt(latinNum(n.value), 10); setGoal({ bani: id, n: v >= 1 ? v : G.n }); });
  st.append(btn("ic", ico("minus"), () => setGoal({ bani: id, n: G.n - 1 }), { "aria-label": "One fewer", disabled: G.n <= 1 }), n, btn("ic", ico("plus"), () => setGoal({ bani: id, n: G.n + 1 }), { "aria-label": "One more" })); row.appendChild(st); c.appendChild(row);
  const st0 = h("div", { class: "set" }, "<div><b>Started</b></div>"); st0.appendChild(dayField(on(s0, { weekday: "long", month: "short", day: "numeric", ...far }), since, d => { if (d === since) return; setGoalSince(d, id); showFloat("Started " + on(noonOf(d), { month: "short", day: "numeric" }), [["Undo", () => setGoalSince(since, id)]], 7000, "goal"); }, { title: "The day the goal started" })); c.appendChild(st0);
  c.appendChild(btn("textbtn", one ? "Stop the goal" : "Stop this goal", () => { const old = stopGoal(id); showFloat(one ? "The goal is off" : baniById(id).en + " is no goal now", [["Undo", () => setGoal(old)]], 7000, "goal"); }));
}
function editNitnem() { import("rg/sheets.js").then(m => m.openNitnem()); }
export { mySet, setMine };

/* ---------- Home ----------
   Its preview is a row of panktis, one to a screen: where each reading was
   left, the latest first, then a personal hukam: a shabad from anywhere in Sri
   Guru Granth Sahib Ji, a new one each time Home is opened. A hand swipes it; left alone, it turns
   by itself. */
const MAX_PLACES = 6, HOLD = 12000;
const greeted = new Set();
let slideBy = () => {};
let drawn = ""; const homeSays = (n, w) => n.outerHTML + (w ? w.outerHTML : "") + JSON.stringify(places().map(x => [x.id, x.key, x.idx, x.first, x.cta, x.count]));
let lucky = null, luckyP = null, at = "", heldTill = 0, turnT = 0, stopHero = () => {};
function places() {
  const now_ = activeCtx(), t = today(), ids = ["free", ...under().map(p => "paath:" + p.id), ...BANIS.map(b => "bani:" + b.id), ...getFavs().folders.map(f => "fav:" + f.id), ...WORKS.map(w => "text:" + w.id)];
  /* an evening Bani's place from a day before waits for its hour, as the Bani does */
  const later = (id, hd) => id.startsWith("bani:") && waits(id.slice(5), t) && !(hd && hd.ts >= dayStart());
  const read_ = ids.filter(id => id !== now_).map(id => ({ id, hd: getHead(id) })).filter(x => x.hd && x.hd.ts > 1 && (!x.id.startsWith("paath:") || begun(x.hd))).sort((a, b) => b.hd.ts - a.hd.ts);
  const out = [], seen = new Set(), G = goal(), aims = goals().filter(x => !x.reached).sort((a, b) => (b.bani === G.bani) - (a.bani === G.bani)), aim = id => aims.find(x => "bani:" + x.bani === id), done = id => id.startsWith("bani:") && !aim(id) && over(id.slice(5), t);
  /* a Bani opens as its name in the list does, where the reader has it: its place, or the
     screen it was left on where the place did not come along. It begins only when it was
     never opened or was read to its end */
  const at_ = id => { const { idx, pv } = placeOf(id, t), on = idx > 0; return { id: "bani:" + id, bani: id, key: "b:" + id, idx, first: !on, pv, names: [placeName("b:" + id), ctxName("bani:" + id)], cta: on ? "Continue" : "Begin" }; };
  /* the Bani just finished gives its place to the next one */
  if (done(now_)) { const n = nextBani(now_.slice(5), t); if (n) { const x = at_(n); seen.add(x.key + ":" + x.idx); out.push(x); } }
  [{ id: now_, hd: getHead(now_) }, ...read_].forEach(({ id, hd }) => {
    if (done(id) || later(id, hd) || out.some(x => x.id === id)) return;
    const key = hd ? headKey(hd) : angKey(1), idx = hd ? hd.idx : 0, k = key + ":" + idx;
    if (seen.has(k) || out.length >= MAX_PLACES) return; seen.add(k);
    const fresh = !hd || !(hd.ts > 1), raag = id === "free" && key.startsWith("a:") ? partOf(+key.slice(2))[1] : ctxName(id);
    out.push({ id, key, idx, first: fresh, pv: hd && hd.pv, names: [placeName(key), raag], cta: fresh ? "Begin" : id === "fav:" + REVIEW ? "Go to Review" : "Continue" });
  });
  /* today's next Bani keeps its place here too, second, until it is read */
  const nx = plan(t).first, bx = nx && "bani:" + nx;
  if (nx && !out.some(x => x.id === bx)) out.splice(1, 0, at_(nx));
  /* each daily goal has its place here until the day's number is reached: the round to read now, as the page will say it. The one under way comes first */
  aims.filter(g => !waits(g.bani, t)).reverse().forEach(g => { if (!out.some(x => x.id === "bani:" + g.bani)) out.splice(1, 0, at_(g.bani)); });
  out.forEach(x => { const g = aim(x.id); if (g) Object.assign(x, at_(g.bani), { count: [g.round, g.n, g.part] }); });
  if (!out.length) out.push({ id: "free", key: angKey(1), idx: 0, first: true, names: [placeName(angKey(1)), partOf(1)[1]], cta: "Begin" });
  return out;
}
/* a personal hukam: a shabad from anywhere in Sri Guru Granth Sahib Ji, whole (in a Vaar the saloks with
   their pauri), opened by itself at its beginning as a Search result is; its first pankti stands on Home */
function draw() {
  return luckyP || (luckyP = (async () => {
    for (let n = 0; n < 8; n++) {
      const ang = 1 + Math.floor(Math.random() * ANG_MAX), it = await getItem(angKey(ang)), L = it.lines, ok = [];
      L.forEach((l, i) => {
        if (!l.hdr || i && L[i - 1].hdr) return;
        let j = i; while (L[j] && L[j].hdr) j++;
        const w = L[j] ? cleanText(L[j].text).split(" ").length : 0; if (w >= 4 && w <= 22 && !/ੴ/.test(L[j].text)) ok.push([i, j]);
      });
      if (!ok.length) continue;
      const w = await One.wholeAt(it.key, ok[Math.floor(Math.random() * ok.length)][0]); if (!w) continue; const { key, idx, text } = w.at;
      return { ...w, id: "any", key, idx, from: w.key, text, names: [placeName(key), partOf(+key.slice(2))[1]], cta: "Open this hukam" };
    }
    return null;
  })().catch(() => null).then(x => { luckyP = null; return x; }));
}
/* the same from Search */
async function hukam() { const x = await draw(); if (!x) { toast("Couldn't open one. Check your connection and try again."); return; } read(() => openHukam(x)); }
const openHukam = x => One.hukam({ key: x.from, open: x.open, at: x });
function renderHome(el) {
  stopHero(); el.innerHTML = "";
  const hero = h("div", { class: "hero" }), in_ = h("div", { class: "hero-in" }); hero.appendChild(in_);
  in_.appendChild(h("div", { class: "hero-top" }, `<span class="wordmark">ReadGurbani</span>`)).appendChild(tools(h("div", { class: "tools" })));
  const track = h("div", { class: "hero-track", role: "group", "aria-label": "Your readings" }), dots = h("div", { class: "dots" }), go = btn("cta", "", () => carry());
  in_.append(track, dots, go); el.appendChild(hero);

  const slides = []; let i = 0; places().forEach(d => slides.push(slide(d)));
  function slide(d) {
    const box = h("div", { class: "slide" }), line = h("button", { class: "hero-line", "aria-label": d.cta }), place = h("p", { class: "hero-place" });
    const dot = btn("", "<i></i>", () => { hold(); turn(slides.indexOf(s)); }, { "aria-label": d.cta + ": " + d.names.filter(Boolean).join(", ") });
    const s = { d, box, line, place, dot, words: 0, j: d.idx };
    line.onclick = () => carry(); box.append(line, place); track.appendChild(box); dots.appendChild(dot); fill(s);
    return s;
  }
  function fill(s) {
    const { d } = s, it = peekItem(d.key), k = d.key + "/" + d.idx + (d.first ? "*" : ""), had = !it && textOf(k);
    s.place.innerHTML = d.names.filter(Boolean).slice(0, d.count ? 1 : 9).map(n => `<span>${esc(n)}</span>`).join("") + (d.count ? `<span><span class="cnt" data-bani="${d.bani}"><b>${d.count[0]}</b>/${d.count[1]}</span>${howFar(d.count[2], d.bani)}</span>` : "");
        /* a reading not begun shows its first pankti: ੴ where it opens with it (Japji Sahib), never a raag's title */
    const show_ = x => { let j = d.idx; if (d.first) while (x.lines[j + 1] && x.lines[j].hdr && !/^ੴ/.test(x.lines[j].text)) j++; s.j = j; const l = x.lines[j]; if (l) { put(s, l.text, marked(l)); keepLine(k, l.text, j); } };
    if (d.text) put(s, d.text); else if (it) show_(it);
    else if (had) { s.j = had[1]; put(s, had[0]); }                    // the whole pankti, from the last time
    else { if (d.pv) put(s, d.pv); const get = () => getItem(d.key).then(x => { if (s.d === d) show_(x); }).catch(() => {}); slides.length ? later(s.box, get) : get(); }
  }
  /* in Review, the words marked there: each as its text and which of the same words it is */
  function marked(l) {
    const W = l.mw && l.mw.length ? (l.words || []).map(w => cleanText(w.word)) : [];
    return W.length ? l.mw.filter(n => W[n]).map(n => W[n] + "/" + W.slice(0, n).filter(x => x === W[n]).length) : [];
  }
  function put(s, text, marks = []) {
    const ws = cleanText(text).replace(/ (?=[॥।੦-੯]+( |$))/g, "\u00a0").split(" "), seen = {}, html = ws.map(w => { const t = w.split("\u00a0")[0], n = seen[t] = (seen[t] ?? -1) + 1, on = marks.includes(t + "/" + n); return `<span>${(on ? `<mark>${esc(t)}</mark>` + esc(w.slice(t.length)) : esc(w)).replace(/\u00a0(\S+)$/, '\u00a0<i class="dn">$1</i>')}</span>`; }).join(" ");
    if (s.html === html) return; s.html = html; s.words = ws.length;
    s.line.style.setProperty("--n", ws.length > 22 ? 0.72 : ws.length > 13 ? 0.84 : 1);
    s.line.innerHTML = html; s.line.style.opacity = greeted.has(s.d.key + ":" + s.d.idx) || calm() ? "" : 0;   // not seen yet: hidden until it arrives, so a swipe doesn't show it twice
    if (slides[i] === s) { arrive(s); wait(); }
  }
  /* a pankti comes a word at a time, once */
  function arrive(s) {
    s.line.style.opacity = "";
    const id = s.d.key + ":" + s.d.idx; if (greeted.has(id) || calm() || !s.words) return; greeted.add(id);
    /* the first one, as the app opens, waits for nobody: all of it is there within a third of a second */
    const all = [...s.line.children], first = greeted.size === 1; if (first) s.line.classList.add("at-once"); all.forEach((w, n) => { w.classList.add("come"); w.style.animationDelay = (first ? n * Math.min(12, 120 / all.length) : 120 + n * 90) + "ms"; });
  }
  /* the button carries the pankti to its own place on the page, every time: the
     place is made ready first where it is not already there */
  function carry() {
    const s = slides[i], { d, line } = s, here = d.id === activeCtx() && !(d.bani && d.first), hd = here && getHead(), key = hd ? headKey(hd) : d.key, idx = () => hd ? getHead().idx : s.j; hold();
    const run = !here ? () => d.id === "any" ? openHukam(d) : d.bani ? openBani(d.bani) : E.enterCtx(d.id) : null;
    read(run, { from: line, key: d.bani && !here ? null : key, idx }).then(() => { if (here) E.evaluate(); });
  }
  function select(n) {
    i = n; const s = slides[i]; at = s.d.id;
    slides.forEach((x, k) => { x.dot.classList.toggle("on", k === i); x.dot.setAttribute("aria-current", k === i ? "true" : "false"); });
    go.textContent = s.d.cta; arrive(s); wait();
  }
  /* by itself: the pankti fades, the next one arrives. Never while a hand is on
     it, soon after one, while Home is covered or scrolled away, or with reduced
     motion asked for */
  const free = () => slides.length > 1 && !calm() && now === "home" && !document.hidden && !body.classList.contains("sheet-on") && el.scrollTop < 60;
  function wait() {
    clearTimeout(turnT); dots.classList.remove("auto");
    if (!free()) return;
    const held = Math.max(0, heldTill - Date.now()), stay = Math.min(14000, 5000 + slides[i].words * 450);
    const run = () => { if (!free()) return; dots.style.setProperty("--stay", stay + "ms"); void dots.offsetWidth; dots.classList.add("auto"); turnT = setTimeout(() => { if (body.classList.contains("counting")) wait(); else if (free()) turn((i + 1) % slides.length); }, stay); };
    if (held) turnT = setTimeout(run, held); else run();
  }
  function hold() { heldTill = Date.now() + HOLD; wait(); }
  let turning = false;
  const put_ = n => { track.scrollLeft = slides[n].box.offsetLeft - track.offsetLeft; };
  function turn(n) {
    if (n === i || turning) return;
    if (calm()) { put_(n); select(n); return; }
    turning = true; clearTimeout(turnT); track.classList.add("turn");
    setTimeout(() => { put_(n); select(n); turning = false; track.classList.remove("turn"); }, 380);
  }
  track.addEventListener("scroll", () => { if (turning || !track.clientWidth) return; const n = Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / track.clientWidth))); if (n !== i) select(n); }, { passive: true });
  ["pointerdown", "touchmove", "wheel"].forEach(ev => track.addEventListener(ev, hold, { passive: true }));
  /* an arrow key moves the row as a swipe does, one slide on; pressed quickly, as many slides as it was pressed */
  let aim = -1, aimT = 0;
  slideBy = d => {
    if (turning) return; hold(); const n = Math.min(slides.length - 1, Math.max(0, (aim < 0 ? i : aim) + d));
    aim = n; clearTimeout(aimT); aimT = setTimeout(() => { aim = -1; }, 600);
    track.scrollTo({ left: slides[n].box.offsetLeft - track.offsetLeft, behavior: calm() ? "auto" : "smooth" });
  };
  let far = false; const onScroll = () => { const f = el.scrollTop >= 60; if (f !== far) { far = f; wait(); } };
  const onSee = () => wait(), onSize = () => put_(i);
  el.addEventListener("scroll", onScroll, { passive: true }); document.addEventListener("visibilitychange", onSee); addEventListener("resize", onSize);
  let was_ = free(); const eye = new MutationObserver(() => { const f = free(); if (f !== was_) { was_ = f; wait(); } }); eye.observe(body, { attributes: true, attributeFilter: ["data-screen", "class"] });
  stopHero = () => { clearTimeout(turnT); el.removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", onSee); removeEventListener("resize", onSize); eye.disconnect(); };

  const add = x => { if (!x || !track.isConnected || slides.some(s => s.d.id === "any")) return; lucky = x; slides.push(slide(x)); dots.hidden = slides.length < 2; wait(); };
  if (lucky) add(lucky);
  const back = slides.findIndex(s => s.d.id === at); dots.hidden = slides.length < 2;
  if (back > 0) put_(back); select(Math.max(0, back));
  if (!lucky) later(track, () => draw().then(add));

  const page = h("div", { class: "page" }); el.appendChild(page);
  const nit = nitnem(today()); page.appendChild(nit);

  /* the app opens: what is under the first screen is made right after that is seen */
  const rest = () => { if (page.isConnected) below(page, nit); }; if (opening) { opening = false; requestAnimationFrame(() => setTimeout(rest, 0)); } else rest();
}
let opening = true; bus.on("booted", () => { opening = false; });
function below(page, nit) {
  const ps = under().map(x => ({ p: x, h: getHead("paath:" + x.id) })); ps.sort((a, b) => (begun(b.h) ? b.h.ts : 0) - (begun(a.h) ? a.h.ts : 0));
  const sp = h("section", { class: "blk" }, `<h2><span class="pa">ਸਹਜ ਪਾਠ</span><small>${ps.filter(x => begun(x.h)).length || "None"} under way</small></h2>`), car = h("div", { class: "carousel" });
  ps.forEach(x => {
    const a = begun(x.h) ? x.h.item : 1, r = partOf(a);
    const c = h("div", { class: "paath" + (begun(x.h) ? "" : " idle") });
    const go = btn("paath-go", `<span class="p-name">${esc(x.p.name)}</span><span class="p-line gb"></span><span class="p-ang"><small>ਅੰਗ</small>${paNum(a)}<span class="p-part"><b class="pa">${esc(r[0])}</b> ${esc(r[1])}</span></span><span class="p-bar"><i style="width:${((a - 1) / (ANG_MAX - 1) * 100).toFixed(2)}%"></i></span><span class="p-left">${begun(x.h) ? paNum(ANG_MAX - a) + " Angs to go" : "Not started"}</span>`, () => read(() => E.enterCtx("paath:" + x.p.id), begun(x.h) ? { from: pk, key: headKey(x.h), idx: () => x.h.idx } : {})), pk = go.querySelector(".p-line");
    paathLine(pk, begun(x.h) ? headKey(x.h) : angKey(1), begun(x.h) ? x.h.idx : 0, x.h && x.h.pv); c.appendChild(go);
    c.appendChild(btn("ic edit", ico("dots"), () => openPaath(x.p.id), { "aria-label": "More of " + x.p.name }));
    car.appendChild(c);
  });
  car.appendChild(btn("paath add", ico("plus") + "<span>Another Sehaj Paath</span>", another));
  sp.appendChild(car); page.appendChild(sp);

  const rv = favById(REVIEW), n = rv ? rv.items.length : 0;
  if (n) {
    const b = h("section", { class: "blk" }, `<h2><span>Review</span><small>${n} ${n === 1 ? "pankti" : "panktis"}</small></h2>`), r = h("div", { class: "rows" });
    [...rv.items].sort((a, c) => (c.ts || 0) - (a.ts || 0)).slice(0, 3).forEach(e => {
      const w = btn("row pk", `<span class="r-t"><b class="gb"></b><span>${esc(placeName(e.parts[0].key))}</span></span>${ico("chev-r")}`, () => read(() => E.openFavAt(REVIEW, e.id), { from: w.querySelector("b"), key: "f:" + REVIEW, idx: () => getHead().idx }));
      r.appendChild(w); fillEntry(w.querySelector("b"), e, later);
    });
    if (n > 3) r.appendChild(btn("row more", `<span class="r-t">All of Review</span>${ico("chev-r")}`, () => read(() => E.openFav(REVIEW))));
    b.appendChild(r); page.appendChild(b);
  }
  const wk = weekBlock(); drawn = homeSays(nit, wk); if (wk) page.appendChild(wk);
  page.appendChild(h("p", { class: "foot" }, "ReadGurbani, on the Gurbani Reader’s texts, audio and word timings."));
}
/* the pankti a Sehaj Paath stands at: two rows at most, cut after a whole word,
   with the words Review has marked in it */
async function paathLine(el, key, idx, pv) {
  const fit = () => { if (!el.clientHeight || el.scrollHeight <= el.clientHeight + 2) return; const all = [...el.childNodes]; el.append("…"); while (all.length && el.scrollHeight > el.clientHeight + 2) all.pop().remove(); const l = el.childNodes[el.childNodes.length - 2]; if (l && l.nodeType === 3 && !l.data.trim()) l.remove(); };
  const put = text => { const rv = favById(REVIEW), e = rv && rv.items.find(x => x.parts.some(p => p.key === key && p.from <= idx && idx <= p.to)), it = peekItem(key), l = it && it.lines[idx], ws = e && l && e.parts[0].from === idx ? entryWords(e).map(i => l.words[i] && l.words[i].word.replace(/[;,.]$/, "")) : [];
    el.innerHTML = cleanText(text).split(" ").map(w => ws.includes(w) ? `<mark>${esc(w)}</mark>` : `<span>${esc(w)}</span>`).join(" "); requestAnimationFrame(fit); };
  const k = key + "/" + idx, had = textOf(k), rv = favById(REVIEW), marked = rv && rv.items.some(x => x.parts.some(p => p.key === key && p.from <= idx && idx <= p.to)), all = it => { const l = it && it.lines[idx]; if (l) { put(l.text); keepLine(k, l.text, idx); } };
  if (peekItem(key)) { all(peekItem(key)); return; } if (had) put(had[0]); else if (pv) put(pv); if (!had || marked) later(el, () => load(key).then(all));
}
/* a saved pankti with the words marked in it lit, here and in a folder's list */
export function fillEntry(el, e, when = (x, f) => f()) {
  const p = e.parts[0], marks = e.parts.reduce((a, x) => a + x.to - x.from + 1, 0) === 1 ? entryWords(e) : [];
  const put = it => { const l = it.lines.slice(p.from, p.to + 1).find(x => !x.hdr) || it.lines[p.from]; if (!l) return; const w = marks.map(i => l.words[i] && l.words[i].word.replace(/[;,.]$/, "")); el.innerHTML = cleanText(l.text).split(" ").map(x => w.includes(x) ? `<mark>${esc(x)}</mark>` : esc(x)).join(" "); };
  el.textContent = e.pv; const it = peekItem(p.key); if (it) put(it); else when(el, () => getItem(p.key).then(put).catch(() => {}));
}
export function rename(value, label, save) { import("rg/sheets.js").then(m => m.openName(value, label, save)); }

/* ---------- the Ang picker: drag through all 1430, or type ---------- */
export function angPicker(start, go, { word = "Read" } = {}) {
  let a = clamp(start || 1, 1, ANG_MAX);
  const box = h("div", { class: "picker" });
  const num = h("input", { class: "pick-num", inputmode: "numeric", autocomplete: "off", "aria-label": "Ang number", maxlength: "4" });
  const name = h("p", { class: "pick-part" }), ticks = RAAGS.map(r => `<i style="left:${((r[2] - 1) / (ANG_MAX - 1) * 100).toFixed(2)}%"></i>`).join("");
  const rail = h("div", { class: "pick-rail" }, `<div class="ticks">${ticks}</div>`), range = h("input", { type: "range", min: "1", max: String(ANG_MAX), step: "1", "aria-label": "Ang" }); rail.appendChild(range);
  const cta = btn("cta", "", () => go(a));
  const paint = typing => {
    if (!typing) num.value = paNum(a);
    range.value = a; range.style.setProperty("--p", (a - 1) / (ANG_MAX - 1) * 100 + "%");
    const r = partOf(a); name.innerHTML = `<b class="pa">${isRaag(r) ? "ਰਾਗੁ " : ""}${esc(r[0])}</b> ${esc(r[1])}`; cta.textContent = `${word} Ang ${a}`;
  };
  const step = d => { a = clamp(a + d, 1, ANG_MAX); paint(); };
  range.addEventListener("input", () => { a = +range.value; paint(); });
  num.addEventListener("focus", () => num.select());
  num.addEventListener("input", () => { const n = parseInt(latinNum(num.value).replace(/\D/g, ""), 10); num.value = isNaN(n) ? "" : paNum(n); if (n >= 1 && n <= ANG_MAX) { a = n; paint(true); } });
  num.addEventListener("blur", () => paint());
  num.addEventListener("keydown", e => { if (e.key === "Enter") { num.blur(); go(a); } });
  const top = h("div", { class: "pick-top" });
  top.append(btn("ic", ico("minus"), () => step(-1), { "aria-label": "One Ang back" }), h("label", { class: "pick-lab" }, "<small>ਅੰਗ</small>"), btn("ic", ico("plus"), () => step(1), { "aria-label": "One Ang on" }));
  top.children[1].appendChild(num);
  box.append(top, name, rail, cta); paint();
  return box;
}

/* ---------- Library ---------- */
let openPart = "", turned = "";
function fold(id, pa, en, fill, scr = "scrLibrary") {
  const w = h("div", { class: "fold" }), on = openPart === id;
  const b = btn("row big", `<span class="r-t"><b class="${/[\u0A00-\u0A7F]/.test(pa) ? "pa" : "lat"}">${esc(pa)}</b><span>${Array.isArray(en) ? `${esc(en[0])} <span class="cnt" data-bani="${en[3]}">${en[1]}</span>${howFar(en[2], en[3])}${esc(en[4] || "")}` : esc(en)}</span></span>${ico("chev-r")}`, () => {
    const el = $(scr), top = b.getBoundingClientRect().top; openPart = openPart === id ? "" : id; turned = id; redraw(el, () => render(now)); turned = "";
    const n = el.querySelector(`[data-k="fold:${id}"]`); if (n) el.scrollTop += n.getBoundingClientRect().top - top;      // the name that was pressed stays under the finger
  }, { "data-k": "fold:" + id, "aria-expanded": on ? "true" : "false" });
  w.appendChild(b); if (turned === id) w.classList.add("just");
  if (on) { w.classList.add("open"); const c = h("div", { class: "fold-in" }); fill(c); w.appendChild(c); }
  return w;
}
const small = (pa, sub, run) => btn("row", `<span class="r-t"><b class="pa">${esc(pa)}</b><span>${esc(sub)}</span></span>`, () => read(run));
function renderLibrary(el) {
  el.innerHTML = "";
  const pg = h("div", { class: "page" }); pg.appendChild(header("Library")); el.appendChild(pg);
  const v = getHead("free"), start = v && v.mode === "ang" ? v.item : 1;
  pg.appendChild(h("h2", { class: "sub pa" }, "ਸ੍ਰੀ ਗੁਰੂ ਗ੍ਰੰਥ ਸਾਹਿਬ ਜੀ"));
  pg.appendChild(angPicker(start, a => read(() => { const hd = getHead("free"); return hd && hd.item === a && hd.ts > 1 ? E.enterCtx("free") : E.openTarget(angKey(a), 0); })));
  const f = h("div", { class: "folds" }); pg.appendChild(f);
  f.appendChild(fold("paaths", "ਸਹਜ ਪਾਠ", summary(), paathRows));
  f.appendChild(fold("raag", "ਰਾਗ", RAAGS.length + " raags", c => { const g = h("div", { class: "grid" }); RAAGS.forEach(r => g.appendChild(small(r[0], r[1] + " · Ang " + r[2], () => E.openTarget(angKey(r[2]), 0)))); c.appendChild(g); }));
  f.appendChild(fold("nitnem", "ਨਿਤਨੇਮ", "Nitnem Banis", c => { const t = today(); BANIS.forEach(b => c.appendChild(baniRow(b, t))); }));
  f.appendChild(fold("sggs", "ਹੋਰ ਬਾਣੀਆਂ", "Banis inside Sri Guru Granth Sahib Ji", c => SGGS_BANIS.forEach(b => c.appendChild(small(b.pa, b.en + " · Ang " + b.ang, () => E.openTarget(angKey(b.ang), b.idx || 0))))));
  const dg = WORKS.find(w => w.id === "dg");
  if (dg) f.appendChild(fold("dg", dg.pa, dg.en + " · text only", c => {
    c.appendChild(small(dg.pa, "From where you left off", () => E.openText("dg")));
    const form = h("form", { class: "pageform" }, `<input inputmode="numeric" placeholder="Page 1 – ${dg.n}" aria-label="Page"><button class="cta sm">Read</button>`);
    form.addEventListener("submit", e => { e.preventDefault(); const p = parseInt(latinNum(form.firstChild.value), 10); if (p >= 1 && p <= dg.n) read(() => E.openText("dg", p, 0)); else toast("Type a page from 1 to " + dg.n + "."); });
    c.appendChild(form);
    dg.banis.forEach(b => c.appendChild(small(b.pa, b.en + " · page " + b.unit, () => E.openText("dg", b.unit, b.idx))));
    dg.toc.forEach(([n, p, i]) => c.appendChild(small(n, "Page " + p, () => E.openText("dg", p, i))));
  }));
  f.appendChild(fold("more", "ਭਾਈ ਗੁਰਦਾਸ · ਭਾਈ ਨੰਦ ਲਾਲ · ਅਰਦਾਸ", "Text only, no recording yet", c => { WORKS.filter(w => w.id !== "dg").forEach(w => c.appendChild(small(w.pa, w.en, () => E.openText(w.id)))); }));
  const d = SOURCES[DEFAULT_SOURCE];
  pg.appendChild(h("p", { class: "foot" }, `Text and audio from <a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.name)}</a>, Sehaj Paath by Bhagat Jaswant Singh Ji. Texts without a recording are from ${esc(sourceName("shabados"))}.`));
}

/* ---------- Search: the reader's own, in this app's clothes ---------- */
function renderSearch(el) {
  el.innerHTML = `<div class="page"><div id="searchBox"></div></div>`; const pg = el.firstChild; pg.prepend(header("Search"));
  const all = el.querySelector("#searchBox"); openSearchPanel(all); all.querySelector(".search-modes").remove();      // by words and by voice; not by meaning (Karam, 28 December)
  const inp = el.querySelector("#searchInput"), nums = h("div", { id: "numBox" }); inp.placeholder = "A line, or an Ang number";
  all.querySelector("#searchStatus").before(nums); const count = () => import("rg/numbers.js").then(m => { all.classList.toggle("by-n", m.show(nums, inp.value, small)); }).catch(() => {}); inp.addEventListener("input", count); count();
  el.querySelector("#searchMic").innerHTML = ico("mic");
  const any = btn("row big hukam", `${ico("home")}<span class="r-t"><b>Personal hukam</b><span>A shabad opened at random from Sri Guru Granth Sahib Ji</span></span>${ico("chev-r")}`, hukam);
  pg.appendChild(any); const see = () => { any.hidden = !!inp.value.trim(); }; inp.addEventListener("input", see); see();
  if (matchMedia("(hover:hover)").matches) inp.focus();
}

/* ---------- keys, on a computer ----------
   Left and right move Home's preview; Ctrl or Cmd with F opens Search, its box
   ready. Space, undo and redo are the page's own (ui.js). None of them while a
   word is being typed or a sheet is open: then Ctrl F is the browser's find. */
export function keyFor(e, { screen, sheet }) {
  const t = e.target, mod = e.ctrlKey || e.metaKey, k = String(e.key).toLowerCase();
  if (e.defaultPrevented || sheet || screen === "boot" || e.altKey || e.shiftKey || t && t.matches && t.matches("input, textarea, select, [contenteditable]")) return "";
  if (mod) return k === "f" || e.code === "KeyF" ? "search" : "";
  if (screen !== "home" || t && t.closest && t.closest(".chips, .carousel")) return "";
  return k === "arrowright" ? "next" : k === "arrowleft" ? "prev" : "";
}
addEventListener("keydown", e => {
  const what = keyFor(e, { screen: now, sheet: body.classList.contains("sheet-on") }); if (!what) return; e.preventDefault();
  if (what !== "search") { slideBy(what === "next" ? 1 : -1); return; }
  if (now === "read") { openFind(); return; } if (now !== "search") show("search"); const box = $("searchInput"); if (box) box.focus();
});

/* ---------- Yours ---------- */
function renderYours(el) {
  el.innerHTML = "";
  const pg = h("div", { class: "page" }); pg.appendChild(header("Yours")); el.appendChild(pg);
  const rows = h("div", { class: "rows" }), rv = favById(REVIEW), n = rv ? rv.items.length : 0;
  rows.appendChild(btn("row big", `<span class="r-t"><b>Review</b><span>${n ? n + (n === 1 ? " pankti" : " panktis") + " to come back to" : "Tap a word while reading and its pankti lands here"}</span></span>${ico("chev-r")}`, () => read(() => E.openFav(REVIEW))));
  getFavs().folders.filter(f => !isReview(f.id)).forEach(f => {
    const w = h("div", { class: "row-w" });
    w.appendChild(btn("row big", `<span class="r-t"><b class="pa">${esc(f.name)}</b><span>${f.items.length ? f.items.length + " saved" : "Empty"}</span></span>`, () => read(() => E.openFav(f.id))));
    w.appendChild(btn("ic edit", ico("dots"), () => import("rg/sheets.js").then(m => m.openName(f.name, "Name this folder", v => renameFolder(f.id, v), { remove: () => { const u = removeFolder(f.id); if (u) showFloat("Deleted " + f.name, [["Undo", () => restoreFolder(u)]], 7000); } })), { "aria-label": "More of " + f.name }));
    rows.appendChild(w);
  });
  rows.appendChild(btn("row add", `${ico("plus")}<span class="r-t">New folder</span>`, () => { const f = addFolder(); rename(f.name, "Name this folder", v => renameFolder(f.id, v)); }));
  pg.appendChild(rows);
  const G = goal(), more = goals().length - 1; rows.after(fold("goal", more > 0 ? "Daily goals" : "Daily goal", G ? [baniById(G.bani).en, goalOf(G.bani).sign, G.part, G.bani, more > 0 ? `, and ${more} more` : ""] : "A Bani, several times a day", goalBox, "scrYours"));
  const hs = h("section", { class: "blk hist" }); pg.appendChild(hs); renderDays(hs);
}

/* ---------- what is playing, while you are elsewhere ---------- */
let played = false;
function paintMini() {
  const on = played && now !== "read" && !!player.key; $("mini").hidden = !on; body.classList.toggle("has-mini", on); if (!on) return;
  const hd = getHead(), key = hd && headKey(hd), it = key && peekItem(key), l = it && it.lines[hd.idx];
  $("miniText").textContent = l ? cleanText(l.text) : ""; $("miniPlace").textContent = [placeName(key), ctxName()].filter(Boolean).join(" · ");
}
bus.on("audio:play", () => { played = true; paintMini(); });
["audio:pause", "head", "ctx"].forEach(ev => bus.on(ev, paintMini));
$("miniOpen").onclick = () => { show("read"); E.recenter(); }; $("miniPlay").onclick = playToggle;
