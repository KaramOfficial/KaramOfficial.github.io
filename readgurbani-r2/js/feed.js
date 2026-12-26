/* Panktis: one to a screen, swiped (DESIGN.md 5). Each is a Rahao, or one of
   your own marks. The words and their times are the reader's own; the sound is
   that pankti cut out of the Ang's recording on its own frames, the way the
   reader's downloads are; the English is the one its search by meaning shows. */
import { $, bus, paNum, ls } from "gr/util";
import { player, gridOf } from "gr/audio";
import { getItem, itemPlace, emptyMark } from "gr/data";
import { mp3Frames, clipFrames } from "gr/download";
import { favById, REVIEW, getHead, getFavs, addFav, removeFav } from "gr/store";
import * as E from "gr/engine";
import { stop as fmStop } from "gr/followme";
import { showFloat, toast } from "gr/ui";
import { openPage } from "gr/sheets";
import { h, ico, wordsHTML, pankti, buzz, gur, many } from "r2/dom";
import { raagOf } from "r2/granth";
import { feedCredit } from "r2/days";

const SET = 7;
let el = null, all = null, seen = new Set(ls.get("r2-seen", []) || []), slides = [], cur = -1, live = false, building = false, line = null, best = null;
let sound = ls.get("r2-feed-sound", true);
const audio = new Audio(); audio.preload = "auto";

/* ---------- what comes next ---------- */
const load = () => all ? Promise.resolve(all) : fetch(R2.home + "feed.json?v=" + R2.build).then(r => r.json()).then(j => (all = j));
const rand = a => a[Math.floor(Math.random() * a.length)];
async function pick(n) {
  await load();
  const inSet = n % SET, rv = favById(REVIEW), hd = getHead();
  /* one of your marks in every set, and one from close to where you are reading */
  if (inSet === 2 && rv && rv.items.length) { const e = rand(rv.items), q = e.parts[0]; if (e.parts.length === 1 && !slides.some(s => s.key === q.key && s.from === q.from)) return { key: q.key, from: q.from, to: q.to, docs: null, why: "You marked this", mine: e.ws || (e.w != null ? [e.w] : []) }; }
  let pool = all.filter(x => !seen.has(x[0] + ":" + x[1])); if (!pool.length) { seen.clear(); pool = all; }
  let x = null;
  if (inSet === 4 && hd && hd.mode === "ang") { const near = pool.filter(q => q[0] >= hd.item - 3 && q[0] <= hd.item + 1); if (near.length) x = rand(near); }
  const near = !!x; x = x || rand(pool);
  seen.add(x[0] + ":" + x[1]); ls.set("r2-seen", [...seen].slice(-1500));
  return { key: "a:" + x[0], from: x[1], to: x[2], docs: x[3], why: near ? "Near where you are" : "" };
}
/* the English shown under it, only when it is this very pankti's */
const shards = {}; let per = 500;
async function english(s) {
  if (!s.docs) return "";
  const got = await Promise.all(s.docs.map(async (id, i) => {
    const n = Math.floor(id / per); shards[n] = shards[n] || fetch(R2.engine + "meaning/docs/" + n + ".json").then(r => r.json()).catch(() => { delete shards[n]; return []; });
    const d = (await shards[n])[id % per]; return d && d[0].some(([k, l]) => k === s.key && l === s.from + i) ? d[2] : "";
  }));
  return got.some(x => !x) ? "" : got.join(" ").replace(/\s*\|\|.*?\|\|(\s*Pause\s*\|\|)?/g, "").replace(/\s*\|\|\s*Pause.*$/, "").trim();
}
/* that pankti's own sound, whole frames, one frame of run-up */
const cuts = new Map();
function cut(s) {
  const id = s.key + ":" + s.from; if (cuts.has(id)) return cuts.get(id);
  const p = getItem(s.key).then(async it => {
    const a = it.lines[s.from].start, z = it.lines[s.to + 1] ? Math.min(it.lines[s.to + 1].start, it.lines[s.to].end + .6) : it.lines[s.to].end + .4, sg = it.segs.filter(x => x.start <= a + .01).pop(); if (!sg) return null;
    for (const u of sg.urls) try {
      const r = await fetch(u); if (!r.ok) continue; const ab = await r.arrayBuffer(), g = gridOf(ab), P = mp3Frames(ab), at = a - sg.start, fr = clipFrames(P, g, at, z - a); if (!fr.length) continue;
      const first = Math.max(0, Math.floor((at + g.lead) / g.frame) - 1);
      return { url: URL.createObjectURL(new Blob(fr.map(([o, l]) => ab.slice(o, o + l)), { type: "audio/mpeg" })), t0: sg.start + first * g.frame - g.lead, end: z };
    } catch {}
    return null;
  }).catch(() => null);
  cuts.set(id, p); while (cuts.size > 8) { const k = cuts.keys().next().value; cuts.get(k).then(c => c && URL.revokeObjectURL(c.url)); cuts.delete(k); }
  return p;
}

/* ---------- a screen ---------- */
async function build(n) {
  const s = await pick(n), it = await getItem(s.key), ls2 = it.lines.slice(s.from, s.to + 1); s.it = it; s.dwell = 0;
  const own = !!s.mine, ang = s.key.startsWith("a:") ? +s.key.slice(2) : 0;
  const en = h("p", { class: "en" }), kept = keptIn(s);
  s.el = h("section", { class: "slide", "aria-label": "Pankti" },
    h("div", { class: "from" }, s.why ? h("span", { class: "why" }, s.why + "  ") : null, (ang ? raagOf(ang)[2] + " · " : "") + itemPlace(s.key)),
    h("div", { class: "body" }, h("div", { class: "rh", html: ls2.map(l => pankti(l, "", own ? s.mine : [])).join("") }), en, h("div", { class: "after", "aria-hidden": "true", html: it.lines.slice(s.to + 1, s.to + 4).map(l => pankti(l)).join("") })),
    h("div", { class: "do" }, h("button", { class: "btn", tap: () => door(s) }, "Read on from here"),
      h("button", { class: "ic keep" + (kept ? " kept" : ""), "aria-label": "Keep", html: ico("keep"), tap: () => keep(s) }),
      h("button", { class: "ic", "aria-label": "Share", html: ico("share"), tap: () => import("r2/share").then(m => m.share(s.key, s.from, s.to, en.textContent)) }),
      h("button", { class: "ic snd", "aria-label": sound ? "Sound off" : "Sound on", html: ico(sound ? "sound" : "mute"), tap: toggleSound })));
  /* two taps keep it, one starts or stops the voice */
  let t = 0; s.el.querySelector(".body").addEventListener("click", () => { const now = performance.now(); if (now - t < 320) { clearTimeout(s.tt); t = 0; keep(s, true); } else { t = now; s.tt = setTimeout(() => { if (audio.paused) say(s, true); else audio.pause(); }, 330); } });
  s.el.querySelectorAll(".rh .gline").forEach((p, i) => p.querySelectorAll(".w").forEach(w => { w.dataset.l = s.from + i; }));
  english(s).then(t => { s.en = t; en.textContent = t; });
  return s;
}
/* after a set: the shabad you stayed with longest */
function rest(n) {
  const b = best, body = h("div", { class: "body" });
  const s = { rest: true, el: h("section", { class: "slide", "aria-label": "The whole shabad" }, h("div", { class: "from" }, "The whole shabad"), body, h("div", { class: "do" }, h("button", { class: "btn", tap: () => door(b, true) }, "Read it"), h("button", { class: "plain", tap: () => slides[n + 1] && slides[n + 1].el.scrollIntoView({ behavior: "smooth" }) }, "Seven more"))) };
  E.favRange({ key: b.key, idx: b.from }, "shabad").then(async ps => {
    const it = await getItem(ps[0].key), q = ps[0], tot = ps.reduce((a, p) => a + p.to - p.from + 1, 0); b.whole = { key: q.key, idx: q.from };
    body.innerHTML = it.lines.slice(q.from, q.from + 9).map(l => pankti(l)).join(""); s.el.querySelector(".from").textContent = `The shabad you stayed with: ${many(tot, "pankti")}, ${itemPlace(q.key)}`;
  }).catch(() => {});
  return s;
}
const door = (s, whole) => openPage(() => { const w = whole && s.whole; return w ? E.openTarget(w.key, w.idx) : E.openTarget(s.key, s.from); });
const keptIn = s => getFavs().folders.some(f => f.id !== REVIEW && f.items.some(e => e.parts.length === 1 && e.parts[0].key === s.key && e.parts[0].from === s.from && e.parts[0].to === s.to));
function keep(s, pen) {
  const b = s.el.querySelector(".keep"); buzz(10);
  if (pen || !b.classList.contains("kept")) s.el.querySelectorAll(".rh .gline").forEach((p, i) => setTimeout(() => { p.classList.remove("marked"); void p.offsetWidth; p.classList.add("marked"); }, i * 160));
  if (b.classList.contains("kept")) return;
  const f = getFavs().folders.filter(x => x.id !== REVIEW)[0]; if (!f) return;
  const e = addFav(f.id, [{ key: s.key, from: s.from, to: s.to }], s.it.lines[s.from].text.replace(/[;,.]/g, "").split(" ").slice(0, 6).join(" ")); if (!e) return;
  b.classList.add("kept"); showFloat("Kept in " + f.name, [["Undo", () => { removeFav(f.id, e.id); b.classList.remove("kept"); }]], 4000, "kept");
}

/* ---------- the voice ---------- */
function toggleSound() { sound = !sound; ls.set("r2-feed-sound", sound); el.querySelectorAll(".snd").forEach(b => { b.innerHTML = ico(sound ? "sound" : "mute"); b.setAttribute("aria-label", sound ? "Sound off" : "Sound on"); }); if (sound) say(slides[cur], true); else audio.pause(); }
async function say(s, asked) {
  if (!s || s.rest || (!sound && !asked)) return;
  const c = await cut(s); if (!live || slides[cur] !== s) return;
  if (!c) { if (asked) toast("This recording needs a connection."); return; }
  if (!player.paused) player.pause(); fmStop("feed");
  if (audio.dataset.id !== c.url) { audio.src = c.url; audio.dataset.id = c.url; } audio.currentTime = 0;
  s.clip = c; try { await audio.play(); } catch (e) { if (asked) toast("Tap the pankti to hear it."); }
}
let raf = 0, litW = null;
function track() {
  cancelAnimationFrame(raf); const s = slides[cur]; if (!s || s.rest || audio.paused) return;
  const t = s.clip.t0 + audio.currentTime; let on = null;
  s.el.querySelectorAll(".rh .w").forEach(w => { const L = s.it.lines[+w.dataset.l], q = L && L.words[+w.dataset.w]; if (!q || emptyMark(q)) return; w.classList.toggle("said", t >= q.start); if (t >= q.start) on = w; });
  if (on !== litW) { if (litW) litW.classList.remove("cur"); if (on) on.classList.add("cur"); litW = on; }
  raf = requestAnimationFrame(track);
}
audio.addEventListener("play", () => { const s = slides[cur]; hush(); if (s && s.el) s.el.classList.add("sounding"); track(); });
function hush() { if (litW) litW.classList.remove("cur"); litW = null; if (el) { el.querySelectorAll(".sounding").forEach(x => x.classList.remove("sounding")); el.querySelectorAll(".said").forEach(x => x.classList.remove("said")); } }
const quiet = () => { cancelAnimationFrame(raf); hush(); };
audio.addEventListener("pause", quiet); audio.addEventListener("ended", () => { const s = slides[cur]; quiet(); if (s) s.heard = true; });
bus.on("audio:play", () => audio.pause());

/* ---------- moving ---------- */
/* real reading only: long enough to read it, and no longer than hearing it twice */
function leaveSlide() {
  const s = slides[cur]; if (!s || s.rest || !s.since) return;
  const ms = Date.now() - s.since, words = s.it.lines.slice(s.from, s.to + 1).reduce((a, l) => a + l.words.length, 0), least = Math.max(2500, words * 260), most = (s.it.lines[s.to].end - s.it.lines[s.from].start) * 2000 + 4000;
  s.since = 0; s.dwell += ms; if (ms >= least) feedCredit(Math.min(ms, most), s.counted ? 0 : s.to - s.from + 1), s.counted = true;
  if (!best || s.dwell > best.dwell) best = s;
}
function enter(i) {
  if (i === cur || !slides[i]) return; leaveSlide(); audio.pause(); cur = i;
  const s = slides[i]; s.since = Date.now(); const n = i % (SET + 1);
  if (n === 0) best = null;
  [...line.children].forEach((x, j) => x.classList.toggle("on", j <= n || !!s.rest));
  if (!s.rest) say(s);
  grow();
}
async function grow() {
  if (building || !live) return; building = true;
  try {
    while (live && slides.length < cur + 4) {
      const n = slides.length, k = n % (SET + 1); let s;
      if (k === SET) { if (cur < n - 1 || !best && !slides[cur]) break; best = best || slides[n - 1]; s = rest(n); } else s = await build(n - Math.floor(n / (SET + 1)));
      slides.push(s); el.append(s.el); io.observe(s.el); s.el.dataset.n = n; if (n === 0) enter(0);
    }
    const nx = slides[cur + 1]; if (sound && nx && !nx.rest) cut(nx);
  } catch { if (!slides.length) { el.textContent = ""; el.append(h("div", { class: "wrap" }, h("h1", { class: "screen" }, "Panktis"), h("p", { class: "note" }, "These need a connection the first time."), h("button", { class: "btn", style: "margin-top:16px", tap: () => { el.textContent = ""; feedTab(el); } }, "Try again"))); } }
  building = false;
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && live) enter(+e.target.dataset.n); }), { threshold: .6 });
export function feedTab(box) {
  el = box; live = true;
  if (!line) line = h("div", { class: "feed-line", "aria-hidden": "true" }, ...Array.from({ length: SET }, () => h("i")));
  if (!slides.length) { el.textContent = ""; $("home").append(line); } line.hidden = false;
  if (slides[cur]) { slides[cur].since = Date.now(); slides[cur].el.scrollIntoView(); say(slides[cur]); } grow();
}
export function feedLeave() { if (!live) return; leaveSlide(); live = false; audio.pause(); if (line) line.hidden = true; }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && live) { leaveSlide(); audio.pause(); } else if (live && slides[cur]) slides[cur].since = Date.now(); });
export { wordsHTML, gur, paNum };
