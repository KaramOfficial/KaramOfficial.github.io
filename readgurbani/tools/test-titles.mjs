/* A title is what the text says is one, on every page: each line drawn as a title is one, and each title is drawn so. On the
   page of one Shabad, from Search, and in ordinary reading. (Karam, 27 December: the first pankti of ਜਪ ਤਪ ਕਾ ਬੰਧੁ ਬੇੜੁਲਾ in the
   title's colour, its vishraam gone.) node test-titles.mjs [all]: every Shabad there is; else some from all over, and all kinds */
import { boot, checker } from "./app.mjs"; const ok = checker(), ALL = process.argv[2] === "all";
const a = await boot({ phone: true }), d = a.d, One = await a.imp("rg/shabad"), bad = [], air = []; let seen = 0, titles = 0, coloured = 0; a.store.setSetting("layoutNarrow", "lines");
function look(where, one) {
  let n = 0; for (const s of d.querySelectorAll("#stream section.item")) { const it = a.S.sectionOf(s.dataset.k).item; for (const el of s.querySelectorAll("p.line")) { const l = it.lines[+el.dataset.i], is = l.hdr && !l.mool, drawn = el.classList.contains("title"); n++; if (is) titles++; if (!is && el.querySelector(".large-pause,.medium-pause,.small-pause")) coloured++; if (is !== drawn) bad.push(`${where}: ${s.dataset.k}/${el.dataset.i} ${drawn ? "drawn as a title" : "a title drawn as a pankti"}: ${l.text}`); } }
  const f = d.querySelector("#stream p.line"); if (one && f && f.classList.contains("opens")) air.push(where); seen += n; return n;
}
async function shabad(key, idx) { a.scr.read(() => One.look(key, idx)); await a.pass(900); look(key + "/" + idx, true); return One.viewing() && [...d.querySelectorAll("#stream p.line")].map(p => p.closest("section").dataset.k + "/" + p.dataset.i); }
await shabad("a:729", 19); const J = [...d.querySelectorAll("#stream p.line")]; ok("ਜਪ ਤਪ ਕਾ ਬੰਧੁ ਬੇੜੁਲਾ: its title is one, its first pankti is not", J.length === 12 && J[0].classList.contains("title") && !J[1].classList.contains("title") && /ਜਪ ਤਪ/.test(J[1].textContent) && !!J[1].querySelector(".large-pause"), J.map(x => x.className).join());
const banis = ["japji", "jaap", "tav", "chaupai", "anand", "rehraas", "sohila", "sukhmani", "asa"]; let count = 1;
if (ALL) { const had = new Set(); for (let g = 1; g <= 1430; g++) { const it = await a.data.getItem("a:" + g); for (let i = 0; i < it.lines.length; i++) if (!had.has("a:" + g + "/" + i)) { const l = await shabad("a:" + g, i); count++; (l || []).forEach(x => had.add(x)); had.add("a:" + g + "/" + i); } if (g % 100 === 0) console.log(g, count, bad.length); } }
else { let r = 7; const R = n => (r = (r * 1103515245 + 12345) % 2147483648) % n; for (let k = 0; k < 40; k++) { await shabad("a:" + (2 + R(1428)), R(30)); count++; } }
for (const b of banis) for (const i of [3, 25, 60]) { const it = await a.data.getItem("b:" + b).catch(() => null); if (it && it.lines[i]) { await shabad("b:" + b, i); count++; } }
ok(`${count} Shabads, each on its own page: titles are titles and panktis panktis`, !bad.length, bad.length + "\n" + bad.slice(0, 8).join("\n")); ok("no air over the first title of such a page", !air.length, air.slice(0, 5).join()); bad.length = 0;
for (const b of banis) { a.scr.read(() => a.scr.openBani(b)); await a.pass(1500); look("reading " + b); } for (const g of [1, 14, 93, 262, 462, 729, 917, 1106, 1353, 1429]) { a.scr.read(() => a.E.openTarget("a:" + g, 0)); await a.pass(1500); look("reading Ang " + g); }
ok("and in ordinary reading", !bad.length, bad.slice(0, 8).join("\n")); ok("enough was looked at", seen > 3000 && titles > 200 && coloured > 500, [seen, titles, coloured].join()); ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 500)); ok.end();
