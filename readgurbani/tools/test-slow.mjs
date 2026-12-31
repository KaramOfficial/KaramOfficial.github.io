/* A far jump to a page that is slow to come has its Undo too, once it is there (SPEC 6.1; Karam, 30 December: "sometimes when I legit jump far it doesn't show"); a near one has none, and nothing comes up later. GR GC JSDOM */
import { boot, checker } from "./app.mjs"; const ok = checker();
for (const wait of [0, 700, 1500, 4000]) {
  const a = await boot({ phone: true }), net = globalThis.fetch; a.scr.read(() => a.E.openTarget("a:30", 3)); await a.pass(6000); a.ui.setBars(false); const up = () => !a.$("#undoBtn").hidden, S = `the page comes after ${wait} ms: `; await a.pass(5000);
  globalThis.fetch = async (...x) => { if (wait) await new Promise(r => setTimeout(r, wait)); return net(...x); };
  const go = a.E.openTarget("a:500", 3); await a.pass(wait + 3000); ok(S + "gone there, Undo is up", a.head() === "a:500/3" && up(), a.head() + " " + up()); a.press("#undoBtn"); await a.pass(3000 + wait); ok(S + "and goes back", a.head() === "a:30/3", a.head()); await a.pass(6000); a.ui.setBars(false); await a.pass(5000);
  /* near: none, nor when something else is opened later */
  a.E.openTarget("a:30", 6); await a.pass(2500 + wait); ok(S + "three panktis on: none", !up() && a.head() === "a:30/6", a.head()); a.scr.read(() => a.scr.openBani("anand")); await a.pass(3000 + wait); ok(S + "nor when a Bani is opened after it", !up()); a.scr.read(() => a.E.enterCtx("free")); await a.pass(3000 + wait); ok(S + "nor back in the reading before", !up(), a.head());
  ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 300)); globalThis.fetch = net; }
ok.end();
