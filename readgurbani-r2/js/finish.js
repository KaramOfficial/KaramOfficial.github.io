/* The finish (DESIGN.md 5): shown when the page is left or a Bani ends, never
   over the page. It says what was reached, once, and ends on what comes next. */
import { $, bus, paNum, ls } from "gr/util";
import { getItem, nextKey, itemPlace, angKey } from "gr/data";
import { getHead, headKey, activeCtx, lastAngCtx } from "gr/store";
import { baniById } from "gr/config";
import * as E from "gr/engine";
import { full, shutFull, openPage } from "gr/sheets";
import { h, pankti, many, fmtMin, buzz } from "r2/dom";
import { now, milestones, nitnemToday, PARTS, days, dayId, nextMark } from "r2/days";
import { ctxName } from "r2/reader";

/* what is new since it was last told: a Bani read, the day on the line, the goal, a milestone */
function fresh() {
  days(true);
  const n = now(), told = ls.get("r2-told", {}) || {}, t = told.id === n.id ? told : { id: n.id, banis: [] }, nit = nitnemToday(), out = [];
  const { fresh: marks } = milestones();
  marks.forEach(m => out.push({ rank: 3, name: m.name, say: m.say, mark: true }));
  Object.entries(nit).forEach(([id, p]) => { if (p === 100 && !t.banis.includes(id)) { t.banis.push(id); const b = baniById(id), part = PARTS.find(x => x.banis.includes(id)), k = part ? part.banis.filter(x => nit[x] === 100).length : 0; out.push({ rank: 2, bani: id, name: b.pa + ", read", say: part && part.banis.length > 1 ? `${part.name}: ${k} of ${part.banis.length}.` : "" }); } });
  if (n.met && !t.met) { t.met = 1; t.on = 1; out.push({ rank: 1, name: "The day is full", say: "" }); }
  else if (n.today && !t.on) { t.on = 1; out.push({ rank: 0, name: n.run > 1 ? n.run + " days" : "Your line has begun", say: n.run > 1 ? "Today is on your line." : "One day of Gurbani." }); }
  ls.set("r2-told", t); return { out: out.sort((a, b) => b.rank - a.rank), n, nit };
}
/* the first time r2 opens, what is already there is known, not news */
export function primeFinish() { if (!ls.get("r2-told", null)) fresh(); }

export function finishDue() {
  const { out, n, nit } = fresh(); if (!out.length) return false;
  show(out, n, nit); return true;
}
async function show(out, n, nit) {
  const top = out[0], ctx = activeCtx(), hd = getHead(ctx);
  /* what comes next: the next Bani of this part of the day, else the next pankti here */
  let go = () => openPage(() => E.recenter()), label = "Read on", pk = null, where = "";
  const bani = out.find(o => o.bani), part = bani && PARTS.find(p => p.banis.includes(bani.bani)), nb = part && part.banis.find(b => nit[b] < 100);
  try {
    if (nb) { const it = await getItem("b:" + nb); pk = it.lines.find(l => !l.hdr) || it.lines[0]; where = baniById(nb).pa; label = where; go = () => openPage(() => E.openBani(nb)); }
    else if (hd) {
      const k = headKey(hd), it = await getItem(k); let i = hd.idx + 1, key = k, li = it;
      if (i >= it.lines.length) { key = nextKey(k); li = key ? await getItem(key) : null; i = 0; }
      if (bani && hd.mode === "bani" && nit[hd.item] === 100 || !li) { const p = getHead(lastAngCtx()), a = p ? p.item : 1; li = await getItem(angKey(a)); i = p ? p.idx : 0; where = itemPlace(angKey(a)); label = "Read " + where; go = () => openPage(() => E.enterCtx(lastAngCtx())); }
      else where = itemPlace(key);
      while (li.lines[i] && li.lines[i].hdr && li.lines[i + 1]) i++;
      pk = li.lines[i];
    }
  } catch {}
  const more = [...new Set(out.slice(1).map(o => o.name).filter((x, i, a) => !/days$|begun$/.test(x)))], nx = nextMark()[0];
  full("Read today", w => {
    const f = h("div", { class: "finish" }, h("div", { class: "rail" }), h("div", { class: "draw" }), h("div", { class: "tick" }),
      h("h1", { class: top.mark ? "red" : "" }, top.name),
      h("p", { class: "more" }, [top.say, more.length ? more.join(". ") + "." : "", top.rank && n.run > 1 && !/days$/.test(top.name) ? `${n.run} days on your line.` : "", `${fmtMin(n.ms)} today.`, nx && !top.mark ? `${nx.name}: ${nx.left}.` : ""].filter(Boolean).join(" ")),
      pk ? h("div", { style: "margin:auto 0" }, h("p", { class: "note" }, "Next" + (where ? ", " + where : "")), h("div", { style: "--reader-fs:27px", html: pankti(pk) })) : h("div", { style: "margin:auto" }),
      h("div", { class: "do" }, h("button", { class: "btn", tap: go }, label), h("button", { class: "plain", tap: shutFull }, "That's all for now")));
    w.append(f);
  }, { bare: true });
  setTimeout(() => buzz(top.mark ? [10, 60, 16] : 12), 1150);
}
/* a Bani heard to its end: the session is over, so the finish comes by itself */
bus.on("r2:ended", () => setTimeout(() => { if (!document.body.classList.contains("sheet-open")) finishDue(); }, 1500));
/* on the page, the day reaching the line or its goal is one quiet glint of the margin line */
export function watchDay(glint) {
  let on = now().today, met = now().met;
  setInterval(() => { if (document.visibilityState !== "visible") return; const n = now(); if ((n.today && !on) || (n.met && !met)) { on = n.today; met = n.met; glint(); } }, 9000);
}
export { $, paNum, many, dayId, ctxName };
