/* A Sehaj Paath's sheets (DESIGN 5l): from the dots of its row and of its card on Home. Loaded when one is asked for */
import { esc, paNum } from "gr/util.js";
import { getHead } from "gr/store.js";
import * as E from "gr/engine.js";
import { ico } from "rg/ui.js";
import { h, read } from "rg/screens.js";
import { ofPaath, paathRow, addFor } from "rg/hukams.js";
import { btn, pct, where, when, done, begun, nameOf, newName, complete, reopen, restart, remove } from "rg/paaths.js";

export function openPaath(id) {
  import("rg/sheets.js").then(S => S.open("paath", nameOf(id), b => {
    const hd = getHead("paath:" + id), d = done(id), row = (i, t, run, sub = "") => rows.appendChild(btn("row do", `${ico(i)}<span class="r-t"><b>${t}</b>${sub ? `<span>${sub}</span>` : ""}</span>`, () => { S.shut(); run(); })), rows = h("div", { class: "rows" });
    b.append(h("p", { class: "sh-sub" }, d ? `Sampooran on ${esc(when(d))} · ${where(hd)}` : where(hd)), btn("cta", d ? "Open" : begun(hd) ? "Continue" : "Begin", () => { S.shut(); read(() => E.enterCtx("paath:" + id)); }), rows);
    if (d && ofPaath(id)) rows.appendChild(paathRow(ofPaath(id), S.shut)); if (d && !ofPaath(id)) row("plus", "Add its hukam", () => setTimeout(() => addFor(id), 60)); if (d) row("undo", "Back under way", () => reopen(id), "From where it stands"); else { row("check", "Mark as Sampooran", () => complete(id)); if (begun(hd)) row("loop", "Start again", () => restart(id), "From ਅੰਗ ੧"); }
    row("edit", "Rename", () => setTimeout(() => newName(id), 60)); row("trash", "Delete", () => setTimeout(() => ask(id), 60));
  }));
}
/* asked once, by name; and Undo after */
export function ask(id, go = () => remove(id)) {
  import("rg/sheets.js").then(S => S.open("paath", `Delete ${nameOf(id)}?`, b => {
    const hd = getHead("paath:" + id); b.append(h("p", { class: "sh-sub" }, `${begun(hd) ? `It stands at ਅੰਗ ${paNum(hd.item)}, ${pct(hd)}% of the way.` : "It isn’t started."} The days you read in it stay in History.`), btn("cta", "Delete", () => { S.shut(); go(); }), btn("textbtn", "Keep it", () => S.shut()));
  }));
}
