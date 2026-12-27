/* The daily goal in whole journeys, with the reader's real engine and no browser (app.mjs says what it needs) */
import { boot, checker } from "./app.mjs"; const ok = checker(), P = "gurbani-reader:", day = "2026-12-26";
const N = 385, only = process.argv[2];
async function open(o = {}) {
  const G = { bani: "japji", n: 15, auto: true, ...o.goal }, now = o.now || new Date(2026, 11, 26, 20, 0).getTime();
  const L = { "rg-goal": G, "rg-goal-ts": 5, "rg-goal-days": { [day]: { [G.bani]: o.done ?? 4 } }, ...(o.ls || {}) }, a = await boot({ lh: o.lh || 44, now, ls: Object.fromEntries(Object.entries(L).filter(([, v]) => v !== null).map(([k, v]) => [P + k, v])) }); if (o.wrap) a.layout.wrap = o.wrap;
  a.G = await a.imp("rg/goal"); a.R = await a.imp("rg/rounds"); a.done = () => a.G.goal().done;
  a.home = async () => { a.scr.show("home"); await a.pass(1200); };
  a.slide = async () => { const i = [...a.d.querySelectorAll(".slide")].findIndex(s => /\d\/\d/.test(s.querySelector(".hero-place").textContent)); if (i < 0) return null; a.d.querySelectorAll(".dots button")[i].click(); await a.pass(900); return { line: a.d.querySelectorAll(".hero-line")[i].textContent, sign: a.d.querySelectorAll(".hero-place")[i].textContent.replace(/^\D+/, ""), cta: a.txt(".cta") }; };
  a.begin = async () => { await a.home(); const s = await a.slide(); a.press(".cta"); await a.pass(3000); return s; };
  a.seps = () => [...a.d.querySelectorAll("#stream .round .rd, #stream .book-head .rd")].map(x => x.textContent); a.title = () => a.txt("#ttName"); a.idx = () => +a.head().split("/")[1]; a.undo = () => !a.$("#undoBtn").hidden;
  /* on by hand over a round's end */
  a.over = async (sec = 0.5) => { const p = a.R.pos(); for (let i = 0; i < 400 && a.R.pos() === p; i++) { await a.scroll(130, 200); await a.pass(sec * 1000); } await a.pass(1500); };
  return a;
}
const run = async (name, f) => { if (only && !name.includes(only)) return; console.log("\n# " + name); try { await f(); } catch (e) { ok(name + " ran", false, String(e && e.stack || e).slice(0, 1200)); } };

await run("start, leave, come back", async () => {
  for (const big of [false, true]) {
    const a = await open(big ? { lh: 60, wrap: 13 } : {}); let s = await a.begin();
    ok("his four are kept: the slide says 5/15, Begin, ੴ", s && s.sign === "5/15" && s.cta === "Begin" && /^ੴ/.test(s.line), JSON.stringify(s));
    ok("the page opens at the top and says 5/15", a.head() === "b:japji/0" && a.title() === "5/15" && a.seps()[0] === "5/15", [a.head(), a.title(), a.seps()].join(" "));
    ok("the next round is ready below: 6/15", a.seps()[1] === "6/15", a.seps().join()); ok("and not Jaap Sahib", !a.S.sectionOf("b:jaap"));
    await a.read(100, 1); await a.pass(1200); const at = a.idx(); s = await a.begin(); ok("left midway: Continue, 5/15, that pankti", s.cta === "Continue" && s.sign === "5/15" && a.data.peekItem("b:japji").lines[at].text.replace(/[;,.]/g, "").startsWith(s.line.slice(0, 8)), JSON.stringify(s) + at);
    ok("the slide opens there", a.head() === "b:japji/" + at && Math.abs(a.eye().idx - at) < 8, a.head() + " " + a.eye().idx + " " + at);
    await a.home(); a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000); ok("so does the name", a.head() === "b:japji/" + at && Math.abs(a.eye().idx - at) < 8, a.head());
    a.scr.show("yours"); await a.pass(500); const row = [...a.d.querySelectorAll("#scrYours .row.big")].find(x => /Daily goal/.test(x.textContent)); ok("Yours says Japji Sahib 5/15", /Japji Sahib 5\/15/.test(row.textContent), row.textContent); row.click(); await a.pass(300);
    const r2 = a.$("#scrYours .fold.open .bani .row"); r2.click(); await a.pass(3000); ok("and opens the same place", a.d.body.dataset.screen === "read" && a.head() === "b:japji/" + at, a.head()); ok("still 5/15, nothing counted", a.title() === "5/15" && a.done() === 4);
    ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800)); if (big) continue;
  }
});
await run("finish, and on into the next round", async () => {
  const a = await open(); await a.begin(); await a.read(N - 2, 0.7); await a.pass(1500); ok("read to its end: five", a.done() === 5, a.done()); ok("the round read is still 5/15, the line below it 6/15", a.title() === "5/15" && a.seps().join() === "5/15,6/15", a.title() + " " + a.seps());
  const rule = [...a.d.querySelectorAll("#stream .round")].pop(); ok("the rule below has grown to 5 of 15", rule.style.getPropertyValue("--day") === (5 / 15).toFixed(4), rule.style.getPropertyValue("--day"));
  await a.over(); ok("read on: 6/15, its beginning is the place", a.title() === "6/15" && a.idx() < 12 && a.head() === "b:japji/" + a.eye().idx, a.title() + " " + a.head() + " " + a.eye().idx); ok("no Undo for reading on", !a.undo()); ok("7/15 is ready below", a.seps().pop() === "7/15", a.seps().join());
  await a.read(8, 0.8); await a.pass(1000); const s = await a.begin(); ok("Home: Continue 6/15, and the same place", s.cta === "Continue" && s.sign === "6/15" && a.idx() < 14 && a.title() === "6/15", JSON.stringify(s) + a.head()); 
  await a.read(60, 0.8); await a.pass(1000); await a.scroll(-900, 900, 1500); ok("a little back up: still six", a.title() === "6/15" && a.done() === 5);
  await a.read(N - 2, 0.7); await a.over(); ok("the next one counts too: 7/15", a.done() === 6 && a.title() === "7/15", a.done() + " " + a.title());
  /* back up into the round before, and down again */
  await a.read(20, 0.8); for (let i = 0; i < 40 && a.title() === "7/15"; i++) await a.scroll(-130, 200, 400); await a.pass(1500); ok("scrolled back up: that round says 6/15, nothing is taken away", a.title() === "6/15" && a.done() === 6 && a.idx() > N - 30, [a.title(), a.done(), a.head()].join(" "));
  await a.over(); ok("and down again: 7/15, nothing is added", a.title() === "7/15" && a.done() === 6, a.title() + a.done()); ok("one round kept above, one below", a.d.querySelectorAll("#stream section").length <= 4, a.d.querySelectorAll("#stream section").length);
  ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
await run("next and previous", async () => {
  const a = await open(); await a.begin(); const press = async id => { a.press(id); await a.pass(2500); };
  await press("#nextSecBtn"); const n1 = a.idx(); await press("#nextSecBtn"); const n2 = a.idx(); await press("#prevSecBtn"); ok("inside a round, paudi by paudi", n1 > 0 && n2 > n1 && a.idx() === n1, [n1, n2, a.idx()].join());
  await press("#prevSecBtn"); ok("back at its beginning", a.idx() === 0, a.head()); await press("#prevSecBtn"); ok("before it: the end of 4/15", a.title() === "4/15" && a.idx() > 370, a.title() + " " + a.head()); ok("on the page there too", Math.abs(a.eye().idx - a.idx()) < 8, a.eye().idx);
  await press("#nextSecBtn"); ok("and Next is 5/15 again", a.title() === "5/15" && a.idx() === 0, a.title() + " " + a.head()); ok("nothing counted", a.done() === 4);
  await a.E.openTarget("b:japji", 384); await a.pass(2500); await press("#nextSecBtn"); ok("Next at an unread round's end: a new beginning, 6/15", a.idx() === 0 && a.title() === "6/15" && a.done() === 4, a.head() + " " + a.title()); ok("Undo is there", a.undo()); a.press("#undoBtn"); await a.pass(2500); ok("and goes back to that end", a.idx() === 384, a.head()); a.press("#redoBtn"); await a.pass(2500); ok("Redo on again", a.idx() === 0, a.head());
  ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
await run("flicks", async () => {
  const a = await open(); await a.begin(); await a.read(50, 1); await a.pass(1000); const p = a.idx(); await a.scroll(9000, 700, 1200); const q = a.idx(); ok("a long flick inside the round: the place follows, Undo", q > p + 60 && a.head() === "b:japji/" + a.eye().idx && a.undo(), p + " " + q); a.press("#undoBtn"); await a.pass(2500); ok("Undo goes back", a.idx() === p, a.idx());
  for (let i = 0; i < 6; i++) await a.scroll(20000, 1000, 900); await a.pass(1500); ok("through several rounds: none counted, each its own number", a.done() === 4 && a.title() === 5 + a.R.pos() + "/15" && a.R.pos() >= 2, [a.done(), a.title(), a.R.pos()].join()); ok("the place is where the page stands", a.head() === "b:japji/" + a.eye().idx, a.head() + " " + a.eye().idx); await a.home(); ok("left at once: it is that place", a.idx() === a.eye().idx);
  ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
/* his video, 27 December: at the end of an unread 5/15 with the audio parked there, slowly over the 6/15, up and down, and stopped */
await run("over an unread round's end, as in his video", async () => {
  for (const [name, down, up] of [["slowly", [40, 14], [-60, 6]], ["in flicks", [700, 1], [-500, 1]], ["fast", [9000, 1], [-9000, 1]]]) {
    const a = await open(), seen = new Map(), bad = []; await a.scr.read(() => a.E.openTarget("b:japji", 372)); await a.pass(3000); a.E.togglePlay(); await a.pass(4000); a.player.pause(); await a.pass(1500);
    const look = () => [...a.d.querySelectorAll("#stream > section")].forEach(s => { const t = (s.querySelector(".rd") || {}).textContent; if (seen.has(s) && seen.get(s) !== t) bad.push(seen.get(s) + " became " + t); seen.set(s, t); });
    const go = async ([dy, n]) => { for (let i = 0; i < n; i++) { await a.scroll(dy, Math.abs(dy) > 500 ? 700 : 150, 80); look(); } }; look(); const p0 = a.head(); await a.scroll(60, 200, 1200); const p1 = a.head();
    for (let k = 0; k < 4; k++) { await go(down); await a.pass(k % 2 ? 1500 : 100); look(); if (k < 3) { await go(up); await a.pass(k % 2 ? 100 : 1500); look(); } }
    const y = a.y, e = a.eye(), n = a.d.querySelectorAll("#stream > section").length; await a.pass(3000); look(); a.ui.setBars(true); await a.pass(2500); look(); const f = a.eye();
    ok(name + ": no number changed", !bad.length, bad.join()); ok(name + ": stopped, the page stands", f.idx === e.idx && a.d.querySelectorAll("#stream > section").length >= n - 1 && a.y > 500, [e.idx, f.idx, y, a.y].join(" ")); ok(name + ": the number says where he is", a.title() === 5 + a.R.pos() + "/15" && a.head() === "b:japji/" + f.idx, a.title() + a.head()); ok(name + ": nothing counted", a.done() === 4);
    if (name === "slowly") { ok("6/15, with 5/15 above it", a.title() === "6/15" && a.seps().join() === "5/15,6/15,7/15", a.seps().join()); ok("Undo is there", a.undo()); a.press("#undoBtn"); await a.pass(3000); look(); ok("and goes back into 5/15, at his pankti", a.title() === "5/15" && a.idx() > 370, a.title() + a.head()); a.press("#redoBtn"); await a.pass(3000); look(); ok("Redo: 6/15", a.title() === "6/15" && a.idx() < 6, a.title() + a.head()); ok("still no number changed", !bad.length, bad.join()); }
    const at = a.idx(); await a.home(); const s = await a.slide(); ok(name + ": Home says the round to read, and his pankti", s.sign === "5/15" && s.cta === (at ? "Continue" : "Begin"), JSON.stringify(s)); a.scr.show("read", { keep: true }); await a.pass(2500); ok(name + ": so does the page", a.title() === "5/15" && a.idx() === at && Math.abs(a.eye().idx - at) < 8, [a.title(), at, a.head(), a.eye().idx].join(" ")); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
  }
});
await run("by ear", async () => {
  const a = await open({ done: 12, goal: { n: 14 } }), it = await a.data.getItem("b:japji"); it.segs.forEach(s => a.durs.set(s.urls[0], s.dur + (s.from || 0))); a.layout.frame = 500; await a.begin(); await a.E.playFrom("b:japji", 0, 0); await a.pass(5000); ok("it plays, 13/14", !a.player.paused && a.title() === "13/14", a.player.paused + a.title());
  await a.pass((it.duration - 60) * 1000); ok("near the end", a.idx() > 360, a.head()); await a.pass(75e3); ok("the round is counted and the next one plays", a.done() === 13 && a.title() === "14/14" && a.idx() < 12 && !a.player.paused && a.player.key === "b:japji", [a.done(), a.title(), a.head(), a.player.paused].join(" ")); ok("the page went along", Math.abs(a.eye().idx - a.idx()) < 6 && a.R.pos() === 1, a.eye().idx + " " + a.R.pos());
  await a.pass((it.duration + 5) * 1000); ok("the last one: fourteen, and on into Jaap Sahib as ever", a.done() === 14 && a.player.key === "b:jaap" && a.store.activeCtx() === "bani:jaap", [a.done(), a.player.key, a.head()].join(" ")); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
await run("reaching it", async () => {
  const a = await open({ done: 14 }); let s = await a.begin(); ok("the last one: 15/15, Begin", s.sign === "15/15" && s.cta === "Begin"); await a.read(N - 2, 0.7); await a.pass(1500); ok("fifteen", a.done() === 15); const end = a.$("#stream .reached"); ok("the rule is whole, 15/15 with a tick", end && /15\/15/.test(end.textContent) && end.querySelector("svg") && end.style.getPropertyValue("--day") === "1.0000", end && end.outerHTML.slice(0, 300));
  for (let i = 0; i < 40 && a.store.activeCtx() === "bani:japji"; i++) await a.scroll(130, 200, 500); await a.pass(1500); ok("the page goes on into Jaap Sahib", a.store.activeCtx() === "bani:jaap" && a.eye().key === "b:jaap" && a.title() === "Jaap Sahib", a.store.activeCtx() + a.title()); await a.home(); ok("Home no longer asks", !(await a.slide())); const chip = [...a.d.querySelectorAll(".nitnem .chip, .nitnem .bani")].find(x => /15\/15/.test(x.textContent)); ok("Nitnem has it ticked, 15/15", chip && /i-check/.test(chip.innerHTML), chip && chip.outerHTML.slice(0, 200));
  a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000); ok("opened again it is the plain Bani", a.title() === "Japji Sahib" && a.seps().length === 0, a.title() + a.seps()); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
await run("midnight, and the day's edge at 2", async () => {
  const a = await open({ now: new Date(2026, 11, 26, 23, 50).getTime() }); await a.begin(); await a.read(200, 0.8); a.T = new Date(2026, 11, 27, 0, 10).getTime(); await a.read(N - 2, 0.7); await a.over(); ok("over midnight it is the same day: five, 6/15", a.done() === 5 && a.title() === "6/15", a.done() + a.title());
  a.T = new Date(2026, 11, 27, 1, 55).getTime(); await a.read(250, 1.2); a.T = new Date(2026, 11, 27, 2, 5).getTime(); await a.pass(31000); await a.read(N - 2, 0.7); await a.pass(1500); ok("read across 2 in the morning: the first of the new day", a.done() === 1, a.done()); await a.over(); ok("the open page keeps its numbers", a.title() === "7/15", a.title()); await a.home(); await a.begin(); ok("opened again: 2/15", a.title() === "2/15", a.title()); const w = a.G.goalWeek(); ok("the week keeps both days", w[6].n === 1 && w[5].n === 5, JSON.stringify(w.map(x => x.n))); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
await run("two devices", async () => {
  const a = await open(), S = await a.imp("rg/goalsync"); await a.begin(); await a.read(230, 0.8); await a.pass(2500); let doc = {}; Object.assign(doc, S.toDoc(doc, a.G.goalState(), "rg_goal_d_phone")); ok("the goal, the counts and the round under way go up", doc.rg_goal && doc.rg_goal_d_phone && doc.rg_goal_p, Object.keys(doc).join());
  const b = await open({ ls: { "rg-goal": null, "rg-goal-days": {}, "rg-goal-ts": 0 } }), take = () => { const x = S.fromDoc(doc, "rg_goal_d_lap"); b.G.takeGoal(x.goal, x.others, x.part); }; take(); await b.pass(300); ok("the laptop has goal and count", b.done() === 4 && b.G.goal().n === 15); b.scr.read(() => b.E.openTarget("b:japji", 225)); await b.pass(3000); ok("it opens as 5/15", b.title() === "5/15", b.title()); await b.read(N - 2, 0.7); await b.pass(1500); ok("finished there it counts once", b.done() === 5, b.done());
  Object.assign(doc, S.toDoc(doc, b.G.goalState(), "rg_goal_d_lap")); const back = S.fromDoc(doc, "rg_goal_d_phone"), n = JSON.stringify(back.others); ok("one on the laptop's account, four on the phone's", /"japji":1/.test(n) && /"japji":4/.test(doc.rg_goal_d_phone), n); ok("no errors", !b.errs.length, b.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
await run("other Banis, layouts, taps", async () => {
  for (const [id, n] of [["rehraas", 436], ["tav", 43], ["anand", 210]]) { const a = await open({ goal: { bani: id, n: 3 }, done: 1 }), s = await a.begin(); await a.read(n - 2, 0.8); await a.pass(1200); const c = a.done(); await a.over(); ok(id + ": 2/3, counted, then 3/3 of the same", s.sign === "2/3" && c === 2 && a.title() === "3/3" && a.eye().key === "b:" + id, [s.sign, c, a.title(), a.eye().key].join()); ok(id + ": no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 500)); }
  const a = await open(); await a.begin(); await a.read(100, 0.8); await a.pass(900); const p = a.idx(); a.ui.setLayoutChoice("para"); await a.pass(1500); ok("Paragraphs: same place, same signs", Math.abs(a.eye().idx - p) < 10 && a.seps().join() === "5/15,6/15", a.eye().idx + " " + p + " " + a.seps()); a.ui.stepFont(1); await a.pass(1200); a.ui.setLayoutChoice("lines"); await a.pass(1500); ok("and Lines again", Math.abs(a.eye().idx - p) < 10 && a.seps().join() === "5/15,6/15" && a.idx() === p, a.eye().idx + " " + p + " " + a.seps()); a.ui.setOwn("align", "centre"); await a.pass(500); ok("Centred", a.d.documentElement.classList.contains("centred") && Math.abs(a.eye().idx - p) < 10);
  await a.E.openTarget("b:japji", 380); await a.pass(2500); const w = a.d.querySelectorAll("#stream section")[1].querySelectorAll("p.line")[4].querySelector(".w"); w.dispatchEvent(new a.w.MouseEvent("click", { bubbles: true, clientX: 50, clientY: 700 })); await a.pass(100); w.dispatchEvent(new a.w.MouseEvent("click", { bubbles: true, clientX: 50, clientY: 700 })); await a.pass(1500); ok("a word tapped in the next round plays there", !a.player.paused && a.R.pos() === 1 && a.idx() === 4, a.player.paused + " " + a.R.pos() + " " + a.head()); a.player.pause(); await a.pass(500);
  /* counted by hand, and stopped */
  a.scr.show("yours"); await a.pass(400); const open_ = [...a.d.querySelectorAll("#scrYours .row.big")].find(x => /Daily goal/.test(x.textContent)); if (!a.$("#scrYours .goal-week")) open_.click(); await a.pass(300); a.$("#scrYours .fold.open .tickbox").click(); await a.pass(300); ok("the circle counts one read elsewhere", a.done() === 5); a.$("#float button").click(); await a.pass(300); ok("with Undo", a.done() === 4, a.done()); [...a.d.querySelectorAll("#scrYours .textbtn")].find(x => /Stop/.test(x.textContent)).click(); await a.pass(300); ok("stopped", !a.G.goal() && !a.R.on()); ok("the order of the Banis is the reader's again", (await a.imp("gr/config")).BANI_CHAIN.join() === "japji,jaap,tav,chaupai,anand,sukhmani"); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
ok.end();
