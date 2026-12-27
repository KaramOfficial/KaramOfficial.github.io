/* What must hold in every build before it goes live, on a phone as strict as they come: the app starts with
   no error, Play starts the voice from everywhere, full screen is asked for in the tap, Home opens the place, a scroll moves it */
import { boot, checker } from "./app.mjs"; const ok = checker(), P = "gurbani-reader:";
const M = (a, o) => new a.w.MouseEvent("click", { bubbles: true, cancelable: true, clientX: 200, clientY: 390, ...o }), hit = (a, el, o) => (typeof el === "string" ? a.$(el) : el).dispatchEvent(M(a, o)), clean = (a, n) => ok(n + ": no script errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 500));
const goal = { [P + "rg-goal"]: { bani: "japji", n: 15, auto: true }, [P + "rg-goal-ts"]: 5, [P + "rg-goal-days"]: { "2026-12-26": { japji: 4 } } };
for (const phone of [true, false]) for (const ls of [{}, goal]) {
  const who = (phone ? "phone" : "computer") + (ls === goal ? ", with a goal" : ", new"); let a = await boot({ phone, ls }); clean(a, who + ", start"); ok(who + ": Home is there", a.d.body.dataset.screen === "home" && !!a.$("#scrHome .cta"));
  await a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000); const h0 = a.head(); await a.scroll(900, 400, 1500); const h1 = a.head(); ok(who + ": a scroll moves the place", h1 !== h0 && h1 === "b:japji/" + a.eye().idx, h0 + " " + h1);
  hit(a, "#playBtn"); await a.pass(3000); ok(who + ": Play on the pill starts the voice", !a.player.paused && a.player.key === "b:japji"); if (phone) ok(who + ": and full screen, asked in the tap", a.full.on && a.full.asked === 1, JSON.stringify(a.full)); hit(a, "#playBtn"); await a.pass(800); ok(who + ": and stops it", a.player.paused);
  if (phone) { hit(a, "#topFull"); await a.pass(2500); ok(who + ": out of full screen", !a.full.on); hit(a, "#playBtn"); await a.pass(2000); ok(who + ": Play after full screen in and out", !a.player.paused); hit(a, "#playBtn"); await a.pass(800); hit(a, "#topFull"); await a.pass(2500); ok(who + ": and in again", a.full.on); }
  const w = [...S(a)].find(x => x.closest("p.line").dataset.i > 20) || [...S(a)][60]; hit(a, w); await a.pass(120); hit(a, w); await a.pass(2500); ok(who + ": a word pressed twice plays", !a.player.paused); a.player.pause(); await a.pass(1200); clean(a, who + ", reading");
  const at = a.head(); a.scr.show("home"); await a.pass(1200); hit(a, ".cta"); await a.pass(3000); ok(who + ": Home opens the place", a.d.body.dataset.screen === "read" && a.head() === at, at + " " + a.head());
  a.scr.show("home"); await a.pass(1000); const mini = a.$("#miniPlay"); if (mini) { hit(a, mini); await a.pass(2500); ok(who + ": Play from Home", !a.player.paused); a.player.pause(); await a.pass(800); }
  a.scr.show("read", { keep: true }); await a.pass(800); const ms = a.media || {}; if (ms.play) { ms.play(); await a.pass(2000); ok(who + ": Play on the phone's media card", !a.player.paused); ms.pause(); await a.pass(800); ok(who + ": and its pause", a.player.paused); } else ok("the media card's buttons are there", false);
  clean(a, who + ", all of it"); const kept = a.dump(), last = a.head(); a = await boot({ phone, ls: kept }); clean(a, who + ", opened again as after an update"); await a.scr.read(() => a.scr.openBani("japji")); await a.pass(3000); ok(who + ": the place is kept", a.head() === last, last + " " + a.head()); hit(a, "#playBtn"); await a.pass(2500); ok(who + ": and Play plays", !a.player.paused); clean(a, who + ", after an update");
}
function S(a) { return a.d.querySelectorAll("#stream p.line .w"); }
ok.end();
