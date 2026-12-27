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
/* a real fling */
const p = a.head(); await a.scroll(big ? 14000 : 7000, 900, 2500); ok("a real fling: the place stays, Undo is offered", a.head() === p && !a.$("#undoBtn").hidden, a.head() + " " + p + " " + a.eye().idx);
await a.pass(1000); await home(); ok("Home right after it: still the place read", a.head() === p); a.scr.show("read", { keep: true }); await a.pass(9000); const f = a.eye().idx; ok("eight seconds there is reading: the place comes", a.head() === "b:japji/" + f, a.head() + " " + f); a.press("#undoBtn"); await a.pass(3000); ok("and Undo still goes back", a.head() === p, a.head() + " " + p);
await a.scroll(-(big ? 9000 : 4000), 700, 4500); await a.scroll(200, 300, 1500); ok("flung, looked, one ordinary scroll on: the place is there", a.head() === "b:japji/" + a.eye().idx, a.head() + " " + a.eye().idx);
/* landed while a place was held, then read at once: within nine seconds */
await a.scroll(big ? 14000 : 7000, 900, 1500); await a.E.openTarget("b:japji", 0); await a.pass(1500); for (let i = 0; i < 4; i++) await a.scroll(250, 250, 500); at = a.eye().idx; await home(); ok("begun again after a fling and left within nine seconds: the place is right", a.head() === "b:japji/" + at, a.head() + " " + at);
ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 900)); ok.end();
