/* Older History, folded (SPEC 13.13, README; Karam, 30 December: none of it may slow the app as History grows, and no reading is lost silently). The reader keeps its newest sittings whole. What is older is kept here for
   years: a sitting as one short piece of text, a month to a key, read only when a day that old is looked at. Unfolded it is a sitting again, so every sum, bar and row comes of it as it did before.
   A sitting is itself by when it began and in what reading, on every device: folded twice, or on two devices, it is one. It is folded while the reader still has it whole, and leaves the reader's list only
   once its folded text is read back from the phone, and, signed in, taken by the account. */
import { bus, ls } from "gr/util.js";
import { HIST, sessions, dropSessions, removed } from "gr/history.js";
import { fmOn } from "gr/followme.js";
import { dayOf, noonOf } from "rg/days.js";
import { withOlder } from "rg/histday.js";

export const F = { FROM: 150, KEEP: 400 };        // from this one on they are folded; past this one they leave the list. The account has the newest 200 whole
HIST.KEEP = 1e9;                                   // nothing is cut off the end of the list any more: it leaves by drop() below
const PRE = "rg-fold-", b = n => Math.round(n).toString(36), un = s => parseInt(s, 36), first = m => Date.UTC(+m.slice(0, 4), +m.slice(5) - 1, 1), monthOf = t => new Date(t).toISOString().slice(0, 7);

/* a sitting's items: a671*17.1b: Ang 671 whole, of 17 (36 to the ten) panktis, and 672 whole, of 1b; bjapji'n'0-c+k-m@l: so much of it, l where he stood */
const BAD = /[ ,;'*@+]/;
function items(s) {
  const out = []; let run = null; for (const k of [...new Set([...(s.order || []).filter(k => s.items[k]), ...Object.keys(s.items)])]) {
    const x = s.items[k], n = x.n || 0, last = x.last || 0, whole = n && x.r.length === 1 && x.r[0][0] === 0 && x.r[0][1] === n - 1 && last === n - 1, ang = /^a:\d+$/.test(k) ? +k.slice(2) : 0; if (BAD.test(k)) return null;
    if (whole && ang && run && run.next === ang) { run.next++; out[out.length - 1] += "." + b(n); continue; } const K = ang ? "a" + ang : /^b:/.test(k) ? "b" + k.slice(2) : "~" + k;
    if (whole) { out.push(K + "*" + b(n)); run = ang ? { next: ang + 1 } : null; } else { out.push(`${K}'${b(n)}'${x.r.map(([p, q]) => b(p) + "-" + b(q)).join("+")}@${b(last)}`); run = null; }
  } return out.join(",");
}
function unitems(t) {
  const o = {}, order = [], put = (k, x) => { o[k] = x; order.push(k); }, key = K => K[0] === "a" ? "a:" + K.slice(1) : K[0] === "b" ? "b:" + K.slice(1) : K.slice(1);
  for (const x of t ? t.split(",") : []) { const w = x.indexOf("*"); if (w > 0) { const K = key(x.slice(0, w)); x.slice(w + 1).split(".").forEach((n, i) => { n = un(n); put(i ? "a:" + (+K.slice(2) + i) : K, { n, r: [[0, n - 1]], last: n - 1 }); }); continue; }
    const [K, n, rest] = x.split("'"), [r, l] = rest.split("@"); put(key(K), { n: un(n), r: r ? r.split("+").map(p => p.split("-").map(un)) : [], last: un(l) }); } return { items: o, order };
}
/* {k: itself, t: the rest of it} and back */
const self = s => b(s.start - first(monthOf(s.start))) + " " + s.g;
export function fold(s) { const m = monthOf(s.start), it = items(s); return { m, k: self(s), t: `${b(s.act || 0)} ${b(Math.max(0, s.end - s.start))} ${it == null ? "J" + encodeURIComponent(JSON.stringify({ items: s.items, order: s.order })) : it}` }; }
export function unfold(m, k, t, name = "") {
  const at = k.indexOf(" "), start = first(m) + un(k.slice(0, at)), g = k.slice(at + 1), [act, len, it] = t.split(" "), x = it[0] === "J" ? JSON.parse(decodeURIComponent(it.slice(1))) : unitems(it); return { id: `old:${m}:${k}`, old: [m, k], g, ctx: g, name, start, end: start + un(len), act: un(act), how: {}, items: x.items, order: x.order || Object.keys(x.items), from: null, to: null, jumps: 0 };
}

/* a month: S {itself: the rest}, N {reading: its name}, x {itself, or * for all of it: when it was taken out; less than 0: put back}. As text {g: {reading: [name, "begin rest;…"]}, x} */
const read = o => { const M = { S: new Map(), N: {}, x: {} }; if (o && o.g && typeof o.g === "object") for (const g in o.g) { const [n, t] = o.g[g]; if (n) M.N[g] = n; for (const p of String(t).split(";")) { const i = p.indexOf(" "); if (i > 0) M.S.set(p.slice(0, i) + " " + g, p.slice(i + 1)); } } if (o && o.x) for (const k in o.x) if (+o.x[k]) M.x[k] = +o.x[k]; return M; };
const text = M => { const g = {}; for (const [k, t] of [...M.S].sort(([a], [c]) => a < c ? -1 : 1)) { const i = k.indexOf(" "), r = k.slice(i + 1); (g[r] = g[r] || [M.N[r] || "", []])[1].push(k.slice(0, i) + " " + t); } for (const r in g) g[r][1] = g[r][1].join(";"); return { g, ...(Object.keys(M.x).length ? { x: M.x } : {}) }; };
/* two of them: what either has; for one that both have differently, and for what was taken out, the same outcome whichever comes first */
export function both(A, B) { const M = { S: new Map(A.S), N: { ...B.N, ...A.N }, x: { ...A.x } }; for (const [k, t] of B.S) if (!M.S.has(k) || t > M.S.get(k)) M.S.set(k, t); for (const k in B.x) if (!(Math.abs(M.x[k] || 0) >= Math.abs(B.x[k]))) M.x[k] = B.x[k]; return M; }
const gone = (M, k, start) => { const a = M.x[k] || 0, c = M.x["*"] || 0; return a > 0 || !(a < 0 && -a > c) && c > start; };
const have = new Map(), months = () => ls.keys().filter(k => k.startsWith(PRE) && /\d{4}-\d\d$/.test(k)).map(k => k.slice(PRE.length));
const month = m => { let M = have.get(m); if (!M) { have.set(m, M = read(ls.get(PRE + m, null))); } return M; };
/* kept, and read back as it was meant */
const keep = m => { const t = text(have.get(m)); if (ls.set(PRE + m, t) && ls.raw(PRE + m) === JSON.stringify(t)) return true; have.delete(m); return false; };
const parsed = m => { const M = month(m); if (!M.L) M.L = [...M.S].map(([k, t]) => unfold(m, k, t, M.N[k.slice(k.indexOf(" ") + 1)])).sort((a, c) => c.start - a.start); return M.L.filter(s => !gone(M, s.old[1], s.start)); };
const changed = m => { const M = have.get(m); if (M) delete M.L; };

/* the reader's older sittings, folded; then those past the last leave its list */
const calm = () => new Promise(r => window.requestIdleCallback ? window.requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 30)); let busy = false;
export async function run() {
  if (busy || fmOn()) return; busy = true; try {
    const all = sessions().filter(s => !("live" in s)), by = new Map(); for (const s of all.slice(F.FROM)) { const f = fold(s); if (!by.has(f.m)) by.set(f.m, []); by.get(f.m).push([s, f]); }
    for (const [m, L] of by) { await calm(); const M = month(m); let any = false; for (const [s, f] of L) { if (M.S.get(f.k) !== f.t) { M.S.set(f.k, f.t); any = true; } if (s.name && M.N[s.g] !== s.name) { M.N[s.g] = s.name; any = true; } } if (any) { changed(m); if (!keep(m)) return; } }
    /* taken out on another device while it was still whole there */
    const D = removed(); for (const id in D) { const t = parseInt(String(id).slice(1, 9), 36); if (!(t > 1e12)) continue; const m = monthOf(t); if (!months().includes(m)) continue; const M = month(m); for (const k of M.S.keys()) if (Math.abs(first(m) + un(k) - t) < 1500 && !M.x[k] && !all.some(s => monthOf(s.start) === m && self(s) === k)) { M.x[k] = D[id]; changed(m); keep(m); } }
    await up([...by.keys()]); const off = new Set(); for (const s of all.slice(F.KEEP)) { const f = fold(s), o = read(ls.get(PRE + f.m, null)); if (o.S.get(f.k) === f.t && taken(f.m)) off.add(s.id); } if (off.size) dropSessions(off);
  } finally { busy = false; }
}

/* the account: a document of its own for a month, history/{month} under the reader's own, a field for each device: so nothing one writes takes away what another did, and the page's own document, which every device
   is sent whole at each change, doesn't grow. Where the account's rules don't allow it yet it stays on the phone, and is tried again at the next opening */
let ref = null, index = [], no = false; const SENT = "rg-fold-sent", sent = () => ls.get(SENT, null) || {}, sum = t => { let h = 7; for (let i = 0; i < t.length; i++) h = h * 31 + t.charCodeAt(i) | 0; return t.length + "." + h; };
const mine = () => "d_" + ((ls.get("sync-v2", null) || {}).cid || "none"), taken = m => !ref || no || sent()[m] === sum(ls.raw(PRE + m) || "");
const wait = (p, ms = 20000) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error("late")), ms))]);
async function up(L) {
  if (!ref || no || !ref.collection) return; for (const m of new Set([...L, ...months()])) { const t = ls.raw(PRE + m); if (!t || sent()[m] === sum(t)) continue; try { await wait(ref.collection("history").doc(m).set({ [mine()]: t }, { merge: true })); ls.set(SENT, { ...sent(), [m]: sum(t) }); } catch (e) { if (/permission/.test(String(e && (e.code || e.message)))) no = true; return; } }
  const all = [...new Set([...index, ...months()])].sort(); if (all.join() !== index.join()) { index = all; ref.set({ rg_hist: JSON.stringify(all) }, { merge: true }).catch(() => {}); }
}
const asked = new Set();
async function down(m) {
  if (!ref || no || !ref.collection || asked.has(m)) return; asked.add(m); try { const d = await wait(ref.collection("history").doc(m).get()), x = d.exists && d.data(); if (!x) return; const was = JSON.stringify(text(month(m))); let M = month(m); for (const f in x) if (f.startsWith("d_")) { let o = null; try { o = JSON.parse(x[f]); } catch {} if (o) M = both(M, read(o)); }
    if (JSON.stringify(text(M)) === was) return; have.set(m, M); keep(m); bus.emit("history"); } catch (e) { if (/permission/.test(String(e && (e.code || e.message)))) no = true; else asked.delete(m); }
}
export function account(r, list) { ref = r; index = Array.isArray(list) ? list.filter(m => /^\d{4}-\d\d$/.test(m)).sort() : index; if (!r) { index = []; asked.clear(); } soon(8000); }

/* what the History page asks: sittings back to the days it shows (many of them, days(list) says which there are) or to one day. Months are read from the newest on, no further than that */
withOlder({
  more(L, days, many, to) {
    const ms = [...new Set([...months(), ...index])].sort().reverse(); if (!ms.length) return L; const own = new Set(L.map(s => monthOf(s.start) + self(s))), before = d => monthOf(noonOf(d) - 864e5); let out = L;
    for (const m of ms) { if (to) { if (m < before(to)) break; } else { const end = days(out)[many]; if (end && m < before(end)) break; } if (index.includes(m)) down(m); const P = parsed(m).filter(s => !own.has(m + s.old[1])); if (P.length) out = out.concat(P); }
    return out === L ? L : out.sort((a, c) => c.start - a.start);
  },
  /* taken out of a day, and put back; and all of it */
  out(s, back) { const f = s.old ? { m: s.old[0], k: s.old[1] } : { m: monthOf(s.start), k: self(s) }, M = month(f.m); if (!M.S.has(f.k)) return; M.x[f.k] = (back ? -1 : 1) * Math.max(Date.now(), Math.abs(M.x[f.k] || 0) + 1); changed(f.m); keep(f.m); if (s.old) bus.emit("history"); soon(4000); },
  clear() { const L = months(), set = z => { for (const m of L) { const M = month(m); M.x["*"] = z * Math.max(Date.now(), Math.abs(M.x["*"] || 0) + 1); changed(m); keep(m); } bus.emit("history"); soon(4000); }; set(1); return () => set(-1); },
});
let t = 0; const soon = ms => { clearTimeout(t); t = setTimeout(run, ms); }; soon(6000); bus.on("history", () => soon(20000));
