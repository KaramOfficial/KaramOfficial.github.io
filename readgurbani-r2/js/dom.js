/* Small helpers for the screens: elements, a pankti as text, sheets. */
import { esc, paNum, ls } from "gr/util";
import { settings, GUR_ASCII } from "gr/store";
import { toAscii } from "gr/ascii";
import { isHeader } from "gr/data";

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "on") for (const [e, f] of Object.entries(v)) el.addEventListener(e, f);
    else if (k === "tap") el.addEventListener("click", v);
    else if (k === "html") el.innerHTML = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
  }
  kids.flat().forEach(c => { if (c != null && c !== false) el.append(c); });
  return el;
}
export const ico = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const icon = (n, label, tap, cls = "") => h("button", { class: "ic " + cls, "aria-label": label, html: ico(n), tap });
export const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

/* text in the reader's own Gurbani font (two hand-written ones are drawn in ASCII) */
export const gur = t => GUR_ASCII.has(settings.gurFont) ? toAscii(t) : t;
const NUM = /^[॥।੦-੯]+$/;
/* a pankti's words, the vishraam shown by colour, numbers in red */
export function wordsHTML(text, mine = []) {
  let wi = -1;
  return String(text).split(/\s+/).filter(Boolean).map(tok => {
    wi++;
    if (NUM.test(tok)) return `<span class="p${/[੦-੯]/.test(tok) ? " num" : ""}">${esc(gur(tok))}</span>`;
    const lc = tok.slice(-1), pause = lc === ";" ? " large-pause" : lc === "," ? " medium-pause" : lc === "." ? " small-pause" : "";
    return `<span class="w${pause}${mine.includes(wi) ? " mine" : ""}" data-w="${wi}">${esc(gur(pause ? tok.slice(0, -1) : tok))}</span>`;
  }).join(" ").replace(/ (<span class="p)/g, "\u00a0$1");
}
export const pankti = (l, cls = "", mine) => `<p class="gline ${cls}${(l.hdr != null ? l.hdr : isHeader(l.text)) ? l.mool ? " mool" : " ttl" : ""}">${wordsHTML(l.text, mine)}</p>`;

export function fmtMin(ms) {
  const m = Math.floor(ms / 60e3); if (!m && ms > 0) return "Under a minute";
  return m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "");
}
export const many = (n, one, more = one + "s") => n + " " + (n === 1 ? one : more);
/* one pick among a few */
export function seg(opts, val, pick, label) {
  const s = h("div", { class: "seg", role: "group", "aria-label": label });
  const paint = v => [...s.children].forEach((b, i) => { const on = opts[i][0] === v; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
  opts.forEach(([v, t]) => s.append(h("button", { tap: () => { paint(v); pick(v); } }, t)));
  paint(val); return s;
}
export const set = (label, note, ...kids) => h("div", { class: "set" }, h("span", { class: "lab" }, label, note ? h("span", { class: "note" }, note) : null), ...kids);
export { esc, paNum, ls };
