/* Hukams in History (DESIGN 5v, SPEC 17; Karam, 30 December: "It should show up in hukum history and app should request location to figure out where the hukum was and should show that
   in history somehow", "request location permission only once so you have it forever then"). Fetched once the page stands. A hukam is a small note of its own: it adds no time and moves no place.
   {id: {k, i: its Shabad's first line, t: when, h: 1 by hand (the day alone), p: the place's name, b: the Sehaj Paath whose Bhog it followed, x: 1 taken away, u: said when}}: the later word on each wins */
import { bus, ls, esc, paNum, latinNum } from "gr/util.js";
import { getItem, peekItem, itemPlace } from "gr/data.js";
import { ANG_MAX } from "gr/config.js";
import { getPaaths, getHead, activeCtx } from "gr/store.js";
import { fmOn } from "gr/followme.js";
import { player } from "gr/audio.js";
import * as One from "rg/shabad.js";
import { dayOf, noonOf, said } from "rg/days.js";
import { showFloat, hideFloat, toast, ico } from "rg/ui.js";
import { h, read, dayField, show } from "rg/screens.js";
import { entry, pankti, dayName, withNotes } from "rg/histday.js";
import * as A from "rg/around.js";
import { done, gone, completed, nameOf, btn, paathState, put as putPaath } from "rg/paaths.js";

const MOST = 500, H = 36e5, ok = e => !!e && typeof e.k === "string" && e.i >= 0 && e.t > 0 && e.u > 0, tidy = e => ({ k: e.k, i: +e.i, t: +e.t, ...(e.h ? { h: 1 } : {}), ...(e.p ? { p: String(e.p).slice(0, 60) } : {}), ...(e.b ? { b: String(e.b) } : {}), ...(e.x ? { x: 1 } : {}), u: +e.u });
export function merge(a, b) {
  const o = {}; for (const x of [a, b]) for (const id in x && typeof x === "object" ? x : {}) { if (!ok(x[id])) continue; const e = tidy(x[id]), w = o[id]; if (!w || e.u > w.u || e.u === w.u && JSON.stringify(e) > JSON.stringify(w)) o[id] = e; }
  return Object.fromEntries(Object.entries(o).sort(([, p], [, q]) => q.t - p.t).slice(0, MOST).sort(([p], [q]) => p < q ? -1 : 1));
}
let S = merge(ls.get("rg-hukams", null), null);
export const hukamsState = () => S;
const drawn = () => { bus.emit("history"); };
export function takeHukams(x) { const m = merge(S, x); if (JSON.stringify(m) === JSON.stringify(S)) return; S = m; ls.set("rg-hukams", S); drawn(); }
function put(id, x) { const w = S[id]; S = merge(S, { [id]: { ...w, ...x, u: Math.max(Date.now(), w ? w.u + 1 : 0) } }); ls.set("rg-hukams", S); drawn(); bus.emit("hukams"); }
/* listed once for as long as nothing is written, by day and by Paath: neither the opening nor a day's row goes through years of them */
const day = e => dayOf(e.t); let had_ = null; const list = () => { if (!had_ || had_.S !== S) { const L = Object.entries(S).filter(([, e]) => !e.x).map(([id, e]) => ({ id, ...e })).sort((a, b) => b.t - a.t), M = new Map(), B = new Map(); for (const e of L) { const d = day(e); M.has(d) ? M.get(d).push(e) : M.set(d, [e]); if (e.b && !B.has(e.b)) B.set(e.b, e); } had_ = { S, L, M, B }; } return had_; };
const all = () => list().L.slice(); export const of = d => list().M.get(d) || [], ofPaath = id => list().B.get(id);

/* the first hukam after a Bhog is that Sehaj Paath's: within half an hour (Karam, 30 December: "a hukum is usually within the next 30 minutes") of the Japji Sahib read after it, or of the Bhog itself.
   {Paath: {t: its Bhog, heard here; j: the last of that Japji Sahib so far; e: 1 once that was whole; n: 1 the notification was shown; a: 1 answered (till r1.144; now on the Paath)}} */
const HALF = A.RULE.HALF; let B = ls.get("rg-bhogs", null) || {}; const putB = (id, x) => { B = { ...B, [id]: { ...B[id], ...x } }; for (const k of Object.keys(B).sort((a, b) => B[b].t - B[a].t).slice(8)) delete B[k]; ls.set("rg-bhogs", B); };
const from = id => Math.max(done(id) || 0, B[id] && B[id].j || 0), bhogOf = t => A.afterBhog(t, completed().map(p => ({ id: p.id, t: done(p.id), from: from(p.id), has: !!ofPaath(p.id) })));
bus.on("sampooran", id => { B[id] = {}; putB(id, { t: Date.now() }); });
bus.on("head", c => {
  const x = c === "bani:japji" && c === activeCtx() && getHead(c), it = x && peekItem("b:japji"); if (!x) return;
  for (const id in B) if (!B[id].e && done(id) && Date.now() - from(id) <= HALF) putB(id, { j: Date.now(), ...(it && x.idx >= it.lines.length - 1 ? { e: 1 } : {}) });
});
/* one Shabad at one time is one hukam, also one that was taken away */
const same = (k, i, t) => Object.entries(S).find(([, e]) => e.k === k && e.i === i && Math.abs(e.t - t) < 2 * H); export const isHukam = (k, i, t) => { const w = same(k, i, t); return !!w && !w[1].x; };
function add(k, i, t, more = {}) { const w = same(k, i, t); if (w) { if (!w[1].x) return w[0]; if (!more.said) return ""; } const { said: _, ...x } = more, id = w ? w[0] : t.toString(36) + Math.random().toString(36).slice(2, 5), b = x.h ? "" : bhogOf(t); put(id, { k, i, t, ...(b ? { b } : {}), ...x, x: 0 }); return id; }

/* heard: with Follow me on one Shabad. What makes it a hukam: around.js */
let seen = null, sung = false;
const flat = P => P.reduce((L, p) => { for (let i = p.from; i <= p.to; i++) { const it = peekItem(p.key), l = it && it.lines[i]; L.push({ k: p.key + ":" + i, hdr: !l || !!l.hdr }); } return L; }, []);
bus.on("fm:sings", d => { sung = !!(d && d.on); });
bus.on("fm:at", a => {
  const P = a && fmOn() && One.parts(); if (!P || a.held) return; const id = P[0].key + ":" + P[0].from;
  if (!seen || seen.id !== id) { const L = flat(P); seen = { id, k: P[0].key, i: P[0].from, L, first: L.findIndex(x => !x.hdr), t: Date.now(), heard: new Set(), end: false }; }
  const n = seen.L.findIndex(x => x.k === a.key + ":" + a.idx); if (n < 0) return; seen.heard.add(n); if (n === seen.L.length - 1) seen.end = true; else if (seen.end && n <= seen.first + 1) { seen.again = 1; heard(); }
});
bus.on("fm:aside", d => { if (d && d.is === "fateh" && seen && seen.end) { seen.fateh = 1; heard(); } });
function heard() {
  const s = seen; if (!s || s.id_ || !A.hukam({ end: s.end, sung, heard: s.heard.size, of: s.L.filter(x => !x.hdr).length, fateh: s.fateh, again: s.again })) return;
  s.id_ = add(s.k, s.i, s.t) || "-"; if (s.id_ !== "-") { fresh = s.id_; where(s.id_); }
}
bus.on("fm", f => { if (f && f.on) return; seen = null; sung = false; if (fresh) setTimeout(ask, 900); });

/* where: asked once, by its own card; then only looked up when the phone says it may be. The spots never leave this phone */
let fresh = "", W = ls.get("rg-hukam-where", null) || {};  // on: "", "yes" or "no"; at: [{n, a, o}] places with a name; new: {id: [a, o]} not named yet
W = { on: W.on || "", at: Array.isArray(W.at) ? W.at : [], new: W.new || {}, note: W.note || 0 }; const keep = () => ls.set("rg-hukam-where", W), geo = () => navigator.geolocation;
const may = async () => { try { return (await navigator.permissions.query({ name: "geolocation" })).state === "granted"; } catch { return false; } };
const far = (a, o, b, q) => Math.hypot((b - a) * 111e3, (q - o) * 111e3 * Math.cos(a * Math.PI / 180));  // metres
const spot = () => new Promise(r => geo().getCurrentPosition(p => r([p.coords.latitude, p.coords.longitude, p.coords.accuracy || 0]), () => r(null), { maximumAge: 12e4, timeout: 2e4 }));
async function where(id, asked) {
  if (!geo() || W.on !== "yes" || !asked && !await may()) return; const x = await spot(); if (!x || !S[id] || S[id].x || S[id].p) return !!x; const [a, o, m] = x, near = Math.min(500, Math.max(150, m));
  const n = W.at.map(p => [far(a, o, p.a, p.o), p.n]).filter(p => p[0] <= near).sort((p, q) => p[0] - q[0])[0]; if (n) put(id, { p: n[1] }); else { W.new[id] = [a, o]; for (const k of Object.keys(W.new).slice(0, -40)) delete W.new[k]; keep(); drawn(); } return true;
}
function ask() {
  const id = fresh; if (!id || fmOn() || W.on || !geo() || document.body.dataset.screen !== "read" || document.body.classList.contains("sheet-open")) return; fresh = ""; W.on = "no"; keep();
  showFloat([["pl-sec", "Note where your hukams are?"], ["pl-top", "Your phone asks for your location once. The spot stays on this phone, only the name you give it goes with your account."]], [["Allow location", () => allow(id)], ["Not now", () => {}]], 30000, "where");
}
async function allow(id) { W.on = "yes"; keep(); if (id) { if (!await where(id, true)) no(); } else if (!await spot()) no(); }
const no = () => { W.on = "no"; keep(); showFloat("Location isn't allowed here. A hukam's place can be typed in History.", [], 7000, "where"); };
/* a name for a place: the spot goes with it, so the next time there needs none */
function name(id, n) {
  const x = W.new[id]; n = n.trim().replace(/\s+/g, " "); if (x) { if (n && !W.at.some(p => p.n === n && far(x[0], x[1], p.a, p.o) < 100)) W.at = [...W.at.filter(p => far(x[0], x[1], p.a, p.o) >= 100), { n, a: x[0], o: x[1] }].slice(-60); delete W.new[id]; keep(); } put(id, { p: n });
  if (x && n) for (const k in W.new) if (S[k] && !S[k].p && far(x[0], x[1], ...W.new[k]) < 150) { delete W.new[k]; keep(); put(k, { p: n }); }
}
bus.on("ears", (b, line, seg) => {
  if (!geo()) return; b.appendChild(line("Note where hukams are", seg([["yes", "Yes"], ["no", "No"]], W.on === "yes" ? "yes" : "no", v => { if (v === "yes") allow(""); else { W.on = "no"; keep(); } }, "Note where hukams are"), "Only when your phone allows its location. The spots stay on this phone."));
  if (W.at.length || Object.keys(W.new).length) b.appendChild(btn("textbtn", "Forget the places", () => { const was = W; W = { ...W, at: [], new: {} }; keep(); drawn(); showFloat("The places are forgotten. The names stay with the hukams", [["Undo", () => { W = { ...was, on: W.on }; keep(); drawn(); }]], 8000, "where"); }));
});

/* its rows (histday.js) */
const sheet = f => import("rg/sheets.js").then(f), open = e => read(async () => { const it = await getItem(e.k).catch(() => null); let i = e.i; while (it && it.lines[i + 1] && it.lines[i].hdr) i++; return One.hukam({ key: e.k, open: e.i, at: { key: e.k, idx: i } }); }), clock = e => e.h ? "" : said(e.t, { hour: "numeric", minute: "2-digit" });
const place = (e, w) => [itemPlace(e.k), w].filter(Boolean).map(esc).join(" · ");
/* a long name and a long place share what room there is */
const CUT = "min-width:0;overflow:hidden;text-overflow:ellipsis";
function row(box, e, w) {
  const un = !e.p && W.new[e.id], p = entry(box, `<b class="pa" style="flex:none">ਹੁਕਮ</b>${e.b && nameOf(e.b) ? `<small style="${CUT}">${esc(nameOf(e.b))}</small>` : ""}${e.p || un ? `<span class="tm"${un ? ' data-name style="color:var(--act);font-weight:600"' : ` style="flex:0 1 auto;${CUT}"`}>${un ? "Name this place" : esc(e.p)}</span>` : ""}`, place(e, w),
    x => x.target.closest && x.target.closest("[data-name]") ? names(e.id) : details(e.id), { "data-k": "hk:" + e.id, "aria-label": `Hukam${e.p ? ", " + e.p : ""}, ${itemPlace(e.k)}. Details` }, () => open(e)); pankti(p, e.k, e.i, "", true);
}
function details(id) {
  sheet(M => M.open("hukam", "ਹੁਕਮ", b => {
    const e = S[id]; if (!e || e.x) { M.shut(); return; } const rows = h("div", { class: "rows" }), go = (i, t, v, run) => rows.appendChild(btn("row do", `${ico(i)}<span class="r-t"><b>${t}</b>${v ? `<span>${esc(v)}</span>` : ""}</span>`, () => { M.shut(); setTimeout(run, 60); }));
    b.appendChild(h("p", { class: "sh-sub" }, [esc(dayName(day(e))), clock(e), esc(itemPlace(e.k))].filter(Boolean).join(" · "))); const g = h("p", { class: "gb" }); b.appendChild(g); pankti(g, e.k, e.i, "", true);
    b.append(btn("cta", "Open the Shabad", () => { M.shut(); open(e); }), rows); go("home", e.p ? "Place" : W.new[id] ? "Name this place" : "Add a place", e.p, () => names(id)); if (completed().length) go("pothi", e.b ? "Bhog of" : "After a Bhog?", e.b && nameOf(e.b), () => bhog(id)); go("close", "Not a hukam", "", () => { put(id, { x: 1 }); showFloat("It isn't a hukam", [["Undo", () => put(id, { x: 0 })]], 8000, "hist"); });
  }));
}
const chips = (L, on, run) => { const c = h("div", { class: "chips wrap" }); L.forEach(([v, t]) => c.appendChild(btn("chip" + (v === on ? " on" : ""), esc(t), () => run(v)))); return c; };
function names(id) {
  sheet(M => M.open("hukam", "Where was this?", b => {
    const e = S[id], f = h("form", { class: "nameform" }, `<input maxlength="60" autocomplete="off" aria-label="Where was this?"><button class="cta">Save</button>`), i = f.firstChild; i.value = e.p || ""; const set = n => { name(id, n); M.shut(); }; if (W.new[id]) b.appendChild(h("p", { class: "sh-sub" }, "Next time here, it knows by itself"));
    f.addEventListener("submit", x => { x.preventDefault(); if (i.value.trim()) set(i.value); }); b.append(f, chips([...new Set([...all().map(x => x.p).filter(Boolean), "Home", "Gurdwara Sahib", "Camp"])].slice(0, 9).map(n => [n, n]), e.p, set), btn("textbtn", "Leave it without a place", () => set("")));
  }));
}
function bhog(id) { sheet(M => M.open("hukam", "The hukam after the Bhog of", b => { b.appendChild(chips([...completed().map(p => [p.id, p.name]), ["", "None"]], S[id].b || "", v => { M.shut(); put(id, { b: v }); })); })); }
/* on its Sehaj Paath's own sheet */
export function paathRow(e, shut) { const r = btn("row pk", `<span class="r-t"><b class="gb"></b><span>Hukam · ${place(e, e.p || said(e.t, { month: "short", day: "numeric" }))}</span></span>`, () => { shut(); open(e); }); pankti(r.querySelector("b"), e.k, e.i, "", true); return r; }
/* one it did not notice: from a gutka, or another day; or the one after a Bhog (of). By its Ang, or recited: then Search is as ever, and the pankti pressed there is it */
function took(P, d, of) {
  const now = !of && d === dayOf(), t = of ? from(of) + 6e4 : now ? Date.now() : noonOf(d), id = add(P[0].key, P[0].from, t, { said: 1, ...(now ? {} : { h: 1 }), ...(of ? { b: of } : {}) }), was = S[id].b; if (of && was !== of) put(id, { b: of }); if (of) { shut = of; hideFloat("bhog"); }
  showFloat("Hukam added", [["Undo", () => put(id, was || !of ? { x: 1 } : { b: "" })]], 8000, "hist");
}
function recite(d, of) {
  const back = document.body.dataset.screen; show("search"); const i = document.getElementById("searchInput"), m = document.getElementById("searchMic"); if (i) { i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); } showFloat("Recite the hukam's first pankti, then press it", [["Cancel", stop]], 0, "pick");
  One.pick.f = (key, idx) => { if (!/^a:/.test(key)) return false; stop(); show(back === "search" ? "yours" : back); One.partsOf(key, idx).then(P => P && P.length && took(P, d, of), () => toast("Couldn't open that Shabad. Check your connection.")); return true; }; if (m && !m.classList.contains("listening")) m.click();
}
function stop() { One.pick.f = null; hideFloat("pick"); }
function fresh_(of) {
  let ang = 0, d = of ? dayOf(from(of)) : dayOf(); sheet(M => M.open("hukam", of ? "Which hukam was it?" : "Add a hukam", b => {
    const f = h("form", { class: "nameform" }, `<input inputmode="numeric" maxlength="4" autocomplete="off" placeholder="ਅੰਗ" aria-label="Ang">`), i = f.firstChild, L = h("div", { class: "rows" }), when = of ? h("p", { class: "sh-sub" }, `After the Bhog of ${esc(nameOf(of))}, ${esc(dayName(d))}`) : h("div", { class: "set" }, `<div><b>${esc(dayName(d))}</b></div>`); i.value = ang ? paNum(ang) : ""; if (!of) when.appendChild(dayField("Another day", d, v => { d = v; M.again("hukam"); }));
    const list = async () => { const n = ang; L.innerHTML = ""; if (!n) return; const it = await getItem("a:" + n).catch(() => null); if (!it) { toast("Couldn't open that Ang. Check your connection."); return; } if (n !== ang || !L.isConnected) return; const had = new Set();
      for (let x = 0; x < it.lines.length; x++) { if (it.lines[x].hdr) continue; const P = await One.partsOf("a:" + n, x), k = P[0].key + ":" + P[0].from; if (n !== ang) return; if (!had.has(k)) { had.add(k); const r = btn("row pk", `<span class="r-t"><b class="gb"></b><span>${esc(itemPlace(P[0].key))}</span></span>`, () => { M.shut(); took(P, d, of); }); pankti(r.querySelector("b"), P[0].key, P[0].from, "", true); L.appendChild(r); } const z = P[P.length - 1]; if (z.key !== "a:" + n) break; x = Math.max(x, z.to); } };
    const say = btn("row do", `${ico("mic")}<span class="r-t"><b>Recite its first pankti</b></span>`, () => { M.shut(); setTimeout(() => recite(d, of), 60); });
    i.addEventListener("input", () => { const n = +latinNum(i.value).replace(/\D/g, ""); ang = n >= 1 && n <= ANG_MAX ? n : 0; i.value = n ? paNum(n) : ""; list(); }); f.addEventListener("submit", x => { x.preventDefault(); i.blur(); }); const top = h("div", { class: "rows" }); top.appendChild(say); b.append(when, top, f, L); list(); if (!of) setTimeout(() => { if (!ang) i.focus(); }, 280);
  }));
}
export const addFor = id => fresh_(id);

/* a Sampooran Paath without its hukam is asked about, once in all (SPEC 17.9; Karam, 30 December: "Do you remember the hukum for that Sehaj Paath", "build it resiliently"). It goes by how things stand and by
   nothing that happened: Sampooran within MONTH, no hukam, no answer. So a card missed, swiped away or shown by an older version loses nothing. The answer is on the Paath itself, on the account (paaths.js, q: -1 the
   end of it; else when he said Not now, which holds till another day, and once). None of it looks at the readings in History */
const TAG = "rg-hukam", MONTH = 30 * 864e5, AGAIN = 6 * H, MOST_ = 6, SHOWN = "rg-asked", q = id => (paathState()[id] || {}).q || 0;
const open_ = id => done(id) && !gone(id) && q(id) >= 0 && !(B[id] && B[id].a) && !ofPaath(id) && Date.now() - done(id) < MONTH && !(q(id) && dayOf(q(id)) === dayOf());
const just = id => !!B[id] && Date.now() - from(id) < 12 * H, bhog_ = () => Object.keys(B).filter(id => just(id) && open_(id)).sort((a, b) => B[b].t - B[a].t)[0] || "";
const allowed = () => "Notification" in window && "serviceWorker" in navigator ? Notification.permission : "denied", up = async () => { try { return allowed() === "granted" ? await (await navigator.serviceWorker.ready).getNotifications({ tag: TAG }) : []; } catch { return []; } };
function end(id) { hideFloat("bhog"); up().then(L => L.forEach(n => n.close())); if (!ofPaath(id) && q(id) >= 0) putPaath(id, { q: -1 }); }
/* one heard here asks first by the phone: a notification that stays, put up as he leaves the app */
function left() {
  const id = bhog_(); if (!id || B[id].n || !player.paused || allowed() !== "granted") return; putB(id, { n: 1 }); const x = { rgAsk: { id, name: nameOf(id) } }, c = navigator.serviceWorker.controller; if (c) c.postMessage(x); else navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage(x), () => {});
}
/* what he pressed on it, left by the worker (sw.js) */
async function pressed() { try { const c = await caches.open("rg-kept"), u = "/readgurbani/@hukam", r = await c.match(u), x = r && await r.json(); if (!x) return; await c.delete(u); if (!open_(x.id)) return; if (x.do === "add") fresh_(x.id); else end(x.id); } catch {} }
/* the card: one Paath at an opening, off the page he reads and under no sheet, once the half hour is over and no other notice stands */
let due = 0, mine = "", shut = ""; const waits = id => from(id) + HALF - Date.now(), wasShown = () => ls.get(SHOWN, null) || {};
function next_() {
  if (mine && mine !== shut && open_(mine)) return mine; const L = completed().filter(p => p.id !== shut && open_(p.id)).map(p => p.id), W = wasShown(), first = L.find(just); if (first) return first; if (mine || shut) return "";
  return L.find(id => !W[id] || W[id].n < MOST_ && Date.now() - W[id].t > AGAIN) || "";
}
async function asks() {
  clearTimeout(due); const D = document, on = D.body.dataset.screen; if (One.pick.f && on !== "search") stop(); const id = next_(), wait = id && waits(id); if (!id) { hideFloat("bhog"); return; } if (wait > 0) { due = setTimeout(asks, Math.min(wait + 50, 2e9)); return; }
  if (on === "read") { hideFloat("bhog"); return; } const free = () => D.visibilityState !== "hidden" && D.body.dataset.screen !== "read" && !D.body.classList.contains("sheet-on") && player.paused && !fmOn() && !One.pick.f; if (!free() || (await up()).length || !free() || next_() !== id) return;
  const other = [...D.querySelectorAll("#float .note:not(.out)")]; if (other.some(n => n.dataset.hukam)) return; if (other.length) { due = setTimeout(asks, 2500); return; }
  const o = all().reverse().find(e => !e.b && e.t > from(id) && e.t - from(id) < 12 * H), now = just(id), no_ = [now ? "No hukam" : "Don't remember", () => { shut = id; end(id); }], add_ = t => [t, () => { shut = id; fresh_(id); }], W = wasShown();
  if (mine !== id) { const L = Object.entries({ ...W, [id]: { t: Date.now(), n: (W[id] ? W[id].n : 0) + 1 } }).sort(([, a], [, b]) => b.t - a.t).slice(0, 20); ls.set(SHOWN, Object.fromEntries(L)); } mine = id;
  const n = showFloat([...(now ? [["pl-top", nameOf(id)]] : []), ["pl-sec", now ? "Which hukam came after your Sehaj Paath's Bhog?" : `Do you remember the hukam for your Sehaj Paath ${nameOf(id)}?`], ...(o ? [["pl-line", ""]] : [])], o ? [["This one", () => { put(o.id, { b: id }); end(id); }], add_("Another"), no_] : [add_("Add hukam"), ["Not now", () => { shut = id; putPaath(id, { q: q(id) ? -1 : Date.now() }); }], no_], 0, "bhog");
  n.el.dataset.hukam = "1"; n.el.querySelector(".note-x").addEventListener("click", () => { shut = id; }); if (o) pankti(n.el.querySelector(".pl-line"), o.k, o.i, "", true);
}
bus.on("sampooran:said", id => {
  if (allowed() !== "default" || W.note) return; W.note = 1; keep(); showFloat([["pl-sec", "Ask you for its hukam?"], ["pl-top", "If none is noticed by the time you leave, one quiet notification asks which it was."]], [["Allow notifications", () => { Notification.requestPermission().catch(() => {}); }], ["Not now", () => {}]], 30000, "note");
});
/* answered here, by a hukam noticed or on another device: whatever still asks is taken down */
const told = () => { const id = mine || Object.keys(B).filter(id => B[id].n).pop(); if (id && !open_(id)) { hideFloat("bhog"); if (B[id] && B[id].n) up().then(L => L.forEach(n => n.close())); } }; bus.on("hukams", told); bus.on("history", told); bus.on("paaths", told);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") left(); else pressed().then(asks); }); if ("serviceWorker" in navigator && navigator.serviceWorker.addEventListener) navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.rgHukam) pressed(); });
new MutationObserver(() => { clearTimeout(due); due = setTimeout(asks, 700); }).observe(document.body, { attributes: true, attributeFilter: ["data-screen", "class"] }); pressed().then(asks);

/* only the hukams, a month to a tile */
withNotes({
  /* the word at the right of History's heading, for every kind there is, and the page of the one that is shown */
  top(head, Of, only, turn) {
    const some = Of.filter(x => x.n() || x.id === only), one = Of.find(x => x.id === only); if (some.length) head.appendChild(btn("textbtn", one ? "All days" : some.map(x => x.name).join(", "), () => turn(one ? "" : some[0].id), { "data-k": "hukams" }));
    return one && (el => { if (some.length > 1) { const c = h("div", { class: "chips wrap" }); some.forEach(x => c.appendChild(btn("chip" + (x === one ? " on" : ""), x.name, () => turn(x.id), { "data-k": "of:" + x.id }))); el.appendChild(c); } one.all(el); });
  },
  id: "hukams", name: "Hukams", n: () => all().length, days: () => [...list().M.keys()], on: d => list().M.has(d), rows: (c, d) => of(d).forEach(e => row(c, e, clock(e))),
  all(el) {
    const L = all(), M = new Map(); L.forEach(e => { const m = day(e).slice(0, 7); M.has(m) ? M.get(m).push(e) : M.set(m, [e]); }); el.appendChild(h("p", { class: "sh-sub" }, L.length ? `${L.length} hukam${L.length === 1 ? "" : "s"}` : "None yet"));
    M.forEach((x, m) => { const t = noonOf(m + "-15"), s = h("section", { class: "day" }, `<h3>${esc(said(t, { month: "long", ...(m.slice(0, 4) === dayOf().slice(0, 4) ? {} : { year: "numeric" }) }))}<small>${x.length}</small></h3>`), c = h("div", { class: "day-c" }); x.forEach(e => row(c, e, day(e) === dayOf() ? "Today" : said(noonOf(day(e)), { weekday: "short", day: "numeric" }))); s.appendChild(c); el.appendChild(s); });
    el.appendChild(btn("row add", `${ico("plus")}<span class="r-t">Add a hukam</span>`, () => fresh_(), { "data-k": "hk:add" }));
  },
  /* a reading's details: this one was a hukam */
  was(b, p, shut) { if (!p || !/^a:/.test(p.key)) return; b.appendChild(btn("textbtn", ico("check") + "This was a hukam", async () => { shut(); const P = await One.partsOf(p.key, p.idx).catch(() => null), t = p.s && p.s.start || Date.now(); if (!P) return; const id = add(P[0].key, P[0].from, t, { said: 1 }); showFloat("Hukam added", [["Undo", () => put(id, { x: 1 })]], 8000, "hist"); })); }
});
if (all().length) drawn();
