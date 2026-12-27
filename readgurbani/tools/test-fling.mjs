/* a fling never moves the saved place until the new spot is read; no browser: node readgurbani/tools/test-fling.mjs */
import fs from "fs"; import os from "os"; const R = new URL("../js/", import.meta.url).pathname, D = fs.mkdtempSync(os.tmpdir() + "/rg-");
let now = 1e12, q = [], id = 0; Date.now = () => now; globalThis.setTimeout = (f, ms = 0) => (q.push({ id: ++id, at: now + ms, f }), id); globalThis.clearTimeout = i => { q = q.filter(x => x.id !== i); };
const pass = ms => { const end = now + ms; for (;;) { q.sort((a, b) => a.at - b.at); if (!q.length || q[0].at > end) break; const x = q.shift(); now = x.at; x.f(); } now = end; };
const L = {}, T = globalThis.T = { y: 0, head: { idx: 0, ts: 9 }, offers: 0, lands: 0, playing: false, N: 1000 }, V = {};
globalThis.innerHeight = 800; globalThis.window = { addEventListener: (e, f) => { V[e] = f; } }; globalThis.document = { addEventListener: (e, f) => { V[e] = f; } };
T.bus = { on: (e, f) => (L[e] = L[e] || []).push(f), emit: (e, ...a) => (L[e] || []).forEach(f => f(...a)) };
T.line = y => Math.floor((T.y + y) / 40);
/* the reader's own rule: at rest the line at the reading spot becomes the place, unless saves stand down */
T.moved = false; T.app = { landingUntil: 0 }; T.save = () => { if (Date.now() < T.app.landingUntil || !T.moved || T.playing) return; T.moved = false; T.head = { idx: T.line(266), ts: now }; };
T.land = (k, i) => { T.y = i * 40 - 100; T.app.landingUntil = Date.now() + 1500; T.lands++; T.bus.emit("landed", k, i); };
T.bus.on("head", (c, h, o) => { if (o && o.remote) T.moved = false; });
const M = { util: "export const bus=T.bus;", store: "export const getHead=()=>T.head,headKey=()=>'a:1',activeCtx=()=>'free';", stream: "export const stream={sections:[1]},lineEl=(k,i)=>({i}),lineTop=e=>e.i*40-T.y,lineAtY=y=>({key:'a:1',idx:T.line(y)});", data: "export const peekItem=()=>null,nextKey=()=>null;", history: "export const HIST={MIN_LINES:8,PACE:{hand:1.2}};", engine: "export const app=T.app,handReading=()=>!T.playing,readingY=()=>266,land=T.land;", switch: "export const switching=()=>false;" };
for (const k in M) fs.writeFileSync(D + "/" + k + ".mjs", M[k]); fs.writeFileSync(D + "/fling.mjs", fs.readFileSync(R + "fling.js", "utf8").replace(/"(gr|rg)\/(\w+)\.js"/g, '"./$2.mjs"'));
const F = await import(D + "/fling.mjs"); let saveT = 0, idle = 0, undo = null;
F.init({ take(flew) { if (flew) T.save(); clearTimeout(saveT); saveT = setTimeout(T.save, 500); }, offer(b) { undo = b; T.offers++; } });
/* px over ms, a frame every 16 ms, then still for rest */
const scroll = (px, ms, rest = 0) => { const n = Math.max(1, Math.round(ms / 16)); T.app.landingUntil = 0; T.moved = true; F.guard(); for (let i = 0; i < n; i++) { T.y += px / n; F.moved(true, px / n); clearTimeout(idle); idle = setTimeout(F.rested, 250); pass(16); } pass(rest); };
let bad = 0; const ok = (n, v, x = "") => { console.log(v ? "ok  " : "FAIL", n, v ? "" : x); if (!v) bad++; }, at = () => T.head.idx, eye = () => T.line(266), fresh = () => { T.y = 2000; T.moved = true; T.app.landingUntil = 0; T.save(); T.offers = 0; undo = null; F.back(); T.y = 2000; pass(2000); return at(); };
let p = fresh(); for (let i = 0; i < 6; i++) scroll(300, 400, 9000); ok("ordinary reading: the place goes along", at() === eye() && at() > p && !T.offers, at() + " " + eye());
p = fresh(); scroll(850, 500, 6000); ok("a page at a time: goes along", at() === eye() && !T.offers); 
p = fresh(); scroll(4800, 24000, 2000); ok("a long slow scroll: goes along, as before", at() === eye(), at() + " " + eye());
p = fresh(); scroll(6000, 900, 5000); ok("a fling: the place stays, Undo is offered", at() === p && T.offers === 1, at() + " " + p);
V.visibilitychange(); T.save(); ok("the app left after it: still there", at() === p); undo(); pass(3000); T.save(); ok("Undo goes back, and the place is that very pankti", at() === p && T.lands > 0 && !F.held());
p = fresh(); scroll(6000, 900); V.pagehide(); T.save(); ok("left in the middle of a fling: the place stays", at() === p);
p = fresh(); for (let i = 0; i < 6; i++) scroll(700, 250, 600); pass(3000); ok("many quick flicks are one fling", at() === p && T.offers === 1, at() + " " + p + " " + T.offers);
scroll(200, 300, 3000); ok("a small look around there: still stays", at() === p); pass(9000); scroll(200, 300, 3000); ok("eight panktis read on: now it moves", at() === eye() && at() > p + 50, at() + " " + eye());
p = fresh(); scroll(6000, 900, 3000); scroll(400, 200, 2000); ok("ten panktis in a moment is no reading", at() === p); 
p = fresh(); scroll(6000, 900, 3000); scroll(-5900, 900, 4000); ok("scrolled back by hand: reading goes on there", Math.abs(at() - p) < 6 && !F.held(), at() + " " + p);
p = fresh(); scroll(6000, 900, 3000); F.accept(); ok("Play there counts at once", at() === eye() && !F.held());
p = fresh(); scroll(-1900, 500, 3000); ok("a fling back up: stays too", at() === p, at() + " " + p);
console.log(bad ? "BAD" : "ALL OK"); process.exit(bad);
