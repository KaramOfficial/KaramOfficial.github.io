/* Search by voice, as he speaks (DESIGN 5n, SPEC 9.9): Follow me's ear over the phone's guesses, the reader's own search and list under it */
import { bus } from "gr/util.js";
import { player } from "gr/audio.js";
import { Ear } from "gr/follower.js";
import { searchHeard, showFound, warmSearch, MIC_FATAL } from "gr/search.js";
import { join, put } from "rg/works.js";

import("rg/ear.js").catch(() => {});      // what listens: the phone's own, or TinyASR
const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition, SAY = "Listening… recite the line.";
const LEAST = 2, MOST = 9, SURE = 0.6, PLAIN = 0.7, REST = 2000, SLOW = 900, EDGE = 0.05, NONE = 60000, FAILS = 5;      // words searched with; a real match (the reader's 0.6); ms of quiet that end a line; how much better a result has to be to pass another; ms between two changes below the first
let ui = null, on = false, run = 0, rec = null, ear = new Ear(), said = [], open = [], from = 0, at = 0, fails = 0, t0 = 0, asked = "", busy = false, best = 0, openT = 0, restT = 0, noneT = 0, drawT = 0, drawnAt = 0, firstAt = 0, held = 0, list = null, next = null;
let runs = 0;      // run: the listening whose words may still draw; 0 once he types or leaves
const words = () => said.concat(open), line = () => words().slice(from).slice(-MOST), tell = m => { if (ui) ui.st.textContent = m; }, drawn = () => !!(list && list.q);
const heard = q => { if (q) ui.inp.dataset.heard = q; else delete ui.inp.dataset.heard; ui.inp.dispatchEvent(new Event("heard")); };

/* ---------- what is heard ---------- */
function hear(ev) {
  const was = words().length, { done, open: o } = ear.take([...ev.results].map(r => ({ text: r[0].transcript, final: r.isFinal, conf: r[0].confidence })), ev.resultIndex, Date.now() / 1000);
  said.push(...done); open = o; const n = words().length, t = Date.now(); if (!n) return; fails = 0;
  if (n > was) { if (at && t - at > REST) from = was; at = t; rest(); none(); } from = Math.min(from, Math.max(0, n - 1));      // a line begun again, or another
  ask();
}
/* one search at a time; the words that came meanwhile go next, all of them at once */
async function ask() {
  const L = line(), q = L.join(" "); if (busy || !run || L.length < LEAST || q === asked) return; asked = q; busy = true; const my = run;
  let g = [], len = 0; await searchHeard(q, (a, b) => { g = a; len = b; }).catch(() => 0); if (my === run && ui) g = await join(q, g, len);
  if (my === run && ui && g.length) { next = { g: calm(g), len, q }; draw(); }
  busy = false; if (my === run) best = Math.max(0, ...g.map(x => x.best.score));
  /* plain already: five words and more, one pankti first for a second and well before the next. No need to wait until he stops */
  if (on && my === run && best >= PLAIN && L.length >= 5 && !next && Date.now() - firstAt > 1000 && clear()) return stop("found"); if (line().join(" ") !== asked) ask(); else if (on && Date.now() - at >= REST) rest(0);
}
/* the other texts are in now: the same words again */
bus.on("works", () => { if (run && ui) { asked = ""; ask(); } });
/* quiet, and the line is found: the mic's work is done. Not found: it stays on, and what comes next is a line begun again */
function rest(ms = REST) { clearTimeout(restT); restT = setTimeout(() => { if (on && !busy && best >= SURE && line().length > LEAST) stop("found"); }, ms); }
function none() { clearTimeout(noneT); noneT = setTimeout(() => stop("nothing", drawn() ? null : "Nothing heard. Tap the mic and recite again, a little closer."), NONE); }

/* ---------- the list, calm ---------- */
const id = g => g.best.id, has = (L, g) => L.find(x => id(x) === id(g));
/* those shown stay in their order, new ones come under them, and one passes another only when it is clearly the better */
function calm(g) {
  const L = []; for (const x of [...(list ? list.g.map(o => has(g, o)).filter(Boolean) : []), ...g.filter(x => !list || !has(list.g, x))]) { let i = L.length; while (i && L[i - 1].best.score + (list ? EDGE : 0) < x.best.score) i--; L.splice(i, 0, x); }
  return L;
}
const clear = () => { const [a, b] = list.g; return !b || a.best.score - b.best.score > EDGE; };
const show = x => { showFound(x.g.filter(y => !y.own), x.len); put(x.g, x.len); };
const look = x => JSON.stringify([x.g.map(g => [id(g), g.angs, g.banis]), x.len < 8 || x.g[0].best.score < 0.5]);
/* a better first one comes at once, the rest now and then. Never under his finger: it waits until the hand has left the list */
const hand = e => { held = Date.now() + (e.type === "pointerdown" ? 5000 : 700); };
function draw() {
  clearTimeout(drawT); if (!next || !ui) return; const turn = !list || id(list.g[0]) !== id(next.g[0]), wait = ui.res.contains(document.activeElement) ? 700 : Math.max(held, turn ? 0 : drawnAt + SLOW) - Date.now(); if (wait > 0) { drawT = setTimeout(draw, wait + 20); return; }
  const x = next, same = list && look(list) === look(x), y = ui.scr.scrollTop; next = null; list = x; if (turn) firstAt = Date.now(); if (!same) { drawnAt = Date.now(); show(x); if (ui.scr.scrollTop !== y) ui.scr.scrollTop = y; } heard(x.q);
}
/* Back from a result: the list as it was left */
export function again() { if (ui && drawn()) { show(list); heard(list.q); } }

/* ---------- the mic ---------- */
function start() {
  bus.emit("fm:stop"); if (!player.paused) player.pause();      // one microphone, and never over the recitation
  if (ui.inp.value) { ui.inp.value = ""; ui.inp.dispatchEvent(new Event("input", { bubbles: true })); } else if (drawn()) searchHeard("");
  on = true; run = ++runs; said = []; open = []; from = at = fails = best = held = 0; asked = ""; list = next = null; t0 = Date.now(); ui.mic.classList.add("listening"); ui.mic.setAttribute("aria-pressed", "true"); heard("");
  const say = () => { if (on && !drawn()) tell(SAY); }; warmSearch().then(ok => { if (ok) say(); else if (on) stop("no index", ui.st.textContent); }); say(); setTimeout(say, 320); none(); listen();
}
function listen() {
  clearTimeout(openT); if (!on) return; ear.reset(); const r = rec = new (SR())(); r.lang = "pa-IN"; r.continuous = r.interimResults = true; r.maxAlternatives = 1;
  r.onresult = ev => { if (rec === r) hear(ev); };
  r.onerror = ev => { if (rec !== r) return; if (MIC_FATAL[ev.error]) stop(ev.error, ev.say || MIC_FATAL[ev.error]); else if (ev.error !== "no-speech" && ev.error !== "aborted") fails++; };
  /* the phone ends a listening after some quiet: it is opened again, what was heard stays */
  const more = () => { said.push(...open); open = []; if (fails >= FAILS) stop("failed", navigator.onLine === false ? "Voice needs a network connection. Check it, or type the line." : "Voice didn't work that time. Tap to retry, or type the line."); else openT = setTimeout(listen, 400 * fails); };
  r.onend = () => { if (rec === r && on) more(); };
  try { r.start(); } catch { fails++; more(); }
}
function stop(why, say) {
  if (!on) return; on = false; [openT, restT, noneT].forEach(clearTimeout); const r = rec; rec = null; if (r) { r.onend = r.onerror = r.onresult = null; try { r.abort(); } catch {} }
  ui.mic.classList.remove("listening"); ui.mic.setAttribute("aria-pressed", "false"); if (say != null) tell(say); else if (!drawn() && !next && ui.st.textContent === SAY) tell(""); ui.inp.dispatchEvent(new Event("heard"));
  bus.emit("voice", { why, s: Math.round((Date.now() - t0) / 1000), heard: line().join(" "), best: +best.toFixed(2), found: list ? list.g.length : 0, hindi: r && r.raw || undefined, with: window.RG.ear || undefined });
}
/* what else needs the microphone, the ear or the page */
const left = why => () => stop(why); bus.on("audio:play", left("audio")); bus.on("fm", x => { if (x.on) stop("follow"); }); document.addEventListener("visibilitychange", () => { if (document.hidden) stop("away"); });
bus.on("search:left", () => { stop("left"); run = 0; clearTimeout(drawT); next = null; ui = null; });

export function attach(box, scr) {
  if (!SR()) return; const $ = s => box.querySelector(s); ui = { inp: $("#searchInput"), mic: $("#searchMic"), st: $("#searchStatus"), res: $("#searchResults"), scr };
  ui.mic.onclick = () => on ? stop("tapped") : start(); ui.mic.setAttribute("aria-pressed", "false");
  ui.inp.addEventListener("input", e => { stop("typed"); run = 0; clearTimeout(drawT); list = next = null; delete ui.inp.dataset.heard; }, true);
  for (const e of ["pointerdown", "pointerup", "pointercancel", "pointermove", "wheel", "touchmove"]) ui.res.addEventListener(e, hand, { passive: true }); scr.addEventListener("scroll", hand, { passive: true });
}
