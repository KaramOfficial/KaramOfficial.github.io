/* Today and Find, and the four places at the foot of the screen. */
import { $, bus, paNum, cleanText, ls } from "gr/util";
import { player } from "gr/audio";
import { getItem, peekItem, itemPlace, angKey } from "gr/data";
import { lineEl } from "gr/stream";
import { BANIS, baniById, baniDataUrl } from "gr/config";
import { WORKS, SGGS_BANIS } from "gr/texts";
import { getPaaths, addPaath, getHead, headKey, activeCtx } from "gr/store";
import * as E from "gr/engine";
import { openSurface, closeSurface } from "gr/nav";
import { h, ico, icon, pankti, many, fmtMin, gur } from "r2/dom";
import { ctxName, placeName } from "r2/reader";
import { openPage, showPage, openSearch, nameSheet, settingsPage } from "gr/sheets";
import { granthLine } from "r2/granth";
import { now, nitnemToday, PARTS, inPart, dueBani, paathNow, dayId } from "r2/days";
import { finishDue } from "r2/finish";
import { feedTab, feedLeave } from "r2/feed";
import { keptTab, linePage } from "r2/kept";

const body = document.body, today = $("t-today");
let tab = "today";
export const segL = pct => h("i", { class: "seg-l" + (pct >= 100 ? " done" : ""), html: `<i style="--p:${pct}%"></i>` });

/* ---------- Today ---------- */
let mins = {};                                                  // each Bani's length, once its file is here
const sayMin = id => mins[id] ? Math.round(mins[id] / 60) + " min" : "";
function daysRow() {
  const n = now(), past = h("div", { class: "past" });
  for (let i = 7; i >= 1; i--) past.append(h("i", { class: n.state[dayId(Date.now() - i * 864e5)] || "" }));
  const big = n.run ? many(n.run, "day") : "Today";
  const note = !n.today ? (n.run ? "One pankti read today carries it on." : n.best > 1 ? `A new line starts with one reading. Your longest is ${n.best} days.` : "Read a minute and your line begins.")
    : n.met ? `${fmtMin(n.ms)} today. The day is full.` : n.ms < 6e4 ? `On your line. ${n.goal} minutes make a full day.` : `${fmtMin(n.ms)} of ${n.goal} today.`;
  return h("button", { class: "row days", "aria-label": `Your line: ${big}. ${note}`, tap: linePage }, h("span", { class: "big" + (n.today ? "" : " ") }, big), h("span", { class: "note" }, note), past, segL(n.pct));
}
/* the one next step: the Bani of this hour if it is usually read now and is still unread, else where you stopped */
export function nextStep() {
  const act = activeCtx(), due = dueBani(), hd = getHead(act);
  if (due && act !== "bani:" + due && player.paused) {
    const recent = hd && Date.now() - (hd.ts || 0) < 45 * 60e3;            // still in the middle of something
    if (!recent) return { ctx: "bani:" + due, due: true };
  }
  /* a look at a pankti elsewhere doesn't take the Sehaj Paath's place here for long */
  if (act === "free" && player.paused && hd && Date.now() - (hd.ts || 0) > 45 * 60e3) {
    const p = getPaaths().list.map(x => ({ c: "paath:" + x.id, h: getHead("paath:" + x.id) })).filter(o => o.h && (o.h.ts || 0) > Date.now() - 7 * 864e5 && (o.h.item > 1 || o.h.idx)).sort((a, b) => b.h.ts - a.h.ts)[0];
    if (p) return { ctx: p.c, due: true };
  }
  return { ctx: act, due: false };
}
let heroAt = null;
async function hero(box) {
  const st = nextStep(), ctx = st.ctx, hd = getHead(ctx), key = hd ? headKey(hd) : ctx.startsWith("bani:") ? "b:" + ctx.slice(5) : "a:1", idx = hd ? hd.idx : 0;
  heroAt = { ctx, key, idx };
  const it = await getItem(key).catch(() => null); if (!heroAt || heroAt.key !== key) return;
  if (!it || !it.lines.length) { box.textContent = ""; box.append(h("p", { style: "padding:20px 0" }, it ? "Nothing kept here yet." : "Your page needs a connection the first time."), h("button", { class: "btn", tap: () => openPage() }, "Open the page")); return; }
  const from = Math.min(idx, it.lines.length - 1), fresh = !hd || (hd.ts || 0) <= 1;
  const on = !player.paused && activeCtx() === ctx, name = ctx.startsWith("bani:") ? baniById(key.slice(2)).pa : ctxName(ctx);
  const lines = h("button", { class: "open", "aria-label": "Open " + name, tap: () => open(false), html: it.lines.slice(from, from + 6).map(l => pankti(l)).join("") });
  const open = async listen => {
    const same = activeCtx() === ctx, p = lines.querySelector(".gline");
    if (listen && on) { player.pause(); render(); return; }
    if (same) await fly(p, key, idx, () => E.recenter());
    else await openPage(() => E.enterCtx(ctx));
    if (listen) E.playFromHead();
  };
  box.textContent = "";
  box.append(
    h("div", { class: "who" }, h("span", {}, name, " ", h("span", { class: "red" }, ctx.startsWith("bani:") ? "" : placeName(key))), h("span", { class: "note" }, st.due ? (ctx.startsWith("bani:") ? "Now" : "") : fresh ? "Begin here" : "")),
    lines,
    h("div", { class: "do" }, h("button", { class: "btn", html: ico(on ? "pause" : "play") + (on ? "Pause" : it.segs.length ? "Listen" : "Read"), tap: () => open(!!it.segs.length) }),
      st.due ? h("button", { class: "text-btn", tap: () => openPage() }, "Or go on in " + (itemPlace(headKey(getHead() || { mode: "ang", item: 1 })) || ctxName())) : null));
}
/* the pankti stays under the eye while the page arrives around it */
async function fly(p, key, idx, go) {
  const r0 = p.getBoundingClientRect(), el0 = lineEl(key, idx);
  if (!el0) { await openPage(go); return; }
  const f = p.cloneNode(true); f.classList.add("fly"); f.style.cssText = `left:${r0.left}px;top:${r0.top}px;width:${r0.width}px`; document.body.append(f);
  E.app.manualHold = false; const { placeLine } = await import("gr/camera"); placeLine(key, idx); showPage();
  const el = lineEl(key, idx), r1 = el.getBoundingClientRect(); el.style.visibility = "hidden";
  f.getBoundingClientRect(); f.style.transform = `translate(${r1.left - r0.left}px,${r1.top - r0.top}px)`;
  setTimeout(() => { el.style.visibility = ""; f.remove(); }, matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 390);
}
function nitnem() {
  const t = nitnemToday(), out = [h("div", { class: "h2" }, "ਨਿਤਨੇਮ")];
  const row = id => { const b = baniById(id), p = t[id], hd = getHead("bani:" + id), mid = p > 0 && p < 100;
    return h("button", { class: "row", tap: () => openPage(() => p >= 100 ? E.openTarget("b:" + id, 0) : E.openBani(id)) }, h("span", { class: "pa" }, b.pa), h("span", { class: "note" }, [b.en, p >= 100 ? "read today" : mid ? p + "% read" : sayMin(id)].filter(Boolean).join(" · ")), segL(p)); };
  PARTS.forEach(p => { out.push(h("div", { class: "part" + (inPart(p) ? " now" : "") }, p.name + (inPart(p) ? ", now" : ""))); p.banis.forEach(b => out.push(row(b))); });
  const rest = BANIS.map(b => b.id).filter(id => !PARTS.some(p => p.banis.includes(id)));
  out.push(h("div", { class: "part" }, "At any time")); rest.forEach(b => out.push(row(b)));
  return out;
}
const dateSay = t => new Date(t).toLocaleDateString("en", { day: "numeric", month: "long", ...(t - Date.now() > 300 * 864e5 ? { year: "numeric" } : {}) });
function paaths() {
  const out = [h("div", { class: "h2" }, "ਸਹਜ ਪਾਠ")], act = activeCtx();
  getPaaths().list.forEach(p => {
    const s = paathNow(p.id);
    out.push(h("div", { class: "pair", style: "position:relative" }, h("button", { class: "row", tap: () => openPage(() => E.enterCtx("paath:" + p.id)) },
      h("span", { class: "pa" }, p.name, s.begun ? h("span", { class: "red" }, "  ਅੰਗ " + paNum(s.ang)) : ""),
      h("span", { class: "note" }, !s.begun ? "Not begun" : s.done ? `${s.raag[2]}. At your pace, complete around ${dateSay(s.done)}.` : `${s.raag[2]}, ${many(s.left, "Ang")} to its end`), segL(s.pct)), icon("pen", "Rename " + p.name, () => nameSheet("paath", p.id))));
  });
  out.push(h("div", { class: "do", style: "display:flex;gap:22px" }, h("button", { class: "text-btn", tap: () => { const p = addPaath(); render(); nameSheet("paath", p.id); } }, "Begin another"), act !== "free" ? h("button", { class: "text-btn", tap: () => openPage(() => E.enterCtx("free")) }, "Read without a Paath") : null));
  return out;
}
export function render() {
  if (tab !== "today") return;
  const y = today.scrollTop, w = h("div", { class: "wrap lined" }, h("div", { class: "rail" })), box = h("section", { class: "hero" });
  w.append(icon("gear", "Settings", settingsPage, "gear"), daysRow(), box, ...nitnem(), ...paaths());
  const old = today.querySelector(".hero"); if (old) box.style.minHeight = old.offsetHeight + "px";
  hero(box).then(() => { box.style.minHeight = ""; });
  today.textContent = ""; today.append(w); today.scrollTop = y;
}

/* ---------- Find ---------- */
function findTab() {
  const el = $("t-find"); if (el.firstChild) return;
  const w = h("div", { class: "wrap lined" }), hd = getHead("free"), row = (pa, note, tap) => h("button", { class: "row", tap }, h("span", { class: "pa", style: "font-size:19px" }, pa), h("span", { class: "note" }, note));
  const start = (() => { const a = getHead(); return a && a.mode === "ang" ? a.item : hd ? hd.item : 1; })();
  w.append(h("h1", { class: "screen" }, "Find"),
    h("button", { class: "field", html: ico("search") + "A line, a word, or what it means", tap: openSearch }),
    h("div", { class: "h2" }, "ਸ੍ਰੀ ਗੁਰੂ ਗ੍ਰੰਥ ਸਾਹਿਬ ਜੀ"), granthLine({ start, read: a => openPage(() => E.gotoItem(angKey(a))) }));
  const more = h("div", { class: "rows" });
  SGGS_BANIS.forEach(b => more.append(row(b.pa, `${b.en} · ਅੰਗ ${paNum(b.ang)}`, () => openPage(() => E.openTarget(angKey(b.ang), b.idx || 0)))));
  const dg = WORKS.find(x => x.id === "dg"), d = h("div", { class: "rows" });
  d.append(row("Where you left it", "ਪੰਨਾ " + paNum((() => { const x = getHead("text:dg"); return x ? x.item.split(":")[1] : 1; })()), () => openPage(() => E.openText("dg"))));
  dg.banis.forEach(b => d.append(row(b.pa, `${b.en} · ਪੰਨਾ ${paNum(b.unit)}`, () => openPage(() => E.openText("dg", b.unit, b.idx)))));
  dg.toc.forEach(([n, p, i]) => d.append(row(n, "ਪੰਨਾ " + paNum(p), () => openPage(() => E.openText("dg", p, i)))));
  const o = h("div", { class: "rows" }); WORKS.filter(x => x.id !== "dg").forEach(x => o.append(row(x.pa, x.en, () => openPage(() => E.openText(x.id)))));
  const fold = (t, note, list) => { list.hidden = true; const b = h("button", { class: "row", "aria-expanded": "false", tap: () => { list.hidden = !list.hidden; b.setAttribute("aria-expanded", String(!list.hidden)); } }, h("span", { class: "pa" }, t), h("span", { class: "note" }, note)); return [b, list]; };
  w.append(h("div", { class: "h2" }, "More to read"), h("div", { class: "rows list" }, ...fold("Banis in the Granth", "Where each begins, with its recording", more), ...fold(dg.pa, "1428 pages, text only so far", d), ...fold("Bhai Gurdas, Bhai Nand Lal, Ardas", "Text only so far", o)));
  el.append(w);
}

/* ---------- the four places ---------- */
export function go(t) {
  if (tab === "feed" && t !== "feed") feedLeave();
  tab = t;
  ["today", "feed", "find", "kept"].forEach(x => { $("t-" + x).hidden = x !== t; });
  $("tabs").querySelectorAll("button").forEach(b => { const on = b.dataset.t === t; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  if (t === "today") { closeSurface("tab"); render(); } else openSurface("tab", () => go("today"));
  if (t === "feed") feedTab($("t-feed")); if (t === "find") findTab(); if (t === "kept") keptTab($("t-kept"));
  mini();
}
$("tabs").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.t === tab) { const el = $("t-" + tab); el.scrollTo({ top: 0, behavior: "smooth" }); } else go(b.dataset.t); };
bus.on("r2:home", came => { if (!body.classList.contains("at-home")) return; if (came) go(tab); else if (tab === "kept") keptTab($("t-kept")); else render(); if (came) { today.scrollTop = 0; finishDue(); } mini(); });
bus.on("r2:page", () => { feedLeave(); mini(); });
["paaths", "ctx"].forEach(e => bus.on(e, () => { if (body.classList.contains("at-home") && tab === "today") soon(); }));
let sT = 0; const soon = () => { clearTimeout(sT); sT = setTimeout(render, 60); };
bus.on("r2:font", () => { if (tab === "today") render(); });
/* listening goes on while you look around */
function mini() {
  const m = $("mini"), on = body.classList.contains("at-home") && !player.paused && tab !== "today"; m.classList.toggle("on", on); if (!on) return;
  const hd = getHead(), it = hd && peekItem(headKey(hd)), l = it && it.lines[hd.idx];
  m.textContent = ""; m.append(h("span", { class: "g" }, l ? gur(cleanText(l.text)) : itemPlace(player.key)), h("b", {}, "Pause"));
}
$("mini").onclick = e => { if (e.target.tagName === "B") player.pause(); else openPage(() => E.recenter()); };
["audio:play", "audio:pause", "head"].forEach(e => bus.on(e, () => { if (body.classList.contains("at-home")) { mini(); if (tab === "today" && e !== "head") render(); } }));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && body.classList.contains("at-home") && tab === "today") render(); });

/* each Bani's length, and its text ready for no connection, fetched once the app is quiet */
export function warm() {
  mins = ls.get("r2-mins", {}) || {}; let i = 0;
  const next = () => { const b = BANIS[i++]; if (!b) { ls.set("r2-mins", mins); if (body.classList.contains("at-home")) render(); return; }
    (peekItem("b:" + b.id) ? Promise.resolve(peekItem("b:" + b.id)) : fetch(baniDataUrl(b)).then(r => r.json()).then(j => ({ duration: j.d }))).then(it => { mins[b.id] = it.duration; }, () => {}).then(() => setTimeout(next, 40)); };
  if (Object.keys(mins).length < BANIS.length) next();
}

