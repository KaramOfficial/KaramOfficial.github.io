/* Full screen from every way in and out, with the real app on a strict phone: it is given only to a request made inside the tap */
import { boot, checker } from "./app.mjs"; const ok = checker();
const G = "gurbani-reader:";
async function open() { const a = await boot({ phone: true, ls: { [G + "rg-own"]: { toldFull: 1 } } }); await a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000); const M = o => new a.w.MouseEvent("click", { bubbles: true, cancelable: true, clientX: 200, clientY: 390, ...o });
  a.hit = (el, o) => (typeof el === "string" ? a.$(el) : el).dispatchEvent(M(o)); a.bars = () => !a.d.body.classList.contains("bars-hidden");
  a.word = () => [...a.d.querySelectorAll("#stream p.line .w")][30];
  a.ways = { "an empty spot twice": async () => { a.hit("#stream", { clientX: 5 }); await a.pass(120); a.hit("#stream", { clientX: 5 }); },
    "Settings": async () => { (await a.imp("rg/sheets")).openSettings ? (await a.imp("rg/sheets")).openSettings() : a.hit("#setBtn"); await a.pass(500); const c = [...a.d.querySelectorAll("#sheet .chip")].find(x => /Turn on or off/.test(x.textContent)); if (!c) throw new Error("no chip"); a.hit(c); },
    "Play": async () => a.hit("#playBtn"), "a word twice": async () => { a.hit(a.word()); await a.pass(120); a.hit(a.word()); } };
  return a; }
const names = ["an empty spot twice", "Settings", "Play", "a word twice"];
for (const n of names) for (const [how, set] of [["given", {}], ["slowly", { slow: 700 }], ["refused", { refuse: true }]]) {
  const a = await open(); if (n === "Play" || n === "a word twice") { a.ui.settings && (a.ui.settings.autoScroll = true); } Object.assign(a.full, set);
  try { await a.ways[n](); } catch (e) { ok(n + ", " + how, false, String(e)); continue; } const asked = a.full.asked; await a.pass(30); await a.pass(2200);
  ok(`in by ${n}, ${how}`, asked === 1 && a.full.asked === 1 && a.full.on === (how !== "refused") && a.d.documentElement.classList.contains("is-full") === a.full.on, JSON.stringify([asked, a.full]));
  if (how !== "refused" && n !== "Play" && n !== "a word twice") { await a.pass(600); await a.ways[n](); await a.pass(2200); ok(`   and out`, !a.full.on && !a.d.documentElement.classList.contains("is-full"), JSON.stringify(a.full)); await a.ways[n](); await a.pass(2200); ok("   and in again", a.full.on); }
  if (how === "refused") { a.full.refuse = false; await a.pass(600); await a.ways["an empty spot twice"](); await a.pass(2200); ok("   asked again it is given", a.full.on); }
  ok("   no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 600));
}
/* the title bar has no button for it (Karam, 28 December: "we already have double tap to full screen"): so two taps go in and out wherever he
   reads, on the page's own edge, which no pankti covers, and the bars and the place don't mind */
for (const lay of ["para", "lines", "print"]) for (const where of ["by hand", "with Follow me", "while the voice plays", "in a Shabad", "with a mouse"]) {
  const a = await boot({ phone: where !== "with a mouse", wide: true, mic: true, ls: { [G + "rg-own"]: { toldFull: 1 } } }), who = `${where}, ${lay}: `, B = a.d.body.classList;
  await a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000); a.ui.setLayoutChoice(lay); await a.pass(800); a.full.refuse = true;
  if (where === "in a Shabad") { (await a.imp("rg/shabad")).fromSearch("a:26", 30); await a.pass(3500); }
  if (where === "with Follow me") { a.press("#followBtn"); await a.pass(1500); ok(who + "it follows", a.$("#followBtn").classList.contains("live")); }
  if (where === "while the voice plays") { a.E.togglePlay(); await a.pass(3000); ok(who + "it plays", !a.player.paused); }
  a.full.refuse = false; const at = a.head(), plays = !a.player.paused, edge = [...a.d.querySelectorAll("#stream section.item")][0], two = async () => { for (const el of [edge, edge]) { el.dispatchEvent(new a.w.MouseEvent("click", { bubbles: true, cancelable: true, clientX: 6, clientY: 390 })); await a.pass(120); } await a.pass(1500); };
  await two(); ok(who + "two taps on the page's edge: in, and the bars away", a.full.on && B.contains("bars-hidden")); await two(); ok(who + "  and out", !a.full.on); ok(who + "  nothing else changed", plays === !a.player.paused && (plays || a.head() === at) && !a.errs.length, a.head() + " " + at + " " + String(a.errs[0] && a.errs[0].stack).slice(0, 200));
}
{ const a = await open(); a.press("#topSet"); await a.pass(500); const c = [...a.d.querySelectorAll("#sheet button.chip")].find(x => /Turn on or off/.test(x.textContent)); ok("by the keys: a button in Settings", c && !c.disabled && c.tabIndex >= 0); }
ok.end();
