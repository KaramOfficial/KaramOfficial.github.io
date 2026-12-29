/* A mic that goes quiet while they read in full flow starts anew in some 4 s, once a silence; in a slow reading it is left alone (the reader's SPEC 13.9,
   from t120). Karam, Dec 29: "it's not keeping up with my pace". GR GC GS JSDOM */
import { boot, checker } from "./app.mjs"; import { speak, go } from "./follow-card.mjs"; const ok = checker();
for (const [name, wps, quiet, want] of [["fast", 4.6, 12, 1], ["fast, a long stop", 4.6, 32, 1], ["fast, a breath", 4.6, 2, 0], ["slow", 2.2, 12, 0], ["slow, a longer stop", 2.2, 18, 0]]) {
  const b = await boot({ phone: true, mic: true }), key = "b:japji", at = []; await go(b, { key, li: 40 }); let n = 0;
  const x = await speak(b, null, [{ key, li: 41, words: 100 }, { key, li: 70, words: 60, pause: quiet, ev: "resume" }], { wps }, { acts: Array.from({ length: 2400 }, (_, i) => [i / 10, async () => { if (b.mics.length !== n) { n = b.mics.length; at.push(+(i / 10).toFixed(1)); } }]) });
  const stop = x.words[99].t1, back = x.words[100].t0, end = x.words.at(-1), more = at.slice(1).filter(t => t < back); console.log(name, "last word", stop.toFixed(1), "mics", at.join(" "), "again", back.toFixed(1));
  ok(`${name}: ${want ? "one new mic" : "the same mic"} in ${quiet} s of nothing`, more.length === want, String(more)); if (want) ok("  after 3.5 to 6 s", more[0] - stop > 3 && more[0] - stop < 6, more[0] - stop);
  const l = x.shown.filter(s => s.key).at(-1); ok("  and it goes on with them", l && l.key === key && l.li >= end.li - 1 && l.li <= end.li + 4, l && l.li + " for " + end.li); ok("  no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
}
ok.end();
