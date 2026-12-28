/* What the reader's own engine and this app light can be SEEN. Karam, 28 December: "pankti highlight for auto scroll while audio playing
   not working. Word highlight works". The engine had marked the pankti all along and nothing here drew it: the tests looked at the mark,
   not at whether it has a look. So: every light, in every look and layout, has a ground where it should and none where it should not. */
import fs from "fs"; import { boot, checker } from "./app.mjs"; const ok = checker(), RG = process.env.RG || new URL("..", import.meta.url).pathname;
const css = fs.readFileSync(RG + "/css/app.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, ""), rules = [];
{ const walk = t => { let i = 0; while (i < t.length) { const a = t.indexOf("{", i); if (a < 0) break; let n = 1, b = a + 1; while (n && b < t.length) { if (t[b] === "{") n++; else if (t[b] === "}") n--; b++; } const sel = t.slice(i, a).trim(), body = t.slice(a + 1, b - 1); if (/^@(media|supports)/.test(sel)) { if (!/prefers-reduced|print/.test(sel)) walk(body); } else if (sel[0] !== "@") rules.push([sel, body]); i = b; } }; walk(css); }
/* a rule's selectors, split at the commas that are not inside brackets */
const split = s => { const o = []; let n = 0, c = ""; for (const x of s) { if (x === "(") n++; if (x === ")") n--; if (x === "," && !n) { o.push(c.trim()); c = ""; } else c += x; } return o.concat(c.trim()); };
const G = rules.filter(([, b]) => /(^|;)\s*(background|--here)\s*:/.test(b)).flatMap(([s, b]) => split(s).map(x => ({ el: x.replace(/::?(before|after)$/, ""), before: /::?(before|after)$/.test(x), none: /(^|;)\s*background\s*:\s*(none|transparent)/.test(b), paint: /(^|;)\s*background\s*:/.test(b), here: /--here:/.test(b), uses: /var\(--here\)/.test(b), b })));
const hit = (e, r) => { try { return e.matches(r.el); } catch { return false; } };
/* has the element a ground: one that is painted, whose colour is given, and that nothing takes away again */
const ground = e => { const R = G.filter(r => hit(e, r)), p = R.filter(r => r.paint && !r.none && !/::?after/.test(r.el) && !(r.before && !r.uses)); return p.some(r => !r.uses || R.some(x => x.here)) && !R.some(r => r.none && !r.before); };
const LOOKS = { Light: "", Dark: "dark", Sepia: "sepia", "Sepia 2": "sepia sepia-2", Night: "night", "Night 2": "night night-2", "Night 3": "night night-3", "Centered": "centred", "Night, centered": "night centred" };

const a = await boot({ phone: true }), d = a.d, root = d.documentElement, set = a.store.setSetting; set("autoScroll", true);
await a.scr.read(() => a.scr.openBani("sohila")); await a.pass(3000);
const line = () => a.S.lineEl("b:sohila", 3), put = c => { for (const x of ["hand", "fm-on", "fm-following", "fm-playing", "sung"]) d.body.classList.toggle(x, c.split(" ").includes(x)); };
const was = d.body.className, bad = []; let n = 0;
for (const layout of ["lines", "para", "print"]) { set("layout", layout); await a.pass(600); const own = root.className;
  for (const [look, c] of Object.entries(LOOKS)) { root.className = own.split(" ").filter(x => !/^(dark|sepia|sepia-2|night|night-2|night-3|centred)$/.test(x)).concat(c ? c.split(" ") : []).join(" ");
    const l = line(), w = l.querySelector(".w"), h = d.querySelector("#stream .line.hdr, #stream .line.title"), see = (what, el, cls, body, want) => { if (!el) return; n++; put(body); el.classList.remove("lit", "mark", "cur"); el.classList.add(cls); if (ground(el) !== want) bad.push(`${what} ${want ? "is not seen" : "is seen"} in ${look}, ${layout}`); el.classList.remove(cls); };
    see("nothing lit", l, "x-none", "", false);
    for (const [name, el] of [["a pankti", l], ["a heading", h]]) { see(name + " tapped", el, "lit", "hand", true); see(name + " jumped to", el, "mark", "hand", true); see(name + " being sung", el, "cur", "sung", true); see(name + " being sung, the page not following", el, "cur", "", true); see(name + " being sung, Follow me on", el, "cur", "fm-on fm-playing", true); see(name + " sung last, reading by hand", el, "cur", "hand", false); see(name + " sung last, Follow me listening", el, "cur", "fm-on fm-following", false); }
    for (const [name, c, body, want] of [["the word sung", "cur", "sung", true], ["the word sung last, by hand", "cur", "hand", false], ["the word sung last, Follow me listening", "cur", "fm-on fm-following", false], ["a word tapped", "tap", "", true], ["a word tapped in Follow me", "fm-tap", "fm-on fm-following", true], ["Follow me's word", "fm-now", "fm-on fm-following", true], ["Follow me's word while the voice sounds", "fm-now", "fm-on fm-playing", false], ["a word for Review", "mw", "", true]]) see(name, w, c, body, want);
  }
  root.className = own; }
d.body.className = was; ok(`every light is seen in every look and layout, and only then (${n} looked at)`, !bad.length, "\n   " + [...new Set(bad)].slice(0, 20).join("\n   "));

/* the pankti's light as it is lived: played, stopped, tapped, scrolled, back to the voice. Never two, and the voice's own is the one the voice is at */
for (const layout of ["lines", "para"]) for (const auto of [true, false]) {
  const b = await boot({ phone: true }), D = b.d, wrong = []; b.store.setSetting("layout", layout); b.store.setSetting("hlMode", "sentence"); b.store.setSetting("autoScroll", auto);
  await b.scr.read(() => b.scr.openBani("sohila")); await b.pass(3000);
  const seen = () => [...D.querySelectorAll("#stream .line")].filter(ground), look = (when, want) => { const s = seen(); if (s.length !== want) { wrong.push(`${when}: ${s.length} seen`); return; } if (!want) return; if (!b.player.paused) { const c = D.querySelector("#stream .line.cur"); if (s[0] !== c) wrong.push(when + ": not the voice's"); } };
  b.ui.setBars(true); b.press("#playBtn"); await b.pass(1500); look("just playing", 1); const first = seen()[0]; let moved = 0; for (let i = 0; i < 120; i++) { await b.pass(250); const s = seen(); if (s.length !== 1) { wrong.push(`${i / 4} s on: ${s.length} seen`); break; } if (s[0] !== first) moved++; } if (!moved) wrong.push("it never moved on");
  await b.scroll(900, 500); look("scrolled away while it plays", 1); b.ui.setBars(true); b.press("#playBtn"); await b.pass(900); if (!b.player.paused) wrong.push("it did not stop"); if (seen().length > 1) wrong.push("two after it stopped");
  const at = b.S.lineAtY(400), el = b.S.lineEl(at.key, at.idx), q = el.querySelector(".w") || el; q.dispatchEvent(new b.w.MouseEvent("click", { bubbles: true, composed: true, clientX: 60, clientY: 400 })); await b.pass(900); look("a tap by hand", 1);
  b.ui.setBars(true); b.press("#playBtn"); await b.pass(1500); look("played on from there", 1); b.store.setSetting("hlMode", "word"); await b.pass(600); look("Word chosen: no pankti", 0); if (![...D.querySelectorAll("#stream .w.cur")].some(ground)) wrong.push("Word chosen: no word seen"); b.store.setSetting("hlMode", "off"); await b.pass(600); look("Off", 0); b.store.setSetting("hlMode", "sentence"); await b.pass(600); look("Pankti again", 1);
  ok(`the pankti being sung is seen, one at a time (${layout}, the page ${auto ? "following" : "still"})`, !wrong.length, wrong.join("; ")); ok("no errors", !b.errs.length, b.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 500));
}
ok.end();
