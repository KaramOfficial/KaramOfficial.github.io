/* A pankti pinned by hand on one Shabad (SPEC 3.9c, DESIGN 5q; the reader's 13.3 and 13.6, from t129). Karam, 30 December: "make it such that someone inside shabad mode can pin a pankti". GR GC GS JSDOM */
import { boot, checker } from "./app.mjs"; import { speak, go } from "./follow-card.mjs"; const ok = checker(), P = "gurbani-reader:", F = process.env.GR + "/tools/followme/", { items } = await import(F + "data.mjs");
const A = "a:227", REF = 37, S = (key, li, lines = 1, pause = 0.8) => ({ key, li, lines, pause });
const el = (b, i, k = A) => b.S.lineEl(k, i), pin = b => b.d.querySelector("#pin"), on = b => !!pin(b) && pin(b).classList.contains("on");
const tops = b => on(b) ? [...pin(b).querySelectorAll(".line")].filter(p => !p.classList.contains("away")).map(p => p.dataset.i) : [], marks = b => [...b.d.querySelectorAll("#stream .unpin")], pins = b => (b.S.stream.pins || []).map(p => p.key + "/" + p.idx).join();
const ev = (b, type, t, x = 100, y = 300, more = {}) => t.dispatchEvent(Object.assign(new b.w.MouseEvent(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y }), { isPrimary: true, pointerType: "touch", ...more }));
/* a finger down on it for so long, and what a phone sends after */
async function hold(b, t, ms = 600, { slip = 0, second = false } = {}) {
  ev(b, "pointerdown", t); if (slip) { await b.pass(100); ev(b, "pointermove", t, 100 + slip); } if (second) { await b.pass(100); b.w.dispatchEvent(Object.assign(new b.w.Event("touchstart"), { touches: [{ clientX: 1, clientY: 1 }, { clientX: 9, clientY: 9 }] })); b.w.dispatchEvent(Object.assign(new b.w.Event("touchend"), { touches: [] })); }
  await b.pass(ms); const menu = ms > 480 ? !ev(b, "contextmenu", t) : null; ev(b, "pointerup", t); ev(b, "click", t); await b.pass(60); return menu;
}
async function shabad(b, k = A, i = REF) { const One = await b.imp("rg/shabad"); b.scr.show("search"); await b.pass(600); b.scr.show("read"); One.fromSearch(k, i); await b.pass(4000); return One; }
const word = (b, i, n = 1) => el(b, i).querySelectorAll(".w")[n] || el(b, i);

/* ---------- by hand, no Follow me ---------- */
{
  const b = await boot({ phone: true }); await go(b, { key: "a:320", li: 9 }); const free = el(b, 9, "a:320"); await hold(b, free.querySelector(".w") || free); ok("on an ordinary page a hold is nothing", !marks(b).length && !pins(b) && !on(b));
  const One = await shabad(b); ok("a Shabad, nothing pinned", One.viewing() && !marks(b).length && !on(b)); const head = b.head("free");
  let said = 0; b.w.speechSynthesis && (b.w.speechSynthesis.speak = () => said++); const bars = b.d.body.classList.contains("bars-hidden");
  const menu = await hold(b, word(b, REF)); ok("held for half a second: pinned", pins(b) === A + "/" + REF && marks(b).length === 1, pins(b)); ok("the phone's own menu stays away", menu === true);
  ok("…and it was no tap as well: the controls and the place as they were", b.d.body.classList.contains("bars-hidden") === bars && b.head("free") === head && !b.d.querySelector("#stream .lite"), [b.head("free"), head].join());
  ok("on the screen itself: no second one", !on(b)); ok("its pin stands beside the text, not in it", !el(b, REF).querySelector(".unpin") && marks(b)[0].getAttribute("aria-label") === "Unpin");
  await b.scroll(900, 400, 1200); ok("scrolled on: it stays at the top, its own words, with its pin", tops(b).join() === String(REF) && pin(b).querySelector(".line").textContent === el(b, REF).textContent && pin(b).querySelectorAll(".unpin").length === 1, tops(b).join());
  ok("nothing of it is dimmed", !pin(b).querySelector(".off")); ok("it leaves room to read", pin(b).offsetHeight < b.S.vh() * 0.6);
  await b.scroll(-3000, 400, 1200); ok("back up: only the pankti itself", !on(b) && b.y === 0, tops(b) + " " + b.y);
  /* short presses, slips, two fingers, a title */
  const L = [...b.d.querySelectorAll("#stream p.line")].map(p => +p.dataset.i), hdr = L.find(i => b.data.peekItem(A).lines[i].hdr), low = L[L.length - 1];
  await hold(b, word(b, REF + 1), 200); ok("a tap pins nothing", pins(b) === A + "/" + REF); await b.pass(1500); await hold(b, word(b, REF + 1), 700, { slip: 24 }); ok("a finger that moves pins nothing", pins(b) === A + "/" + REF); await hold(b, word(b, REF + 1), 700, { second: true }); ok("two fingers pin nothing", pins(b) === A + "/" + REF);
  if (hdr != null) { await hold(b, el(b, hdr)); ok("a title isn't pinned", pins(b) === A + "/" + REF); }
  /* one further down, from the top of the page */
  await hold(b, word(b, REF, 1)); ok("held again: off", !pins(b) && !marks(b).length); await b.pass(900);
  b.w.scrollTo(0, 0); await b.pass(300); await hold(b, word(b, low)); await b.pass(300); ok("the page at its very top: nothing covers its first lines", b.y > 0 || !on(b), b.y + " " + tops(b)); await hold(b, word(b, low)); await b.pass(900);
  /* two, and a third */
  await hold(b, word(b, REF)); await b.pass(900); await hold(b, word(b, REF + 1)); ok("two", pins(b) === [REF, REF + 1].map(i => A + "/" + i).join() && marks(b).length === 2); await b.pass(900); await b.scroll(1100, 400, 1200); ok("both at the top, in the text's order", tops(b).join() === [REF, REF + 1].join(), tops(b).join());
  const t3 = el(b, low); await b.scroll(-200, 300, 900); await hold(b, word(b, REF + 3)); ok("a third takes the older one's place", pins(b) === [REF + 1, REF + 3].map(i => A + "/" + i).join(), pins(b));
  await b.pass(900); await b.scroll(1500, 400, 1200); const x = pin(b).querySelectorAll(".unpin"); ok("each its own pin", x.length === 2); const seen = [...x].find(e => e.style.display !== "none"); seen.click(); await b.pass(200); ok("a press on the pin takes that one off", pins(b) === A + "/" + (REF + 3), pins(b)); ok("…and is no tap on the page", b.head("free") != null && !b.d.querySelector("#stream .lite"));
  /* a press on a word up there is one on the pankti */
  await b.scroll(1500, 400, 1200); if (on(b)) { let hit = null; el(b, REF + 3).addEventListener("click", e => { hit = e.target.textContent; }); const w = pin(b).querySelectorAll(".w")[1]; w.click(); await b.pass(300); ok("a tap on a word of it is a tap on the pankti", hit === w.textContent, String(hit)); await b.pass(1500); }
  await hold(b, pin(b).querySelector(".line:not(.away) .w") || word(b, REF + 3)); ok("held at the top: off too", !pins(b)); await hold(b, word(b, REF + 2));
  /* it stays with the Shabad */
  const keep = pins(b); ok("one is on", keep === A + "/" + (REF + 2), keep); await One.step(1); await b.pass(3500); ok("the next Shabad has none of it", !pins(b) && !marks(b).length && !on(b)); await One.step(-1, true); await b.pass(3500); ok("back in it: it is there", pins(b) === keep && marks(b).length === 1, pins(b) + " " + marks(b).length);
  await One.seeWhole(); await b.pass(3500); ok("the whole Ang: none", !One.viewing() && !pins(b) && !marks(b).length && !on(b)); await shabad(b); ok("found again in Search: it is there", pins(b) === keep && marks(b).length === 1); b.scr.show("home"); await b.pass(3000); ok("left for Home: gone with the page", !pins(b) && !on(b));
  ok("no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
  const c = await boot({ phone: true, ls: b.dump() }); await shabad(c); ok("the app closed and opened: it is there", pins(c) === keep && marks(c).length === 1, pins(c)); marks(c)[0].click(); await c.pass(200); const d = await boot({ phone: true, ls: c.dump() }); await shabad(d); ok("taken off, it stays off", !pins(d) && !marks(d).length);
  const e = await boot({ phone: true, ls: { [P + "rg-pins"]: "nonsense", [P + "rg-other"]: 1 } }); await shabad(e); await hold(e, word(e, REF)); ok("something else where they are kept: begun anew", pins(e) === A + "/" + REF && !e.errs.length);
}
/* ---------- with Follow me ---------- */
const look = b => { const c = b.d.body.classList, h = b.d.querySelector("#pin .line:not(.away)"); return { y: b.y, on: on(b), n: tops(b).length, tops: tops(b).join(), held: c.contains("fm-held"), off: !!h && h.classList.contains("off"), line: (l => l ? l.dataset.i : "")(b.d.querySelector("#stream .fm-line")) }; };
async function sing(b, plan, read = { wps: 1.3 }) { const seen = [], x = await speak(b, null, plan, { ...read, items }, { live: 1, style: "phone", acts: Array.from({ length: 1400 }, (_, i) => [i / 2, async () => seen.push({ t: i / 2, ...look(b) })]) }, 5); seen.forEach(s => { const w = x.words.filter(w => w.t0 <= s.t).pop(); s.said = w ? w.li : ""; }); return seen; }
const start = async pinned => { const b = await boot({ phone: true, mic: true, ls: { [P + "rg-own"]: { fmLight: "none", fmDim: "read" } } }); await go(b, { key: "a:320", li: 9 }); await shabad(b); for (const i of pinned) { await hold(b, word(b, i)); await b.pass(900); } return b; };
const v = i => i < 18 ? S(A, REF + i) : S("a:228", i - 18);
{
  const b = await start([REF + 1]), r = S(A, REF + 1), seen = await sing(b, [S(A, REF), r, v(3), v(4), r, v(9), v(10), r, v(12), v(12), r, v(14), v(14), r, r]);
  if (process.env.V) console.log(seen.filter((_, i) => i % 4 === 0).map(s => [s.t.toFixed(0), s.said, s.line, s.tops, s.off ? "off" : "", s.held ? "HELD" : "", Math.round(s.y)].join(" ")).join("\n"));
  const back = seen.filter(s => s.held), far = back.filter(s => s.on); ok("sung again from further on: the page waits, it is lit at the top", far.length > 15 && far.every(s => !s.off), far.length + "");
  ok("only his, never one found beside it", seen.every(s => s.n < 2 && (!s.on || s.tops === String(REF + 1)))); ok("while another is sung it is dimmed", seen.filter(s => s.on && s.line && s.line !== String(REF + 1) && !s.held).filter(s => s.off).length > 10);
  let moved = 0; for (let i = 6; i < seen.length; i++) if (seen.slice(i - 6, i + 1).every(s => s.held)) moved = Math.max(moved, Math.abs(seen[i].y - seen[i - 1].y)); ok("…and the page doesn't move for it", moved < 1, String(moved));
  b.d.querySelector("#followBtn").click(); await b.pass(600); ok("Follow me closed: his pin stays, nothing dimmed", pins(b) === A + "/" + (REF + 1) && !b.d.querySelector("#pin .off") && !look(b).held); ok("no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
}
{
  /* Paath straight through two that are pinned: the page goes with him as if there were none */
  const plan = [S(A, REF - 3, 16, 0.3)], a = await start([]), p = await sing(a, plan, { wps: 2 }), b = await start([REF + 2, REF + 3]), q = await sing(b, plan, { wps: 2 }), n = Math.min(p.length, q.length); let worst = 0; for (let i = 0; i < n; i++) worst = Math.max(worst, Math.abs(p[i].y - q[i].y));
  ok("read straight through: the page is where it is without pins", worst < 40 && q.every(s => !s.held), worst + ""); ok("the same places", p.every((s, i) => !q[i] || s.line === q[i].line)); ok("both at the top once passed", q[q.length - 1].tops === [REF + 2, REF + 3].join(), q[q.length - 1].tops); ok("no errors", !b.errs.length, String(b.errs[0] && b.errs[0].stack).slice(0, 300));
}
ok.end();
