/* Kirtan's refrain, held at the top of the page (DESIGN 5q, SPEC 3.9). The reader's Follow me says which pankti it is, or which two, and which of them is being sung (`fm:refrain`), and leaves the
   page where it was while one is. Here they are shown: each where it would stand if it stuck to the top as the page went by, so it is one thing and not two; while it is on the screen itself
   there is no other. One as a rule, two when he comes back to both; none while a hand has the page, or the app's own audio plays.
   And those pinned by hand (SPEC 3.9c): on one Shabad a pankti held for half a second is, with Follow me or without. While one is, Follow me finds none itself (`stream.pins`), and nothing takes it away
   but the small pin beside it. */
import { bus, ls } from "gr/util.js";
import * as S from "gr/stream.js";
import { peekItem } from "gr/data.js";
import * as One from "rg/shabad.js";
import { zone } from "gr/camera.js";
import { player } from "gr/audio.js";
import { fmPut } from "gr/followme.js";
import { playFrom } from "gr/engine.js";
import { beside } from "rg/ui.js";

const css = document.createElement("style"); css.textContent = `
#pin{position:fixed;z-index:21;inset:0 0 auto;padding:calc(14px + var(--safe-t,0px)) 0 14px;background:var(--paper);border-bottom:1px solid var(--rule);overflow:hidden;box-sizing:border-box;visibility:hidden}
#pin.on{visibility:visible}
body:not(.bars-hidden) #pin{padding-top:calc(var(--top-h,60px) + 6px)}
#pin .line{margin:0!important;opacity:1}
#pin .line + .line{margin-top:.46em!important}
#pin .line.away{display:none!important}
body:not(.fd-none) #pin .line.off,body:not(.fd-none) #pin .ere{opacity:var(--rest)}
body.fm-held:not(.fm-playing,.fd-none) #stream .fm-here{opacity:var(--rest)}
body.fm-held:not(.fm-playing) #stream .fm-line{opacity:1!important}
#stream,#pin{-webkit-touch-callout:none}
.lines[data-cut]{position:relative}
#pin{-webkit-user-select:none;user-select:none}
.unpin{position:absolute;z-index:1;height:44px;margin-top:-22px;padding:0;border:0;background:none;min-width:0;color:var(--act);display:flex;align-items:center;justify-content:center;opacity:1}
.unpin svg{width:14px;height:18px;fill:currentColor}
.unpin.new svg{animation:pinned .22s ease-out}
@keyframes pinned{from{transform:translateY(-7px);opacity:0}}
@media (prefers-reduced-motion:reduce){.unpin.new svg{animation:none}}`;
document.head.appendChild(css);

const box = document.createElement("div"); box.id = "pin"; box.setAttribute("aria-hidden", "true"); document.body.appendChild(box);
const body = document.body, SIZES = [1, 0.85, 0.7, 0.6], $top = document.getElementById("top"), is = (a, b) => !!a && !!b && a.key === b.key && a.idx === b.idx;
let at = null, away = false, hand = [], id = "", marks = [], held = [], raf = 0, sized = "", seen = null;      // held: [{ key, idx, real: the page's own pankti, copy }], as they stand in the text

const fm = () => body.classList.contains("fm-on");
const before = (a, b) => a.key === b.key ? a.idx - b.idx : +a.key.slice(2) - +b.key.slice(2);
const own = p => { const el = S.lineEl(p.key, p.idx); return el && el.isConnected && el.matches(".line") ? el : null; };
/* the page's own panktis, each with whatever is lit in it */
function draw() {
  const want = (hand.length ? hand : [{ key: at.key, idx: at.idx }, at.with].filter(Boolean)).slice().sort(before).map(p => ({ ...p, real: own(p) })).filter(p => p.real);
  if (want.length === held.length && want.every((p, i) => p.real === held[i].real)) return want.length > 0; drop(); if (!want.length) return false;
  const it = document.createElement("div"), ls = document.createElement("div"); it.className = "item lay-lines"; ls.className = "lines"; it.appendChild(ls); box.appendChild(it);
  held = want.map(p => { const copy = p.real.cloneNode(true); copy.removeAttribute("id"); copy.style.display = "block"; ls.appendChild(copy); if (seen) seen.observe(p.real, { subtree: true, attributes: true, attributeFilter: ["class", "style"] }); return { ...p, copy }; }); lit(); return true;
}
function drop() { if (seen) seen.disconnect(); held = []; sized = ""; box.textContent = ""; }
function lit() {
  for (const { real, copy, key, idx } of held) {
    const cls = [...real.classList].filter(c => c !== "found" && c !== "opens"), a = real.querySelectorAll("*"), b = copy.querySelectorAll("*"); if (a.length !== b.length) { drop(); soon(); return; }
    if (at && !is(at.at, { key, idx }) && (!at.hand || fm())) cls.push("off"); if (copy.classList.contains("away")) cls.push("away"); const c = cls.join(" "); if (copy.className !== c) copy.className = c;
    const from = at && fm() && is(at.at, { key, idx }) && at.at.from || 0;      // sung from its vishraam on: the words before it are dimmed (Karam, 30 December: "sometimes refrain is a smaller pankti")
    a.forEach((x, i) => { const w = x.dataset && x.dataset.w, k = (x.getAttribute("class") || "") + (from && w != null && +w < from ? " ere" : ""); if ((b[i].getAttribute("class") || "") !== k) b[i].setAttribute("class", k); const t = x.style && x.style.getPropertyValue("--fm-t"); if (t) b[i].style.setProperty("--fm-t", t); });
  }
}
if (window.MutationObserver) seen = new MutationObserver(lit);
/* in their own size where that leaves the row being sung free, else smaller; never lower than that row. Of two, as if both stood there, so neither changes size as the other comes */
function size() {
  const z = zone(), r = held[0].real.parentElement.getBoundingClientRect(), bars = !body.classList.contains("bars-hidden"), k = [innerWidth, z.top, z.lh, bars, fm(), r.left, r.width, held.map(p => p.real.textContent.length)].join(); if (k === sized) return; sized = k;
  box.style.setProperty("--top-h", ($top ? $top.offsetHeight : 0) + "px"); const it = box.firstChild; it.style.marginLeft = r.left + "px"; it.style.width = r.width + "px"; const most = hand.length && !fm() ? Math.max(z.top, 0.34 * S.vh()) + (bars ? $top.offsetHeight : 0) : Math.max(40, z.top - 0.3 * z.lh); box.style.maxHeight = most + "px";
  held.forEach(p => p.copy.classList.remove("away")); for (const s of SIZES) { held.forEach(p => { p.copy.style.zoom = s === 1 ? "" : s; }); if (box.scrollHeight <= most + 1) break; }
}
/* which are off the page: the one above first, for the other stands under it */
function out() {
  let n = 0; for (const { real, copy } of held) { copy.classList.remove("away"); const r = real.getBoundingClientRect(), gone = r.top < copy.getBoundingClientRect().top - 0.5 || r.top > S.vh() - 120 && (!hand.length || scrollY > box.offsetHeight); if (gone) n++; else copy.classList.add("away"); } return n;
}
export function look() {
  raf = 0; mine(); const up = (hand.length || at && !at.hand && !away && !body.classList.contains("fm-playing")) && draw(), h = !!(at && at.on); if (body.classList.contains("fm-held") !== h) body.classList.toggle("fm-held", h);
  let n = 0; if (up) { lit(); size(); n = out(); }
  if (box.classList.contains("on") !== n > 0) box.classList.toggle("on", n > 0); mark();
}
const soon = () => { if (!raf) raf = requestAnimationFrame(look); };
bus.on("fm:refrain", r => { at = r; look(); if (!r && !hand.length) drop(); });
bus.on("fm:hand", v => { away = !!v; look(); }); bus.on("fm", f => { if (!f.on) { away = false; at = null; look(); if (!hand.length) drop(); } });
["audio:play", "audio:pause", "stream:changed", "stream:mounted"].forEach(ev => bus.on(ev, () => setTimeout(soon, 0)));
addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon, { passive: true }); new MutationObserver(soon).observe(body, { attributes: true, attributeFilter: ["class"] });

/* a press on one is a press on the pankti itself */
box.addEventListener("click", e => {
  e.stopPropagation(); const p = held.find(p => p.copy.contains(e.target)); if (!p) return; const x = e.target.closest(".w,.p"), i = x ? [...p.copy.querySelectorAll("*")].indexOf(x) : -1, to = i < 0 ? p.real : p.real.querySelectorAll("*")[i];
  to.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, composed: true, clientX: e.clientX, clientY: e.clientY }));
});

/* ---------- by hand ---------- */
/* kept with the Shabad, by its first line: { "a:671/4": { p: [[key, idx], …] as they were pinned, t } } */
const KEY = "rg-pins", MOST = 200, all = () => { const o = ls.get(KEY, null); return o && typeof o === "object" ? o : {}; };
function mine() {
  const P = One.parts(), now = P ? P[0].key + "/" + P[0].from : ""; if (now === id) return; id = now; if (id && (ls.get("rg-pramaans", null) || {})[id]) import("rg/pramaans.js").then(m => m.look(), () => {}); const x = id && all()[id], fits = ([k, i]) => P.some(p => p.key === k && i >= p.from && i <= p.to);
  hand = x && Array.isArray(x.p) ? x.p.filter(fits).slice(-2).map(([key, idx]) => ({ key, idx })) : []; told();
}
function told() { S.stream.pins = hand.length ? hand : null; drop(); if (!hand.length && at && at.hand) at = null; }
function keep() {
  const o = all(); if (hand.length) o[id] = { p: hand.map(p => [p.key, p.idx]), t: Date.now() }; else delete o[id];
  const ks = Object.keys(o); if (ks.length > MOST) ks.sort((a, b) => (o[a].t || 0) - (o[b].t || 0)).slice(0, ks.length - MOST).forEach(k => delete o[k]); ls.set(KEY, o);
}
/* on, or off again. A third takes the older one's place */
export function pin(key, idx, on = !hand.some(p => is(p, { key, idx }))) {
  mine(); if (!id) return; hand = hand.filter(p => !is(p, { key, idx })); if (on) hand = [...hand, { key, idx }].slice(-2); fresh = on ? key + "/" + idx : ""; keep(); told(); look();
}
/* the small pin at the right of its first row, beside the text and not in it: on the page and at the top */
let fresh = ""; const grown = window.ResizeObserver ? new ResizeObserver(soon) : null;
const PIN = '<svg viewBox="0 0 14 18" aria-hidden="true"><path d="M3.2 0h7.6v1.6L9.7 2.7v4.4l2.8 2.6v1.7H7.8V17L7 18l-.8-1v-5.6H1.5V9.7l2.8-2.6V2.7L3.2 1.6z"/></svg>';
function button(p, where) {
  const b = document.createElement("button"); b.className = "unpin"; b.type = "button"; b.innerHTML = PIN; b.setAttribute("aria-label", "Unpin"); if (where === box) b.tabIndex = -1; else if (fresh === p.key + "/" + p.idx) b.classList.add("new");
  b.addEventListener("click", e => { e.stopPropagation(); pin(p.key, p.idx, false); }); where.appendChild(b); return b;
}
function mark() {
  const want = hand.length ? held : [], same = marks.length === want.length && marks.every((m, i) => m.real === want[i].real && m.page.isConnected);
  if (!same) { marks.forEach(m => { m.page.remove(); m.top.remove(); }); marks = want.map(p => ({ real: p.real, copy: p.copy, page: button(p, p.real.closest(".lines") || p.real.parentElement), top: button(p, box) })); fresh = ""; grown && (grown.disconnect(), marks.forEach(m => grown.observe(m.page.parentElement))); }
  for (const m of marks) if (m.copy !== (held.find(p => p.real === m.real) || {}).copy) { m.copy = held.find(p => p.real === m.real).copy; if (!m.top.isConnected) box.appendChild(m.top); }
  for (const m of marks) { set(m.page, m.real, m.page.parentElement); const up = box.classList.contains("on") && !m.copy.classList.contains("away"); m.top.style.display = up ? "" : "none"; if (up) set(m.top, m.copy, box); }
}
function set(b, line, base) {
  const r = line.getClientRects()[0], w = line.querySelector(".w,.p"), f = w ? w.getClientRects()[0] : r, o = base.getBoundingClientRect(), edge = line.parentElement.getBoundingClientRect().right; if (!r || !f) return;
  const room = Math.max(20, Math.min(44, innerWidth - edge)), left = Math.min(edge, innerWidth - room) - o.left, top = f.top + f.height / 2 - o.top; b.style.width = room + "px"; b.style.left = left + "px"; b.style.top = top + "px";
}

/* with Follow me on, a word held is heard: the triple tap's preview (SPEC 3.10; Karam, 30 December: "quickly run preview from a few words before somehow in follow mode", "Use hold maybe"). At its end the
   app's voice stops, and Follow me goes on from that word */
let heard = null, back = null;
function hear(x) { heard = back = null; fmPut(x.key, x.idx, x.wi); playFrom(x.key, x.idx, x.wi, { preview: true }).then(() => { heard = x; }, () => {}); }
bus.on("preview", on => { if (on) return; const x = heard; heard = null; if (x && fm() && !player.paused) { back = x; player.pause(); } });
bus.on("audio:pause", () => { const x = back; back = null; if (x && fm()) fmPut(x.key, x.idx, x.wi); });  // last of all that hear of the pause
/* held for half a second. A finger that moves, a second one, a page still running or a row being swiped is no hold; and the press that was one is not a tap as well */
const HOLD = 480, SLIP = 9; let wait = 0, from = null, eaten = -Infinity, ran = -Infinity, touch = false;
const stop = () => { clearTimeout(wait); wait = 0; };
addEventListener("scroll", () => { ran = performance.now(); }, { passive: true });
addEventListener("pointerdown", e => {
  stop(); from = null; eaten = -Infinity; touch = e.pointerType !== "mouse"; const one = One.parts(); if (!e.isPrimary || e.button > 0 || !one && !fm() || body.dataset.screen !== "read" || body.classList.contains("sheet-open") || !e.target.closest) return;
  if (performance.now() - ran < 90 && !fm() && !body.classList.contains("playing")) return;
  const c = e.target.closest("#pin .line"), p = c ? held.find(p => p.copy === c) : null, el = c ? p && p.real : e.target.closest("#stream p.line"), sec = el && el.closest("section.item"); if (!sec || e.target.closest("button,a")) return;
  const key = sec.dataset.k, idx = +el.dataset.i, it = peekItem(key), l = it && it.lines[idx]; if (!l || one && l.hdr) return;
  const w = !one && (e.target.closest(".w") || beside(el, e)), wi = w ? +w.dataset.w : NaN; if (!one && !(wi >= 0)) return;
  from = { x: e.clientX, y: e.clientY }; wait = setTimeout(() => { wait = 0; eaten = Infinity; one ? pin(key, idx) : hear({ key, idx, wi }); }, HOLD);
}, { capture: true, passive: true });
addEventListener("pointermove", e => { if (wait && e.isPrimary && Math.hypot(e.clientX - from.x, e.clientY - from.y) > SLIP) stop(); }, { capture: true, passive: true });
addEventListener("pointerup", () => { stop(); if (eaten === Infinity) eaten = performance.now() + 400; }, { capture: true, passive: true });
addEventListener("pointercancel", () => { stop(); eaten = -Infinity; }, { capture: true, passive: true });
addEventListener("touchstart", e => { if (e.touches.length > 1) stop(); }, { capture: true, passive: true });
addEventListener("click", e => { if (performance.now() < eaten) { eaten = -Infinity; e.stopPropagation(); e.preventDefault(); } }, { capture: true });
/* the phone's own menu for text held: not here, where a hold is a pin */
addEventListener("contextmenu", e => { if (touch && (wait || eaten > -Infinity) && e.target.closest && e.target.closest("#stream,#pin")) e.preventDefault(); }, { capture: true });
look();
