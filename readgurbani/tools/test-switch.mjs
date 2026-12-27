/* one Sehaj Paath's pankti never goes into another's History, with the reader's own history.js and no browser:
   node readgurbani/tools/test-switch.mjs <path of the gurbani-reader clone> */
import fs from "fs"; import os from "os";
const R = new URL("../js/", import.meta.url).pathname, G = (process.argv[2] || "../gurbani-reader") + "/js/";
let now = new Date(2026, 11, 26, 18, 1).getTime(); Date.now = () => now;
async function run(withFix) {
  const D = fs.mkdtempSync(os.tmpdir() + "/rg-"), L = {}, cls = new Set(), T = globalThis.T = { active: "paath:anand", eye: { key: "a:1377", idx: 26 }, ticks: [], ev: {} };
  T.bus = { on: (e, f) => (L[e] = L[e] || []).push(f), emit: (e, ...a) => (L[e] || []).forEach(f => { try { f(...a); } catch {} }) };
  globalThis.document = { visibilityState: "visible", addEventListener() {}, body: { classList: { contains: c => cls.has(c), toggle: (c, v) => { v ? cls.add(c) : cls.delete(c); } } } };
  globalThis.window = globalThis; globalThis.location = { search: "" }; globalThis.addEventListener = (e, f) => { T.ev[e] = f; }; globalThis.setInterval = f => { T.ticks.push(f); return 0; };
  const M = { moved: "export const moveSession=x=>x;", util: "export const bus=T.bus,ls={get:(k,d)=>d,set(){}},rlog=()=>{},previewText=x=>x;", audio: "export const player={paused:true};", data: "export const peekItem=()=>({lines:Array.from({length:60},(_,i)=>({text:'l'+i}))}),lineAt=()=>0,nextKey=k=>'a:'+(+k.slice(2)+1);", stream: "export const stream={sections:[1]},lineAtY=()=>T.eye;", camera: "export const zone=()=>({top:0});", store: "export const activeCtx=()=>T.active,ctxForItem=(k,a)=>a,paathById=id=>({name:id}),favById=()=>null,isReview=()=>false;", fmlog: "export const flog=()=>{};" };
  for (const k in M) fs.writeFileSync(D + "/" + k + ".mjs", M[k]);
  fs.writeFileSync(D + "/history.mjs", fs.readFileSync(G + "history.js", "utf8").replace(/"\.\/(\w+)\.js(\?[^"]*)?"/g, '"./$1.mjs"'));
  fs.writeFileSync(D + "/switch.mjs", fs.readFileSync(R + "switch.js", "utf8").replace(/"gr\/(\w+)\.js"/g, '"./$1.mjs"'));
  if (withFix) await import(D + "/switch.mjs"); const H = await import(D + "/history.mjs");
  const read = (n, to) => { for (let i = 0; i < n; i++) { now += 2000; T.ev.wheel && T.ev.wheel(); if (to) T.eye = { key: T.eye.key, idx: T.eye.idx + (i % 3 === 2 ? 1 : 0) }; T.ticks.forEach(f => { try { f(); } catch {} }); } };
  const go = (ctx, key, idx, slow) => { T.active = ctx; T.bus.emit("ctx", ctx); read(slow); T.eye = { key, idx }; T.bus.emit("landed", key, idx); T.bus.emit("ctx:entered", ctx); };
  read(30, true); go("paath:santhya", "a:48", 1, 0); read(20); go("paath:anand", "a:1377", 36, 3); read(1); go("paath:santhya", "a:48", 1, 0); read(120, true); H.closeCurrent();
  return H.sessions().map(s => s.name + ": " + Object.keys(s.items).join(" ") + ", stopped " + s.to.key);
}
const was = await run(false), is = await run(true), bad = L => L.some(x => /^anand.*a:(48|49)\b/.test(x) || /^santhya.*a:1377/.test(x));
console.log("without it:", was.join(" | ")); console.log("with it:   ", is.join(" | ")); const ok = bad(was) && !bad(is) && is.length > 1; console.log(ok ? "ALL OK" : "BAD"); process.exit(ok ? 0 : 1);
