/* Does this app still fit the reader it runs on? Run from anywhere:
     node readgurbani/tools/check-engine.mjs <path to a gurbani-reader checkout>
   It follows every import from js/main.js, into the reader's engine and back
   into this app's replacements, and names each export that is missing. */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";

const app = join(dirname(fileURLToPath(import.meta.url)), ".."), reader = process.argv[2] || join(app, "../../gurbani-reader");
const OWN = ["ui.js", "sheets.js", "nav.js", "install.js"];          // index.html swaps these in for the reader's
const src = f => readFileSync(f, "utf8"), clean = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
const at = (spec, from) => {
  if (/^https?:/.test(spec)) return null;
  const f = basename(spec.split("?")[0]);
  if (f === "data-own.js") return join(reader, "js/data.js");
  if (f === "data.js" && basename(from) !== "data-keep.js") return join(app, "js/data-keep.js");      // what is open stays known
  const fm = basename(from) === "followme.js" && { "config.js": 1, "stream.js": 1 }[f]; if (fm) return join(app, "js/follow-" + f);
  if (spec.startsWith("rg/")) return join(app, "js", f);
  if (spec.startsWith("gr/")) return join(reader, "js", f);
  const inReader = from.startsWith(join(reader, "js"));
  return inReader && dirname(spec) === "." && OWN.includes(f) ? join(app, "js", f) : join(dirname(from), spec.split("?")[0]);
};
const exportsOf = f => {
  const s = clean(src(f)), out = new Set();
  for (const m of s.matchAll(/export\s+(?:async\s+)?(?:function\*?|class)\s+([\w$]+)/g)) out.add(m[1]);
  for (const m of s.matchAll(/export\s+(?:const|let|var)\s+([^;]*)/g)) for (const n of (" ," + m[1]).matchAll(/[,]\s*([\w$]+)\s*(?==|,|$)/g)) out.add(n[1]);
  for (const m of s.matchAll(/export\s*\{([^}]*)\}/g)) m[1].split(",").forEach(x => x.trim() && out.add(x.trim().split(/\s+as\s+/).pop()));
  for (const m of s.matchAll(/export\s+\*\s+from\s+["']([^"']+)["']/g)) exportsOf(at(m[1], f)).forEach(x => out.add(x));
  if (/export\s+default/.test(s)) out.add("default");
  return out;
};
const seen = new Set(), queue = [join(app, "js/main.js")], bad = [];
while (queue.length) {
  const f = queue.pop(); if (seen.has(f)) continue; seen.add(f);
  if (!existsSync(f)) { bad.push(`missing file ${f}`); continue; }
  const s = clean(src(f)), name = f.replace(dirname(app) + "/", "");
  for (const m of s.matchAll(/(?:import|export)\s+(?:([\w$]+)\s*,?\s*)?(?:\*\s+as\s+([\w$]+)\s+|\{([^}]*)\}\s*)?(?:from\s+)?["']([^"']+)["']/g)) {
    const to = at(m[4], f); if (!to) continue; queue.push(to); if (!existsSync(to)) continue;
    const have = exportsOf(to), want = (m[3] || "").split(",").map(x => x.trim().split(/\s+as\s+/)[0]).filter(Boolean);
    if (m[2]) for (const u of s.matchAll(new RegExp(`\\b${m[2].replace("$", "\\$")}\\.([\\w$]+)`, "g"))) if (!s.includes(`${m[2]}.${u[1]} ?`)) want.push(u[1]);   // one the code itself asks about may be absent
    for (const w of new Set(want)) if (!have.has(w)) bad.push(`${name} wants ${w} from ${basename(to)}`);
  }
}
/* the ids the engine looks up on the page */
const page = src(join(app, "index.html")) + readdirSync(join(app, "js")).map(f => src(join(app, "js", f))).join("\n"), ids = new Set();
for (const f of seen) if (f.startsWith(join(reader, "js"))) for (const m of clean(src(f)).matchAll(/\$\("([\w-]+)"\)|getElementById\("([\w-]+)"\)/g)) ids.add(m[1] || m[2]);
const engine = [...seen].filter(f => f.startsWith(reader) && existsSync(f)).map(src).join("\n");
const lost = [...ids].filter(i => !new RegExp(`id(?:=|: |:)"${i}"`).test(page) && !new RegExp(`id(?:=\\\\?|: |:)["']${i}`).test(engine));
const build = (/reader-build:([\w.-]+)/.exec(src(join(reader, "index.html"))) || [])[1];
console.log(`reader ${build}: ${seen.size} modules followed, ${bad.length} missing`); bad.forEach(x => console.log("  " + x));
if (lost.length) console.log("ids the engine looks up that this page does not have (fine if the engine allows for it): " + lost.join(", "));
process.exit(bad.length ? 1 : 0);
