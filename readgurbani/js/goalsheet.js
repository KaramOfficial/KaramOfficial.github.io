/* The sheets of Yours (DESIGN 5m), fetched when one is asked for: a goal, a new goal; and what a folder's own page can do with the folder */
import { bus, esc, latinNum, clamp } from "gr/util.js";
import { BANIS, baniById } from "gr/config.js";
import { favById, renameFolder, removeFolder, restoreFolder } from "gr/store.js";
import { ico, showFloat } from "rg/ui.js";
import { h, read, show, openBani, dayField, rename } from "rg/screens.js";
import { open, shut, again } from "rg/sheets.js";
import { placeOf } from "rg/today.js";
import { goal as goalOf, goals, goalTotal, goalSince, setGoal, setGoalSince, stopGoal, changeDone, countOf } from "rg/goal.js";
import { dayOf, noonOf, said } from "rg/days.js";

const btn = (cls, html, run, more = {}) => h("button", { class: cls, on: { click: run }, ...more }, html);
/* a number with a minus and a plus, that can also be typed */
function step(name, v, lo, hi, put) {
  const r = h("div", { class: "set" }, `<div><b>${name}</b></div>`), s = h("div", { class: "step" }), n = h("input", { class: "step-n", inputmode: "numeric", autocomplete: "off", maxlength: "3", "aria-label": name }); n.value = v;
  n.addEventListener("focus", () => n.select()); n.addEventListener("change", () => { const x = parseInt(latinNum(n.value), 10); put(isNaN(x) ? v : clamp(x, lo, hi)); });
  s.append(btn("ic", ico("minus"), () => put(v - 1), { "aria-label": name + ": one fewer", disabled: v <= lo }), n, btn("ic", ico("plus"), () => put(v + 1), { "aria-label": name + ": one more", disabled: v >= hi })); r.appendChild(s); return r;
}
const go = id => { shut(); read(() => openBani(id)); };
export function goal(id) {
  const b = baniById(id); if (!goalOf(id)) return;
  open("goal", b.pa, c => {
    const G = goalOf(id); if (!G) return; const since = goalSince(id), t = noonOf(since), y = new Date(t).getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}, all = goalTotal(id);
    c.append(h("p", { class: "sh-sub" }, `${all} read in all`), btn("cta", G.reached ? "Read it again" : `${placeOf(id).idx ? "Continue" : "Begin"} ${G.round}/${G.n}`, () => go(id)),
      step("Read today", G.done, 0, 999, v => { const by = v - countOf(dayOf(), id); if (by) changeDone(by, dayOf(), id); else again("goal"); }), step("Times a day", G.n, 1, 108, v => { v === G.n ? again("goal") : setGoal({ bani: id, n: v }); }));
    const r = h("div", { class: "set" }, "<div><b>Began</b></div>"); r.appendChild(dayField(said(t, { weekday: "long", month: "short", day: "numeric", ...y }), since, d => { if (d === since) return; setGoalSince(d, id); showFloat("Began " + said(noonOf(d), { month: "short", day: "numeric" }), [["Undo", () => setGoalSince(since, id)]], 7000, "goal"); }, { title: "The day the goal began" }));
    c.append(r, btn("textbtn", ico("trash") + "Stop this goal", () => { shut(); const was = stopGoal(id); showFloat(b.en + " is no goal now", [["Undo", () => setGoal(was)]], 7000, "goal"); }));
  });
}
bus.on("goal", () => again("goal"));
/* a new one: which Bani, how many times */
export function fresh() {
  const left = BANIS.filter(b => !goals().some(G => G.bani === b.id)); let id = (left[0] || {}).id, n = 5;
  open("new-goal", "A new goal", c => {
    if (!left.length) { c.appendChild(h("p", { class: "sh-sub" }, "Every Bani is a goal already.")); return; }
    const p = h("div", { class: "chips wrap", role: "group", "aria-label": "Which Bani" }); left.forEach(b => p.appendChild(btn("chip pa" + (b.id === id ? " on" : ""), esc(b.pa), () => { id = b.id; again("new-goal"); }, { "aria-pressed": b.id === id ? "true" : "false", "aria-label": b.en })));
    const done = countOf(dayOf(), id), k = Math.min(done + 1, n);
    c.append(p, step("Times a day", n, 1, 108, v => { n = v; again("new-goal"); }), btn("cta", `${placeOf(id).idx ? "Continue" : "Begin"} ${k}/${n}`, () => { setGoal({ bani: id, n }); go(id); }));
  });
}
/* a folder, from its own page */
export const nameIt = id => rename(favById(id).name, "Name this folder", v => renameFolder(id, v));
export function deleteIt(id) { const name = favById(id).name; show("yours"); const u = removeFolder(id); if (u) showFloat("Deleted " + esc(name), [["Undo", () => restoreFolder(u)]], 7000); }
