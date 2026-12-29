/* Highlight on Word goes by the word heard and waits with him, while the page goes on as ever (SPEC 3.3b; the reader's 13.5, from t122). Karam, 29 December:
   "they don't know when to stop, when to pause". GR GC GS JSDOM */
import { boot, checker } from "./app.mjs"; import { speak, go } from "./follow-card.mjs"; const ok = checker(), P = "gurbani-reader:";
for (const [name, wps] of [["at an ordinary pace", 2.4], ["fast", 4.4]]) {
  const b = await boot({ phone: true, mic: true, ls: { [P + "rg-own"]: { fmLight: "word", fmDim: "read" } } }), key = "b:japji"; await go(b, { key, li: 40 }); let many = 0, back = 0, was = null, looks = 0; const at = [];
  const look = () => { const N = [...b.d.querySelectorAll("#stream .fm-now")], l = N[0] && N[0].closest("p.line"); if (N.length > 1) many++; if (!l) return; looks++; const x = { li: +l.dataset.i, tok: [...l.querySelectorAll(":scope > .w, :scope > .p")].indexOf(N[0]), t: b.T, line: +((b.d.querySelector("#stream .fm-line") || {}).dataset || {}).i }; if (was && (x.li < was.li || x.li === was.li && x.tok < was.tok)) back++; was = x; at.push(x); };
  let t0 = 0; const x = await speak(b, null, [{ key, li: 41, words: 60 }, { key, li: 55, words: 40, pause: 9, ev: "resume" }], { wps }, { acts: Array.from({ length: 1200 }, (_, i) => [i / 10, async () => { if (!i) t0 = b.T; look(); }]) });
  const stop = x.words[59], again = x.words[60], S = at.filter(z => (z.t - t0) / 1000 > stop.t1 + 2.5 && (z.t - t0) / 1000 < again.t0), n = new Set(S.map(z => z.li + "." + z.tok)).size, L = b.S.sectionOf(key).lineEls, far = z => { let d = z.tok - stop.tok; for (let l = stop.li; l < z.li; l++) d += L[l].querySelectorAll(":scope > .w, :scope > .p").length; return d; };
  ok(`${name}: he stops, and the word lit stands, four on at most`, S.length > 20 && n === 1 && far(S[0]) >= -1 && far(S[0]) <= 5, JSON.stringify([stop.li, stop.tok, S[0], n, far(S[0])])); ok("  he reads on, and it goes with him", at.at(-1).li >= x.words.at(-1).li - 1, at.at(-1).li + " " + x.words.at(-1).li); ok("  one word at a time, never back", !many && !back && looks > 150, `${many} ${back} ${looks}`);
  b.d.querySelector("#followBtn").click(); await b.pass(600); ok("  stopped, no word is left lit", !b.d.querySelector(".fm-now")); ok("  no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
}
ok.end();
