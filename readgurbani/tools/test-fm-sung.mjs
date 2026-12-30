/* A Shabad sung (SPEC 3.3m; the reader's 13.3, from t123), in the whole app: the page stays with it, goes back by itself, never asks. Karam, 29 December. GR GC GS JSDOM */
import { boot, checker } from "./app.mjs"; import { speak, go } from "./follow-card.mjs"; const ok = checker(), P = "gurbani-reader:", k = "a:671";
const b = await boot({ phone: true, mic: true, ls: { [P + "rg-own"]: { fmLight: "line", fmDim: "read" } } }); await go(b, { key: k, li: 18 });
const S = (li, tok, pause = 1) => ({ key: k, li, lines: 1, ...(tok ? { tok } : {}), pause }), plan = [S(18), S(18), S(19), S(19), S(18), S(22), S(23), S(23, 5), S(23, 5, 4), S(19), S(18, 5, 20), S(24), S(25), S(25, 5), S(25, 5, 8), S(19), S(18), S(26), S(27), S(27, 6), S(27, 6), S(19), S(18)];
let offers = 0, undo = 0; const see = () => { if (b.d.querySelector("#thereBtn") && !b.d.querySelector("#thereBtn").hidden && b.d.querySelector("#thereBtn").offsetParent !== null && /Go to/.test(b.d.querySelector("#thereBtn").textContent)) offers++; };
b.bus && b.bus.on && b.bus.on("fm:offer", o => { if (o) offers++; });
const x = await speak(b, null, plan, { wps: 0.9 }, { live: 1, style: "phone" }, 11), at = t => { let p = null; for (const y of x.shown) if (y.t <= t) p = y; return p; };
let all = 0, right = 0, next = 0; for (const w of x.words) if (w.t0 > x.words[0].t0 + 30) for (let t = w.t0; t < w.t1; t += 0.1) { const p = at(t); if (!p || !p.key) continue; all++; if (p.key === k && p.li === w.li) right++; if (p.key !== k || p.li > 27) next++; }
ok("the light is on the pankti sung, most of the time", right > 0.65 * all, `${right} of ${all}`); ok("never in the next Shabad", !next, String(next)); ok("never asked", !offers, String(offers)); ok("no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
const backs = x.shown.filter((y, i) => i && y.key && x.shown[i - 1].key && y.li < x.shown[i - 1].li).length; ok("it went back with him", backs >= 4, String(backs));
ok.end();
