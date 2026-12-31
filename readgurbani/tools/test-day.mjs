/* What Home puts forward, hour by hour (SPEC 7.5; Karam, 28 December, 7:44 AM: "Rehraas Sahib only starts showing up in the evening so maybe
   after 4 PM. Before that you know Sukhmani Sahib, remaining goal Baanis like Japuji Sahib ... and whatever other bani user has added") */
import { boot, checker } from "./app.mjs"; const ok = checker(), P = "gurbani-reader:", day = "2026-12-28", J = JSON.stringify, only = process.argv[2];
const at = (h, m = 0, d = 28) => new Date(2026, 11, d, h, m).getTime(), GOAL = { "rg-goal": { bani: "japji", n: 15, auto: true }, "rg-goal-ts": at(9, 0, 25), "rg-goal-days": { [day]: { japji: 5 } } }, AM = ["japji", "jaap", "tav", "chaupai", "anand"];
async function open(now, ls = {}, ticks = []) {
  const a = await boot({ phone: true, now, ls: Object.fromEntries(Object.entries(ls).map(([k, v]) => [k.startsWith(P) ? k : P + k, v])) }); a.N = await a.imp("rg/today"); a.G = await a.imp("rg/goal"); a.H = await a.imp("gr/store"); if (ticks.length) a.N.tick(ticks); a.scr.show("home"); await a.pass(1200);
  const en = s => s.replace(/ .*/, "");
  a.lead = () => { const x = a.$("#scrHome .nitnem .lead [aria-label]:not(.tickbox)"); return x ? en(x.getAttribute("aria-label")) : ""; }; a.chips = () => [...a.d.querySelectorAll("#scrHome .nitnem .chip")].map(x => en(x.getAttribute("aria-label"))); a.slides = () => [...a.d.querySelectorAll("#scrHome .slide")].map(x => x.textContent); a.has = n => a.slides().some(s => s.includes(n)); a.first = n => (a.slides()[0] || "").includes(n);
  a.to = async (h, m = 0, d = 28) => { a.T = at(h, m, d); await a.pass(31000); }; a.go = async id => { await a.scr.read(() => a.scr.openBani(id)); await a.pass(3000); }; a.home = async () => { a.scr.show("home"); await a.pass(1200); }; return a;
}
const nine = a => new Set([a.lead(), ...a.chips()].filter(Boolean)).size === 9 && a.chips().length === (a.lead() ? 8 : 9);
const clean = a => ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 900));
const run = async (name, f) => { if (only && !name.includes(only)) return; console.log("\n# " + name); try { await f(); } catch (e) { ok(name + " ran", false, String(e && e.stack || e).slice(0, 1200)); } };

await run("his morning, 7:44", async () => {
  const a = await open(at(6), GOAL, AM); await a.go("sukhmani"); await a.read(90, 1.2); await a.pass(2500); await a.go("chaupai"); await a.read(3, 1); a.N.tick(["chaupai"]); a.T = at(7, 44); await a.home();
  ok("Sukhmani Sahib, which he began, stands first", a.lead() === "Sukhmani", a.lead()); ok("then his goal, then what waits", a.chips().slice(0, 3).join() === "Japji,Rehraas,Kirtan", a.chips().join()); ok("every Bani is still there", nine(a), a.chips().join()); ok("no slide of Rehraas or Sohila", !a.has("Rehraas") && !a.has("Sohila"), a.slides().join(" | "));
  ok("slides: Sukhmani, and Japji 6/15", a.has("Sukhmani") && a.has("6/15"), a.slides().join(" | ")); ok("5 of 7 today", /5 of 7 today/.test(a.txt("#scrHome .nitnem h2")), a.txt("#scrHome .nitnem h2"));
  await a.go("japji"); await a.read(60, 1); await a.pass(2500); await a.home(); ok("read a little of the sixth Japji Sahib since: that one first", a.lead() === "Japji" && a.chips()[0] === "Sukhmani", a.lead() + a.chips().slice(0, 2));
  const wait = a.$('#scrHome .nitnem .chip[aria-label^="Rehraas"]'); wait.click(); await a.pass(3000); ok("Rehraas Sahib opens from the row all the same", a.store.activeCtx() === "bani:rehraas", a.store.activeCtx()); await a.read(60, 1); await a.pass(2500); await a.home(); ok("begun early, it waits no more", a.lead() === "Rehraas" && a.first("Rehraas"), a.lead() + a.slides()[0]);
  clean(a);
});
for (const goal of [false, true]) await run("the whole day, " + (goal ? "with" : "without") + " a goal", async () => {
  const none = goal ? "Japji" : "", want = h => h < 16 ? none : h < 21 ? "Rehraas" : "Rehraas";
  { const a = await open(at(2), goal ? GOAL : {}, AM), bad = []; for (let h = 2; h <= 25; h++) { await a.to(h % 24, 0, h > 23 ? 29 : 28); const w = h < 21 ? want(h) : "Kirtan"; if (a.lead() !== w || !nine(a) || a.has("Rehraas") !== (h >= 16 && h < 21) || a.has("Sohila") !== (h >= 21)) bad.push(h + ": " + a.lead() + " " + a.slides().join("|").slice(0, 200)); }
  ok("the morning read, hour by hour with Home open: " + (none || "no Bani") + " to 4, Rehraas to 9, Sohila to 2", !bad.length, bad.join("\n"));
  clean(a); }
  { const a = await open(at(15, 30), goal ? GOAL : {}, AM);
  await a.to(15, 59); const b = a.lead(); await a.to(16, 0); ok("it changes at 4 by itself", b === none && a.lead() === "Rehraas", b + a.lead());
  await a.to(17); a.N.tick(["rehraas"]); await a.pass(500); ok("Rehraas read: Sohila waits for 9", a.lead() === none && !a.has("Sohila"), a.lead()); await a.to(21); ok("and comes then", a.lead() === "Kirtan" && a.has("Sohila"), a.lead());
  await a.to(1, 30, 29); ok("half past one at night is still that evening", a.lead() === "Kirtan" && /6 of 7/.test(a.txt("#scrHome .nitnem h2")), a.lead()); a.N.tick(["sohila"]); await a.pass(500); ok("all read: only the goal is left, or none", a.lead() === none && nine(a), a.lead());
  await a.to(2, 1, 29); ok("a new day at 2: Japji Sahib", a.lead() === "Japji" && !a.has("Rehraas") && !a.has("Sohila"), a.lead() + a.slides()); clean(a); }
  const c = await open(at(2), goal ? { ...GOAL, "rg-goal-days": {} } : {}), un = []; for (let h = 2; h <= 25; h++) { await c.to(h % 24, 0, h > 23 ? 29 : 28); const w = h < 16 ? "Japji" : h < 21 ? "Rehraas" : "Kirtan"; if (c.lead() !== w || !nine(c)) un.push(h + ": " + c.lead()); } ok("nothing read: Japji to 4, Rehraas to 9, Sohila to 2", !un.length, un.join("\n"));
  await c.to(18); c.N.tick(["rehraas"]); await c.pass(500); ok("Rehraas read in the evening: what the morning left", c.lead() === "Japji", c.lead()); clean(c);
});
await run("his own Nitnem", async () => {
  const a = await open(at(10), {}, AM); ok("the morning read, Asa Di Vaar not his: not put forward, in the row", a.lead() === "" && a.chips().includes("Asa") && !a.has("Asa"), a.lead()); a.N.setMine("asa", true); await a.pass(500); ok("added to his Nitnem: first", a.lead() === "Asa" && a.has("Asa"), a.lead()); a.N.setMine("sukhmani", true); await a.pass(500); ok("both added: in their order", a.lead() === "Sukhmani" && a.chips()[0] === "Asa", a.lead() + a.chips()[0]);
  a.N.tick(["asa", "sukhmani"]); await a.pass(500); ok("both read: none", a.lead() === ""); a.N.setMine("asa", false); a.N.setMine("sukhmani", false); await a.pass(300);
  const b = await open(at(10), {}, AM); await b.go("asa"); await b.read(80, 1.2); await b.pass(2500); await b.home(); ok("begun today and not in his Nitnem: first until read", b.lead() === "Asa" && b.first("Asa"), b.lead()); await b.to(16); ok("at 4 Rehraas comes before it", b.lead() === "Rehraas" && b.has("Asa"), b.lead()); b.N.tick(["rehraas"]); await b.pass(500); ok("then it again", b.lead() === "Asa", b.lead()); clean(a); clean(b);
  const c = await open(at(10), { "rg-nitnem-set": ["rehraas", "sohila"] }); ok("only evening Banis are his: none in the morning", c.lead() === "" && nine(c) && c.slides().length > 0 && !c.has("Rehraas"), c.lead() + c.slides()); const d = await open(at(10), { "rg-nitnem-set": [] }); ok("no Nitnem at all", d.lead() === "" && nine(d)); clean(c); clean(d);
});
await run("evening Banis as goals", async () => {
  const G = { "rg-goal": { bani: "rehraas", n: 3, auto: true }, "rg-goal-ts": at(9, 0, 25), "rg-goal-days": {} }; const a = await open(at(10), G, AM); ok("a goal of Rehraas Sahib waits too", a.lead() === "" && !a.has("1/3") && nine(a), a.lead() + a.slides()); await a.to(16); ok("from 4 it has its slide", a.lead() === "Rehraas" && a.has("1/3"), a.lead() + a.slides()); clean(a);
  const b = await open(at(10), G, AM); b.G.changeDone(1, day, "rehraas"); await b.pass(500); ok("one counted in the morning: he has begun, so the next is offered", b.lead() === "Rehraas" && b.has("2/3"), b.lead() + b.slides()); clean(b);
});
await run("last night's place", async () => {
  const a = await open(at(19, 0, 27)); await a.go("rehraas"); await a.read(120, 1); await a.pass(3000); await a.home(); ok("in the evening it is his place", a.first("Rehraas") && a.lead() === "Rehraas", a.slides()[0]); const kept = a.dump();
  const b = await open(at(7), kept); ok("in the morning it is no slide", !b.has("Rehraas") && b.lead() === "Japji", b.slides().join(" | ")); await b.go("rehraas"); ok("a new day: opened, it begins, and one card says where he stopped (SPEC 7.1d)", b.head() === "b:rehraas/0" && /You stopped here last time/.test(document.querySelector("#float").textContent), b.head()); const c = await open(at(17), kept); ok("and in the evening it is offered again, from its beginning", c.first("Rehraas") && c.lead() === "Rehraas", c.slides()[0]);
  const d = await open(at(19, 0, 27)); await d.go("sukhmani"); await d.read(90, 1); await d.pass(3000); const e = await open(at(7), d.dump(), AM); ok("Sukhmani Sahib left yesterday is still his place", e.has("Sukhmani"), e.slides().join(" | ")); [a, b, c, d, e].forEach(clean);
});
await run("the Bani after this one", async () => {
  const a = await open(at(7), GOAL, AM.slice(1, 4)); ok("in the morning Anand Sahib is next", a.N.nextBani("chaupai") === "anand", a.N.nextBani("chaupai")); a.N.tick(["anand"]); ok("after the last of them the goal, not Rehraas", a.N.nextBani("anand") === "japji", a.N.nextBani("anand")); a.T = at(16, 30); ok("after 4, Rehraas", a.N.nextBani("anand") === "rehraas"); a.N.tick(["rehraas"]); ok("then the goal, not Sohila", a.N.nextBani("rehraas") === "japji"); a.T = at(22); ok("at night Sohila", a.N.nextBani("rehraas") === "sohila"); clean(a);
});
ok.end();
