/* Copy's short log written out again (SPEC 16.6), for the reader's tools/followme/log.mjs and gaps.mjs to play: node tools/log-long.mjs <file> [> file]
   The words Follow me placed and its searches aren't in the short one: playing it makes them again. */
import fs from "fs"; const two = n => String(n).padStart(2, "0");
export function long(text) {
  const out = []; let i = 0, k = 0, key = "";
  for (const l of text.split("\n")) {
    const m = /^(\d\d):(\d\d):(\d\d)\.(\d\d)\|(.*)$/.exec(l); if (!m) { out.push(l); continue; } let t = ((+m[1] * 60 + +m[2]) * 60 + +m[3]) * 100 + +m[4];
    for (const x of m[5].split("|")) {
      const p = /^(\d*)([\s\S]*)$/.exec(x); t += +p[1] || 0; const at = `${two(Math.floor(t / 360000) % 24)}:${two(Math.floor(t / 6000) % 60)}:${two(Math.floor(t / 100) % 60)}.${two(t % 100)}0 `, r = p[2];
      if (r[0] === "*") { const e = /^\*(\S+) ?(.*)$/.exec(r); if (e[1] === "mic.on") i = k = 0; out.push(at + e[1] + (e[2] ? " " + e[2] : e[1] === "mic.on" ? " {}" : "")); continue; }
      if (r[0] === ">") { const e = /^>(?:(.*):)?([\d.]+)$/.exec(r); if (e[1]) key = e[1]; out.push(at + "place " + JSON.stringify({ at: `${key}:${e[2].split(".")[0]}`, shown: `${key}:${e[2]}` })); continue; }
      const e = /^(?:,(\d+)(?:,(\d+))?)? ([\s\S]*?)(?:~([\d.]+))?(!)?$/.exec(r); if (!e) { out.push(at + "? " + r); continue; } if (e[1]) k = +e[1]; if (e[2]) i = +e[2];
      out.push(at + "res " + JSON.stringify({ i, t: e[3], c: e[4] ? +e[4] : 1, ...(k ? { k } : {}), ...(e[5] ? { f: 1 } : {}) }));
    }
  }
  return out.join("\n");
}
if (process.argv[1].endsWith("log-long.mjs")) console.log(long(fs.readFileSync(process.argv[2], "utf8")));
