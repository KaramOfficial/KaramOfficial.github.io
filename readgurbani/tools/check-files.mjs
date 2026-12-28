/* The page's own list of modules and the files: every import can be found, every file is in the list, one version throughout */
import fs from "fs"; import { stamped, list as names } from "./stamp.mjs"; const R = new URL("..", import.meta.url), t = fs.readFileSync(new URL("index.html", R), "utf8"), bad = [];
const list = Object.keys(names(t).js), files = fs.readdirSync(new URL("js", R)).filter(f => f.endsWith(".js")).map(f => f.slice(0, -3));
files.forEach(f => { if (!list.includes(f)) bad.push(f + ".js is not in the list"); for (const m of fs.readFileSync(new URL("js/" + f + ".js", R), "utf8").matchAll(/["']rg\/([\w-]+)\.js["']/g)) if (!list.includes(m[1]) || !files.includes(m[1])) bad.push(f + ".js asks for " + m[1]); }); list.forEach(f => { if (!files.includes(f)) bad.push("no file " + f); });
const v = [...new Set(t.match(/r1\.\d\d+(\.\d+)?/g))]; if (v.length !== 1) bad.push("versions " + v); for (const m of t.matchAll(/(?:href|src)="((?!http|#|\/|data)[\w./-]+)/g)) if (!fs.existsSync(new URL(m[1], R))) bad.push("missing " + m[1]);
for (const m of fs.readFileSync(new URL("js/ui.js", R), "utf8").matchAll(/"\/readgurbani\/(icons\/[\w.-]+\.png)/g)) if (!fs.existsSync(new URL(m[1], R))) bad.push("missing " + m[1]);
if (stamped(t) !== t) bad.push("a file has changed since index.html was stamped: node tools/stamp.mjs"); const live = process.argv[2]; if (live && live === v[0]) bad.push("the version is the live one, " + live);
console.log(bad.length ? "BAD\n" + bad.join("\n") : `${v[0]}: ${files.length} files, all in the list. ALL OK`); process.exit(bad.length ? 1 : 0);
