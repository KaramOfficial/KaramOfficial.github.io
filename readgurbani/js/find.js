/* The small search on the reading page (DESIGN 5g): the title bar turned into a field,
   the matches under it, and a walk from one to the next. */
import { $, bus, esc, paNum, cleanText, debounce } from "gr/util.js";
import { BUILD, baniById } from "gr/config.js";
import { getItem, nextKey, prevKey, parseKey } from "gr/data.js";
import { activeCtx, getHead, setHead, clearView, headKey } from "gr/store.js";
import { player } from "gr/audio.js";
import { searchPlaces } from "gr/search.js";
import * as E from "gr/engine.js";
import { ctxName, takeReading, flung, setBars } from "rg/ui.js";
import { openSurface, closeSurface } from "rg/nav.js";
import * as One from "rg/shabad.js";
import { indexOf, enough, good } from "rg/find-lines.js";

const body = document.body, box = $("fdIn"), list = $("fdList"), count = $("fdN");
let on = false, hits = [], at = -1, seq = 0, asked = "", start = null, everywhere = () => {};
export const init = f => { everywhere = f; };
export const finding = () => on;

/* ---------- what is open ---------- */
const whole = (c = activeCtx()) => c === "free" || c.startsWith("paath:");
const name = () => whole() ? "Sri Guru Granth Sahib Ji" : ctxName();
let index = null;                                                   // of the Bani, folder or text searched last
function vendor() {
  if (window.PanktiMatcher) return Promise.resolve();
  const one = f => new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/search-" + f + ".js?v=" + BUILD; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  return one("transliterate").then(() => one("skeleton")).then(() => one("matcher"));
}
async function linesOf(ctx) {
  let k = ctx.startsWith("bani:") ? "b:" + ctx.slice(5) : ctx.startsWith("fav:") ? "f:" + ctx.slice(4) : headKey(getHead(ctx)); const ks = [k];
  if (parseKey(k).kind === "text") { for (let p = k; (p = prevKey(p));) ks.unshift(p); while ((k = nextKey(k))) ks.push(k); }
  return (await Promise.all(ks.map(x => getItem(x)))).flatMap(it => it.lines.map((l, i) => ({ key: it.key, idx: i, text: l.text })));
}
async function look(text) {
  const ctx = activeCtx();
  if (whole(ctx)) return good((await searchPlaces(text, 300)).filter(h => h.key.startsWith("a:")).map(h => ({ key: h.key, idx: h.li, text: h.text, score: h.score }))).slice(0, 60);
  const ls = await linesOf(ctx), id = ctx + ":" + ls.length + ":" + (ctx.startsWith("fav:") ? ls.map(l => l.text.length).join() : "");
  if (!index || index.id !== id) { await vendor(); index = { id, run: indexOf(window.PanktiMatcher, ls) }; }
  return good(index.run(text)).sort((a, b) => a.at - b.at);
}

/* ---------- the list ---------- */
function unfold(yes) { body.classList.toggle("fd-open", yes && !!list.childNodes.length); }
function fold() { unfold(false); if (document.activeElement === box) box.blur(); }                 // the keyboard goes too
const say = (t, act) => { list.innerHTML = `<p>${esc(t)}</p>`; if (act) list.appendChild(act); unfold(true); };
function paint() {
  count.textContent = !hits.length ? "" : at < 0 ? hits.length : at + 1 + "/" + hits.length;
  const step = at >= 0 && hits.length > 1; $("fdPrev").hidden = $("fdNext").hidden = !step;
  [...list.querySelectorAll("button.fd")].forEach((b, i) => b.classList.toggle("here", i === at));
}
async function run() {
  const text = box.value.trim(), my = ++seq; if (text === asked && hits.length) return; asked = text; hits = []; at = -1; paint();
  if (!enough(text)) { list.innerHTML = ""; unfold(false); return; }
  const slow = setTimeout(() => { if (my === seq && on) say("Looking\u2026"); }, 400);
  let got; try { got = await look(text); } catch { got = null; } clearTimeout(slow); if (my !== seq || !on) return;
  if (!got) { asked = ""; say("Search couldn't load. Check your connection and try again."); return; }
  hits = got; list.innerHTML = ""; list.scrollTop = 0; paint();
  if (!hits.length) { const b = document.createElement("button"); b.className = "fd-all"; b.textContent = "Search everywhere"; b.onclick = () => everywhere(text); say("No match in " + name() + ".", whole() ? null : b); return; }
  hits.forEach((h, i) => { const b = document.createElement("button"); b.className = "fd"; b.innerHTML = `<span class="gb">${esc(cleanText(h.text))}</span>${h.key.startsWith("a:") ? `<small>${paNum(h.key.slice(2))}</small>` : ""}`; b.onclick = () => go(i); list.appendChild(b); });
  unfold(true);
}
const soon = debounce(run, 220);

/* ---------- to a match ---------- */
let going = Promise.resolve();
const go = i => (going = going.then(() => land(i)).catch(() => {}));
async function land(i) {
  const h = hits[i]; if (!h || !on) return; at = i; paint(); fold();
  if (One.viewing()) { const was = getHead(), k = headKey(was); start = start || { one: true, key: k, idx: was.idx }; const s = start; await One.look(h.key, h.idx); flung({ go: () => { start = null; return One.look(s.key, s.idx); }, on: () => One.look(h.key, h.idx) }); return; }
  takeReading(); const from = activeCtx(), to = whole(from) ? "free" : from, first = !start || start.one || start.ctx !== from && start.to !== from;
  if (first) { const f = getHead(to); start = { ctx: from, to, free: f && { ...f } }; }
  One.mark(h.key, h.idx);
  if (first && from === to) await E.arriveIn(to, h.key, h.idx);                 // one jump, however many matches follow it
  else { if (!player.paused) player.pause(); await E.enterCtx(to, { target: { key: h.key, idx: h.idx } }); }
  One.mark(h.key, h.idx); const s = start; if (!s) return; if (s.ctx === s.to) { flung(); return; }
  /* out of a Sehaj Paath: the way back is the Paath, and Default is put back too */
  flung({ go: async () => { start = null; await E.enterCtx(s.ctx); if (s.free && s.free.ts > 1) { setHead("free", { ...s.free, ts: Date.now() }); clearView("free"); } }, on: () => E.enterCtx("free", { target: { key: h.key, idx: h.idx } }) });
}
bus.on("hist", () => { if (E.walking()) start = null; });
const step = d => { if (hits.length) go(at < 0 ? 0 : (at + d + hits.length) % hits.length); };

/* ---------- open and close ---------- */
export function open() {
  if (!on) { on = true; start = null; body.classList.add("finding"); setBars(false); openSurface("find", close); }
  const n = name(); if (box.dataset.of !== n) { box.dataset.of = n; box.placeholder = "Search in " + n; box.value = asked = ""; hits = []; at = -1; list.innerHTML = ""; paint(); }
  box.focus(); box.select(); unfold(true);
}
export function close() {
  if (!on) return; on = false; seq++; start = null; fold(); body.classList.remove("finding"); closeSurface("find"); box.value = asked = ""; hits = []; at = -1; list.innerHTML = ""; delete box.dataset.of; paint();
}
box.addEventListener("input", soon); box.addEventListener("focus", () => { if (on) unfold(true); });
box.addEventListener("keydown", e => {
  if (e.key === "Enter") { e.preventDefault(); if (box.value.trim() === asked && hits.length) step(e.shiftKey ? -1 : 1); else run().then(() => { if (hits.length) go(0); }); }
  else if (e.key === "Escape") { e.preventDefault(); close(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") { e.preventDefault(); box.select(); }
});
addEventListener("keydown", e => { if (on && e.key === "Escape" && !e.defaultPrevented && !body.classList.contains("sheet-on")) close(); });
$("fdPrev").onclick = () => step(-1); $("fdNext").onclick = () => step(1); $("fdX").onclick = close; $("topSearch").onclick = open;
document.addEventListener("pointerdown", e => { if (on && !e.target.closest("#top")) fold(); }, { capture: true, passive: true });
/* read or sent on into another Bani: the field says where it looks now */
bus.on("ctx", () => { if (on && document.activeElement !== box && box.dataset.of !== name()) { const n = name(); box.dataset.of = n; box.placeholder = "Search in " + n; box.value = asked = ""; hits = []; at = -1; list.innerHTML = ""; paint(); } });
