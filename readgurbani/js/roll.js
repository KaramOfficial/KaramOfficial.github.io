/* The page goes on at his own speed (SPEC 3.13, DESIGN 5w; Karam, 30 December). Read by hand at a settled speed for over a minute, a round button offers it once; pressed, the page scrolls at that speed, in words.
   A drag moves the page and it goes on from there; a tap brings the controls and holds it, "Scrolling ×" ends it. Fetched after the first screen. Everything it knows of a pankti is asked of the reader's own page. */
import { bus, ls, rlog, cleanText } from "gr/util.js";
import { stream, lineEl, lineAtY, lineTop, vh, nextIn } from "gr/stream.js";
import { peekItem, getItem, nextKey } from "gr/data.js";
import { player } from "gr/audio.js";
import * as E from "gr/engine.js";
import { fmOn } from "gr/followme.js";
import { setBars, rolled, toast, own, setOwn, placeName, showFloat } from "rg/ui.js";
import { still } from "rg/today.js";
import * as One from "rg/shabad.js";
import * as Rounds from "rg/rounds.js";

const body = document.body, DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path style="fill:none;stroke:currentColor" d="M6 6.500l6 5 6-5M6 12.500l6 5 6-5"/></svg>';
const css = document.createElement("style"); css.textContent = `
#roll{position:fixed;z-index:38;right:16px;bottom:calc(132px + var(--safe-b));width:52px;height:52px;border-radius:50%;background:var(--bar,var(--tile));color:#fff;box-shadow:var(--float);display:flex;align-items:center;justify-content:center;opacity:0;visibility:hidden;transition:opacity .4s,visibility 0s .4s}
:is(.sepia,.night) #roll{color:var(--act)}
#roll svg{width:26px;height:26px;animation:roll 2.4s ease-in-out infinite}
#roll.on{opacity:1;visibility:visible;transition:opacity .4s}
body:not([data-screen=read]) #roll{display:none}
@keyframes roll{0%,60%,100%{transform:none}30%{transform:translateY(3px)}}
#rollX,#rollBtn{display:none}
.rolling .dk-row #rollX{display:flex;align-items:center;gap:4px;flex:1;min-width:0;height:48px;border-radius:99px;padding:0 9px 0 16px;font-size:15px;font-weight:600;background:var(--act);color:var(--on-act)}
:root:not(.night,.sepia) #rollX{--act:var(--gold)}.night .rolling #rollX{background:var(--wash);color:var(--mark)}
#rollX span{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}#rollX svg{width:14px;height:14px;flex:none}
.rolling :is(#followBtn,#prevSecBtn),.rolling:not(.dock-full) #nextSecBtn{display:none}
body.rolling:not(.dock-full) .dk-row{display:flex}body.rolling:not(.dock-full) .dk-row :is(.ic,#speedMini){width:46px;flex:none}body.rolling:not(.dock-full) #playBtn{margin:0 4px}
.dock-full:not(.rolling,.playing,.fm-dock) #rollBtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:46px;border-top:1px solid var(--rule);margin-top:6px;font-size:15px;font-weight:600;color:var(--act)}#rollBtn svg{width:20px;height:20px}
#roll:active,#rollX:active{transform:scale(.96)}#rollBtn:active{opacity:.6}
@media (max-width:350px){body.rolling:not(.dock-full) .dk-row :is(.ic,#speedMini){width:44px}.rolling .dk-row #rollX{font-size:14px;padding:0 7px}}
@media (prefers-reduced-motion:reduce){#roll svg{animation:none}}`;
document.head.appendChild(css);
const make = (id, label, html) => { const b = document.createElement("button"); b.id = id; b.type = "button"; b.setAttribute("aria-label", label); b.innerHTML = html; return b; };
const offer = make("roll", "Go on scrolling at my speed", DOWN), cross = make("rollX", "Stop scrolling", '<span>Scrolling</span><svg aria-hidden="true"><use href="#i-close"/></svg>'), more = make("rollBtn", "Scroll at my speed", DOWN + "Scroll at my speed");
offer.tabIndex = -1; body.appendChild(offer); document.querySelector("#island .dk-row").prepend(cross); document.getElementById("island").appendChild(more);

/* ---------- his speed ---------- */
/* SPAN: read so long, in s, at one speed: each third of it within NEAR of the whole; GAP: a longer rest is a pause; WORDS: window of recent words to learn speed from; SHOW: the offer stays, ms; REST: the page still for so long after the hand, ms; IDLE: with no touch, ms */
export const T = { SPAN: 75, NEAR: 0.25, GAP: 22, WORDS: 100, SHOW: 8000, REST: 600, IDLE: 15 * 60e3, SITTING: 30 * 60e3 };
const KEY = "rg-roll", FIRST = 2.4, SLOW = 0.6, FAST = 8, kept = () => ({ v: 0, no: 0, ...(ls.get(KEY, null) || {}) });
const count = l => { let n = 0; for (const w of l.text.split(/\s+/)) if (/[\u0a05-\u0a39\u0a59-\u0a5e\u0a72-\u0a74]/.test(w)) n++; return n || 1; };
const between = (key, a, b) => { const it = peekItem(key); let n = 0; if (it) for (let i = Math.max(0, a); i < Math.min(b, it.lines.length); i++) n += count(it.lines[i]); return n; };
/* words from one place on to another, over an end too; back: less than none; elsewhere: NaN */
function words(a, b) { if (a.key === b.key) return b.idx >= a.idx ? between(a.key, a.idx, b.idx) : -between(a.key, b.idx, a.idx); if (nextIn(a.key) === b.key) return between(a.key, a.idx, Infinity) + between(b.key, 0, b.idx); return nextIn(b.key) === a.key ? -words(b, a) : NaN; }
let rests = [], offered = -Infinity, shownT = 0;
/* rests: [{ t, w }], where the page came to rest and the words gone by till then. Words a second, or 0 while it isn't settled */
export function settled(R, span = T.SPAN) {
  const now = R.length && R[R.length - 1].t, Q = R.filter(r => now - r.t <= span + 12), n = Q.length; if (n < 5 || now - Q[0].t < span - 5) return 0;
  for (let i = 1; i < n; i++) if (Q[i].t - Q[i - 1].t > T.GAP || Q[i].w < Q[i - 1].w) return 0;
  const a = Q[0].t, len = now - a, v = (Q[n - 1].w - Q[0].w) / len, at = t => { const i = Math.max(1, Q.findIndex(q => q.t >= t - 1e-6)), p = Q[i - 1], q = Q[i]; return p.w + (q.w - p.w) * (t - p.t) / (q.t - p.t); };
  for (let i = 0; i < 3; i++) if (Math.abs((at(a + len * (i + 1) / 3) - at(a + len * i / 3)) / (len / 3) / v - 1) > T.NEAR) return 0;
  return v >= SLOW && v <= FAST ? v : 0;
}
/* reading speed over the last maxWords (default 100) of the current continuous hand-reading stretch */
export function recent(R, maxWords = T.WORDS) {
  if (!R || R.length < 2) return 0;
  const last = R[R.length - 1];
  let j = R.length - 1;
  while (j > 0) {
    if (R[j].t - R[j - 1].t > T.GAP || R[j].w < R[j - 1].w) break;
    j--;
    if (last.w - R[j].w >= maxWords) break;
  }
  let startW = R[j].w, startT = R[j].t;
  if (last.w - startW > maxWords && j + 1 < R.length) {
    const targetW = last.w - maxWords, spanW = R[j + 1].w - R[j].w;
    const frac = spanW > 0 ? (targetW - R[j].w) / spanW : 0;
    startT = R[j].t + (R[j + 1].t - R[j].t) * frac;
    startW = targetW;
  }
  const dw = last.w - startW, dt = last.t - startT;
  if (dw < 20 || dt < 3) return 0;
  const v = dw / dt;
  return v >= SLOW && v <= FAST ? v : 0;
}
const forget = () => { rests = []; hide(); };
bus.on("head", (c, h, o) => {
  if (on || !h) return; if (!(o && o.follow) || !E.handReading() || body.dataset.screen !== "read") { rests = []; return; }
  const at = E.headRef(), t = performance.now() / 1000, l = rests[rests.length - 1], w = l ? words(l.at, at) : 0; if (!at) return;
  if (!l || !(w > -40 && w < 160)) { rests = [{ t, w: 0, at }]; return; } rests.push({ t, w: l.w + w, at }); if (rests.length > 60) rests.shift();
  const v = settled(rests); if (v) propose(v);
});
["fm", "audio:play", "ctx:entered", "landed", "hand:jump"].forEach(e => bus.on(e, () => { if (e === "fm" && !fmOn() || e === "landed" && waking) return; if (on && e !== "hand:jump") stop(e); if (!on) forget(); }));

/* ---------- the offer: once a sitting, and no more once it was left alone three times ---------- */
function hide() { clearTimeout(shownT); offer.classList.remove("on"); offer.tabIndex = -1; }
function propose(v) {
  const k = kept(); if (k.no >= 3 || performance.now() - offered < T.SITTING || One.viewing() || !body.classList.contains("bars-hidden") || body.classList.contains("sheet-open") || body.classList.contains("finding") || /^fav:/.test(stream.sections[0] && stream.sections[0].key)) return;
  const speed = recent(rests) || v;
  offered = performance.now(); ls.set(KEY, { ...k, v: speed, no: k.no + 1 }); offer.classList.add("on"); offer.tabIndex = 0; rlog("info", "roll.offer", { v: +speed.toFixed(2) }); shownT = setTimeout(hide, T.SHOW);
}
offer.addEventListener("click", e => { e.stopPropagation(); start(recent(rests) || kept().v); }); more.addEventListener("click", () => start(recent(rests) || settled(rests, 45) || kept().v || FIRST)); cross.addEventListener("click", () => { stop("x"); setBars(true); });

/* ---------- the page goes on ---------- */
let on = false, v = 0, raf = 0, y = null, px = 0, last = 0, asked = 0, taken = 0, touched = 0, finger = 0, handT = -Infinity, wordT = 0, full = 0, ran = 0, hand = null, per = 0, hid = null, waking = false, noteT = 0, lastNote = "", lastNoteT = 0, lastPaurhi = "", lastMedia = "", swReg = null, hum = null, humUrl = "";
export const rolling = () => on;
const canNote = () => "Notification" in window && window.Notification.permission === "granted" && "serviceWorker" in navigator;
function silentUrl() {
  if (humUrl) return humUrl;
  const sr = 48000, n = sr, bytes = n * 2, b = new Uint8Array(44 + bytes), d = new DataView(b.buffer), s = (o, x) => { for (let i = 0; i < x.length; i++) b[o + i] = x.charCodeAt(i); };
  s(0, "RIFF"); d.setUint32(4, 36 + bytes, true); s(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, "data"); d.setUint32(40, bytes, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.round(24 * Math.sin(2 * Math.PI * 20000 * i / sr)), true);
  return humUrl = URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
}
function keepAlive(play) {
  try {
    if (play) { if (!hum) { hum = new Audio(silentUrl()); hum.loop = true; hum.preload = "auto"; hum.setAttribute("playsinline", ""); } const p = hum.play(); if (p && p.catch) p.catch(() => {}); }
    else if (hum) hum.pause();
  } catch {}
}
function paintRollMedia(pos, disp) {
  const ms = navigator.mediaSession; if (!ms || !window.MediaMetadata || !disp || !disp.title) return;
  try {
    ms.metadata = new window.MediaMetadata({ title: disp.title, artist: disp.artist, album: placeName(pos.key), artwork: [{ src: new URL("icons/icon-192.png", location.href).href, sizes: "192x192", type: "image/png" }] });
    ms.playbackState = "playing";
    if (ms.setPositionState && disp.dur > 0) ms.setPositionState({ duration: disp.dur, playbackRate: 1, position: Math.max(0, Math.min(disp.dur, disp.posSec)) });
  } catch {}
}
function start(speed) {
  if (on || !E.handReading()) return; clearNote(); hide(); rests = []; v = Math.max(SLOW, Math.min(FAST, speed || FIRST)); on = true; y = null; px = per = ran = full = 0; hand = null; finger = 0; wordT = 0; handT = -Infinity; hid = null; waking = false; touched = last = performance.now(); body.classList.add("rolling"); setBars(false); keepAlive(true);
  const p0 = place(); if (p0) lockDisplay(p0).then(d => on && d && paintRollMedia(p0, d)).catch(() => {});
  ls.set(KEY, { ...kept(), v, no: 0 }); rlog("info", "roll", { v: +v.toFixed(2) }); if (!own.toldRoll) { setOwn("toldRoll", 1); toast("Tap the page to pause.", 3500); }
  if ("Notification" in window && window.Notification.permission === "default" && !own.rollNote) { setOwn("rollNote", 1); showFloat([["pl-sec", "Peek panktis on lock screen?"], ["pl-top", "While auto-scrolling with the screen locked, a quiet notification updates with the next 4 panktis."]], [["Allow", () => window.Notification.requestPermission().catch(() => {})], ["Not now", () => {}]], 20000, "rollnote"); }
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
function stop(why) { if (!on) return; on = false; hid = null; waking = false; keepAlive(false); clearNote(); cancelAnimationFrame(raf); body.classList.remove("rolling"); try { if (navigator.mediaSession) { navigator.mediaSession.playbackState = "paused"; if (navigator.mediaSession.setPositionState) navigator.mediaSession.setPositionState(null); } } catch {} ls.set(KEY, { ...kept(), v }); rlog("info", "roll.end", { why, v: +v.toFixed(2) }); bus.emit("roll:end"); if (/^(x|end|esc)$/.test(why)) { rolled(); still(); } }
const place = () => lineAtY(E.readingY());
/* how high a word is about here: the rows of the panktis at the reading line and after it, by their words */
function height() {
  const at = place(), it = at && peekItem(at.key); if (!it) return per; const a = Math.max(0, at.idx - 1), A = lineEl(at.key, a); let b = Math.min(it.lines.length - 1, at.idx + 5); const B = lineEl(at.key, b); if (!A || !B || b <= a) return per;
  const h = (lineTop(B) - lineTop(A)) / between(at.key, a, b); return h > 0 ? h : per;
}
const paused = now => finger || now - handT < T.REST || now < wordT || !body.classList.contains("bars-hidden") || body.classList.contains("sheet-open") || body.classList.contains("finding") || body.classList.contains("row-open") || Date.now() < E.app.landingUntil;
const held = now => paused(now) || document.visibilityState === "hidden" || waking;
/* walk forward wantW words across lines, Angs, Banis and rounds; emit=false is read-only for lock-screen notification */
async function walkWords(startAt, wantW, emit = false) {
  let leftW = wantW, key = startAt.key, idx = startAt.idx, hitEnd = false, it = peekItem(key) || await getItem(key).catch(() => null);
  if (stream.only && stream.only.length) {
    const parts = stream.only; let pi = parts.findIndex(p => p.key === key && idx >= p.from && idx <= p.to); if (pi < 0) pi = 0;
    while (leftW > 0 && it) {
      const p = parts[pi], end = Math.min(p.to, it.lines.length - 1);
      while (idx < end && leftW > 0) { const w = count(it.lines[idx]); if (w > leftW) break; leftW -= w; idx++; }
      if (idx < end) break;
      if (pi + 1 < parts.length) { pi++; key = parts[pi].key; idx = parts[pi].from; it = peekItem(key) || await getItem(key).catch(() => null); }
      else { hitEnd = true; break; }
    }
  } else {
    while (leftW > 0 && it) {
      const fromIdx = idx, end = it.lines.length - 1;
      while (idx < end && leftW > 0) { const w = count(it.lines[idx]); if (w > leftW) break; leftW -= w; idx++; }
      if (idx < end) break;
      const nk = nextKey(key); if (!nk) { hitEnd = true; break; }
      if (emit && key.startsWith("b:")) bus.emit("went", key.slice(2), fromIdx, end, it.lines.length, Rounds.pos());
      if (nk === key && Rounds.on(key)) { if (emit) { const nx = Rounds.near(1); if (nx) { Rounds.to(nx.pos); Rounds.free(); } } idx = 0; continue; }
      it = peekItem(nk) || await getItem(nk).catch(() => null); if (!it) { hitEnd = true; break; }
      key = nk; idx = 0;
    }
  }
  const remW = it && it.lines[idx] ? Math.max(0.5, count(it.lines[idx]) - leftW) : 2;
  return { key, idx, it, hitEnd, remW };
}
async function nextLines(key, idx, passedIt, n = 5) {
  const out = []; let k = key, i = idx, it = passedIt || peekItem(k) || await getItem(k).catch(() => null);
  const parts = stream.only && stream.only.length ? stream.only : null;
  let pi = parts ? Math.max(0, parts.findIndex(p => p.key === k && i >= p.from && i <= p.to)) : -1;
  while (out.length < n && it) {
    const end = parts ? Math.min(parts[pi].to, it.lines.length - 1) : it.lines.length - 1;
    while (out.length < n && i <= end) { const t = cleanText(it.lines[i].text).trim(); if (t) out.push(t); i++; }
    if (out.length >= n) break;
    if (parts) { if (++pi < parts.length) { k = parts[pi].key; i = parts[pi].from; it = peekItem(k) || await getItem(k).catch(() => null); } else break; }
    else { const nk = nextKey(k); if (!nk) break; k = nk; i = 0; it = peekItem(k) || await getItem(k).catch(() => null); }
  }
  return out;
}
async function getReg() { if (!swReg && "serviceWorker" in navigator) swReg = await navigator.serviceWorker.ready.catch(() => null); return swReg; }
const pCache = new WeakMap(), PA_DIG = d => String(d).replace(/[\u0a66-\u0a6f]/g, c => c.charCodeAt(0) - 0x0a66);
const numPre = p => p.no ? (/^\d+$/.test(p.no) ? p.no + ". " : p.no + " · ") : "";
const tagLine = p => numPre(p) + p.line;
const fmtSec = s => { const n = Math.max(0, Math.round(s || 0)); return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"); };
const vlcBar = (pct, posSec, dur) => { const N = 12, k = Math.max(0, Math.min(N, Math.round(Math.max(0, Math.min(1, pct)) * N))); return fmtSec(posSec) + "  " + "━".repeat(k) + "●" + "─".repeat(N - k) + "  " + fmtSec(dur); };
const hasImgApi = () => typeof window.Notification === "function" && window.Notification.prototype && "image" in window.Notification.prototype;
let cardCv = null;
function pill(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.arcTo(x + w, y, x + w, y + h, rad); ctx.arcTo(x + w, y + h, x, y + h, rad); ctx.arcTo(x, y + h, x, y, rad); ctx.arcTo(x, y, x + w, y, rad); ctx.closePath();
}
function cardPalette() {
  const cl = document.documentElement.classList, cs = getComputedStyle(document.documentElement);
  const v = (k, fb) => (cs.getPropertyValue(k) || "").trim() || fb;
  const gurFont = v("--gur-font", '"Noto Sans Gurmukhi","Anek Gurmukhi",sans-serif');
  const uiFont = v("--ui", 'system-ui,-apple-system,Roboto,"Segoe UI",sans-serif');
  if (cl.contains("night")) {
    const ink = v("--ink", "#5c564a"), mark = v("--mark", "#928876"), acc = v("--headu", "#b3883b");
    return { gurFont, uiFont, bg: "#000000", cur: mark, muted: ink, next: ink, meta: ink, rule: "rgba(190,175,150,0.14)", accent: acc, track: "rgba(190,175,150,0.18)", pillBg: "rgba(190,175,150,0.12)" };
  }
  if (cl.contains("sepia")) return cl.contains("sepia-2")
    ? { gurFont, uiFont, bg: "#17120B", cur: "#F2E7D3", muted: "rgba(205,189,160,0.56)", next: "rgba(205,189,160,0.66)", meta: "#A9987B", rule: "rgba(238,227,205,0.14)", accent: "#E6A94E", track: "rgba(238,227,205,0.18)", pillBg: "rgba(230,169,78,0.15)" }
    : { gurFont, uiFont, bg: "#F7F2E9", cur: "#241A0E", muted: "rgba(77,63,45,0.60)", next: "rgba(77,63,45,0.70)", meta: "#6E5B43", rule: "rgba(74,56,28,0.14)", accent: "#A86200", track: "rgba(74,56,28,0.16)", pillBg: "rgba(156,98,0,0.12)" };
  if (cl.contains("legacy")) return cl.contains("dark")
    ? { gurFont, uiFont, bg: "#202020", cur: "#FFFFFF", muted: "rgba(255,255,255,0.56)", next: "rgba(255,255,255,0.66)", meta: "#BDBDBD", rule: "rgba(255,255,255,0.16)", accent: "#F3D43A", track: "rgba(255,255,255,0.20)", pillBg: "rgba(243,212,58,0.15)" }
    : { gurFont, uiFont, bg: "#0C48A9", cur: "#FFFFFF", muted: "rgba(255,255,255,0.62)", next: "rgba(255,255,255,0.70)", meta: "#CDDCF5", rule: "rgba(255,255,255,0.18)", accent: "#F3D43A", track: "rgba(255,255,255,0.22)", pillBg: "rgba(243,212,58,0.16)" };
  if (cl.contains("dark")) return { gurFont, uiFont, bg: "#0D1B38", cur: "#EEF2FA", muted: "rgba(182,199,232,0.58)", next: "rgba(182,199,232,0.68)", meta: "#9AB0DA", rule: "rgba(200,216,255,0.15)", accent: "#FFDE49", track: "rgba(200,216,255,0.18)", pillBg: "rgba(255,222,73,0.15)" };
  return { gurFont, uiFont, bg: "#1E4A96", cur: "#FFFFFF", muted: "rgba(255,255,255,0.60)", next: "rgba(255,255,255,0.68)", meta: "rgba(211,222,241,0.86)", rule: "rgba(255,255,255,0.16)", accent: "#FFDE49", track: "rgba(255,255,255,0.22)", pillBg: "rgba(255,222,73,0.16)" };
}
function fitOne(ctx, text, maxW) {
  if (!text || ctx.measureText(text).width <= maxW) return text || "";
  const chars = [...text]; while (chars.length > 1 && ctx.measureText(chars.join("").trimEnd() + "…").width > maxW) chars.pop();
  return chars.join("").trimEnd() + "…";
}
function splitTwo(ctx, text, maxW) {
  const raw = (text || "").trim().split(/\s+/).filter(Boolean), words = [];
  for (const w of raw) { if (words.length && /^॥[\u0a66-\u0a6f]*॥?$/.test(w)) words[words.length - 1] += " " + w; else words.push(w); }
  if (words.length < 2) return [fitOne(ctx, text, maxW)];
  let best = null, bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" "), b = words.slice(i).join(" "), wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
    if (wa <= maxW && wb <= maxW) { const d = Math.abs(wa - wb); if (d < bestDiff) { bestDiff = d; best = [a, b]; } }
  }
  if (best) return best;
  let a = words[0], k = 1;
  while (k < words.length - 1 && ctx.measureText(a + " " + words[k]).width <= maxW) a += " " + words[k++];
  return [fitOne(ctx, a, maxW), fitOne(ctx, words.slice(k).join(" "), maxW)];
}
export function renderCard(disp) {
  if (!disp || typeof document === "undefined" || !document.createElement) return "";
  try {
    if (!cardCv) { cardCv = document.createElement("canvas"); cardCv.width = 720; cardCv.height = 360; }
    const ctx = cardCv.getContext && cardCv.getContext("2d"); if (!ctx || !cardCv.toDataURL) return "";
    const W = 720, H = 360, P = cardPalette(), pct = Math.max(0, Math.min(1, disp.pct != null ? disp.pct : disp.dur > 0 ? disp.posSec / disp.dur : 0));
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "middle";
    // Top strip: place on left, optional paurhi label + round pill on right
    let rightX = 676;
    if (disp.round) {
      ctx.font = `600 13px ${P.uiFont}`;
      const rw = Math.max(46, Math.ceil(ctx.measureText(disp.round).width) + 20), rx = rightX - rw;
      ctx.fillStyle = P.pillBg; pill(ctx, rx, 24, rw, 24, 12); ctx.fill();
      ctx.fillStyle = P.accent; ctx.textAlign = "center"; ctx.fillText(disp.round, rx + rw / 2, 36.5);
      rightX = rx - 12;
    }
    if (disp.paurhiNo) {
      const lbl = /^\d+$/.test(disp.paurhiNo) ? "Paurhi " + disp.paurhiNo : disp.paurhiNo;
      ctx.font = `600 14px ${P.uiFont}`; ctx.fillStyle = P.meta; ctx.textAlign = "right"; ctx.fillText(lbl, rightX, 36.5);
      rightX -= ctx.measureText(lbl).width + 16;
    }
    if (disp.place) {
      ctx.font = `600 15px ${P.gurFont}`; ctx.fillStyle = P.meta; ctx.textAlign = "left";
      ctx.fillText(fitOne(ctx, disp.place, Math.max(120, rightX - 44)), 44, 36);
    }
    // Previous paurhi + hairline
    if (disp.prevText) {
      ctx.font = `500 18px ${P.gurFont}`; ctx.fillStyle = P.muted; ctx.textAlign = "center";
      ctx.fillText(fitOne(ctx, disp.prevText, 620), 360, 84);
      ctx.fillStyle = P.rule; ctx.fillRect(220, 112, 280, 1);
    }
    // Current paurhi (hero middle)
    const pre = disp.curPre || "", line = disp.curLine || "", full = pre + line, maxHero = 628;
    const drawMixed = (text, cy, drawPre) => {
      const wp = drawPre && pre ? ctx.measureText(pre).width : 0, wl = ctx.measureText(text).width, x0 = 360 - (wp + wl) / 2;
      ctx.textAlign = "left";
      if (wp) { ctx.fillStyle = P.accent; ctx.fillText(pre, x0, cy); }
      ctx.fillStyle = P.cur; ctx.fillText(text, x0 + wp, cy);
    };
    ctx.font = `700 32px ${P.gurFont}`;
    if (ctx.measureText(full).width <= maxHero) drawMixed(line, 174, true);
    else {
      ctx.font = `700 27px ${P.gurFont}`;
      if (ctx.measureText(full).width <= maxHero) drawMixed(line, 174, true);
      else {
        ctx.font = `700 24px ${P.gurFont}`;
        const rows = splitTwo(ctx, full, maxHero);
        if (rows.length === 1) drawMixed(line, 174, true);
        else {
          const r0 = rows[0], hasPre = pre && r0.startsWith(pre);
          drawMixed(hasPre ? r0.slice(pre.length) : r0, 156, hasPre);
          ctx.fillStyle = P.cur; ctx.textAlign = "center"; ctx.fillText(rows[1], 360, 194);
        }
      }
    }
    // Hairline + next paurhi
    if (disp.nextText) {
      ctx.fillStyle = P.rule; ctx.fillRect(220, 232, 280, 1);
      ctx.font = `500 18px ${P.gurFont}`; ctx.fillStyle = P.next; ctx.textAlign = "center";
      ctx.fillText(fitOne(ctx, disp.nextText, 620), 360, 260);
    }
    // VLC-style scrubber progress bar
    const by = 316, x0 = 98, x1 = 622, bw = x1 - x0, bh = 5, kx = x0 + pct * bw;
    ctx.font = `600 14px ${P.uiFont}`; ctx.fillStyle = P.meta;
    ctx.textAlign = "left"; ctx.fillText(fmtSec(disp.posSec), 44, by + 0.5);
    ctx.textAlign = "right"; ctx.fillText(fmtSec(disp.dur), 676, by + 0.5);
    ctx.fillStyle = P.track; pill(ctx, x0, by - bh / 2, bw, bh, bh / 2); ctx.fill();
    if (kx > x0 + 0.5) { ctx.fillStyle = P.accent; pill(ctx, x0, by - bh / 2, Math.max(bh, kx - x0), bh, bh / 2); ctx.fill(); }
    ctx.fillStyle = P.bg; ctx.beginPath(); ctx.arc(kx, by, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.accent; ctx.beginPath(); ctx.arc(kx, by, 6.5, 0, Math.PI * 2); ctx.fill();
    return cardCv.toDataURL("image/png");
  } catch { return ""; }
}
function paurhisOf(it) {
  if (!it || !it.sectionStarts || !it.sectionStarts.length) return [];
  const hit = pCache.get(it); if (hit) return hit;
  const ss = it.sectionStarts, list = [];
  for (let i = 0; i < ss.length; i++) {
    const s = ss[i], end = i + 1 < ss.length ? ss[i + 1] - 1 : it.lines.length - 1;
    let start = s; while (start <= end && it.lines[start].hdr) start++;
    if (start > end) continue;
    let words = 0; for (let j = start; j <= end; j++) words += count(it.lines[j]);
    const nums = [...it.lines[end].text.matchAll(/॥([\u0a66-\u0a6f]+)(?=॥)/g)].map(m => +PA_DIG(m[1]));
    let no = "";
    if (start === 0 && /^ੴ/.test(it.lines[0].text)) no = "";
    else if (/^ਸਲੋਕ/.test(it.lines[s].text) || end === it.lines.length - 1 && nums[0] === 1 && list.length > 30) no = "Salok";
    else if (nums.length) no = String(nums[0] === 8 && nums.length > 1 ? nums[1] : nums[0]);
    else no = String(list.length + 1);
    list.push({ start, end, words, no, line: cleanText(it.lines[start].text).trim() });
  }
  pCache.set(it, list); return list;
}
export function paurhiOf(it, idx) {
  const list = paurhisOf(it);
  if (!list.length) { const start = Math.floor(idx / 8) * 8, end = it ? Math.min(it.lines.length - 1, start + 7) : idx; return { start, end, words: 40, rem: 20, pi: 0, list: [], real: false }; }
  let pi = 0; for (let i = 0; i < list.length && list[i].start <= idx; i++) pi = i;
  const p = list[pi]; let rem = 0; for (let j = Math.max(p.start, idx); j <= p.end; j++) rem += count(it.lines[j]);
  return { ...p, rem, pi, list, real: true };
}
function noteDue(pos, now, force) {
  const p = paurhiOf(pos.it, pos.idx), paurhiSig = pos.key + "/" + p.start;
  if (force || !lastNote) return { send: true, paurhiSig, defer: 0 };
  const baseGap = Math.max(2000, Math.min(3500, Math.round(9 / v * 1000)));
  if (p.real && pos.idx >= p.start && paurhiSig !== lastPaurhi) return now - lastNoteT >= 400 ? { send: true, paurhiSig, defer: 0 } : { send: false, paurhiSig, defer: 400 - (now - lastNoteT) };
  if (p.real && (pos.idx >= p.end - 1 || p.rem / v * 1000 < baseGap * 1.05)) return { send: false, paurhiSig, defer: 0 };
  const pDurMs = p.words / v * 1000;
  if (p.real && pDurMs <= baseGap * 1.8) return { send: false, paurhiSig, defer: 0 };
  const chunks = Math.max(2, Math.round(pDurMs / baseGap)), gapMs = Math.max(baseGap, Math.round(pDurMs / chunks));
  return { send: now - lastNoteT >= gapMs, paurhiSig, defer: 0 };
}
async function lockDisplay(pos) {
  const it = pos.it || peekItem(pos.key) || await getItem(pos.key).catch(() => null); if (!it) return null;
  const p = paurhiOf(it, pos.idx), r = Rounds.on(pos.key) && Rounds.label(), round = r ? (r.n ? r.no + "/" + r.n : String(r.no)) : "", pre = round ? round + " · " : "";
  const dur = Math.max(1, p.words / v), lineW = it.lines[pos.idx] ? count(it.lines[pos.idx]) : 0, intoLine = pos.remW != null ? Math.max(0, lineW - pos.remW) : 0, posSec = Math.max(0, Math.min(dur, Math.max(0, p.words - p.rem + intoLine) / v)), pct = Math.max(0, Math.min(1, posSec / dur));
  const compactBody = vlcBar(pct, posSec, dur), place = placeName(pos.key);
  if (p.real) {
    const curPre = numPre(p), curT = curPre + p.line, prevP = p.pi > 0 ? p.list[p.pi - 1] : null;
    let nextP = p.pi + 1 < p.list.length ? p.list[p.pi + 1] : null;
    if (!nextP) { const nk = nextKey(pos.key), nIt = nk && peekItem(nk), nl = nIt && paurhisOf(nIt); if (nl && nl.length) nextP = nl[0]; }
    const prevText = prevP ? tagLine(prevP) : "", nextText = nextP ? tagLine(nextP) : "";
    const rows = [];
    if (prevText) rows.push(prevText, "────────");
    rows.push("▸ " + curT);
    if (nextText) rows.push("────────", nextText);
    rows.push(compactBody);
    const bodyStart = pos.idx <= p.start ? p.start + 1 : pos.idx, bodyLines = await nextLines(pos.key, bodyStart, it, 1);
    return { title: pre + curT, body: rows.join("\n"), compactBody, textBody: rows.join("\n"), artist: bodyLines[0] || (nextText || place), dur, posSec, pct, place, round, paurhiNo: p.no || "", prevText, curPre, curLine: p.line, nextText };
  }
  const lines = await nextLines(pos.key, pos.idx, it, 5); if (!lines.length) return null;
  const prevText = pos.idx > 0 && it.lines[pos.idx - 1] ? cleanText(it.lines[pos.idx - 1].text).trim() : "", curLine = lines[0], nextText = lines[1] || "";
  const textBody = [...lines.slice(1, 4), compactBody].join("\n");
  return { title: pre + curLine, body: textBody, compactBody, textBody, artist: nextText || place, dur, posSec, pct, place, round, paurhiNo: "", prevText, curPre: "", curLine, nextText };
}
async function pushNote(pos, force = false) {
  if (!pos) return 0;
  const sig = pos.key + "/" + pos.idx, disp = await lockDisplay(pos); if (!disp) return 0;
  if (sig !== lastMedia || force) { lastMedia = sig; paintRollMedia(pos, disp); }
  else if (disp.dur > 0) paintRollMedia(pos, disp);
  const noteSig = disp.title + "\n" + disp.compactBody;
  if (!canNote() || !force && noteSig === lastNote) return 0;
  const now = Date.now(), due = noteDue(pos, now, force); if (!due.send) return due.defer || 0;
  lastNote = noteSig; lastNoteT = now; lastPaurhi = due.paurhiSig;
  try {
    const reg = await getReg(); if (!reg) return 0;
    const img = hasImgApi() ? renderCard(disp) : "", body = img ? disp.compactBody : disp.textBody;
    const icon = new URL("icons/icon-192.png", location.href).href, actions = [{ action: "refresh", title: "Refresh" }, { action: "stop", title: "Stop scrolling" }];
    if (reg.showNotification) {
      try { await reg.showNotification(disp.title, { tag: "rg-roll", body, silent: true, renotify: false, icon, ...(img ? { image: img } : {}), actions }); }
      catch { if (img) await reg.showNotification(disp.title, { tag: "rg-roll", body: disp.textBody, silent: true, renotify: false, icon, actions }); }
    } else if (reg.active) reg.active.postMessage({ rgRoll: { title: disp.title, body, ...(img ? { image: img } : {}) } });
  } catch {}
  return 0;
}
function clearNote() {
  clearTimeout(noteT); noteT = 0; lastNote = ""; lastNoteT = 0; lastPaurhi = ""; lastMedia = "";
  if ("serviceWorker" in navigator) getReg().then(reg => { if (!reg) return; if (reg.getNotifications) reg.getNotifications({ tag: "rg-roll" }).then(L => L.forEach(n => n.close())).catch(() => {}); else if (reg.active) reg.active.postMessage({ rgRoll: "off" }); }).catch(() => {});
}
async function tickNote(force = false) {
  noteT = 0; if (!on || !hid || document.visibilityState !== "hidden") { clearNote(); return; }
  const dt = (Date.now() - hid.t) / 1000; if (dt * 1000 >= T.IDLE) { keepAlive(false); clearNote(); return; }
  const pos = await walkWords(hid.at, dt * v, false); if (!on || !hid || document.visibilityState !== "hidden") return;
  const defer = pos ? await pushNote(pos, force) : 0;
  const minW = pos && pos.it && paurhiOf(pos.it, pos.idx).end === pos.idx ? 250 : v >= 3 ? 250 : 800;
  const wait = defer > 0 ? Math.max(100, defer) : pos ? Math.max(minW, Math.min(3000, Math.round(pos.remW / v * 1000))) : 1000;
  if (on && hid && document.visibilityState === "hidden") noteT = setTimeout(tickNote, wait);
}
/* caught up after the screen was locked: walk forward elapsed * v words across lines, Angs, Banis and rounds */
async function wake(h, dt) {
  waking = true;
  try {
    const startAt = h.at || place(); if (!startAt) return;
    const idle = dt * 1000 >= T.IDLE, useDt = Math.min(dt, T.IDLE / 1000), wantW = useDt * v;
    const startKey = startAt.key, startIdx = startAt.idx;
    const { key, idx, it, hitEnd } = await walkWords(startAt, wantW, true);
    if (!on || body.dataset.screen !== "read") return;
    const el = lineEl(key, idx);
    if (el) {
      const max = Math.max(0, document.documentElement.scrollHeight - vh()), ty = Math.max(0, Math.min(max, window.scrollY + lineTop(el) - E.readingY()));
      stream.programmatic = performance.now(); window.scrollTo(0, ty);
      y = ty; px = v * (height() || per); touched = last = performance.now();
      if (key.startsWith("b:") && (key !== startKey || idx > startIdx) && it) bus.emit("went", key.slice(2), key === startKey ? startIdx : 0, idx, it.lines.length, Rounds.pos());
      rolled(); still();
    } else {
      await E.land(key, idx, { mark: false, smooth: false });
      if (!on || body.dataset.screen !== "read") return;
      E.app.landingUntil = 0; Rounds.free();
      y = window.scrollY; px = v * (height() || per); touched = last = performance.now();
      if (key.startsWith("b:") && it) bus.emit("went", key.slice(2), 0, idx, it.lines.length, Rounds.pos());
      rolled(); still();
    }
    rlog("info", "roll.wake", { s: +dt.toFixed(1), w: Math.round(wantW), to: key + "/" + idx, ...(hitEnd ? { end: 1 } : {}) });
    if (hitEnd) { stop("end"); setBars(true); } else if (idle) { keepAlive(false); setBars(true); }
  } finally { waking = false; }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    hid = on && body.dataset.screen === "read" && !paused(performance.now()) ? { t: Date.now(), at: place() } : null;
    if (hid) { clearTimeout(noteT); tickNote(); }
  } else if (on && hid && body.dataset.screen === "read") { const h = hid; hid = null; clearNote(); const dt = (Date.now() - h.t) / 1000; if (dt >= 0.5) wake(h, dt); }
  else clearNote();
});
bus.on("roll:pause", () => { if (!on) return; if (hid) { const h = hid; hid = null; clearNote(); wake(h, (Date.now() - h.t) / 1000).then(() => { stop("media"); setBars(true); }); } else { stop("media"); setBars(true); } });
bus.on("roll:play", () => { if (on) keepAlive(true); });
if ("serviceWorker" in navigator && navigator.serviceWorker.addEventListener) navigator.serviceWorker.addEventListener("message", e => { if (!e.data) return; if (e.data.rgRollStop && on) { stop("note"); setBars(true); } else if (e.data.rgRollRefresh && on && hid) { lastNote = ""; lastNoteT = 0; clearTimeout(noteT); tickNote(true); } });
function frame(now) {
  if (!on) return; raf = requestAnimationFrame(frame); if (body.dataset.screen !== "read") { stop("left"); return; } const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (held(now)) { y = null; px = 0; return; } if (now - touched > T.IDLE) { setBars(true); touched = now; return; }
  if (y == null) { y = window.scrollY; learn(now); per = height(); asked = taken = now; } if (Math.abs(window.scrollY - y) > 2) y = window.scrollY;      // Angs put in above it: the page was held still
  if (now - asked > 250) { asked = now; const h = height(); if (h) per = h; } const want = v * per; px += (want - px) * Math.min(1, dt * 2.5); y += px * dt; ran += dt;
  const max = document.documentElement.scrollHeight - vh(); if (y >= max - 0.5) { y = max; full = full || now; if (now - full > 1500) { stop("end"); setBars(true); return; } } else full = 0;
  stream.programmatic = now; window.scrollTo(0, y); if (now - taken > 1000) { taken = now; rolled(); still(); const at = place(); if (at) lockDisplay(at).then(d => on && d && paintRollMedia(at, d)).catch(() => {}); }
}
/* his hand says faster or slower: a little on or back while it runs, against the words gone by since; a fifth at most */
function learn(now) {
  const h = hand, at = place(); hand = null; if (h && h.moved && at && ran > 3) { const w = words(h.at, at), held = Math.min(1.5, (now - h.t) / 1000), go = Math.min(T.WORDS, Math.max(15, ran * v)); if (Math.abs(window.scrollY - h.y) < vh() * 0.6 && Math.abs(w) > 0) { v = Math.max(SLOW, Math.min(FAST, v * Math.max(0.8, Math.min(1.2, 1 + (w - v * held) / go)))); rlog("info", "roll.hand", { w, v: +v.toFixed(2) }); } ran = 0; } else if (h && h.moved) ran = 0;
}
const page = e => on && !(e.target.closest && e.target.closest("#island,#top,#way,#sheet,#scrim,#roll,.note")), down = e => { if (!page(e)) return; touched = performance.now(); if (!hand) hand = { t: touched, y: window.scrollY, at: place(), moved: false }; };
addEventListener("touchstart", e => { if (page(e)) { down(e); finger = e.touches.length || 1; } }, { passive: true });
["touchend", "touchcancel"].forEach(t => addEventListener(t, e => { if (finger) { finger = e.touches ? e.touches.length : 0; if (hand && hand.moved) handT = performance.now(); } }, { passive: true }));
addEventListener("wheel", e => { if (page(e)) { down(e); if (hand) hand.moved = true; handT = performance.now(); } }, { passive: true });
addEventListener("scroll", () => { if (on && hand && y == null && Math.abs(window.scrollY - hand.y) > 6) { hand.moved = true; handT = performance.now(); } }, { passive: true });
/* a word pressed is said, and he looks at it */
addEventListener("click", e => { if (on) { touched = performance.now(); if (e.target.closest && e.target.closest("#stream .w")) wordT = performance.now() + 2500; } }, true);
["keydown"].forEach(k => addEventListener(k, e => { if (on && e.key === "Escape") stop("esc"); }));
