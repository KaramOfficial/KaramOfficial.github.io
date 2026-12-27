/* the same hand on both: what differs? node diff.mjs <seed> <steps> <start> */
import { boot } from "./app.mjs"; import { execFileSync } from "child_process"; import fs from "fs";
const [, , who, seed = 1, steps = 40, start = "a:26"] = process.argv; const P = "gurbani-reader:";
if (who === "both") {
  const run = w => JSON.parse(execFileSync(process.execPath, [process.argv[1], w, seed, steps, start], { env: process.env, maxBuffer: 1e8 }).toString().split("@@@")[1]);
  const A = run("gr"), B = run("rg"); let n = 0;
  A.forEach((x, i) => { const y = B[i]; for (const k in x.s) if (k !== "hist" && k !== "t" && JSON.stringify(x.s[k]) !== JSON.stringify(y.s[k]) && n++ < 5) console.log(`seed ${seed} step ${i} ${x.what} | ${k}: reader ${JSON.stringify(x.s[k])} | r1 ${JSON.stringify(y.s[k])}`); });
  const e = B[B.length - 1].errs, e0 = A[A.length - 1].errs; if (e.length) console.log("r1 errors", e); if (e0.length) console.log("reader errors", e0); console.log(`seed ${seed}: ${n} differences`); process.exit();
}
let r = +seed * 7919; const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = l => l[Math.floor(rnd() * l.length)];
const a = await boot({ reader: who === "gr", lh: 44 }); if (who === "rg") { a.scr.show("read"); await a.pass(500); } const H = await a.imp("gr/history");
a.store.addPaath("Two"); const PA = a.store.getPaaths().list.map(p => "paath:" + p.id); const go = async (k, i) => { await a.E.openTarget(k, i); await a.pass(2500); }; await go(start, 3);
const tap = async (n) => { const at = a.S.lineAtY(400), el = at && a.S.lineEl(at.key, at.idx), w = el && el.querySelector(".w"); if (!w) return; for (let i = 0; i < n; i++) { w.dispatchEvent(new a.w.MouseEvent("pointerdown", { bubbles: true, clientX: 50, clientY: 400 })); w.dispatchEvent(new a.w.MouseEvent("click", { bubbles: true, clientX: 50, clientY: 400 })); await a.pass(120); } await a.pass(900); };
const acts = [
  ["scroll", async () => { const px = Math.round(rnd() * 500 - 120); await a.scroll(px, 300, 1200); }], ["scroll", async () => a.scroll(260, 300, 1500)], ["scroll", async () => a.scroll(300, 400, 900)],
  ["flick", async () => a.scroll(pick([3000, 5000, -3500]), 600, 1800)], ["skip", async () => { a.E.skipSection(pick([1, 1, -1])); await a.pass(1600); }],
  ["tap1", async () => { if (a.player.paused) await tap(1); }], ["tap2", async () => { if (a.player.paused) await tap(2); }], ["tap3", async () => { if (a.player.paused) await tap(3); }],
  ["play", async () => { if (a.player.paused) { await a.E.togglePlay(); await a.pass(9000); } }], ["pause", async () => { if (!a.player.paused) { a.player.pause(); await a.pass(1500); } }], ["listen", async () => a.pass(20000)],
  ["undo", async () => { if (a.E.canUndo()) { await a.E.undo(); await a.pass(2000); } }], ["redo", async () => { if (a.E.canRedo()) { await a.E.redo(); await a.pass(2000); } }],
  ["open", async () => { const k = pick(["a:26", "a:300", "b:japji", "b:sohila", "a:1377"]); await go(k, Math.floor(rnd() * 20)); }], ["again", async () => { const c = pick(["free", "bani:japji", "bani:sohila"]); await a.E.enterCtx(c); await a.pass(2500); }],
  ["paath", async () => { await a.E.enterCtx(pick(PA)); await a.pass(2500); }], ["paath", async () => { await a.E.enterCtx(pick(PA)); await a.pass(2500); }],
  ["remote", async () => { const c = pick(["free", ...PA]), g = 20 + Math.floor(rnd() * 9), i = Math.floor(rnd() * 15), it = await a.data.getItem("a:" + g), l = it.lines[i]; a.store.setHead(c, { mode: "ang", item: g, idx: i, start: l.start, t: l.start, ts: a.T, pv: l.text.slice(0, 20) }, { remote: true }); await a.pass(pick([500, 12000])); }],
  ["set", async () => { a.store.setSetting(pick(["autoScroll", "focusX"]), pick([true, false])); await a.pass(300); }], ["seek", async () => { if (a.player.key) { a.E.seekTo(Math.round(rnd() * 200)); await a.pass(1500); } }], ["go", async () => { await a.E.gotoItem("a:" + (20 + Math.floor(rnd() * 9))); await a.pass(2200); }], ["recenter", async () => { await a.E.recenter(); await a.pass(1500); }], ["assign", async () => { try { a.E.assign && a.E.assign(pick(PA).slice(6)); } catch {} await a.pass(500); }],
  ["wait", async () => a.pass(6000)], ["hide", async () => { Object.defineProperty(a.d, "visibilityState", { value: "hidden", configurable: true }); a.d.dispatchEvent(new a.w.Event("visibilitychange")); await a.pass(3000); Object.defineProperty(a.d, "visibilityState", { value: "visible", configurable: true }); a.d.dispatchEvent(new a.w.Event("visibilitychange")); await a.pass(500); }],
];
const out = []; const favs = () => a.store.getFavs().folders.map(f => f.id + ":" + f.items.map(e => e.parts.map(p => p.key + "." + p.from).join("+") + (e.w || e.mw || []).toString()).join(","));
for (let i = 0; i < +steps; i++) { const [what, f] = pick(acts); await f(); await a.pass(300);
  const heads = {}; for (const c of ["free", "bani:japji", "bani:sohila", ...PA]) heads[c.startsWith("paath:") ? "paath" + PA.indexOf(c) : c] = a.head(c); const hist = a.E.app.hist[a.store.activeCtx()] || { undo: [], redo: [] };
  out.push({ what, s: { ctx: a.store.activeCtx().replace(/paath:.*/, x => "paath" + PA.indexOf(x)), ...heads, y: Math.round(a.y / 60), playing: !a.player.paused, t: Math.round(a.player.currentTime / 3), undo: hist.undo.map(x => x.key + "/" + x.idx).join(), redo: hist.redo.length, review: favs().join("|"), hist: H.sessions().map(s => Object.entries(s.items).map(([k, v]) => k + ":" + JSON.stringify(v.r)).join(";")).join(" | ") } }); }
out[out.length - 1].errs = a.errs.map(e => String(e && e.stack || e).slice(0, 300)); process.stdout.write("@@@" + JSON.stringify(out) + "@@@"); process.exit();
