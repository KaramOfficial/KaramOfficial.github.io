/* Kirtan with its Shabad on the page (SPEC 3.9, DESIGN 5q; the reader's 13.3 and 13.6, from t126): the pankti come back to is held at the top while another is sung, and the page doesn't move for it. One, or
   two that are sung together (Karam, 30 December: "Pinning two when needed is a good idea"); none in Paath. GR GC GS JSDOM */
import { boot, checker } from "./app.mjs"; import { speak, go } from "./follow-card.mjs"; const ok = checker(), P = "gurbani-reader:", F = process.env.GR + "/tools/followme/", { items } = await import(F + "data.mjs");
const A = "a:227", REF = 37, S = (key, li, lines = 1, pause = 0.8) => ({ key, li, lines, pause }), place = l => l ? l.closest("section").dataset.k + "/" + l.dataset.i : "", R = A + "/" + REF;
async function open(own = {}) {
  const b = await boot({ phone: true, mic: true, ls: { [P + "rg-own"]: { fmLight: "none", fmDim: "read", ...own } } }), One = await b.imp("rg/shabad"); await go(b, { key: "a:320", li: 9 }); b.scr.show("search"); await b.pass(600); b.scr.show("read"); One.fromSearch(A, REF); await b.pass(4000); ok("one Shabad", One.viewing()); return b;
}
const look = b => { const e = b.d.querySelector("#pin"), L = [...b.d.querySelectorAll("#pin .line")].filter(p => !p.classList.contains("away")), r = b.S.lineEl(A, REF).getBoundingClientRect(), c = b.d.body.classList; return { y: b.y, on: !!e && e.classList.contains("on"), off: !!e && L.length > 0 && L.every(p => p.classList.contains("off")), text: L.map(p => p.textContent.trim()).join("|"), n: L.length, lit: L.filter(p => !p.classList.contains("off")).map(p => +p.dataset.i).join(), held: c.contains("fm-held"), line: place(b.d.querySelector("#stream .fm-line")), here: place(b.d.querySelector("#stream .fm-here")), top: r.top, way: c.contains("fm-hand") || !!b.d.querySelector("#recenterBtn:not([hidden])") }; };
async function sing(b, plan, read = { wps: 1.3 }) { const seen = [], x = await speak(b, null, plan, { ...read, items }, { live: 1, style: "phone", acts: Array.from({ length: 1400 }, (_, i) => [i / 2, async () => seen.push({ t: i / 2, ...look(b) })]) }, 5); seen.forEach(s => { const w = x.words.filter(w => w.t0 <= s.t).pop(); s.said = w ? w.key + "/" + w.li : ""; }); return seen; }

/* ---------- sung ---------- */
{
  const b = await open(), v = i => i < 18 ? S(A, REF + i) : S("a:228", i - 18), r = S(A, REF); const seen = await sing(b, [r, r, v(3), v(3), r, v(9), v(9), v(10), r, v(12), v(12), r, v(14), v(14), r, r]);
  if (process.env.V) console.log(seen.filter((_, i) => i % 4 === 0).map(s => [s.t.toFixed(0), s.said, s.line, s.here, s.on ? "PIN" : "", s.off ? "off" : "", s.held ? "HELD" : "", Math.round(s.y), Math.round(s.top)].join(" ")).join("\n"));
  const text = b.S.lineEl(A, REF).textContent.trim(), back = seen.filter(s => s.said === R && s.held), away = seen.filter(s => s.said !== R && s.line === s.said && s.off);
  ok("it is held once he has come back to it", back.length > 20 && away.length > 30, back.length + " " + away.length);
  ok("off the top of the page: it stands over it, dimmed, while another is sung", away.filter(s => s.top < -1).length > 10 && away.every(s => s.on === s.top < -0.5), JSON.stringify(away.find(s => s.on !== s.top < -0.5)));
  ok("its own words, once", seen.every(s => !s.on || s.n === 1 && s.text === text)); ok("back to it: lit there", back.every(s => !s.off && s.on === s.top < -0.5));
  let moved = 0; for (let i = 6; i < seen.length; i++) if (seen.slice(i - 6, i + 1).every(s => s.held)) moved = Math.max(moved, Math.abs(seen[i].y - seen[i - 1].y)); ok("…and the page doesn't move for it", moved < 1, String(moved));
  ok("what was sung stays behind it: the page's own mark waits at the last of it", back.every(s => s.here !== R), JSON.stringify(back.find(s => s.here === R))); ok("nothing to go back to: no Recenter", !seen.some(s => s.held && s.way));
  /* a hand on the page: it goes, and comes back when the page does */
  ok("still held", look(b).held && look(b).on); const y = look(b).y; b.w.dispatchEvent(Object.assign(new b.w.Event("touchstart"), { touches: [{ clientX: 100, clientY: 400 }] })); await b.pass(50); await b.scroll(-420, 300); b.w.dispatchEvent(Object.assign(new b.w.Event("touchend"), { touches: [] })); await b.pass(1500);
  ok("a hand takes the page: nothing over it", !look(b).on && Math.abs(look(b).y - y) > 200, JSON.stringify(look(b))); const rc = b.d.querySelector("#recenterBtn"); if (rc) rc.click(); await b.pass(3000); ok("Recenter: the page is back where he sang, and it with it", look(b).on && Math.abs(look(b).y - y) < 60, look(b).y + " " + y);
  /* a press on it is one on the pankti */
  let hit = null; b.S.lineEl(A, REF).addEventListener("click", e => { hit = e.target.textContent; }); const w = b.d.querySelectorAll("#pin .w")[1]; w.dispatchEvent(new b.w.MouseEvent("click", { bubbles: true, cancelable: true })); ok("a press on a word of it is that word's", hit === w.textContent, String(hit)); await b.pass(1500);
  b.d.querySelector("#followBtn").click(); await b.pass(500); ok("Follow me closed: nothing is left of it", !look(b).on && !look(b).held && !look(b).n); ok("no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
}
/* ---------- a part of it, from its vishraam on ---------- */
{
  const T = items[A].lines[REF].text.split(/\s+/), H = T.findIndex(w => /;$/.test(w)) + 1; ok("(the pankti has a main vishraam)", H > 1 && H < T.length - 2, String(H)); const b = await open(), v = i => S(A, REF + i), r = v(0), h = { ...r, tok: H }, ere = () => [...b.d.querySelectorAll("#pin .line:not(.away) .ere")].map(x => x.textContent.trim().replace(/[;,.]/g, "")).join(" "), seen = [];
  const x = await speak(b, null, [r, r, v(3), v(3), r, v(9), v(9), v(10), h, h, v(12), v(12), r, r, v(14), h], { wps: 1.3, items }, { live: 1, style: "phone", acts: Array.from({ length: 900 }, (_, i) => [i / 2, async () => { const w = b.T / 1000; seen.push({ t: i / 2, ...look(b), ere: ere() }); }]) }, 5);
  seen.forEach(s => { const w = x.words.filter(w => w.t0 <= s.t - 1.5).pop(), z = w && x.words.filter(q => q.t0 <= w.t0 && q.key + "/" + q.li !== w.key + "/" + w.li).pop(); s.said = w ? w.key + "/" + w.li : ""; s.first = w && x.words.find(q => q.t0 > (z ? z.t0 : -1)).tok; }); const pins = seen.filter(s => s.on && s.held && s.said === R), first = T.slice(0, H).join(" ").replace(/[;,.]/g, "");
  if (process.env.V) console.log(pins.map(s => s.t + " " + s.first + " " + s.ere).join("\n")); const part = pins.filter(s => s.first === H), whole = pins.filter(s => !s.first);
  ok("the part he sings is bright, the words before it dimmed", part.length > 6 && part.filter(s => s.ere === first).length / part.length > 0.8, part.length + " " + part.filter(s => s.ere === first).length); ok("…the pankti whole all the same", pins.every(s => s.text === b.S.lineEl(A, REF).textContent.trim())); ok("sung from its beginning: whole and bright", whole.length > 6 && whole.filter(s => !s.ere).length / whole.length > 0.8, whole.length + " " + whole.filter(s => !s.ere).length);
  ok("dimmed only what is before a vishraam", seen.every(s => !s.ere || s.ere === first), JSON.stringify(seen.find(s => s.ere && s.ere !== first))); ok("no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
}
/* ---------- a refrain of two ---------- */
{
  const b = await open(), v = i => i < 18 ? S(A, REF + i) : S("a:228", i - 18), two = [S(A, REF), S(A, REF + 1)], seen = await sing(b, [...two, v(4), v(4), ...two, v(9), v(9), ...two, v(11), v(11), ...two, v(13), v(13), ...two]);
  if (process.env.V) console.log(seen.filter((_, i) => i % 4 === 0).map(s => [s.t.toFixed(0), s.said, s.line, s.here, s.on ? "PIN" + s.n : "", "lit " + s.lit, s.held ? "HELD" : "", Math.round(s.y), Math.round(s.top)].join(" ")).join("\n"));
  const T = [REF, REF + 1].map(i => b.S.lineEl(A, i).textContent.trim()), pair = seen.filter(s => s.on && s.n === 2); ok("both are held", pair.length > 30, String(pair.length)); ok("…in the text's order, never three", pair.every(s => s.text === T.join("|")) && seen.every(s => s.n < 3)); ok("the one sung is the bright one, and only that", pair.every(s => !s.held ? s.lit === "" : s.lit === s.line.split("/")[1]), JSON.stringify(pair.find(s => s.held && s.lit !== s.line.split("/")[1])));
  ok("each has its turn", [REF, REF + 1].every(i => pair.some(s => s.lit === String(i)))); let moved = 0; for (let i = 6; i < seen.length; i++) if (seen.slice(i - 6, i + 1).every(s => s.held)) moved = Math.max(moved, Math.abs(seen[i].y - seen[i - 1].y)); ok("the page doesn't move from one to the other, nor when the second joins", moved < 1, String(moved));
  b.d.querySelector("#followBtn").click(); await b.pass(500); ok("closed: nothing left", !look(b).on && !look(b).n && !look(b).held); ok("no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
}
/* ---------- read ---------- */
{
  const b = await open(), seen = await sing(b, [S(A, 32, 23, 1), S("a:228", 0, 7), S(A, 32, 6, 2)], { wps: 2 }); ok("Paath of the same Shabad, its beginning said again: nothing is held", !seen.some(s => s.on || s.held || s.n)); ok("no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
}
ok.end();
