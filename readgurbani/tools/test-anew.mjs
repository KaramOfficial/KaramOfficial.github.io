import { boot, checker } from "./app.mjs"; const ok = checker(), P = "gurbani-reader:", NOW = new Date(2027, 0, 5, 18, 40).getTime(), H = 36e5;
const start = async (ls = {}, now = NOW) => { const a = await boot({ phone: true, now, ls }); a.layout.foot = 480; a.h = (id = "tav") => { const x = a.store.getHead("bani:" + id); return x ? x.idx : null; }; a.said = () => [...a.d.querySelectorAll("#float .note:not(.out)")].map(x => x.textContent).filter(t => /Go there/.test(t)); a.n = {};
  a.open = async (id = "tav") => { a.scr.show("home"); await a.pass(500); await a.scr.read(() => a.scr.openBani(id)); await a.pass(2500); a.n[id] = (await a.data.getItem("b:" + id)).lines.length; }; a.T_ = await a.imp("rg/today"); a.done = id => !!(a.T_.today()[id] || {}).done; return a; };

/* the Nitnem is read anew each day (SPEC 7.1c; Karam, 30 December: "Kirtan Sohila at 0% and showing that line, why?"): Home's slide and the percentage are of the same day */
for (const [id, to, nit, goal, card] of [["sohila", 82, 1, 0, 0], ["japji", 120, 1, 0, 1], ["japji", 120, 1, 1, 0], ["sukhmani", 300, 0, 0, 0]]) {
  const N = new Date(2027, 0, 5, 22, 25).getTime(), a = await start(goal ? { [P + "rg-goals"]: JSON.stringify({ [id]: { n: 3, at: 5, ts: 5 } }) } : {}, N - 24 * H); await a.open(id); await a.E.openTarget("b:" + id, to); await a.pass(4000); const was = a.h(id), un = !a.done(id); a.scr.show("home"); await a.pass(1500);
  const w = id + (goal ? ", a goal" : nit ? "" : ", not in the Nitnem") + ", left at " + was + " the evening before", b = await start(a.dump(), N); await b.pass(5000); b.scr.show("home"); await b.pass(4000); const hero = () => b.d.querySelector("[data-screen] .hero, .hero").parentElement.textContent, L = (await b.data.getItem("b:" + id)).lines, words = i => L[i].text.replace(/[;,.]/g, "").split(" ").slice(0, 3).join(" ");
  const keep = goal || !nit, at = b.T_.placeOf(id).idx; ok(w + ": " + (keep ? "its place is kept" : "today it begins at its beginning"), un && Math.abs(was - to) < 3 && at === (keep ? was : 0), at + " " + un);
  if (!keep) ok("  Home doesn't show where it was left", !hero().includes(words(was)), hero().slice(0, 300)); if (id === "sohila") ok("  it is offered with its first pankti", hero().includes("ਕੀਰਤਨ ਸੋਹਿਲਾ") || hero().includes("ਸੋਹਿਲਾ"));
  await b.open(id); ok("  opened there", b.h(id) === (keep ? was : 0), b.h(id)); const c = b.said().join(" "); ok(card ? "  one card says where he stopped" : "  no card", card ? /You stopped here last time/.test(c) : !/stopped here/.test(c), c);
  if (card) { [...b.d.querySelectorAll("#float .note button")].find(x => /Go there/.test(x.textContent)).click(); await b.pass(3000); ok("  Go there: that pankti, with Undo", b.h(id) === was && b.E.canUndo(), b.h(id)); }
}
ok.end();
