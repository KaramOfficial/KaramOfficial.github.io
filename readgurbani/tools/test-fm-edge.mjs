/* Karam, 28 December: "the last pankti that has not even been dimmed yet ... scrolls too close to the top, or scrolls out as well", where a title or
   an Ang's separator comes next. While Follow me goes along, the beginning of the pankti he is in stays in view until a word after it is heard,
   and the page never leaps to make up for it (the reader's SPEC 13.6, from t115). GR GC GS JSDOM */
import { boot, checker } from "./app.mjs"; import { speak, go } from "./follow-card.mjs"; const ok = checker();
for (const [name, key, li, words, wps, lh, wrap] of [["over an Ang's end", "a:729", 30, 140, 2.4, 48, 34], ["read fast", "a:729", 30, 160, 3.6, 48, 34], ["large letters", "a:729", 30, 120, 2.2, 68, 24], ["long panktis", "a:1389", 5, 170, 2.6, 56, 22], ["Rehraas Sahib's titles", "b:rehraas", 20, 160, 2.4, 48, 34]]) {
  const b = await boot({ phone: true, mic: true, lh }), L = b.layout; L.wrap = wrap; L.sep = 170; L.air = 55; await go(b, { key, li }); const ys = []; let top = 999, low = 0, n = 0;
  await speak(b, null, [{ key, li, words }], { wps }, { acts: Array.from({ length: 1500 }, (_, i) => [2 + i / 10, async () => { ys.push(b.y); const h = b.d.querySelector("#stream .fm-here"), l = b.d.querySelector("#stream .fm-line"); if (!h || !l) return; n++; top = Math.min(top, h.getBoundingClientRect().top); low = Math.max(low, l.getBoundingClientRect().top); }]) });
  const v = ys.slice(1).map((y, i) => (y - ys[i]) * 10), most = Math.round(Math.max(...v));
  ok(`${name}: never above ${50} px, in ${n} looks`, n > 100 && top >= 50, Math.round(top)); ok("  the light keeps to the upper two thirds", low < 560, Math.round(low)); ok("  and the page glides", most < 420, most); ok("  no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
}
ok.end();
