/* The looks (DESIGN 2, 2b; SPEC 2.4, 11): the button's order, its sign and dots, the choice in Settings, the look before
   the first paint, the page staying where it is, and Sepia's colours: all of its own, none blue, each readable */
import { readFileSync } from "node:fs"; import { boot, checker } from "./app.mjs"; const ok = checker(), R = new URL("..", import.meta.url).pathname;
const css = readFileSync(R + "css/app.css", "utf8"), html = readFileSync(R + "index.html", "utf8"), WANT = ["light", "dark", "sepia 1/2", "sepia 2/2", "night 1/3", "night 2/3", "night 3/3"], SIGN = { light: "sun", dark: "moon", sepia: "flame", night: "night" };
const cls = r => [...r.classList].filter(c => /^(dark|sepia|night)/.test(c)).sort().join(" "), CLS = { light: "", dark: "dark", "sepia 1/2": "sepia", "sepia 2/2": "sepia sepia-2", "night 1/3": "night", "night 2/3": "night night-2", "night 3/3": "night night-3" };
/* the script that paints the look before anything else, run by itself */
const pre = html.split("<script>").map(x => x.split("</script>")[0]).find(x => /The look, before the first paint/.test(x));
function first(ls, phoneDark) { const set = new Set(), meta = { content: "" }, L = { getItem: k => k in ls ? ls[k] : null, setItem: () => {} }; new Function("document", "localStorage", "matchMedia", pre)({ documentElement: { classList: { add: (...c) => c.forEach(x => set.add(x)), contains: c => set.has(c) }, style: { setProperty() {} } }, querySelector: () => meta }, L, () => ({ matches: phoneDark })); return { cls: [...set].filter(c => /^(dark|sepia|night)/.test(c)).sort().join(" "), bar: meta.content }; }
const hero = c => { const b = css.match(c === "" ? /\n:root\{\n[\s\S]*?--hero:(#\w+)/ : new RegExp("\\n:root\\." + c.split(" ").join("\\.") + "\\{[\\s\\S]*?--hero:(#\\w+)")); return b && b[1]; };
const a = await boot({ phone: true }), B = a.d.body.classList, root = a.d.documentElement, b = a.$("#themeBtn"), hit = el => { el.dispatchEvent(new a.w.Event("pointerdown", { bubbles: true })); el.dispatchEvent(new a.w.MouseEvent("click", { bubbles: true, cancelable: true })); };
const look = () => { const t = a.ui.themeShown(), i = [...b.querySelectorAll(".lv-dots i")], n = i.findIndex(x => x.classList.contains("on")); return t + (i.length ? ` ${n + 1}/${i.length}` : ""); };
await a.scr.read(() => a.scr.openBani("japji")); await a.pass(2500); await a.E.openTarget("b:japji", 60); await a.pass(2500); a.ui.setTheme("light"); a.ui.setBars(true); await a.pass(300);
const at = JSON.stringify(a.head()), y = a.w.scrollY, saved = {}; const seen = [look()];
for (let i = 0; i < 7; i++) {
  const w = look(), r = first(Object.fromEntries(["appearance-v1", "nightlift-v1", "rg-own"].map(k => ["gurbani-reader:" + k, a.w.localStorage.getItem("gurbani-reader:" + k)])), i % 2 === 0);
  ok(`${w}: the classes`, cls(root) === CLS[w], cls(root)); ok(`${w}: the same before the first paint, on a light or a dark phone`, r.cls === CLS[w], r.cls); if (!/night/.test(w)) ok(`${w}: the clock's strip opens in its colour`, r.bar === hero(CLS[w]), r.bar + " " + hero(CLS[w]));
  ok(`${w}: its own sign, and said`, b.querySelector("use").getAttribute("href") === "#i-" + SIGN[w.split(" ")[0]] && new RegExp("Theme: " + w.split(" ")[0], "i").test(b.getAttribute("aria-label")), b.getAttribute("aria-label"));
  hit(b.querySelector("use")); await a.pass(500); seen.push(look()); ok(`${w}, pressed: the bars stay, the page and the place too`, !B.contains("bars-hidden") && a.w.scrollY === y && JSON.stringify(a.head()) === at, a.w.scrollY + " " + y);
}
ok("the order, and round again", seen.join() === [...WANT, "light"].join(), seen.join());
/* Settings: five looks, and Sepia's two steps where Night has its three */
const S = await a.imp("rg/sheets"); { S.openSettings(); await a.pass(500); const T = () => [...a.d.querySelectorAll("#shBody .theme")], seg = () => { const s = [...a.d.querySelectorAll("#shBody .set")].find(x => /Shade|Level/.test(x.textContent)); return s ? [...s.querySelectorAll(".seg button")] : []; };
  ok("Settings: Auto, Light, Dark, Sepia, Night", T().map(x => x.textContent.replace("ਸਤਿ", "")).join() === "Auto,Light,Dark,Sepia,Night"); hit(T()[3]); await a.pass(300); ok("Sepia there: light first, two steps", cls(root) === "sepia" && seg().map(x => x.textContent).join() === "Light,Dark", cls(root) + seg().length); hit(seg()[1]); await a.pass(300); ok("its dark step", cls(root) === "sepia sepia-2"); hit(T()[4]); await a.pass(300); ok("then Night: nothing of Sepia is left", /^night/.test(cls(root)) && seg().length === 3, cls(root)); hit(T()[0]); await a.pass(300); ok("Auto: as the phone", !/sepia|night/.test(cls(root)), cls(root)); }
/* the colours */
const block = q => Object.fromEntries((css.split("\n" + q + "{")[1].split("}")[0].match(/--[\w-]+:[^;]+/g) || []).map(x => [x.slice(2, x.indexOf(":")), x.slice(x.indexOf(":") + 1).trim()]));
const base = block(":root"), L = block(":root.sepia"), D = { ...L, ...block(":root.sepia.sepia-2") }, num = c => c[0] === "#" ? [...(c.length === 4 ? c.slice(1).split("").map(x => x + x) : c.slice(1).match(/../g))].map(x => parseInt(x, 16)).concat(1) : c.match(/[\d.]+/g).map(Number);
const over = (t, u) => { const [r, g, b_, al] = num(t), v = num(u); return "#" + [r, g, b_].map((x, i) => Math.round(x * al + v[i] * (1 - al)).toString(16).padStart(2, "0")).join(""); }, lum = c => { const [r, g, b_] = num(c).map(x => x / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b_; }, con = (x, z) => { const [p, q] = [lum(x), lum(z)]; return (Math.max(p, q) + .05) / (Math.min(p, q) + .05); };
const colour = k => /^(#|rgba?\()/.test(base[k]) || k === "float";
for (const [n, P] of [["light", L], ["dark", D]]) {
  const left = Object.keys(base).filter(k => colour(k) && !(k in P)); ok(`Sepia ${n}: every colour is its own`, !left.length, left.join());
  const blue = Object.entries(P).filter(([k, v]) => k !== "v1").flatMap(([k, v]) => (v.match(/#[0-9a-f]{3,6}\b|rgba\([^)]+\)/g) || []).filter(c => { const [r, , b_] = num(c); return b_ > r; }).map(c => k + " " + c)); ok(`Sepia ${n}: no blue`, !blue.length, blue.join());
  const G = [P.paper, P.tile, P.bar], W = G.map(g => over(P.wash, g)), min = (c, on) => Math.min(...on.map(g => con(c, g)));
  for (const [what, c, on, need] of [["Gurbani", P.ink, [...G, ...W, P.hero], 7], ["English and second lines", P["ink-2"], [...G, ...W, P.hero], 4.5], ["what can be pressed", P.act, [P.paper, P.tile, ...W.slice(0, 2)], 4.5], ["on the bars", P.cta, [P.bar], 4.5], ["on a button", P["on-act"], [P.act, P.cta], 4.5], ["gold on Home", P.gold, [P.hero], 4.5], ["the lit word", P.mark, [over(P.voice, P.paper)], 4.5], ["quiet labels", P["ink-3"], [P.paper], 3], ["a message", P.ink, [P.note], 7], ["a message's button", P.gold, [P.note], 4.5]]) ok(`Sepia ${n}, ${what}: ${min(c, on).toFixed(1)} to 1`, min(c, on) >= need);
  console.log(`     vishraams ${["v1", "v2", "v3"].map(v => con(P[v], P.paper).toFixed(1)).join(", ")} (the reader's own)`);
}
ok("the reader's own colours", ["#a0728e", "#c9a634", "#d18d5b"].join() === [L.v1, L.v2, L.v3].join() && L.paper === "#f7f2e9" && D.paper === "#131009");
ok("no errors", !a.errs.length, a.errs.map(e => String(e && e.stack || e)).join("\n").slice(0, 600)); ok.end();
