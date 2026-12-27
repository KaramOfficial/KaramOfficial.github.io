/* Full screen from every way in and out, with the real app on a strict phone: it is given only to a request made inside the tap */
import { boot, checker } from "./app.mjs"; const ok = checker();
const G = "gurbani-reader:";
async function open() { const a = await boot({ phone: true, ls: { [G + "rg-own"]: { toldFull: 1 } } }); await a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000); const M = o => new a.w.MouseEvent("click", { bubbles: true, cancelable: true, clientX: 200, clientY: 390, ...o });
  a.hit = (el, o) => (typeof el === "string" ? a.$(el) : el).dispatchEvent(M(o)); a.veil = () => a.d.documentElement.classList.contains("fs-turn"); a.bars = () => !a.d.body.classList.contains("bars-hidden");
  a.word = () => [...a.d.querySelectorAll("#stream p.line .w")][30];
  a.ways = { "the top bar's button": async () => a.hit("#topFull"), "an empty spot twice": async () => { a.hit("#stream", { clientX: 5 }); await a.pass(120); a.hit("#stream", { clientX: 5 }); },
    "Settings": async () => { (await a.imp("rg/sheets")).openSettings ? (await a.imp("rg/sheets")).openSettings() : a.hit("#setBtn"); await a.pass(500); const c = [...a.d.querySelectorAll("#sheet .chip")].find(x => /Turn on or off/.test(x.textContent)); if (!c) throw new Error("no chip"); a.hit(c); },
    "Play": async () => a.hit("#playBtn"), "a word twice": async () => { a.hit(a.word()); await a.pass(120); a.hit(a.word()); } };
  return a; }
const names = ["the top bar's button", "an empty spot twice", "Settings", "Play", "a word twice"];
for (const n of names) for (const [how, set] of [["given", {}], ["slowly", { slow: 700 }], ["refused", { refuse: true }]]) {
  const a = await open(); if (n === "Play" || n === "a word twice") { a.ui.settings && (a.ui.settings.autoScroll = true); } Object.assign(a.full, set);
  try { await a.ways[n](); } catch (e) { ok(n + ", " + how, false, String(e)); continue; } const asked = a.full.asked; await a.pass(30); const soon = a.veil(); await a.pass(2200);
  ok(`in by ${n}, ${how}`, asked === 1 && a.full.asked === 1 && a.full.on === (how !== "refused") && !a.veil() && (how !== "refused" || !soon) && a.d.documentElement.classList.contains("is-full") === a.full.on, JSON.stringify([asked, a.full, soon, a.veil()]));
  if (how !== "refused" && n !== "Play" && n !== "a word twice") { await a.pass(600); await a.ways[n](); await a.pass(2200); ok(`   and out`, !a.full.on && !a.veil() && !a.d.documentElement.classList.contains("is-full"), JSON.stringify(a.full)); await a.ways[n](); await a.pass(2200); ok("   and in again", a.full.on && !a.veil()); }
  if (how === "refused") { a.full.refuse = false; await a.pass(600); await a.ways["the top bar's button"](); await a.pass(2200); ok("   asked again it is given", a.full.on && !a.veil()); }
  ok("   no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 600));
}
ok.end();
