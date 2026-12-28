/* Sehaj Paaths: which are under way, which are complete, which are deleted (DESIGN 5l, SPEC 15). The reader's own list and
   places stay as they are, since the Gurbani Reader on the same account shows them too: what is said here lies over them,
   on this device and in a field of its own on the account (goalsync.js).
     rg-paaths  {id: {d: completed when, g: deleted when, t: said when}}   0 is no; the later word on a Paath wins */
import { bus, esc, ls, paNum } from "gr/util.js";
import { player } from "gr/audio.js";
import { ANG_MAX } from "gr/config.js";
import { getPaaths, paathById, addPaath, renamePaath, activeCtx, setActiveCtx, lastAngCtx, getHead } from "gr/store.js";
import * as E from "gr/engine.js";
import { switching, arrived } from "rg/switch.js";
import { said } from "rg/days.js";
import { ico, showFloat } from "rg/ui.js";
import { h, read, rename } from "rg/screens.js";
import { partOf } from "rg/raags.js";

const clean = x => { const o = {}; for (const k in x && typeof x === "object" ? x : {}) { const v = x[k]; if (v && v.t > 0) o[k] = { d: +v.d || 0, g: +v.g || 0, t: +v.t }; } return o; };
export function merge(a, b) { const o = clean(a), q = clean(b); for (const k in q) if (!o[k] || q[k].t > o[k].t || q[k].t === o[k].t && JSON.stringify(q[k]) > JSON.stringify(o[k])) o[k] = q[k]; return Object.fromEntries(Object.entries(o).sort(([x], [y]) => x < y ? -1 : 1)); }
let P = clean(ls.get("rg-paaths", null));
export const paathState = () => P, gone = id => !!(P[id] && P[id].g), done = id => P[id] && !P[id].g ? P[id].d : 0;
export const under = () => getPaaths().list.filter(p => !gone(p.id) && !done(p.id)), completed = () => getPaaths().list.filter(p => done(p.id)).sort((a, b) => done(b.id) - done(a.id));
/* begun: further than its first pankti (one started again stands there) */
export const begun = hd => !!(hd && hd.ts > 1 && (hd.item > 1 || hd.idx > 0));
function put(id, x) { const w = P[id]; P = merge(P, { [id]: { d: w ? w.d : 0, g: w ? w.g : 0, ...x, t: Math.max(Date.now(), w ? w.t + 1 : 0) } }); ls.set("rg-paaths", P); bus.emit("paaths"); bus.emit("paath-said"); }
/* from the account. One deleted elsewhere while it is being read here stays on the page until that is left */
export function takePaaths(x) { const m = merge(P, x); if (JSON.stringify(m) === JSON.stringify(P)) return; P = m; ls.set("rg-paaths", P); if (document.body.dataset.screen !== "read") stray(); bus.emit("paaths"); }
const stray = () => { const c = activeCtx(); if (c.startsWith("paath:") && gone(c.slice(6))) leave(c); };
/* the reading that is open, or the one an Ang would open in, is no longer this Paath */
async function leave(ctx) {
  const a = activeCtx(); if (a === ctx) { if (!player.paused) player.pause(); await E.enterCtx("free"); return true; }
  if (lastAngCtx() === ctx) { const s = switching(); setActiveCtx("free"); setActiveCtx(a); if (!s) arrived(); } return false;
}
if (activeCtx().startsWith("paath:") && gone(activeCtx().slice(6))) setActiveCtx("free");

/* ---------- what can be done with one ---------- */
const nameOf = id => (paathById(id) || {}).name || "";
async function change(id, x, words, ms = 8000) {
  const w = P[id] || { d: 0, g: 0 }, was = { d: w.d, g: w.g }, ctx = "paath:" + id, open = x.d || x.g ? await leave(ctx) : false; put(id, x);
  showFloat(words, [["Undo", () => { put(id, was); if (open && activeCtx() === "free") E.enterCtx(ctx); }]], ms, "paath");
}
export const complete = id => change(id, { d: Date.now() }, nameOf(id) + " is complete");
export const reopen = id => change(id, { d: 0 }, nameOf(id) + " is under way again");
export const remove = id => change(id, { g: Date.now() }, "Deleted " + nameOf(id), 10000);
export async function restart(id) {
  const ctx = "paath:" + id, hd = getHead(ctx), was = hd && { ...hd }, here = async to => { await E.unassign(id, to); if (activeCtx() === ctx) { if (!player.paused) player.pause(); await E.enterCtx(ctx); } bus.emit("paaths"); };
  await here(null); showFloat(nameOf(id) + " is back at ਅੰਗ ੧", [["Undo", () => here(was)]], 8000, "paath");
}
const newName = id => rename(nameOf(id), "Name this Sehaj Paath", v => { const err = renamePaath(id, v); return err && getPaaths().list.some(p => p.id !== id && gone(p.id) && p.name.toLowerCase() === v.trim().toLowerCase()) ? "A Paath you deleted had that name. Choose another." : err; });
export function another() { const n = addPaath(); newName(n.id); }

/* ---------- its sheet, from the dots of its row and of its card on Home ---------- */
const btn = (cls, html, run, more = {}) => h("button", { class: cls, on: { click: run }, ...more }, html);
const pct = hd => begun(hd) ? Math.max(1, Math.min(99, Math.floor((hd.item - 1) / (ANG_MAX - 1) * 100))) : 0;
const where = hd => begun(hd) ? `ਅੰਗ ${paNum(hd.item)} · ${pct(hd)}%` : "Not started";
const when = t => { const d = new Date(t); return said(d, { month: "short", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };
export function openPaath(id) {
  import("rg/sheets.js").then(S => S.open("paath", nameOf(id), b => {
    const hd = getHead("paath:" + id), d = done(id), row = (i, t, run, sub = "") => rows.appendChild(btn("row do", `${ico(i)}<span class="r-t"><b>${t}</b>${sub ? `<span>${sub}</span>` : ""}</span>`, () => { S.shut(); run(); })), rows = h("div", { class: "rows" });
    b.append(h("p", { class: "sh-sub" }, d ? `Completed ${esc(when(d))} · ${where(hd)}` : where(hd)), btn("cta", d ? "Open" : begun(hd) ? "Continue" : "Begin", () => { S.shut(); read(() => E.enterCtx("paath:" + id)); }), rows);
    if (d) row("undo", "Back under way", () => reopen(id), "From where it stands"); else { row("check", "Mark complete", () => complete(id)); if (begun(hd)) row("loop", "Start again", () => restart(id), "From ਅੰਗ ੧"); }
    row("edit", "Rename", () => setTimeout(() => newName(id), 60)); row("trash", "Delete", () => setTimeout(() => ask(id), 60));
  }));
}
/* asked once, by name; and Undo after */
export function ask(id, go = () => remove(id)) {
  import("rg/sheets.js").then(S => S.open("paath", `Delete ${nameOf(id)}?`, b => {
    const hd = getHead("paath:" + id); b.append(h("p", { class: "sh-sub" }, `${begun(hd) ? `It stands at ਅੰਗ ${paNum(hd.item)}, ${pct(hd)}% of the way.` : "It isn’t started."} The days you read in it stay in History.`), btn("cta", "Delete", () => { S.shut(); go(); }), btn("textbtn", "Keep it", () => S.shut()));
  }));
}

/* ---------- its part of the Library ---------- */
export const summary = () => { const n = under().filter(p => begun(getHead("paath:" + p.id))).length, d = completed().length; return [n ? n + " under way" : "None under way", d ? d + " complete" : ""].filter(Boolean).join(" · "); };
export function paathRows(c) {
  let Sw = null; import("rg/swipe.js").then(m => { Sw = m; }, () => {}); c.classList.add("sw-list");
  const row = p => {
    const hd = getHead("paath:" + p.id), d = done(p.id), w = h("div", { class: "row-w sw", "data-hold": true }), r = begun(hd) ? partOf(hd.item) : null;
    const acts = h("div", { class: "sw-acts" }), act = (i, t, run) => acts.appendChild(btn("", ico(i) + `<span>${t}</span>`, run));
    act(d ? "undo" : "check", d ? "Reopen" : "Complete", () => d ? reopen(p.id) : away(() => complete(p.id)));
    act("trash", "Delete", () => { if (Sw) Sw.shut(); ask(p.id, () => away(() => remove(p.id))); });
    const away = f => Sw && w.isConnected ? Sw.leave(w, f) : f();
    w.append(btn("row", `<span class="r-t"><b class="${/[\u0A00-\u0A7F]/.test(p.name) ? "pa" : ""}">${esc(p.name)}</b><span>${d ? "Completed " + esc(when(d)) + (hd && hd.item < ANG_MAX ? " · ਅੰਗ " + paNum(hd.item) : "") : r ? `ਅੰਗ ${paNum(hd.item)} · <b class="pa">${esc(r[0])}</b>` : "Not started"}</span></span>${!d && r ? `<span class="st">${pct(hd)}%</span>` : ""}`, () => read(() => E.enterCtx("paath:" + p.id)), { "data-k": "paath:" + p.id }),
      acts, btn("ic day-m", ico("dots"), () => openPaath(p.id), { "aria-label": "More of " + p.name, "data-k": "more:paath:" + p.id }));
    return w;
  };
  const at = p => { const x = getHead("paath:" + p.id); return begun(x) ? x.ts : 0; };
  under().sort((a, b) => at(b) - at(a)).forEach(p => c.appendChild(row(p))); c.appendChild(btn("row add", `${ico("plus")}<span class="r-t">Another Sehaj Paath</span>`, another, { "data-k": "paath:add" }));
  const D = completed(); if (D.length) { c.appendChild(h("h3", { class: "p-done" }, "Complete")); D.forEach(p => c.appendChild(row(p))); }
}
