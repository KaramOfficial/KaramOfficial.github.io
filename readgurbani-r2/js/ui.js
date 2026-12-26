/* Notices, and how the page looks. The engine's sync asks this module for
   showFloat; everything else here is r2's. */
import { $, bus, ls } from "gr/util";
import { player } from "gr/audio";
import { stream, lineEl, lineAtY, relayout, setLayout, vh, lineTop, scrollToY, textMode } from "gr/stream";
import { zone, placeLine, trackerReset, stopGlide } from "gr/camera";
import { settings, setSetting, GUR_ASCII, GUR_FONTS_ALL, GUR_FONTS_ADV, getHead, headKey } from "gr/store";
import { FONT_SIZES } from "gr/config";
import * as E from "gr/engine";

/* ---------- notices: the newest on top, three at most ---------- */
let toastT = 0;
export function toast(msg, ms = 3400) { const t = $("toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), ms); }
bus.on("toast", m => toast(m));
bus.on("preview", l => { const p = $("pvPill"); if (l) p.textContent = l.replace("Slow preview", "Slowly").replace("Normal speed preview", "At normal speed"); p.classList.toggle("on", !!l); });
const notes = [];
function shut(n) { const i = notes.indexOf(n); if (i < 0) return; notes.splice(i, 1); clearTimeout(n.t); n.el.classList.add("out"); setTimeout(() => n.el.remove(), 220); }
/* text: a string or [[class, text], …]; acts: [[label, run], …]; ms 0 stays; key: shown again in place */
export function showFloat(text, acts = [], ms = 8000, key = "") {
  let n = key ? notes.find(x => x.key === key) : null; const fresh = !n;
  if (fresh) { n = { el: document.createElement("div"), key }; n.el.className = "said-note in"; }
  n.keep = !ms || acts.some(a => a[0] === "Undo");
  const el = n.el; el.textContent = "";
  const s = document.createElement("span"), card = Array.isArray(text);
  if (card) text.forEach(([c, t]) => { const d = document.createElement("span"); d.className = c; d.textContent = t; s.append(d); }); else s.textContent = text;
  el.classList.toggle("place", card); el.append(s);
  acts.forEach(([label, run]) => { const b = document.createElement("button"); b.textContent = label; b.onclick = () => { shut(n); run(); }; el.append(b); });
  const x = document.createElement("button"); x.className = "x"; x.setAttribute("aria-label", "Dismiss"); x.innerHTML = '<svg><use href="#i-close"/></svg>'; x.onclick = () => shut(n); el.append(x);
  if (fresh) {
    $("float").prepend(el); notes.unshift(n);
    while (notes.length > 3) { let i = notes.length - 1; while (i > 0 && notes[i].keep) i--; shut(notes[notes[i].keep ? notes.length - 1 : i]); }
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("in")));
  }
  clearTimeout(n.t); if (ms) n.t = setTimeout(() => shut(n), ms);
  return n;
}
export function hideFloat(key) { notes.filter(n => !key || n.key === key).forEach(shut); }

/* ---------- the look ---------- */
const root = document.documentElement, FACE = { santlipi: "Sant Lipi", noto: "Noto Serif Gurmukhi", mukta: "Mukta Mahee", riyasti: "Riyasti Hastlikhat", puratan: "Puratan Hastlikhat", utara: "Utara", baloo1: "Baloo Paaji", baloo: "Baloo Paaji 2" };
export const LIGHTS = [["auto", "Auto"], ["day", "Day"], ["evening", "Evening"], ["night", "Night"]];
export const light = () => ls.raw("r2-light") || "auto";
export function setLight(v) { try { localStorage.setItem("gurbani-reader:r2-light", v); } catch {} applyLook(); }
export function applyLook() {
  const l = light();
  root.dataset.light = l; root.dataset.lift = String(settings.nightLift);
  root.classList.toggle("no-vis", !settings.vishraam);
  GUR_FONTS_ALL.forEach(([id]) => root.classList.toggle("gf-" + id, settings.gurFont === id && id !== "santlipi"));
  document.body.classList.toggle("dim-part", settings.falloff === "partial"); document.body.classList.toggle("dim-full", settings.falloff === "full");
  document.body.classList.toggle("edge-called", ls.get("r2-edge", "on") === "off");
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(root).getPropertyValue("--page").trim();
}
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", applyLook);
export function applyFont() { root.style.setProperty("--reader-fs", FONT_SIZES[settings.fontIdx] + "px"); }
const cssNum = v => parseFloat(getComputedStyle(root).getPropertyValue(v)) || 1;
export function shownSize(i) { return Math.min(FONT_SIZES[i] * cssNum("--gs"), (Math.min(innerWidth, 760) - 64) / 6.9 / cssNum("--gw")); }
/* the largest step that still changes what is seen */
export function topStep() { let i = FONT_SIZES.length - 1; while (i > 0 && Math.abs(shownSize(i) - shownSize(i - 1)) < .5) i--; return i; }
export function setSize(i) {
  if (i === settings.fontIdx) return;
  const ref = hold(); setSetting("fontIdx", i); applyFont(); relayout(ref.line); settle(ref);
}
/* ੴ is fitted to each font, as the reader does (its spec 1.5) */
let cv = null;
export function fitIk() {
  const cs = getComputedStyle(root), fam = cs.getPropertyValue("--gur-font"), gs = cssNum("--gs"), a = GUR_ASCII.has(settings.gurFont);
  cv = cv || document.createElement("canvas").getContext("2d"); cv.font = "600 100px " + fam;
  const ik = cv.measureText(a ? "<>" : "ੴ"), body = cv.measureText(a ? "<" : "ੴ"), ref = cv.measureText(a ? "k" : "ਕ");
  const A = ik.actualBoundingBoxAscent, B = body.actualBoundingBoxAscent, la = ref.actualBoundingBoxAscent, fA = ik.fontBoundingBoxAscent, fD = ik.fontBoundingBoxDescent;
  if (!(A > 0 && B > 0 && la > 0 && fA > 0)) return;
  const s = Math.min(1.6, Math.max(1, 1.48 * la / B)), over = s * A - ((1.7 / gs * 100 - (fA + fD)) / 2 + fA);
  root.style.setProperty("--ik-s", s.toFixed(3)); root.style.setProperty("--ik-pad", (over > 0 ? (over + 25) / 100 : 0).toFixed(3) + "em");
}
let seq = 0;
async function changeFont() {
  const my = ++seq, f = FACE[settings.gurFont] || "Anek Gurmukhi", a = GUR_ASCII.has(settings.gurFont);
  try { await document.fonts.load(`500 24px "${f}"`, a ? "a" : "ੳ"); } catch {}
  if (my !== seq) return;
  const ref = hold(); textMode.ascii = a; applyLook(); fitIk(); relayout(ref.line); settle(ref); bus.emit("r2:font");
}
export const wide = () => innerWidth >= 761 && innerHeight >= 500;
export const layout = () => wide() ? settings.layoutWide : settings.layoutNarrow;
export function pickLayout(l) { const ref = hold(); setSetting(wide() ? "layoutWide" : "layoutNarrow", l); setLayout(l); relayout(ref.line); settle(ref); }
bus.on("setting", n => {
  if (n === "speed") player.setRate(settings.speed);
  if (n === "advanced" && !settings.advanced && GUR_FONTS_ADV.some(f => f[0] === settings.gurFont)) setSetting("gurFont", "santlipi");
  if (n === "autoScroll") { if (settings.autoScroll) { E.app.manualHold = false; trackerReset(); } E.evaluate(); }
  if (["vishraam", "nightLift", "falloff"].includes(n)) applyLook();
  if (n === "gurFont") changeFont();
});

/* ---------- a change of layout keeps the pankti being read ---------- */
let handAt = 0, resizing = false, still = null, stillT = 0;
bus.on("r2:hand", () => { handAt = performance.now(); });
export function hold() {
  const h = getHead();
  if (E.following() && h && lineEl(headKey(h), h.idx)) return { line: { key: headKey(h), idx: h.idx }, head: true, off: 0 };
  const z = zone(), at = lineAtY(z.top + 2), el = at && lineEl(at.key, at.idx);
  return { line: at, head: false, off: el ? lineTop(el) - z.top : 0 };
}
export function settle(ref) {
  const t0 = performance.now();
  const put = () => {
    if (!ref || !ref.line || handAt > t0) return;
    if (ref.head && E.following()) placeLine(ref.line.key, ref.line.idx);
    else { const el = lineEl(ref.line.key, ref.line.idx); if (el) scrollToY(scrollY + lineTop(el) - zone().top - ref.off); }
    E.evaluate();
  };
  put(); setTimeout(put, 300); setTimeout(put, 900);
  setTimeout(() => { resizing = false; still = hold(); }, 1100);
}
addEventListener("scroll", () => { clearTimeout(stillT); stillT = setTimeout(() => { if (!resizing) still = hold(); }, 180); }, { passive: true });
let ref = null, rT = 0, lastW = innerWidth;
addEventListener("resize", () => {
  if (!ref && Math.abs(innerWidth - lastW) <= 2 && layout() === stream.layout) return;       // only the height moved: nothing re-wraps
  if (!ref) { ref = E.following() || !still || !still.line ? hold() : still; resizing = true; stopGlide(); E.cancelLanding(); }
  clearTimeout(rT);
  rT = setTimeout(() => { const r = ref; ref = null; lastW = innerWidth; if (layout() !== stream.layout) setLayout(layout()); relayout(r.line); trackerReset(); settle(r); }, 380);
});
export function initLook() {
  applyFont(); applyLook(); setLayout(layout()); player.setRate(settings.speed); textMode.ascii = GUR_ASCII.has(settings.gurFont);
  document.fonts.load(`600 24px "${FACE[settings.gurFont] || "Anek Gurmukhi"}"`, "ੴਕ").then(fitIk, () => {}); fitIk();
}
export { vh };
