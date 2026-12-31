/* A reading's details, from its row in History (histday.js): fetched when one is opened */
import { esc } from "gr/util.js";
import { ico } from "rg/ui.js";
import { h } from "rg/screens.js";
import { dayOf, said } from "rg/days.js";
import { btn } from "rg/paaths.js";
import { dayName, long, timeOf, where, line, there, remove } from "rg/histday.js";

const clock = t => said(t, { hour: "numeric", minute: "2-digit" });
/* a reading's details: on from there, that day's other places, and out of the day with it */
export function details(day, g, name, list, P, Of) {
  import("rg/sheets.js").then(S => S.open("reading", name, b => {
    b.appendChild(h("p", { class: "sh-sub" }, `${esc(dayName(day))} · ${long(timeOf(list))}`)); if (P.main) b.appendChild(btn("cta", "Open where you left off", () => { S.shut(); there(g, P.main); }));
    const rows = (t, ps) => { if (!ps.length) return; b.appendChild(h("h3", {}, t)); const c = h("div", { class: "rows" }); ps.forEach(p => { const r = btn("row pk", `<span class="r-t"><b class="gb"></b><span>${esc(where(p))} · ${clock(p.s.start)}</span></span>`, () => { S.shut(); there(g, p); }); line(r.querySelector("b"), p); c.appendChild(r); }); b.appendChild(c); };
    rows(P.read.length > 1 ? "Read that day" : "Read", P.read); rows("Passed by", P.passed.slice(0, 12)); Of.forEach(x => { if (x.sung) x.sung(b, day, g, S.shut); if (x.was) x.was(b, P.main, S.shut); });
    b.appendChild(btn("textbtn", ico("trash") + "Take it out of " + (day === dayOf() ? "today" : "this day"), () => { S.shut(); remove(list, day, name + " is out of " + (day === dayOf() ? "today" : dayName(day))); }));
  }));
}
