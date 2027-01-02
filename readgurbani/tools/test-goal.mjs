/* The daily goal in whole journeys, with the reader's real engine and no browser (app.mjs says what it needs) */
import { boot, checker } from "./app.mjs"; const ok = checker(), P = "gurbani-reader:", day = "2026-12-26";
const N = 385, only = process.argv[2];
async function open(o = {}) {
  const G = { bani: "japji", n: 15, auto: true, ...o.goal }, now = o.now || new Date(2026, 11, 26, 20, 0).getTime();
  const L = { "rg-goal": G, "rg-goal-ts": 5, "rg-goal-days": { [day]: { [G.bani]: o.done ?? 4 } }, ...(o.ls || {}) }, a = await boot({ lh: o.lh || 44, now, ls: Object.fromEntries(Object.entries(L).filter(([, v]) => v !== null).map(([k, v]) => [P + k, v])) }); if (o.wrap) a.layout.wrap = o.wrap;
  a.G = await a.imp("rg/goal"); a.R = await a.imp("rg/rounds"); a.done = () => a.G.goal().done;
  a.home = async () => { a.scr.show("home"); await a.pass(1200); };
  a.slide = async () => { const i = [...a.d.querySelectorAll(".slide")].findIndex(s => /\d\/\d/.test(s.querySelector(".hero-place").textContent)); if (i < 0) return null; a.d.querySelectorAll(".dots button")[i].click(); await a.pass(900); return { line: a.d.querySelectorAll(".hero-line")[i].textContent, sign: a.d.querySelectorAll(".hero-place .cnt")[0].textContent, part: a.txt(".hero-place .pt"), cta: a.txt(".cta") }; };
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
    a.scr.show("yours"); await a.pass(500); const row = a.$('#scrYours [data-k="gl:japji"]'); ok("Yours says ਜਪੁਜੀ ਸਾਹਿਬ 5/15", /^ਜਪੁਜੀ ਸਾਹਿਬ5\/15$/.test(row.textContent), row.textContent);
    const r2 = row.parentNode.querySelector(".pk"); r2.click(); await a.pass(3000); ok("and opens the same place", a.d.body.dataset.screen === "read" && a.head() === "b:japji/" + at, a.head()); ok("still 5/15, nothing counted", a.title() === "5/15" && a.done() === 4);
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
  await a.E.openTarget("b:japji", 384); await a.pass(2500); await press("#nextSecBtn"); ok("jumped to its end, and Next: that one is counted, 6/15 begins", a.idx() === 0 && a.title() === "6/15" && a.done() === 5, a.head() + " " + a.title()); ok("Undo is there", a.undo()); a.press("#undoBtn"); await a.pass(2500); ok("and goes back to that end, 5/15", a.idx() === 384 && a.title() === "5/15" && a.done() === 5, a.head() + a.title()); a.press("#redoBtn"); await a.pass(2500); ok("Redo on again: 6/15, counted once", a.idx() === 0 && a.title() === "6/15" && a.done() === 5, a.head() + a.title() + a.done());
  ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
/* his log, 28 December: the ninth recited with the phone dark most of the time, found again by the small search, and on with Next to its end. The page said 10/15, Home 9/15 */
await run("recited by heart, on with Next", async () => {
  const a = await open({ done: 8 }), near = p => a.E.openTarget("b:japji", p), next = async (ms = 200) => { a.press("#nextSecBtn"); await a.pass(ms); }, home = async () => { await a.home(); return a.slide(); };
  let s = await a.begin(); await a.read(8, 1.2); await a.pass(755e3); await near(124); await a.pass(3000); await a.read(130, 1.2); await a.pass(500e3); await near(193); await a.pass(35e3); await a.read(224, 1.5); await a.pass(40e3); await next(240); await next(1800); a.press("#prevSecBtn"); await a.pass(8000); await a.read(284, 1.2); await a.pass(180e3);
  ok("still the ninth", a.title() === "9/15" && a.done() === 8, a.title() + a.done()); for (let i = 0; i < 20 && a.R.pos() === 0; i++) await next(); await a.pass(1500); ok("over its end: 10/15 on the page", a.title() === "10/15" && a.idx() === 0, a.title() + a.head()); ok("and nine are counted", a.done() === 9, a.done());
  a.press("#prevSecBtn"); await a.pass(1500); ok("Previous: back in the ninth, still counted", a.title() === "9/15" && a.done() === 9, a.title() + a.done()); await next(1500); ok("Next again: 10/15, not counted twice", a.title() === "10/15" && a.done() === 9, a.title() + a.done());
  s = await home(); ok("Home: 10/15, Begin, no percentage", s.sign === "10/15" && s.cta === "Begin" && !s.part, JSON.stringify(s)); a.press(".cta"); await a.pass(3000); ok("the page opens as 10/15", a.title() === "10/15" && a.idx() === 0, a.title());
  await a.scroll(6000, 900, 1500); await a.scroll(-20000, 900, 1500); ok("a look through it and back: 10/15", a.title() === "10/15" && a.done() === 9, a.title() + a.done()); s = await home(); ok("Home the same", s.sign === "10/15" && s.cta === "Begin" && !s.part, JSON.stringify(s));
  ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
/* the day's last one the same way: Next at its end finds nothing after it */
await run("the last one by heart", async () => {
  const a = await open({ done: 14 }); await a.begin(); await a.read(8, 1.2); await a.pass(600e3); for (let i = 0; i < 45 && a.done() < 15; i++) { a.press("#nextSecBtn"); await a.pass(300); } await a.pass(1500);
  ok("fifteen are counted", a.idx() > 370 && a.G.goals()[0].reached, a.head() + a.G.goals()[0].done);
  ok("no errors", !a.errs.length);
});
/* Karam, 29 December: "if I've completed one by jumping or by scrolling or whatever ... just count 10 as complete, right? It's simple, no complexity. Show 11 then, right?" */
await run("his tenth, jumped over", async () => {
  for (const how of ["Next", "flung", "the small search, then on", "Next from its beginning, twice as fast"]) {
    const a = await open({ done: 9 }); await a.begin(); const seen = new Map(), bad = [], look = () => [...a.d.querySelectorAll("#stream > section")].forEach(x => { const r = x.getBoundingClientRect(), t = (x.querySelector(".rd") || {}).textContent, on = r.top < a.w.innerHeight && r.bottom > 0; if (on && seen.has(x) && seen.get(x) !== t) bad.push(seen.get(x) + " became " + t); if (on) seen.set(x, t); else seen.delete(x); });
    const over = async () => { const p = a.R.pos(); if (how[0] === "t") { await a.E.openTarget("b:japji", 380); await a.pass(1500); } for (let i = 0; i < 60 && a.R.pos() === p; i++) { if (how[0] === "N") { a.press("#nextSecBtn"); await a.pass(how.length > 9 ? 120 : 250); } else await a.scroll(how[0] === "t" ? 400 : 4000, 400, 60); look(); } await a.pass(1500); look(); };
    ok(how + ": 10/15", a.title() === "10/15"); await over(); ok(how + ": over its end it is 11/15, ten counted", a.title() === "11/15" && a.done() === 10, a.title() + a.done()); await over(); ok(how + ": and over that one 12/15", a.title() === "12/15" && a.done() === 11, a.title() + a.done()); await over(); ok(how + ": and 13/15", a.title() === "13/15" && a.done() === 12, a.title() + a.done());
    const at = a.idx(); ok(how + ": no number twice in a row", !a.seps().some((x, i, L) => i && L[i - 1] === x), a.seps().join()); ok(how + ": none changed on the screen", !bad.length, bad.join());
    for (let k = 0; k < 3; k++) { a.press("#prevSecBtn"); await a.pass(300); if (a.title() === "13/15") { a.press("#prevSecBtn"); await a.pass(300); } for (let i = 0; i < 6 && a.title() !== "13/15"; i++) { a.press("#nextSecBtn"); await a.pass(300); } } await a.pass(1500); ok(how + ": back and on, three times over: 13/15 still, twelve", a.title() === "13/15" && a.done() === 12, a.title() + a.done());
    await a.home(); let s = await a.slide(); ok(how + ": Home says the same", s.sign === "13/15" && s.cta === (a.idx() ? "Continue" : "Begin"), JSON.stringify(s) + at); a.press(".cta"); await a.pass(3000); ok(how + ": and the page opens as that", a.title() === "13/15" && a.done() === 12, a.title()); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
  }
});
/* back up into one that is counted, left there, and gone on with: it is that one still */
await run("left in one that is counted", async () => {
  const a = await open({ done: 9 }); await a.begin(); await a.E.openTarget("b:japji", 380); await a.pass(1500); a.press("#nextSecBtn"); await a.pass(1500); for (let i = 0; i < 4; i++) { a.press("#prevSecBtn"); await a.pass(500); } await a.pass(1500); const at = a.idx(); ok("back in the tenth, midway", a.title() === "10/15" && at > 200 && at < 375 && a.done() === 10, a.title() + at);
  await a.home(); const s = await a.slide(); ok("Home: 10/15, Continue, no percentage", s.sign === "10/15" && s.cta === "Continue" && !s.part, JSON.stringify(s)); const b = await boot({ now: a.T + 6e4, ls: a.dump() }), R = await b.imp("rg/rounds"), G = await b.imp("rg/goal"); await b.scr.read(() => b.scr.openBani("japji")); await b.pass(3000); ok("the app opened again: 10/15 there", b.txt("#ttName") === "10/15" && +b.head().split("/")[1] === at, b.txt("#ttName") + b.head());
  for (let i = 0; i < 10 && R.pos() === 0; i++) { b.press("#nextSecBtn"); await b.pass(300); } await b.pass(1500); ok("on over its end: 11/15, ten counted, not eleven", b.txt("#ttName") === "11/15" && G.goal().done === 10, b.txt("#ttName") + G.goal().done); for (let i = 0; i < 60 && R.pos() === 1; i++) { b.press("#nextSecBtn"); await b.pass(200); } await b.pass(1500); ok("and the eleventh counts as ever", b.txt("#ttName") === "12/15" && G.goal().done === 11, b.txt("#ttName") + G.goal().done); ok("no errors", !a.errs.length && !b.errs.length);
});
/* the last one, flung over into Jaap Sahib */
await run("the last one, flung over", async () => {
  const a = await open({ done: 14 }); await a.begin(); ok("15/15", a.title() === "15/15"); for (let i = 0; i < 40 && a.store.activeCtx() === "bani:japji"; i++) await a.scroll(6000, 400, 200); await a.pass(1500); ok("on into the next Bani: fifteen", a.store.activeCtx() !== "bani:japji" && a.done() === 15, a.store.activeCtx() + a.done()); await a.pass(2000); await a.scroll(-3000, 400, 1500); await a.scroll(3000, 400, 1500); ok("and back and on: fifteen", a.done() === 15, a.done()); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
  const b = await open({ done: 9 }); await b.scr.read(() => b.E.openTarget("b:jaap", 0)); await b.pass(2500); ok("another Bani opened: nothing counted", b.done() === 9, b.done());
});
await run("flicks", async () => {
  const a = await open(); await a.begin(); await a.read(50, 1); await a.pass(1000); const p = a.idx(); await a.scroll(9000, 700, 1200); const q = a.idx(); ok("a long flick inside the round: the place follows, Undo", q > p + 60 && a.head() === "b:japji/" + a.eye().idx && a.undo(), p + " " + q); a.press("#undoBtn"); await a.pass(2500); ok("Undo goes back", a.idx() === p, a.idx());
  for (let i = 0; i < 6; i++) await a.scroll(20000, 1000, 900); await a.pass(1500); ok("on through several: each one counts, the page and the count together", a.R.pos() >= 2 && a.done() === 4 + a.R.pos() && a.title() === `${a.done() + 1}/15`, [a.done(), a.title(), a.R.pos()].join()); ok("the place is where the page stands", a.head() === "b:japji/" + a.eye().idx, a.head() + " " + a.eye().idx); await a.home(); ok("left at once: it is that place", a.idx() === a.eye().idx);
  ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
/* his video, 27 December: at the end of an unread 5/15 with the audio parked there, slowly over the 6/15, up and down, and stopped */
await run("over an unread round's end, as in his video", async () => {
  for (const [name, down, up] of [["slowly", [40, 14], [-60, 6]], ["in flicks", [700, 1], [-500, 1]], ["fast", [9000, 1], [-9000, 1]]]) {
    const a = await open(), seen = new Map(), bad = []; await a.scr.read(() => a.E.openTarget("b:japji", 372)); await a.pass(3000); a.E.togglePlay(); await a.pass(4000); a.player.pause(); await a.pass(1500);
    const look = () => [...a.d.querySelectorAll("#stream > section")].forEach(s => { const r = s.getBoundingClientRect(), on = r.top < a.w.innerHeight && r.bottom > 0, t = (s.querySelector(".rd") || {}).textContent; if (on && seen.has(s) && seen.get(s) !== t) bad.push(seen.get(s) + " became " + t); on ? seen.set(s, t) : seen.delete(s); });
    const go = async ([dy, n]) => { for (let i = 0; i < n; i++) { await a.scroll(dy, Math.abs(dy) > 500 ? 700 : 150, 80); look(); } }; look(); const p0 = a.head(); await a.scroll(60, 200, 1200); const p1 = a.head();
    for (let k = 0; k < 4; k++) { await go(down); await a.pass(k % 2 ? 1500 : 100); look(); if (k < 3) { await go(up); await a.pass(k % 2 ? 100 : 1500); look(); } }
    const y = a.y, e = a.eye(), n = a.d.querySelectorAll("#stream > section").length; await a.pass(3000); look(); a.ui.setBars(true); await a.pass(2500); look(); const f = a.eye();
    ok(name + ": no number changed", !bad.length, bad.join()); ok(name + ": stopped, the page stands", f.idx === e.idx && a.d.querySelectorAll("#stream > section").length >= n - 1 && a.y > 500, [e.idx, f.idx, y, a.y].join(" ")); ok(name + ": over the end it is 6/15", a.title() === "6/15" && a.head() === "b:japji/" + f.idx, a.title() + a.head()); ok(name + ": counted once, up and down four times", a.done() === 5, a.done());
    if (name === "slowly") { ok("5/15 above it", a.R.pos() === 1 && a.seps().slice(0, 2).join() === "5/15,6/15", a.seps().join()); }
    const at = a.idx(); await a.home(); const s = await a.slide(); ok(name + ": Home says the round to read, and his pankti", s.sign === "6/15" && s.cta === (at ? "Continue" : "Begin"), JSON.stringify(s)); a.scr.show("read", { keep: true }); await a.pass(2500); ok(name + ": so does the page", a.title() === "6/15" && a.idx() === at && Math.abs(a.eye().idx - at) < 8, [a.title(), at, a.head(), a.eye().idx].join(" ")); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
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
  a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000); ok("opened again in evening with Rehraas undone: plain Bani", a.title() === "Japji Sahib" && a.seps().length === 0, a.title() + a.seps());
  /* reading another Japji Sahib after reaching 15/15 in evening chains into undone Rehraas and counts 16, not 17 */
  await a.read(N - 2, 0.7); await a.pass(1500); for (let i = 0; i < 40 && a.store.activeCtx() === "bani:japji"; i++) await a.scroll(130, 200, 500); await a.pass(1500);
  ok("read again past goal in evening: chains into Rehraas, sixteen not seventeen", a.store.activeCtx() === "bani:rehraas" && a.done() === 16, a.store.activeCtx() + " " + a.done());
  /* with Rehraas done (no timed Bani due), reopening Japji (now at 16) repeats itself as 17/15 -> 18/15 -> 19/15 */
  (await a.imp("rg/today")).tick(["rehraas"], true); await a.pass(300);
  await a.home(); a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000);
  ok("Rehraas done, reopened after 16: opens as 17/15 with 18/15 ready below", a.title() === "17/15" && a.seps().join() === "17/15,18/15", a.title() + " " + a.seps().join());
  await a.read(N - 2, 0.7); await a.pass(1500); await a.over();
  ok("read past 17/15: seventeen, title 18/15, 19/15 below", a.done() === 17 && a.title() === "18/15" && a.seps().pop() === "19/15", a.done() + " " + a.title() + " " + a.seps().join());
  ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
  /* daytime (10:00), finishing 15/15, going Home directly, reopening -> repeats as 16/15, counts 16 not 17 */
  const b = await open({ done: 14, now: new Date(2026, 11, 26, 10, 0).getTime() }); await b.begin(); await b.read(N - 2, 0.7); await b.pass(1500); ok("(daytime direct home) fifteen", b.done() === 15, b.done());
  await b.home(); b.scr.read(() => b.scr.openBani("japji")); await b.pass(3000);
  ok("(daytime direct home) reopened as 16/15 at start with 17/15 below", b.title() === "16/15" && b.idx() === 0 && b.seps().join() === "16/15,17/15", b.title() + " " + b.idx() + " " + b.seps().join());
  await b.read(N - 2, 0.7); await b.pass(1500); await b.over();
  ok("(daytime direct home) extra read after 15/15: sixteen, now 17/15", b.done() === 16 && b.title() === "17/15", b.done() + " " + b.title());
  ok("(daytime direct home) no errors", !b.errs.length, b.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
await run("midnight, and the day's edge at 2", async () => {
  const a = await open({ now: new Date(2026, 11, 26, 23, 50).getTime() }); await a.begin(); await a.read(200, 0.8); a.T = new Date(2026, 11, 27, 0, 10).getTime(); await a.read(N - 2, 0.7); await a.over(); ok("over midnight it is the same day: five, 6/15", a.done() === 5 && a.title() === "6/15", a.done() + a.title()); await a.home(); { const s = await a.slide(); ok("and Home the same", s.sign === "6/15", JSON.stringify(s)); } await a.begin(); a.press("#nextSecBtn"); await a.pass(1500);
  a.T = new Date(2026, 11, 27, 1, 55).getTime(); await a.read(250, 1.2); a.T = new Date(2026, 11, 27, 2, 5).getTime(); await a.pass(31000); await a.read(N - 2, 0.7); await a.pass(1500); ok("read across 2 in the morning: the first of the new day", a.done() === 1, a.done()); await a.over(); ok("the page says what Home says: 2/15", a.title() === "2/15" && !a.seps().some((x, i, L) => i && L[i - 1] === x), a.title() + a.seps()); await a.home(); { const s = await a.slide(); ok("Home: 2/15", s.sign === "2/15", JSON.stringify(s)); } await a.begin(); ok("opened again: 2/15", a.title() === "2/15", a.title()); ok("both days are kept", a.G.countOf("2026-12-27", "japji") === 1 && a.G.countOf("2026-12-26", "japji") === 5); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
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
  const d0 = a.done();   a.scr.show("yours"); await a.pass(400); a.$('#scrYours [data-k="gl:japji"]').click(); await a.pass(500); const st = () => a.d.querySelectorAll("#shBody .step .ic"); st()[1].click(); await a.pass(300); ok("Read today counts one read elsewhere", a.done() === d0 + 1); st()[0].click(); await a.pass(300); ok("and takes it back", a.done() === d0, a.done()); [...a.d.querySelectorAll("#shBody .textbtn")].find(x => /Stop/.test(x.textContent)).click(); await a.pass(300); ok("stopped", !a.G.goal() && !a.R.on()); ok("the order of the Banis is the remaining queue (done japji chains into evening rehraas)", (await a.imp("gr/config")).BANI_CHAIN.join() === "jaap,tav,chaupai,anand,sukhmani,,japji,rehraas", (await a.imp("gr/config")).BANI_CHAIN.join()); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 800));
});
await run("dynamic Nitnem queue, evening/night, repeat-self", async () => {
  /* morning (9:00): jaap ticked -> japji skips jaap and chains straight into tav */
  const m = await open({ now: new Date(2026, 11, 26, 9, 0).getTime(), ls: { "rg-goal": null, "rg-goal-ts": 0, "rg-goal-days": {} } });
  (await m.imp("rg/today")).tick(["jaap"], true); await m.pass(200);
  await m.scr.read(() => m.scr.openBani("japji")); await m.pass(2500);
  ok("morning queue skips done jaap", m.R.after("b:japji") === "b:tav", m.R.after("b:japji"));
  ok("morning BANI_CHAIN drops jaap", (await m.imp("gr/config")).BANI_CHAIN.join() === "japji,tav,chaupai,anand,sukhmani", (await m.imp("gr/config")).BANI_CHAIN.join());
  ok("no errors", !m.errs.length, String(m.errs[0] && m.errs[0].stack));
  /* night (22:00): japji already done, sohila undone -> chains into sohila */
  const nt = await open({ done: 15, now: new Date(2026, 11, 26, 22, 0).getTime() });
  await nt.scr.read(() => nt.scr.openBani("japji")); await nt.pass(2500);
  ok("night: done japji chains into undone sohila", nt.R.after("b:japji") === "b:sohila" && nt.title() === "Japji Sahib", nt.R.after("b:japji") + " " + nt.title());
  ok("no errors", !nt.errs.length, String(nt.errs[0] && nt.errs[0].stack));
  /* daytime (10:00): non-goal tav done once, reopened -> repeats as 2, 3 */
  const d = await open({ now: new Date(2026, 11, 26, 10, 0).getTime(), ls: { "rg-goal": null, "rg-goal-ts": 0, "rg-goal-days": {} } });
  await d.scr.read(() => d.scr.openBani("tav")); await d.pass(2500);
  const T = (await d.data.getItem("b:tav")).lines.length;
  await d.read(T - 2, 0.7); await d.pass(1500);
  await d.home(); await d.scr.read(() => d.scr.openBani("tav")); await d.pass(2500);
  ok("non-goal done tav reopens as 2 with 3 below", d.title() === "2" && d.seps().join() === "2,3", d.title() + " " + d.seps().join());
  await d.read(T - 2, 0.7); await d.pass(1500); await d.over();
  ok("non-goal tav read again -> 3, count 2", d.G.countOf(day, "tav") === 2 && d.title() === "3", d.G.countOf(day, "tav") + " " + d.title());
  ok("no errors", !d.errs.length, String(d.errs[0] && d.errs[0].stack));
});
/* a tap on the number, from everywhere it stands (DESIGN 5e) */
await run("the number done, by a tap", async () => {
  const a = await open(), tap = el => el.dispatchEvent(new a.w.MouseEvent("click", { bubbles: true, cancelable: true })), box = () => a.$("#count"), up = () => { const b = box(); return b.hidden ? "" : b.querySelector("p").textContent; }, press = i => { box().querySelectorAll("button")[i].click(); }, less = () => press(0), more = () => press(1);
  const away = async el => { (el || a.d.body).dispatchEvent(new a.w.Event("pointerdown", { bubbles: true })); await a.pass(800); };
  /* Home */
  await a.home(); await a.slide(); const el = () => [...a.d.querySelectorAll(".hero-place .cnt")][0]; tap(el()); await a.pass(300); ok("Home's slide: the pill, 4 of 15 done", up() === "4 of 15 done", up()); ok("the slide did not open", a.d.body.dataset.screen === "home");
  more(); await a.pass(400); ok("one more: 5 done, the slide says 6/15", up() === "5 of 15 done" && el().textContent === "6/15" && a.done() === 5, up() + " " + (el() && el().textContent)); less(); less(); await a.pass(400); ok("two fewer: 3 done, 4/15", up() === "3 of 15 done" && el().textContent === "4/15", up() + el().textContent);
  for (let i = 0; i < 5; i++) less(); await a.pass(300); ok("never under none", a.done() === 0 && box().querySelector("button").disabled && el().textContent === "1/15", a.done() + el().textContent); for (let i = 0; i < 4; i++) more(); await a.pass(300); await away(); ok("a tap elsewhere puts it away", box().hidden);
  tap(el()); await a.pass(200); more(); less(); await a.pass(30000); ok("the slides wait while it is open", !box().hidden && a.txt(".cta") === "Begin" && /15/.test(el().textContent)); { const n = el(); n.dispatchEvent(new a.w.Event("pointerdown", { bubbles: true })); tap(n); await a.pass(100); ok("the same number again puts it away", box().hidden); }
  /* the page: midway */
  await a.begin(); await a.read(100, 1); await a.pass(1500); const at = a.idx(), y = a.y, e0 = a.eye().idx; const hid0 = a.d.body.classList.contains("bars-hidden"); tap(a.$("#ttName")); await a.pass(300); ok("the title: the pill, and not Go to", up() === "4 of 15 done" && !a.d.body.classList.contains("sheet-on"), up());
  more(); await a.pass(1500); ok("a press on it is not a tap on the page", a.d.body.classList.contains("bars-hidden") === hid0); ok("one more midway: this round is 6/15, the next 7/15", a.title() === "6/15" && a.seps().join() === "6/15,7/15", a.title() + " " + a.seps()); ok("the place and the page did not move", a.idx() === at && a.eye().idx === e0 && a.y === y, [at, a.idx(), y, a.y].join()); less(); less(); await a.pass(1500); ok("two fewer: 4/15", a.title() === "4/15" && a.idx() === at && a.y === y, a.title()); more(); await a.pass(500);
  a.d.dispatchEvent(new a.w.Event("scroll")); ok("the page following the voice leaves it", !box().hidden); a.d.dispatchEvent(new a.w.Event("wheel", { bubbles: true })); await a.pass(100); ok("a scroll by hand puts it away", box().hidden); tap(a.$("#stream .round .rd")); await a.pass(300); ok("the line between rounds has it too, and nothing plays", up() === "4 of 15 done" && a.player.paused, up()); a.w.dispatchEvent(new a.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); ok("Escape", box().hidden);
  /* at the end of a round that was not counted */
  await a.E.openTarget("b:japji", 384); await a.pass(3000); const y2 = a.y; tap(a.$("#ttName")); await a.pass(200); more(); await a.pass(1500); ok("at an unread end: that round is counted, still 5/15, 6/15 next", a.done() === 5 && a.title() === "5/15" && a.seps().slice(-2).join() === "5/15,6/15" && a.idx() === 384 && a.y === y2, [a.done(), a.title(), a.seps(), a.idx(), y2, a.y].join(" "));
  less(); await a.pass(1500); ok("and taken back", a.done() === 4 && a.title() === "5/15" && a.seps().slice(-2).join() === "5/15,6/15" && a.idx() === 384, [a.done(), a.title(), a.seps()].join(" ")); more(); await a.pass(300); await away(); await a.over(); ok("read on: 6/15, nothing counted twice", a.title() === "6/15" && a.done() === 5, a.title() + a.done()); await a.read(N - 2, 0.7); await a.pass(1500); ok("and the next is counted as ever", a.done() === 6, a.done());
  /* reading on after a count to the end */
  const s = await a.begin(); ok("Home and the page say the same", s.sign === a.title(), s.sign + " " + a.title());
  /* Yours and Nitnem */
  a.scr.show("yours"); await a.pass(400); const row = () => a.$('#scrYours [data-k="gl:japji"]'); tap(row().querySelector(".cnt")); await a.pass(300); ok("Yours: the pill, and no sheet", up() === "6 of 15 done" && !a.d.body.classList.contains("sheet-on"), up()); less(); await a.pass(300); ok("Yours follows", /6\/15/.test(row().textContent) && row().querySelector(".prts").style.getPropertyValue("--d") === "5", row().innerHTML); await away();
  await a.home(); const nit = a.$("#scrHome .nitnem .cnt"); ok("Nitnem has it", !!nit); tap(nit); await a.pass(300); ok("and it opens the pill, not the Bani", up() === "5 of 15 done" && a.d.body.dataset.screen === "home", up()); await away();
  /* to the goal and past it, on the page */
  await a.begin(); await a.read(60, 1); await a.pass(900); const p = a.idx(); tap(a.$("#ttName")); await a.pass(200); for (let i = 0; i < 10; i++) more(); await a.pass(2000); ok("fifteen done midway: the page stands", a.done() === 15 && a.idx() === p && up() === "15 of 15 done", [a.done(), a.idx(), p, a.title(), up()].join(" ")); more(); await a.pass(300); ok("one past it", up() === "16 of 15 done"); less(); less(); await a.pass(1500); ok("back under: 15/15, the same place", a.done() === 14 && a.title() === "15/15" && a.idx() === p, [a.title(), a.idx()].join(" ")); await away();
  ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 1200));
});
/* Karam, 27 December: "in goal mode, the first read of the Baani does not show percentage" */
await run("how far the round is", async () => {
  const see = a => { const r = b => { if (!b) return null; const i = b.querySelector(".ring"), t = b.querySelector(".st, small").textContent; return { t, ring: i ? +i.style.getPropertyValue("--p") : 0 }; }, box = [...a.d.querySelectorAll("#scrHome .nitnem .bani, #scrHome .nitnem .chip")].find(x => /ਜਪੁ/.test(x.textContent)); return r(box); };
  const yours = async a => { a.scr.show("yours"); await a.pass(500); const w = a.$('#scrYours [data-k="gl:japji"]').closest(".day-w"); return [w.querySelector(".cnt").textContent + w.querySelector(".d2 small").textContent]; };
  const near = (x, want) => { const m = x && x.t.match(/(\d+)%/); return !!m && Math.abs(+m[1] - want) <= 6; };
  for (const [name, done, n] of [["the first round", 0, 5], ["the third", 2, 5]]) { const no = `${done + 1}/${n}`;
    const a = await open({ done, goal: { n } }); await a.home(); let s = see(a); ok(`${name}, not begun: ${no} and no percentage`, s && s.t === no && Math.abs(s.ring - done / n * 100) < .1, JSON.stringify(s));
    await a.begin(); await a.read(12, 1); await a.pass(2500); await a.home(); s = see(a); ok("its first panktis: a percentage, and the circle has begun", new RegExp("^" + no + " · [1-6]%$").test(s.t) && s.ring > done / n * 100, JSON.stringify(s));
    await a.scr.read(() => a.scr.openBani("japji")); await a.pass(2500); await a.read(150, 0.8); await a.pass(2500); await a.home(); s = see(a); ok("on to pankti 150: about 39%", near(s, 39) && Math.abs(s.ring - (done + .39) / n * 100) < 2, JSON.stringify(s)); const y = await yours(a); ok("Yours says the same", y[0] === s.t, y + " | " + s.t); await a.home(); const h = await a.slide(); ok("Home's slide too", h.sign + h.part === s.t && h.cta === "Continue", JSON.stringify(h)); ok("the number alone is what a tap changes", [...a.d.querySelectorAll(".cnt")].every(x => !/%/.test(x.textContent)));
    await a.scr.read(() => a.scr.openBani("japji")); await a.pass(2500); await a.read(N - 2, 0.7); await a.pass(2000); await a.home(); s = see(a); ok("read to its end: counted, and nothing yet of the next", a.done() === done + 1 && s.t === `${done + 2}/${n}`, JSON.stringify(s) + a.done()); ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack));
    await a.scr.read(() => a.scr.openBani("japji")); await a.pass(2500); await a.read(100, 0.8); await a.pass(2500); await a.home(); s = see(a); ok("the next round starts again from nothing: about 26%", near(s, 26) && s.t.startsWith(`${done + 2}/${n} · `), JSON.stringify(s)); const pg = a.title(); ok("the page's own title keeps to the number", pg === `${done + 2}/${n}`, pg);
    const b = await boot({ now: new Date(2026, 11, 26, 21, 0).getTime(), ls: a.dump() }); b.scr.show("home"); await b.pass(1500); s = see(b); ok("the app opened again: still there", near(s, 26), JSON.stringify(s)); if (b.errs.length) ok("no errors", false, String(b.errs[0].stack)); }
  /* a goal set over a Bani already under way */
  { const a = await open({ ls: { "rg-goal": null, "rg-goal-ts": null, "rg-goal-days": null } }); await a.scr.read(() => a.scr.openBani("japji")); await a.pass(2500); await a.read(190, 1.4); await a.pass(3000); const h = a.head(); a.G.setGoal({ bani: "japji", n: 5 }); await a.pass(1500); ok("a goal set with the Bani open: 1/5, the place stays", a.title() === "1/5" && a.head() === h, a.title() + a.head()); await a.home(); let s = see(a); ok("and what was read of it is there at once", near(s, 49) && s.t.startsWith("1/5 · "), JSON.stringify(s));
    await a.scr.read(() => a.scr.openBani("japji")); await a.pass(2500); await a.read(N - 2, 0.7); await a.pass(2000); ok("read on to the end: that is one", a.done() === 1, a.done()); ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack)); }
  /* another day; another device */
  { const r = [[0, 150]], old = await open({ done: 0, goal: { n: 5 }, ls: { "rg-goal-round": { bani: "japji", d: "2026-12-25", r, at: new Date(2026, 11, 25, 20, 0).getTime() } } }); await old.home(); let s = see(old); ok("yesterday's half round is not today's", s.t === "1/5", JSON.stringify(s));
    const late = await open({ done: 0, goal: { n: 5 }, now: new Date(2026, 11, 27, 2, 30).getTime(), ls: { "rg-goal-round": { bani: "japji", d: "2026-12-26", r, at: new Date(2026, 11, 27, 1, 50).getTime() } } }); await late.home(); s = see(late); ok("one read across the day's edge goes on", near(s, 39), JSON.stringify(s));
    const b = await open({ done: 0, goal: { n: 5 } }); await b.home(); b.G.takeGoal({ g: { bani: "japji", n: 5, auto: true }, ts: 5 }, {}, { bani: "japji", d: day, c: 0, r, at: new Date(2026, 11, 26, 19, 0).getTime() }); await b.pass(1500); s = see(b); ok("begun on the phone: the laptop says how far, at once", near(s, 39), JSON.stringify(s)); }
});
await run("the number done, on two devices", async () => {
  const a = await open(), S = await a.imp("rg/goalsync"), doc = {}; Object.assign(doc, S.toDoc(doc, a.G.goalState(), "rg_goal_d_phone")); const b = await open({ ls: { "rg-goal": null, "rg-goal-days": {}, "rg-goal-ts": 0 } }), take = (z, own) => { const x = S.fromDoc(doc, own); z.G.takeGoal(x.goal, x.others, x.part); }; take(b, "rg_goal_d_lap"); await b.pass(300);
  b.G.changeDone(-1); b.G.changeDone(-1); ok("the laptop takes two back from the phone's four", b.done() === 2, b.done()); Object.assign(doc, S.toDoc(doc, b.G.goalState(), "rg_goal_d_lap")); await a.begin(); take(a, "rg_goal_d_phone"); await a.pass(500); ok("the phone says two as well", a.done() === 2, a.done()); a.G.changeDone(1); Object.assign(doc, S.toDoc(doc, a.G.goalState(), "rg_goal_d_phone")); take(b, "rg_goal_d_lap"); await b.pass(300); ok("and three on both", a.done() === 3 && b.done() === 3, a.done() + " " + b.done());
  ok("no errors", !a.errs.length && !b.errs.length);
});
ok.end();
