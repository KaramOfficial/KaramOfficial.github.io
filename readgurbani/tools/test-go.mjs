/* Karam, 28 December: "when you click go there, yes, it sets the Sehaj Paath to that pankti and all that, but it doesn't open that position. It should."
   Every "Go there", pressed on any screen and with a sheet open, ends on the reading page at its pankti. GR=.. GC=.. JSDOM=.. node tools/test-go.mjs */
import { boot, checker } from "./app.mjs"; const ok = checker();
const P = "gurbani-reader:", ls = { [P + "paaths"]: JSON.stringify({ list: [{ id: "p1", name: "Test", ts: 1 }], active: "p1" }) };
const press = (a, l) => { const b = [...a.d.querySelectorAll("#float .note-act")].find(x => x.textContent === l); if (!b) return false; a.press(b); return true; };
const seen = (a, key, idx) => { const el = a.S.lineEl(key, idx), r = el && el.getBoundingClientRect(); return !!r && r.top > 0 && r.top < 700; };
for (const [where, get] of [["Home", a => a.scr.show("home")], ["Library", a => a.scr.show("library")], ["Search", a => a.scr.show("search")], ["Yours", a => a.scr.show("yours")], ["the page", a => a.scr.show("read")],
  ["Settings over Home", a => { a.scr.show("home"); a.sheets.openSettings(); }], ["Settings over the page", a => { a.scr.show("read"); a.sheets.openSettings(); }]]) {
  const a = await boot({ phone: true, ls }); a.sheets = await a.imp("rg/sheets"); const sync = await a.imp("gr/sync");
  await a.scr.read(() => a.E.openTarget("a:12", 3)); await a.pass(1500); const bad = [];
  const at = (w, key, idx) => { if (a.scr.screen() !== "read") bad.push(w + ": still on " + a.scr.screen()); if (a.d.body.classList.contains("sheet-on")) bad.push(w + ": the sheet is still open"); if (!seen(a, key, idx)) bad.push(w + ": the page is not there, place " + a.head(a.store.activeCtx()) + " eye " + JSON.stringify(a.eye())); };
  /* another device's place in another reading, and in this one */
  for (const [w, ctx, key, idx] of [["another Bani", "bani:jaap", "b:jaap", 80], ["another Ang", "free", "a:300", 9]]) {
    await get(a); await a.pass(900); a.ui.showFloat([["pl-top", "You were here"], ["pl-sec", "x"]], [["Go there", () => a.E.arriveIn(ctx, key, idx)]], 20000, "place"); await a.pass(200);
    if (!press(a, "Go there")) bad.push(w + ": no card"); await a.pass(3000); at(w, key, idx); if (a.head(ctx) !== key + "/" + idx) bad.push(w + ": the place is " + a.head(ctx)); }
  /* a place that has come already: the reader's own card for it */
  await get(a); await a.pass(900); a.store.setHead("free", { mode: "ang", item: 700, idx: 6, ts: a.T }, { remote: true }); sync.offerPlace(); await a.pass(200);
  if (!press(a, "Go there")) bad.push("your latest place: no card"); await a.pass(3000); at("your latest place", "a:700", 6);
  if (!press(a, "Undo")) bad.push("no way back"); else { await a.pass(2500); if (a.scr.screen() !== "read") bad.push("Undo left the page"); }
  ok(where, !bad.length, "\n   " + bad.join("\n   ")); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 600));
}
ok.end();
