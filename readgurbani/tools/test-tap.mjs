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
    const lit = [...d.querySelectorAll("#stream p.line.read")], e = a.eye(), at = a.S.lineEl(e.key, e.idx), head = a.head(a.store.activeCtx());
    if (lit.length !== 1 || lit[0] !== at) bad.push(`${k} (${slow ? "slow" : "quick"}, controls ${was ? "away" : "up"}, ${rest}): ${lit.length ? "another" : "nothing"} lit, place ${head}, page ${e.key}/${e.idx}`);
    else if (head !== (a.store.getHead().mode ? e.key + "/" + e.idx : head)) bad.push(`${k}: lit, but the place is ${head}, page ${e.key}/${e.idx}`);
    await a.pass(1500);
  }
  ok(name + ": every tap lights the pankti being read", !bad.length, "\n   " + bad.join("\n   ")); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 600));
}
const bani = id => a => a.scr.read(() => a.scr.openBani(id));
await run("Jaap Sahib", bani("jaap"), { rests: [1300, 200] });
await run("Jaap Sahib heard and paused, a goal on", bani("jaap"), { goal: "jaap", heard: true });
await run("Japji Sahib, run on in paragraphs", bani("japji"), { layout: "para" });
await run("From Tav Prasad on into the next Banis", bani("tav"), { hl: "sentence" });
await run("an Ang", a => a.scr.read(() => a.E.openTarget("a:5", 0)));
await run("one Shabad out of a search", a => a.scr.read(async () => (await a.imp("rg/shabad")).look("a:8", 20)), { rests: [900] });
ok.end();
