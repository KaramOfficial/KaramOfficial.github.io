/* Karam, 27 December: "Some of the taps never highlight the sentence", though Home kept the place. Read on by hand, then every
   kind of tap in every kind of place: whatever else the tap does, the pankti being read is lit after it, and it is the saved place. */
import { boot, checker } from "./app.mjs"; const ok = checker(), P = "gurbani-reader:";
async function run(name, open, { goal, hl = "word", layout, heard, rests = [200] } = {}) {
  const a = await boot({ phone: true, ls: goal ? { [P + "rg-goal"]: JSON.stringify({ bani: goal, n: 15 }), [P + "rg-goal-ts"]: "5" } : {} }), d = a.d, w = a.w; a.store.setSetting("hlMode", hl); if (layout) a.store.setSetting("layout", layout);
  await open(a); await a.pass(3000); const bad = [];
  if (heard) { a.ui.setBars(true); a.press("#playBtn"); await a.pass(9000); if (a.player.paused) bad.push("it did not play"); a.press("#playBtn"); await a.pass(900); }
  const click = (el, y, x = 50) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, composed: true, clientX: x, clientY: y }));
  const hidden = () => d.body.classList.contains("bars-hidden");
  const lineOff = n => { const e = a.eye(), s = a.S.sectionOf(e.key), i = Math.max(0, Math.min(s.item.lines.length - 1, e.idx + n)); return a.S.lineEl(e.key, i); };
  const word = n => { const p = lineOff(n), q = p.querySelector(".w"); return q ? click(q, p.getBoundingClientRect().top + 10) : click(p, p.getBoundingClientRect().top + 10); };
  const kinds = { "a word of it": () => word(0), "a word of another pankti": () => word(4), "beside a word": () => { const p = lineOff(0); click(p, p.getBoundingClientRect().top + 10, 385); }, "the end of a line": () => { const p = lineOff(1); click(p, p.getBoundingClientRect().top + 10, 700); }, "the empty page": () => click(d.querySelector("#stream .item"), 500, 5) };
  for (const slow of [false, true]) for (const bars of [false, true]) for (const [k, tap] of Object.entries(kinds)) for (const rest of rests) {
    a.ui.setBars(bars); await a.pass(600);
    if (slow) for (let i = 0; i < 90; i++) { a.wheel(); a.setY(a.y + 2); await a.pass(16); } else await a.scroll(420, 260);
    await a.pass(rest); const was = hidden(); tap(); await a.pass(700);
    const lit = [...d.querySelectorAll("#stream p.line.lit")], e = a.eye(), at = a.S.lineEl(e.key, e.idx), head = a.head(a.store.activeCtx());
    if (lit.length !== 1 || lit[0] !== at) bad.push(`${k} (${slow ? "slow" : "quick"}, controls ${was ? "away" : "up"}, ${rest}): ${lit.length ? "another" : "nothing"} lit, place ${head}, page ${e.key}/${e.idx}`);
    else if (head !== (a.store.getHead().mode ? e.key + "/" + e.idx : head)) bad.push(`${k}: lit, but the place is ${head}, page ${e.key}/${e.idx}`);
    await a.pass(1500);
  }
  ok(name + ": every tap lights the pankti being read", !bad.length, "\n   " + bad.join("\n   ")); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 600));
}
const bani = id => a => a.scr.read(() => a.scr.openBani(id));
/* as a phone is left that shows nothing of the voice, which is how the reader itself starts: the light is not the voice's */
await run("Jaap Sahib, the voice's own light off", bani("jaap"), { hl: "off", rests: [1300, 200] });
await run("Japji Sahib heard and paused, a goal on, the voice's light off", bani("japji"), { hl: "off", goal: "japji", heard: true });
await run("on into the next Banis, in paragraphs, the voice's light off", bani("tav"), { hl: "off", layout: "para" });
await run("Jaap Sahib", bani("jaap"), { rests: [1300, 200] });
await run("Jaap Sahib heard and paused, a goal on", bani("jaap"), { goal: "jaap", heard: true });
await run("Japji Sahib, run on in paragraphs", bani("japji"), { layout: "para" });
await run("From Tav Prasad on into the next Banis", bani("tav"), { hl: "sentence" });
await run("an Ang", a => a.scr.read(() => a.E.openTarget("a:5", 0)));
await run("one Shabad out of a search", a => a.scr.read(async () => (await a.imp("rg/shabad")).look("a:8", 20)), { rests: [900] });

/* his day in Nitnem: opened from Home, the first tap, on by a flick, heard and paused, Home and back. What is lit is what Home shows, on the screen */
for (const [id, goal, hl] of [["japji", "japji", "off"], ["jaap", null, "off"], ["sohila", null, "word"], ["anand", "japji", "sentence"]]) {
  const a = await boot({ phone: true, ls: goal ? { [P + "rg-goal"]: JSON.stringify({ bani: goal, n: 15 }), [P + "rg-goal-ts"]: "5" } : {} }), d = a.d, w = a.w, bad = []; await a.pass(500); a.store.setSetting("hlMode", hl);
  const T = (k, y) => { const e = new w.Event(k, { bubbles: true }); e.touches = k === "touchend" ? [] : [{ clientX: 90, clientY: y }]; d.body.dispatchEvent(e); };
  const tap = async (y, jit = 0) => { T("touchstart", y); if (jit) T("touchmove", y - jit); T("touchend", y); await a.pass(10); const at = a.S.lineAtY(y), el = a.S.lineEl(at.key, at.idx), q = el.querySelector(".w") || el; q.dispatchEvent(new w.MouseEvent("click", { bubbles: true, composed: true, clientX: 50, clientY: y })); await a.pass(400); };
  const see = n => { const l = [...d.querySelectorAll("#stream .line.lit")], y = l[0] ? l[0].getBoundingClientRect().top : -1, [k, i] = a.head(a.store.activeCtx()).split("/"); if (l.length !== 1 || l[0] !== a.S.lineEl(k, +i) || y < 60 || y > 700) bad.push(`${n}: ${l.length} lit, at ${y}, place ${k}/${i}`); };
  const go = async () => { a.scr.show("home"); await a.pass(900); a.scr.read(() => a.scr.openBani(id)); await a.pass(3000); };
  await go(); await tap(500); see("the first tap"); await a.pass(5000); see("five seconds on"); await a.scroll(300, 300, 1500); ok(id + ": a scroll puts it out", !d.querySelector("#stream .line.lit")); await tap(420, 9); see("a tap that slips"); await tap(300); see("another");
  await a.scroll(3000, 400, 60); await tap(300); await a.pass(1500); see("a tap right after a long flick"); a.ui.setBars(true); a.press("#playBtn"); await a.pass(6000); ok(id + ": heard, the light is the voice's", a.player.paused || !d.querySelector("#stream .line.lit")); a.ui.setBars(true); if (!a.player.paused) a.press("#playBtn"); await a.pass(900); see("paused"); await a.scroll(700, 300, 1200); await tap(500); see("on by hand, a tap");
  await go(); await tap(500); see("Home and back, a tap"); a.w.dispatchEvent(new a.w.Event("resize")); await a.pass(900); see("the page laid out again"); ok(`${id}${goal ? ", a goal on" : ""}, ${hl}: what is lit is the place, on the screen`, !bad.length, bad.join("; ")); ok("no errors", !a.errs.length, a.errs.map(String).join());
}
/* and it is seen: a ground of its own in every layout, and in every look clear of the paper */
{ const fs = await import("fs"), css = fs.readFileSync((process.env.RG || new URL("..", import.meta.url).pathname) + "/css/app.css", "utf8"); ok("the lit pankti has a ground in every layout", /:is\(\.lay-lines,\.rv-card\) \.line:is\(\.mark,\.lit\)::before\{[^}]*background:var\(--here\)/.test(css) && /lay-para,\.lay-print\) \.line:is\(\.mark,\.lit\)\{background:var\(--here\)/.test(css) && /\.night \.line:is\(\.mark,\.lit\)\{[^}]*color:var\(--mark\)/.test(css)); }
ok.end();
