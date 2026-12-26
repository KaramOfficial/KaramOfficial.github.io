/* Kept: Review, your folders, and what you have read. Also "Your line", the
   page behind the line of days. */
import { bus, cleanText, paNum, ls } from "gr/util";
import { itemPlace } from "gr/data";
import { getFavs, isReview, REVIEW, favById, addFolder, folderOrder, entryWords, paathById } from "gr/store";
import { baniById } from "gr/config";
import { sessions, summary, angSpans, kindOf, removeSession, restoreSession, clearHistory, restoreHistory } from "gr/history";
import * as E from "gr/engine";
import { showFloat } from "gr/ui";
import { full, openPage, nameSheet } from "gr/sheets";
import { h, icon, many, fmtMin, seg, set, gur } from "r2/dom";
import { ctxName } from "r2/reader";
import { now, days, dayId, GOALS, goal, setGoal, milestones, nextMark } from "r2/days";
import { nudgeBox } from "r2/nudge";

let box = null;
/* an entry's first words, the marked ones in blue */
const entryPv = e => { const mine = new Set(entryWords(e)); return gurWords(e.pv || "", mine); };
const gurWords = (t, mine) => { const s = h("span", { class: "g" }); String(t).split(/\s+/).filter(Boolean).forEach((w, i) => s.append(mine.has(i) ? h("span", { class: "blue" }, gur(cleanText(w))) : gur(cleanText(w)), " ")); return s; };
export function keptTab(el) {
  box = el || box; if (!box) return; const y = box.scrollTop, w = h("div", { class: "wrap lined" }, h("h1", { class: "screen" }, "Kept"));
  const rv = favById(REVIEW);
  w.append(h("div", { class: "h2" }, "Review"));
  if (!rv || !rv.items.length) w.append(h("p", { class: "note" }, "Tap a word twice while you read and it is kept here, to come back to."));
  else {
    const l = h("div", { class: "rows" });
    folderOrder(rv, "new").slice(0, 4).forEach(o => { const e = o.e || o; l.append(h("button", { class: "row", tap: () => openPage(() => E.openFavAt(REVIEW, e.id)) }, h("span", { class: "pa" }, entryPv(e)), h("span", { class: "note" }, itemPlace(e.parts[0].key)))); });
    l.append(h("button", { class: "row plain", tap: () => openPage(() => E.openFav(REVIEW)) }, rv.items.length > 4 ? `Read all ${rv.items.length}` : "Read them")); w.append(l);
  }
  w.append(h("div", { class: "h2" }, "Folders"));
  const fl = h("div", { class: "rows" });
  getFavs().folders.filter(f => !isReview(f.id)).forEach(f => fl.append(h("div", { class: "pair" }, h("button", { class: "row", tap: () => openPage(() => E.openFav(f.id)) }, h("span", { class: "pa", style: "font-size:20px" }, f.name), h("span", { class: "note" }, f.items.length ? many(f.items.length, "kept", "kept") : "Empty")), icon("pen", "Rename " + f.name, () => nameSheet("fav", f.id)))));
  fl.append(h("button", { class: "row plain", tap: () => { const f = addFolder(); keptTab(); nameSheet("fav", f.id); } }, "A new folder")); w.append(fl);
  w.append(h("div", { class: "h2" }, "What you have read"), ...lately(), h("button", { class: "plain", tap: historyPage }, "All of it"));
  box.textContent = ""; box.append(w); box.scrollTop = y;
}
bus.on("favs", () => { if (box && !box.hidden && document.body.classList.contains("at-home")) keptTab(); });

/* ---------- what was read ---------- */
/* seven strokes of the pen, one a day */
function lately() {
  const d = days(true), n = 7, top = Math.max(goal() * 60e3, ...Array.from({ length: n }, (_, i) => d.ms[dayId(Date.now() - i * 864e5)] || 0)), s = h("div", { class: "strokes" }); let tot = 0;
  for (let i = n - 1; i >= 0; i--) { const t = Date.now() - i * 864e5, ms = d.ms[dayId(t)] || 0; tot += ms; s.append(h("div", { "aria-label": new Date(t).toLocaleDateString("en", { weekday: "long" }) + ", " + fmtMin(ms) }, h("i", { style: `height:${Math.round(ms / top * 62)}px${ms ? "" : ";background:var(--rule)"}` }), i ? new Date(t).toLocaleDateString("en", { weekday: "narrow" }) : "Now")); }
  return [h("p", { class: "note" }, `${fmtMin(tot)} in the last seven days.`), s];
}
const HOW = { audio: "heard", follow: "recited with Follow me", hand: "read" };
const clock = t => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const day = t => dayId(t) === dayId(Date.now()) ? "Today" : dayId(t) === dayId(Date.now() - 864e5) ? "Yesterday" : new Date(t).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" });
function what(s) {
  const q = summary(s), k = kindOf(s.g), angs = angSpans(q.angs).map(([a, b]) => a === b ? paNum(a) : paNum(a) + "–" + paNum(b)).join(", ");
  if (k === "nitnem") return q.banis.map(b => { const x = baniById(b.id); return (x ? x.pa : "") + (b.done ? "" : ` ${b.pct}%`); }).join(", ");
  const nm = k === "paath" ? (paathById(s.g.slice(6)) || {}).name || s.name : k === "free" ? "" : k === "text" ? ctxName(s.g) : (favById(s.g.slice(4)) ? ctxName(s.g) : s.name) || "";
  return [nm, angs ? "ਅੰਗ " + angs : ""].filter(Boolean).join(", ") || many(q.lines, "pankti");
}
function historyPage() {
  full("What you have read", w => {
    const list = sessions(); w.append(...lately());
    if (!list.length) { w.append(h("p", { class: "note", style: "padding-top:20px" }, "Your readings will be listed here.")); return; }
    let d = "", part = null;
    list.slice(0, 120).forEach(s => {
      const dd = day(s.start); if (dd !== d) { d = dd; w.append(h("div", { class: "h2", style: "font-size:17px" }, d)); part = h("div"); w.append(part); }
      const how = Object.entries(s.how || {}).filter(([, v]) => v > s.act * .15).sort((a, b) => b[1] - a[1]).map(([m]) => HOW[m]).join(", "), more = h("div", { class: "more", hidden: true }), q = summary(s);
      const b = h("button", { class: "row", style: "border:0", "aria-expanded": "false", tap: () => { more.hidden = !more.hidden; b.setAttribute("aria-expanded", String(!more.hidden)); } }, h("span", { class: "pa", style: "font-size:19px" }, what(s)), h("span", { class: "note" }, `${clock(s.start)}, ${s.act < 60e3 ? "under a minute" : fmtMin(s.act)}${how ? ", " + how : ""}`));
      const go = (p, t) => p ? h("button", { class: "text-btn", style: "margin-right:22px", tap: () => openPage(() => E.arriveIn(s.ctx && s.g !== "nitnem" ? s.ctx : p.key.startsWith("b:") ? "bani:" + p.key.slice(2) : "free", p.key, p.idx)) }, t) : null;
      more.append(h("p", { class: "note" }, `${many(q.lines, "pankti")}${s.from ? `, from ${itemPlace(s.from.key)} to ${itemPlace((s.to || s.from).key)}` : ""}.`));
      if (s.to && s.to.pv) more.append(h("p", { class: "g", style: "font-size:20px" }, gur(cleanText(s.to.pv))));
      (s.jl || []).slice(0, 6).forEach(j => { if (j.from && j.to) more.append(h("p", { class: "note" }, `${clock(j.t)}: ${itemPlace(j.from.key)} to ${itemPlace(j.to.key)}${j.back ? " and back" : ""}`)); });
      more.append(go(s.to, "Go on from its end"), go(s.from, "From its start") || "", h("button", { class: "text-btn", tap: () => { const u = removeSession(s.id); historyPage(); showFloat("Removed", [["Undo", () => { restoreSession(u); historyPage(); }]], 7000); } }, "Remove"));
      part.append(h("div", { class: "sess" }, b, more));
    });
    w.append(h("button", { class: "plain", style: "margin-top:22px", tap: () => { const u = clearHistory(); historyPage(); showFloat("What you have read is cleared. Your line stays.", [["Undo", () => { restoreHistory(u); historyPage(); }]], 9000); } }, "Clear all of it"));
  });
}

/* ---------- your line ---------- */
export function linePage() {
  full("Your line", w => {
    const n = now(), d = days(true), g = h("div", { class: "weeks" }), today = new Date(), first = new Date(today); w.classList.add("lined"); w.append(h("div", { class: "rail" }));
    first.setDate(first.getDate() - ((today.getDay() + 6) % 7) - 35);
    ["M", "T", "W", "T", "F", "S", "S"].forEach(x => g.append(h("span", {}, x)));
    for (let i = 0; i < 42; i++) { const t = new Date(first); t.setDate(first.getDate() + i); const id = dayId(t), st = n.state[id], isT = id === n.id; g.append(h("span", { "aria-label": t.toLocaleDateString("en", { day: "numeric", month: "long" }) + (st === "on" ? ", read" : st === "spare" ? ", a spare day" : "") }, h("i", { class: id > n.id ? "none" : isT && !n.met ? "part" : st || "", style: isT ? `--p:${n.today ? Math.max(12, n.pct) : 0}%` : null }))); }
    w.append(h("p", { style: "font-size:34px;line-height:1.2;font-weight:600;padding-top:12px" }, n.run ? many(n.run, "day") : "Not begun"),
      h("p", { class: "note" }, n.run ? `${n.best > n.run ? `Your longest is ${n.best}. ` : ""}${n.spares === 1 ? "One spare day" : n.spares ? "Two spare days" : "No spare day"} in hand.` : "Read for a minute and it begins."), g,
      h("p", { class: "note" }, "A minute of reading, or eight panktis, puts a day on the line. Miss a day and a spare fills it by itself; every seven days earn another, two at most."));
    w.append(h("div", { class: "set", style: "margin-top:20px" }, h("span", { class: "lab" }, "A full day", h("span", { class: "note" }, "Minutes. It fills today's part of the line; missing it costs nothing.")), seg(GOALS.map(x => [x, String(x)]), goal(), v => { setGoal(v); bus.emit("r2:goal"); }, "Minutes a day")));
    w.append(nudgeBox());
    const m = milestones().got, nx = nextMark(); w.append(h("div", { class: "h2" }, "Marks"));
    nx.forEach(x => w.append(h("div", { class: "mile next" }, h("b", {}, x.name), h("span", {}, x.left), h("i", { class: "t" }))));
    const got = Object.values(m).sort((a, b) => b.t - a.t);
    got.forEach(x => w.append(h("div", { class: "mile" }, h("div", {}, h("b", { class: "red" }, x.name), h("div", { class: "note" }, x.say)), x.t ? h("span", { class: "note" }, new Date(x.t).toLocaleDateString("en", { day: "numeric", month: "short" })) : null, h("i", { class: "t" }))));
    void d;
  });
}
export { set, ls };
