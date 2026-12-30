/* A Bani completed starts from its beginning at the next opening, and its end is not offered (SPEC 7.1c; Karam, 30 December: "next time opening should
   start again right, instead of saying oh I know you place and click go there takes you to the end"). One left partway keeps its place. */
import { boot, checker } from "./app.mjs"; const ok = checker(), P = "gurbani-reader:", NOW = new Date(2026, 11, 29, 18, 40).getTime(), H = 36e5;
const start = async (ls = {}, now = NOW) => { const a = await boot({ phone: true, now, ls }); a.layout.foot = 480; a.h = (id = "tav") => { const x = a.store.getHead("bani:" + id); return x ? x.idx : null; }; a.said = () => [...a.d.querySelectorAll("#float .note:not(.out)")].map(x => x.textContent).filter(t => /Go there/.test(t)); a.n = {};
  a.open = async (id = "tav") => { a.scr.show("home"); await a.pass(500); await a.scr.read(() => a.scr.openBani(id)); await a.pass(2500); a.n[id] = (await a.data.getItem("b:" + id)).lines.length; }; a.T_ = await a.imp("rg/today"); a.done = id => !!(a.T_.today()[id] || {}).done; return a; };
const sit = (id, n, r, last, end, by = "zzz") => ({ id: "s" + end + "-" + by, g: "nitnem", ctx: "bani:" + id, name: "Nitnem", start: end - 3e5, end, act: 3e5, w: end, order: ["b:" + id], items: { ["b:" + id]: { n, r, last } }, from: { key: "b:" + id, idx: 0 }, to: { key: "b:" + id, idx: last } });

/* read by hand to its end, a short Bani and the last in the order */
let kept = null;
for (const id of ["tav", "sohila"]) for (const goal of [false, true]) {
  const a = await start(goal ? { [P + "rg-goals"]: JSON.stringify({ chaupai: { n: 2, at: 5, ts: 5 } }) } : {}); await a.open(id); const n = a.n[id];
  await a.read(id === "tav" ? n - 1 : n - 3, 0.7, 3); await a.pass(4000); ok(`${id}${goal ? ", a goal on another" : ""}: read to its end, it is completed`, a.done(id) && a.h(id) >= n - 3, a.h(id) + " of " + n);
  await a.open(id); ok("  opened again, it is at its beginning", a.h(id) === 0 && a.eye().key === "b:" + id && a.eye().idx <= 2, a.h(id) + " " + JSON.stringify(a.eye())); ok("  with nothing to undo back to its end", !a.E.canUndo());
  a.bus.emit("history"); await a.pass(3000); await a.pass(4 * 60e3); ok("  and its end is not offered", a.h(id) <= 2 && !a.said().length, a.h(id) + " " + a.said());
  a.scr.show("home"); await a.pass(40 * 60e3); a.bus.emit("history"); await a.pass(3000); await a.open(id); ok("  nor later, once the sitting is over", a.h(id) === 0 && !a.said().length && !a.E.canUndo(), a.h(id) + " " + a.said());
  await a.read(15, 0.7, 3); await a.pass(3000); const at = a.h(id); await a.open(id); ok("  read again partway: that place is kept", at > 8 && at < 25 && a.h(id) === at, at + " " + a.h(id));
  a.scr.show("home"); await a.pass(2000); const b = await start(a.dump(), a.T + 60e3); await b.pass(5000); ok("  the app opened again: no card to the end, the place as it was", b.h(id) === at && !b.said().length, b.h(id) + " " + b.said()); await b.open(id); ok("  and it opens there", b.h(id) === at, b.h(id)); ok("  no errors", !a.errs.length && !b.errs.length, String((a.errs[0] || b.errs[0] || {}).stack)); if (!goal && id === "tav") kept = a;
}
/* completed, the app closed at its end, opened again; and the day after */
for (const [w, by] of [["ten minutes later", 6e5], ["the next morning", 13 * H]]) {
  const a = await start(); await a.open(); await a.read(a.n.tav - 1, 0.7, 3); await a.pass(4000); a.scr.show("home"); await a.pass(1500); const b = await start(a.dump(), a.T + by); await b.pass(6000); ok("closed at its end, " + w + ": no card", !b.said().length, b.said()); await b.open(); await b.pass(5000); ok("  and it opens at its beginning", b.h() === 0 && !b.said().length && !b.E.canUndo(), b.h() + " " + b.said());
}
/* left partway, also near the end: not completed */
{ const a = await start(); await a.open(); await a.E.openTarget("b:tav", a.n.tav - 2); await a.pass(3000); const at = a.h(); ok("jumped to its last panktis: not completed", !a.done("tav") && at === a.n.tav - 2, at); await a.open(); ok("  the place is kept", a.h() === at, a.h()); }
{ const a = await start(); await a.open("japji"); await a.read(120, 0.4, 4); await a.pass(3000); const at = a.h("japji"); await a.open("japji"); ok("Japji Sahib left partway: kept", at > 110 && a.h("japji") === at, at + " " + a.h("japji"));
  /* ticked by hand after that; the tick taken back gives the place again */
  const un = a.T_.tick(["japji"], true); await a.pass(500); ok("ticked by hand: it would begin", a.T_.placeOf("japji").idx === 0); un(); ok("  the tick taken back: its place again", a.T_.placeOf("japji").idx === at);
  a.T_.tick(["japji"], true); await a.open("japji"); ok("  ticked and opened: its beginning", a.h("japji") === 0 && !a.said().length && !a.E.canUndo(), a.h("japji")); await a.read(40, 0.4, 4); await a.pass(3000); const y = a.h("japji"); await a.open("japji"); ok("  read on from there: kept", y > 30 && a.h("japji") === y, y + " " + a.h("japji")); }
/* a goal: a round read elsewhere leaves the one under way; the next round begins at the beginning */
{ const a = await start({ [P + "rg-goals"]: JSON.stringify({ tav: { n: 5, at: 5, ts: 5 } }) }), G = await a.imp("rg/goal"); await a.open(); await a.read(20, 0.6, 3); await a.pass(3000); const at = a.h(); a.T_.tick(["tav"], true); G.changeDone(1, undefined, "tav"); await a.open(); ok("a goal's round read elsewhere: the one under way keeps its place", at > 12 && a.h() === at, at + " " + a.h());
  await a.read(a.n.tav - 1, 0.6, 3); await a.pass(3000); const c = G.goal("tav").done; await a.open(); ok("its end reached: the next round from the beginning", c === 2 && a.h() === 0 && !a.E.canUndo() && !a.said().length, c + " " + a.h()); a.bus.emit("history"); await a.pass(4000); ok("  the count as it was", G.goal("tav").done === c && a.h() <= 2); }
/* completed on another device */
{ const n = kept.n.tav, t = NOW - 20 * 6e4, hist = s => JSON.stringify({ ...JSON.parse(kept.dump()[P + "history-v1"]), list: s, cur: null });
  const a = await start({ [P + "history-v1"]: hist([sit("tav", n, [[0, n - 2]], n - 2, t)]) }); await a.pass(3000); a.bus.emit("history"); await a.pass(3000); ok("completed on the tablet: no card", a.done("tav") && !a.said().length, a.said()); await a.open(); await a.pass(3000); ok("  it opens at its beginning", a.h() === 0 && !a.said().length && !a.E.canUndo(), a.h() + " " + a.said());
  const b = await start({ [P + "history-v1"]: hist([sit("tav", n, [[0, 24]], 24, t)]) }); await b.pass(3000); b.bus.emit("history"); await b.pass(3000); await b.open(); ok("left partway on the tablet: it opens there", b.h() === 24, b.h());
  /* the account's "You were here", and the place that comes along: sync.js asks */
  ok("its end is no place to offer, a pankti partway is", a.E.app.placeless("bani:tav", n - 1, t) && !a.E.app.placeless("bani:tav", 20, t) && !b.E.app.placeless("bani:tav", n - 1, t) && !a.E.app.placeless("free", n - 1, t)); }
ok.end();
