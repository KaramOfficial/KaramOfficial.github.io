/* Kirtan in History (DESIGN 5x, SPEC 18; Karam, 30 December: "a detected Kirtan session should stay in history", "During Sehaj Paath Kirtan can be marked as a sung Shabad within the paath"). Fetched once the
   page stands. Follow me says that he sings (fm:sings) and where (fm:at); what it was is decided by around.js. A small note of its own, as a hukam is: it adds no time and moves no place.
   {id: {t: when it began, e: when it ended, g: the reading it was in, s: its Shabads in order [{k, i: its first line, r: [key, idx] the refrain, m: how long, p: the panktis sung, when they are few}],
   n: the reading it is a part of, h: 1 said by hand, x: 1 taken away, u: said when}}: the later word on each wins */
import { bus, ls, esc } from "gr/util.js";
import { itemPlace } from "gr/data.js";
import { activeCtx } from "gr/store.js";
import { sessions, groupOf } from "gr/history.js";
import * as One from "rg/shabad.js";
import { dayOf, noonOf, said } from "rg/days.js";
import { showFloat, ico } from "rg/ui.js";
import { h, read } from "rg/screens.js";
import { entry, pankti, dayName, long, nameOf, withNotes } from "rg/histday.js";
import { isHukam } from "rg/hukams.js";
import { btn } from "rg/paaths.js";
import * as A from "rg/around.js";

const MOST = 300, FEW = 4, ref = r => Array.isArray(r) && typeof r[0] === "string" && r[1] >= 0, okS = s => s && typeof s.k === "string" && s.i >= 0 && ref(s.r) && s.m > 0, ok = e => !!e && e.t > 0 && e.e >= e.t && e.u > 0 && Array.isArray(e.s) && e.s.length > 0 && e.s.every(okS);
const tidy = e => ({ t: +e.t, e: +e.e, g: String(e.g || "free"), s: e.s.map(s => ({ k: s.k, i: +s.i, r: [s.r[0], +s.r[1]], m: Math.round(+s.m), ...(Array.isArray(s.p) && s.p.every(ref) ? { p: s.p.slice(0, FEW).map(p => [p[0], +p[1]]) } : {}) })), ...(e.n ? { n: String(e.n) } : {}), ...(e.h ? { h: 1 } : {}), ...(e.x ? { x: 1 } : {}), u: +e.u });
export function merge(a, b) {
  const o = {}; for (const x of [a, b]) for (const id in x && typeof x === "object" ? x : {}) { if (!ok(x[id])) continue; const e = tidy(x[id]), w = o[id]; if (!w || e.u > w.u || e.u === w.u && JSON.stringify(e) > JSON.stringify(w)) o[id] = e; }
  return Object.fromEntries(Object.entries(o).sort(([, p], [, q]) => q.t - p.t).slice(0, MOST).sort(([p], [q]) => p < q ? -1 : 1));
}
let S = merge(ls.get("rg-kirtans", null), null);
export const kirtansState = () => S;
const drawn = () => bus.emit("history");
export function takeKirtans(x) { const m = merge(S, x); if (JSON.stringify(m) === JSON.stringify(S)) return; S = m; ls.set("rg-kirtans", S); drawn(); }
function put(id, x) { const w = S[id]; S = merge(S, { [id]: { ...w, ...x, u: Math.max(Date.now(), w ? w.u + 1 : 0) } }); ls.set("rg-kirtans", S); drawn(); bus.emit("kirtans"); }
/* listed once for as long as nothing is written, and by day: a day's row looks up its own */
const took = e => e.s.reduce((n, s) => n + s.m, 0), day = e => dayOf(e.t + took(e) / 2); let had = null; const list = () => { if (!had || had.S !== S) { const L = Object.entries(S).filter(([, e]) => !e.x).map(([id, e]) => ({ id, ...e })).sort((a, b) => b.t - a.t), M = new Map(); for (const e of L) { const d = day(e); M.has(d) ? M.get(d).push(e) : M.set(d, [e]); } had = { S, L, M }; } return had; };
const all = () => list().L.slice(), on = d => list().M.get(d) || [];

/* what is sung, as it is heard. v: the panktis in turn [key, idx, when]; from: where in them the singing began; ms: sung so far, up to `at` */
let v = [], sing = null, rest = 0; const KEY = "rg-sung", same = (a, b) => a[0] === b[0] && a[1] === b[1], heard = () => { if (sing && !sing.off) sing.e = Date.now(); };
bus.on("fm:at", a => { heard(); if (!a) return; const x = [a.key, a.idx, Date.now()], z = v[v.length - 1]; if (z && same(z, x)) return; v.push(x); if (!sing && v.length > 80) v = v.slice(-40); });
bus.on("fm:refrain", r => { heard(); if (sing && r && r.key) sing.r = [r.key, r.idx]; });
bus.on("fm:sings", d => {
  const now = Date.now(); clearTimeout(rest); if (d && d.on) {
    if (sing) { if (sing.off) { sing.off = 0; sing.on = now; } return; }
    /* it is known a little after it began: back to the first of the panktis he has gone round in since */
    let i = v.length - 1; const seen = new Set(v.slice(-1).map(x => x[0] + x[1])); for (let j = i; j >= 0 && now - v[j][2] < A.RULE.REST; j--) { const k = v[j][0] + v[j][1]; if (seen.has(k)) i = j; else { if (j < i - 3) break; seen.add(k); } }
    v = i >= 0 ? v.slice(i) : []; sing = { g: groupOf(activeCtx()) || "free", t: v[0] ? v[0][2] : now, on: now, ms: 0, e: now, off: 0, r: null };
  } else if (sing && !sing.off) { sing.ms += now - sing.on; sing.off = now; sing.n = v.length; rest = setTimeout(over, A.RULE.REST); }
});
bus.on("fm", f => { if (f && f.on) { v = []; return; } clearTimeout(rest); over(); v = []; again(); });
/* kept at once as it was heard, for a page that is put away in the middle of it */
function over() { const x = sing; sing = null; if (!x) return; if (!x.off) { x.ms += x.e - x.on; x.n = v.length; } x.v = v.slice(0, x.n); v = v.slice(x.n); const w = all().find(e => !e.n && e.t <= x.t); if (!A.kirtan(x.ms, w ? x.t - w.e : Infinity) || !x.v.length) return; ls.set(KEY, x); work(); }
let busy = false;
async function work() {
  const x = ls.get(KEY, null); if (!x || busy) return; busy = true; try {
    /* its Shabads: a pankti or two from another is a part of the one it was sung in */
    const L = []; for (let i = 0; i < x.v.length; i++) { const [k, n, t] = x.v[i], ms = Math.max(0, (i + 1 < x.v.length ? x.v[i + 1][2] : x.e) - t); let q = L.find(q => q.P.some(p => p.key === k && n >= p.from && n <= p.to)); if (!q) { const P = await One.partsOf(k, n).catch(() => null); if (!P || !P.length) { if (L.length) L[L.length - 1].m += ms; continue; } L.push(q = { P, m: 0, by: new Map(), at: i }); } q.m += ms; const y = k + "/" + n; q.by.set(y, (q.by.get(y) || 0) + ms); }
    const big = L.filter(q => q.m >= A.RULE.SHABAD); if (!big.length) return; L.forEach(q => { if (!big.includes(q)) (big.filter(b => b.at < q.at).pop() || big[0]).m += q.m; });
    const s = big.filter(q => !isHukam(q.P[0].key, q.P[0].from, x.t)).map(q => { const by = [...q.by].filter(([, ms]) => ms >= 3000).sort((a, b) => b[1] - a[1]), un = y => { const i = y.lastIndexOf("/"); return [y.slice(0, i), +y.slice(i + 1)]; }, one = by.map(([y]) => un(y)), r = x.r && q.by.has(x.r[0] + "/" + x.r[1]) ? x.r : one[0] || [q.P[0].key, q.P[0].from]; return { k: q.P[0].key, i: q.P[0].from, r, m: Math.max(1000, q.m), ...(one.length && one.length <= FEW ? { p: one.sort(order) } : {}), ends: ends(one.length ? one : [r]) }; });
    if (!s.length) return; const w = all().filter(e => !e.h).find(e => A.goesOn(e, x, A.reach(sessions().filter(y => y.g === e.g), last(e), 1))), id = w ? w.id : x.t.toString(36) + Math.random().toString(36).slice(2, 5), had = w ? w.s.slice() : [];
    for (const n of s) { const z = had[had.length - 1], { ends: _, ...y } = n; if (z && z.k === y.k && z.i === y.i) had[had.length - 1] = { ...z, m: z.m + y.m, ...(z.p && y.p ? both(z.p, y.p) : { p: undefined }) }; else had.push(y); }
    const e = { t: w ? w.t : x.t, e: x.e, g: x.g, s: had }; put(id, { ...e, n: at(e) });
  } finally { busy = false; if (ls.get(KEY, null) && ls.get(KEY, null).t === x.t) ls.set(KEY, null); }
}
const num = k => k[0] === "a" ? +k.slice(2) : 0, order = (a, b) => num(a[0]) - num(b[0]) || a[1] - b[1], ends = P => { const L = [...P].sort(order); return [L[0], L[L.length - 1]]; }, both = (a, b) => { const L = [...a]; b.forEach(x => { if (!L.some(y => same(x, y))) L.push(x); }); return { p: L.length <= FEW ? L.sort(order) : undefined }; };
const panktis = e => e.s.flatMap(s => s.p || [s.r]), spot = p => ({ key: p[0], idx: p[1] }), last = e => spot(ends(panktis(e))[1]);
/* a part of a reading, or its own (around.js); looked at again as the days' reading grows, for two days, and never once he has said */
function at(e) { const [a, b] = ends(panktis(e)); return A.within({ g: e.g, t: e.t, e: e.e, first: spot(a), last: spot(b), shabads: e.s.length }, sessions()); }
let look = 0; const again = (ms = 3000) => { clearTimeout(look); look = setTimeout(() => { for (const e of all()) if (!e.h && !e.n && Date.now() - e.e < 2 * A.RULE.AFTER) { const n = at(e); if (n) put(e.id, { n }); } }, ms); };
bus.on("history", () => again());

/* its rows (histday.js) */
const sheet = f => import("rg/sheets.js").then(f), clock = t => said(t, { hour: "numeric", minute: "2-digit" }), open = s => read(() => One.hukam({ key: s.k, open: s.i, at: spot(s.r) })), title = g => esc(g === "nitnem" ? "Nitnem" : nameOf(g, []));
const line = (el, s) => pankti(el, s.r[0], s.r[1]);
function row(box, e, w) { const s = e.s[0], p = entry(box, `<b class="pa">ਕੀਰਤਨ</b>${e.s.length > 1 ? `<small>${e.s.length} Shabads</small>` : ""}<span class="tm">${long(took(e))}</span>`, [itemPlace(s.r[0]), w].filter(Boolean).map(esc).join(" · "), () => details(e.id), { "data-k": "kt:" + e.id, "aria-label": `Kirtan, ${long(took(e))}, ${itemPlace(s.r[0])}. Details` }, () => open(s)); line(p, s); }
const pk = (s, r, shut) => { const b = btn("row pk", `<span class="r-t"><b class="gb"></b><span>${esc(itemPlace(r[0]))}${s ? " · " + long(s.m) : ""}</span></span>`, () => shut(r)); pankti(b.querySelector("b"), r[0], r[1]); return b; };
function details(id) {
  sheet(M => M.open("kirtan", "ਕੀਰਤਨ", b => {
    const e = S[id]; if (!e || e.x) { M.shut(); return; } const rows = h("div", { class: "rows" }), L = h("div", { class: "rows" }), go = (i, t, v_, run) => rows.appendChild(btn("row do", `${ico(i)}<span class="r-t"><b>${t}</b>${v_ ? `<span>${v_}</span>` : ""}</span>`, () => { M.shut(); setTimeout(run, 60); })), one = e.s.length === 1 && e.s[0].p && e.s[0].p.length > 1 ? e.s[0].p : null;
    b.appendChild(h("p", { class: "sh-sub" }, [esc(dayName(day(e))), clock(e.t), long(took(e)), e.n ? "in " + title(e.n) : ""].filter(Boolean).join(" · ")));
    if (one) one.forEach(r => L.appendChild(pk(null, r, r => { M.shut(); open({ ...e.s[0], r }); }))); else e.s.forEach(s => L.appendChild(pk(s, s.r, () => { M.shut(); open(s); }))); b.append(L, rows);
    const g = e.n || e.g, back = (x, t) => { const was = { n: e.n || "", h: e.h || 0, x: 0 }; put(id, { ...x, h: 1 }); showFloat(t, [["Undo", () => put(id, was)]], 8000, "hist"); };
    if (e.n) go("pothi", "Show it by itself", "Now a part of " + title(g), () => back({ n: "" }, "Kirtan has its own row")); else if (g !== "free") go("pothi", "A part of " + title(g), "", () => back({ n: g }, "Kirtan is a part of " + title(g)));
    go("close", "Not Kirtan", "", () => back({ x: 1 }, "It isn't Kirtan"));
  }));
}
withNotes({
  id: "kirtans", name: "Kirtan", n: () => { again(200); return all().length; }, days: () => [...list().M.keys()], on: d => list().M.has(d), rows: (c, d, has) => on(d).filter(e => !e.n || !has(e.n)).forEach(e => row(c, e, clock(e.t))),
  /* a part of a reading: a line of its own under that reading's */
  inside: (el, d, g) => on(d).filter(e => e.n === g).forEach(e => { const l = h("div", { class: "d2" }), p = btn("gb pk", "", () => open(e.s[0])); l.append(p, h("small", {}, `<span class="pa">ਕੀਰਤਨ</span> · ${long(took(e))}`)); el.appendChild(l); line(p, e.s[0]); }),
  /* ...and in that reading's details */
  sung(b, d, g, shut) { const L = on(d).filter(e => e.n === g); if (!L.length) return; b.appendChild(h("h3", {}, "Sung")); const c = h("div", { class: "rows" }); L.forEach(e => c.appendChild(pk({ m: took(e) }, e.s[0].r, () => { shut(); setTimeout(() => details(e.id), 60); }))); b.appendChild(c); },
  /* a page of its own that was sung from end to end has the Kirtan's row and not a second one */
  instead: (d, g, l) => g === "free" && on(d).some(e => !e.n) && l.every(s => on(d).filter(e => !e.n && e.g === "free").reduce((n, e) => n + Math.max(0, Math.min(s.end, e.e + 6e4) - Math.max(s.start, e.t - 12e4)), 0) >= (s.end - s.start) * 0.8),
  all(el) {
    const L = all(), M = new Map(); L.forEach(e => { const m = day(e).slice(0, 7); M.has(m) ? M.get(m).push(e) : M.set(m, [e]); }); el.appendChild(h("p", { class: "sh-sub" }, L.length ? long(L.reduce((n, e) => n + took(e), 0)) : "None yet"));
    M.forEach((x, m) => { const s = h("section", { class: "day" }, `<h3>${esc(said(noonOf(m + "-15"), { month: "long", ...(m.slice(0, 4) === dayOf().slice(0, 4) ? {} : { year: "numeric" }) }))}<small>${x.length}</small></h3>`), c = h("div", { class: "day-c" }); x.forEach(e => row(c, e, day(e) === dayOf() ? "Today" : said(noonOf(day(e)), { weekday: "short", day: "numeric" }))); s.appendChild(c); el.appendChild(s); });
  },
});
work(); if (all().length) { drawn(); again(); }
