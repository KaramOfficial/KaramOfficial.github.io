/* 26 December, 11:20 PM: Japji Sahib read, Home still at its start */
import { boot, checker } from "./app.mjs"; const ok = checker();
const goal = { "gurbani-reader:rg-goal": { bani: "japji", n: 15, auto: true } };
const big = process.argv[2] !== "small", a = await boot({ lh: big ? 60 : 32 }); if (big) { a.layout.wrap = 13; } ok("boots, Home in front", a.d.body.dataset.screen === "home" && !a.log.some(l => /fail/.test(l)), a.log.join("\n").slice(0, 600));
const key = Object.keys(a.dump()).find(k => /rg-lens|rg-/.test(k)); 
const G = await a.imp("rg/goal"); G.setGoal({ bani: "japji", n: 15 }); await a.pass(500);
const home = async () => { a.scr.show("home"); await a.pass(1200); }, byName = async () => { a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000); };
const slide = async () => { const i = [...a.d.querySelectorAll(".slide")].findIndex(s => /ਜਪੁਜੀ/.test(s.textContent)); const t = a.d.querySelectorAll(".dots button")[i]; t && t.click(); await a.pass(600); return { line: a.d.querySelectorAll(".hero-line")[i].textContent, cta: a.txt(".cta") }; };
let s = await slide(); console.log(s); ok("not begun: Begin, and the first pankti is ੴ", s.cta === "Begin" && /^ੴ/.test(s.line), JSON.stringify(s));
a.press(".cta"); await a.pass(3000); ok("Begin opens the page at the top", a.d.body.dataset.screen === "read" && a.head() === "b:japji/0", a.head());
/* a quick reader, large text: short drags, a pankti a second or faster */
for (let i = 0; i < 9 && a.eye().idx < 12; i++) await a.scroll(260, 260, 700); await a.pass(300);
let at = a.eye().idx; await home(); s = await slide(); ok("read quickly to pankti " + at + ", then Home: the place is there", a.head() === "b:japji/" + at && s.cta === "Continue", a.head() + " " + JSON.stringify(s));
await byName(); const y1 = a.eye().idx; await home(); await slide(); a.press(".cta"); await a.pass(3000); ok("the slide and the name open the same place", a.eye().idx === y1 && Math.abs(y1 - at) <= 3, a.eye().idx + " " + y1 + " " + at);
/* one flick past the opening, then two panktis read */
await a.E.openTarget("b:japji", 0); await a.pass(2500); await a.scroll(big ? 2300 : 900, 500, 1500); await a.pass(3000); at = a.eye().idx; await home(); ok("one long flick of " + at + " panktis from the top: the place goes along", a.head() === "b:japji/" + at, a.head()); 
/* an evening of going back and forth */
for (let i = 1; i <= 45; i++) { await a.data.getItem("a:" + (i * 7)); if (i % 9 === 0) await a.data.getItem("b:japji"); } await byName(); const h0 = a.head(); await a.read(60, 1); await a.pass(1500); ok("after 45 other pages: the place still moves", a.head() === "b:japji/" + a.eye().idx && a.eye().idx >= 60, h0 + " " + a.head());
a.press("#nextSecBtn"); await a.pass(2500); const n1 = a.head(); a.press("#nextSecBtn"); await a.pass(2500); const n2 = a.head(); a.press("#prevSecBtn"); await a.pass(2500); ok("Next, Next, Previous each go to a paudi", n1 !== n2 && a.head() === n1 && a.d.querySelector("#stream") && +n2.split("/")[1] > +n1.split("/")[1], [n1, n2, a.head()].join(" "));
await home(); for (let i = 1; i <= 45; i++) { await a.data.getItem("a:" + (i * 9)); if (i % 9 === 0) await a.data.getItem("b:japji"); } a.scr.show("read", { keep: true }); await a.pass(300); await a.read(120, 1); await a.pass(1200); ok("and when the page is only uncovered again", a.head() === "b:japji/" + a.eye().idx, a.head() + " " + a.eye().idx);
/* a long flick, as in the reader: the place goes along at once, Undo and Redo walk it */
const undo = () => !a.$("#undoBtn").hidden, redo = () => !a.$("#redoBtn").hidden, here = () => "b:japji/" + a.eye().idx;
await a.pass(9000); await a.scroll(big ? 1200 : 900, 9000, 2000); ok("a slow scroll: the place follows, no Undo", a.head() === here() && !undo(), a.head() + " " + here() + " " + undo());
let p = a.head(); await a.scroll(big ? 9000 : 5000, 800, 1000); let q = a.head(); ok("a long flick: the place is there within a second, Undo is up, Redo is not", q === here() && q !== p && undo() && !redo(), [p, q, here(), undo(), redo()].join(" "));
await a.scroll(200, 300, 300); ok("a small look around leaves Undo up", undo()); await a.pass(4700); ok("then it goes by itself", !undo()); a.ui.setBars(true); await a.pass(100); ok("and is there with the controls", undo());
a.press("#undoBtn"); await a.pass(2500); ok("Undo goes back to that pankti", a.head() === p && Math.abs(a.eye().idx - +p.split("/")[1]) < 8, a.head() + " " + p); ok("Redo is up", redo());
a.press("#redoBtn"); await a.pass(2500); const q2 = +a.head().split("/")[1]; ok("Redo goes on again", Math.abs(q2 - +q.split("/")[1]) < 8, a.head() + " " + q);
await a.scroll(-(big ? 9000 : 5000), 700); await home(); ok("left right after a flick: the place is where the page stood", a.head() === here(), a.head() + " " + here());
G.setGoal(null); await byName(); await a.scroll(400000, 1500, 1500); ok("flicked out of Japji Sahib into the next Banis: the place is in that one", a.store.activeCtx() !== "bani:japji" && a.head() === a.eye().key + "/" + a.eye().idx && undo(), a.store.activeCtx() + " " + a.head() + " " + undo());
a.press("#undoBtn"); await a.pass(3000); ok("Undo goes back into Japji Sahib", a.store.activeCtx() === "bani:japji" && /^b:japji/.test(a.head()) && redo(), a.store.activeCtx() + " " + a.head() + " " + redo()); a.press("#redoBtn"); await a.pass(3000); ok("and Redo out again", a.store.activeCtx() !== "bani:japji", a.store.activeCtx());
await a.E.openTarget("b:japji", 0); await a.pass(1500); for (let i = 0; i < 4; i++) await a.scroll(250, 250, 500); at = a.eye().idx; await home(); ok("begun again and left within nine seconds: the place is right", a.head() === "b:japji/" + at, a.head() + " " + at);
ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 900)); ok.end();
