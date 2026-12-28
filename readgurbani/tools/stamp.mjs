/* Writes into index.html what is in each file, as its address: node tools/stamp.mjs [r1.NN]. A file that did not change keeps
   its address, so no phone fetches it again. check-files.mjs says when this was forgotten. */
import fs from "fs"; import crypto from "crypto"; const R = new URL("..", import.meta.url), at = f => new URL(f, R);
export const hash = f => crypto.createHash("sha256").update(fs.readFileSync(at(f))).digest("hex").slice(0, 10);
export const list = t => JSON.parse(/ F = (\{.*\});/.exec(t)[1]);
export function stamped(t, v) { const F = list(t); for (const n in F.js) F.js[n] = hash(`js/${n}.js`); F.css = hash("css/app.css"); t = t.replace(/ F = \{.*\};/, () => ` F = ${JSON.stringify(F)};`).replace(/app\.css\?v=[\w.]+"/, `app.css?v=${F.css}"`); return v ? t.replace(/r1\.\d\d+/g, v) : t; }
if (process.argv[1] && process.argv[1].endsWith("stamp.mjs")) { const t = fs.readFileSync(at("index.html"), "utf8"); fs.writeFileSync(at("index.html"), stamped(t, process.argv[2])); console.log(/readgurbani:(\S+)/.exec(fs.readFileSync(at("index.html"), "utf8"))[1]); }
