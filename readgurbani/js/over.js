/* What is sung or said and isn't on the page, over the pill's own row (DESIGN 5q, "The pill"; SPEC 3.12; Karam, 30 December: it "can have Jaap, Pramaans, Fateh"). Follow me says what it is: Fateh (`fm:aside`), Jaap
   and its words (`fm:jaap`), a Pramaan (`fm:pramaan`): a pankti of another Shabad, and two or three once more of that one is sung; and those chosen for this Shabad by hand (`choose`, from pramaans.js). One thing at a time: what is said over what is quoted, what is sung over what was chosen. It is part of the pill, so it has its colours, and with the controls away it stands there alone. The page never moves for it. */
import { bus, cleanText } from "gr/util.js";
import { flog } from "gr/fmlog.js";
import { player } from "gr/audio.js";
import { getItem } from "gr/data.js";
import { getHead, headKey } from "gr/store.js";
import * as One from "rg/shabad.js";
import { ico, placeName, flung } from "rg/ui.js";

const css = document.createElement("style"), OPEN = ".over:not(.over-shut,.dock-full)"; css.textContent = `
#over{display:none}
${OPEN} #island{border-radius:28px}
${OPEN} #over{display:block;margin:0 14px 5px;padding:26px 0 11px;border-bottom:1px solid var(--rule);text-align:center;animation:over .22s cubic-bezier(.2,.7,.2,1)}
@keyframes over{from{opacity:0}}
#over p{margin:0;font:600 21px/1.6 "Noto Sans Gurmukhi",sans-serif;color:var(--ink);text-wrap:balance}
#over .quote{text-align:left;cursor:pointer;transition:translate .2s}#over .quote.held{transition:none}
#over .quote p{text-wrap:wrap;opacity:.5;transition:opacity .3s}#over .quote p.on{opacity:1}
#over small{display:block;margin-top:4px;font-size:14px;line-height:20px;font-weight:450;color:var(--ink-2)}#over small span{margin-left:8px}
#over i{display:flex;justify-content:center;gap:9px;height:6px;margin-top:9px}#over i b{width:6px;height:6px;border-radius:3px;background:var(--ink-2);opacity:.5}#over i b.on{background:var(--gold);opacity:1}
#over button{position:absolute;top:0;left:50%;width:120px;height:44px;margin-left:-60px;display:flex;justify-content:center;padding-top:5px;color:var(--ink-2)}
#over svg{width:20px;height:20px;transform:rotate(90deg)}
${OPEN}.bars-hidden #island{transform:translateX(-50%);visibility:visible}
${OPEN}.bars-hidden #island>.dk-row{display:none}
${OPEN}.bars-hidden #over{border:0;margin-bottom:0}
.over-shut.over:not(.dock-full) #over{display:block}
.over-shut #over>div{display:none}
.over-shut #over button{top:-19px;width:56px;height:20px;margin-left:-28px;padding-top:1px;border-radius:14px 14px 0 0;background:var(--tile)}
.over-shut #over button::before{content:"";position:absolute;inset:-16px -20px -4px}
.over-shut #over svg{transform:rotate(-90deg)}
${OPEN} #way{bottom:calc(100px + var(--over,96px) + var(--safe-b))}
${OPEN}.bars-hidden #way{bottom:calc(36px + var(--over,96px) + var(--safe-b))}
${OPEN} .pill-note{bottom:calc(112px + var(--over,96px) + var(--safe-b))}
@media (prefers-reduced-motion:reduce){#over{animation:none!important}}`;
document.head.appendChild(css);

const body = document.body, box = document.createElement("div"), words = document.createElement("div"), fold = document.createElement("button"); box.id = "over"; words.setAttribute("aria-live", "polite"); fold.innerHTML = ico("chev-r"); box.append(fold, words);
document.getElementById("island").prepend(box);

/* STAY: it is there as long at least, so that it can be read. CALM: nothing more heard, and the Shabad not gone on with: it goes. SLOW: a name may still have more words to come. ROWS: so many at most for a Pramaan's panktis */
export const T = { STAY: 4000, CALM: 15000, CALM_JAAP: 20000, SLOW: 1400, ROWS: 4 };
const FATEH = ["ਵਾਹਿਗੁਰੂ ਜੀ ਕਾ ਖ਼ਾਲਸਾ", "ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫ਼ਤਹਿ"];
let said = null, since = 0, sung = null, hand = null, was = "", shut = false, away = true, going = 0, coming = 0;      // said: { id, lines }; sung, hand: a Pramaan by ear and by hand, see below; shut, away: folded, what is heard and what was chosen
const el = (tag, t, cls) => { const e = document.createElement(tag); if (t != null) e.textContent = t; if (cls) e.className = cls; return e; };
const quote = () => sung || (player.paused ? hand : null), folded = () => said || sung ? shut : away;
function draw() {
  const q = quote(), on = said || q, shut = folded(), id = said ? said.id : q ? "pramaan " + q.key + ":" + q.at + (q.more ? "+" : "") + (q.n > 1 ? " " + q.i + "/" + q.n : "") : "";
  if (on && id !== was) { words.textContent = ""; words.className = said ? "" : "quote"; words.style.translate = ""; for (const k of ["role", "tabindex", "aria-label"]) words.removeAttribute(k); if (said) said.lines.forEach(t => words.appendChild(el("p", t))); else quoted(); }
  was = id; body.classList.toggle("over", !!on); body.classList.toggle("over-shut", !!on && shut); fold.setAttribute("aria-label", shut ? "Show what is being sung" : "Fold it away"); fold.setAttribute("aria-expanded", String(!shut)); if (on && !shut && !said) trim();
  const h = shut ? 0 : box.offsetHeight; if (h) body.style.setProperty("--over", h + "px");
}
fold.addEventListener("click", () => { if (said || sung) shut = !shut; else away = !away; draw(); });

/* Fateh and Jaap */
const leave = ms => { clearTimeout(going); going = setTimeout(quiet, ms); };
function quiet() { clearTimeout(going); clearTimeout(coming); if (said) { said = null; draw(); } }
function say(kind, lines) { clearTimeout(coming); const id = kind + " " + lines.join(); if (said && said.id === id) return; since = Date.now(); said = { id, lines, kind }; flog("pill", { is: kind, t: lines[0], shut: shut || undefined }); draw(); }
bus.on("fm:aside", d => {
  const is = d && d.is; if (is === "fateh") { say("fateh", FATEH); leave(T.CALM); } else if (is === "jaap") { if (said && said.kind === "jaap") leave(T.CALM_JAAP); }
  else { clearTimeout(coming); if (said) leave(Math.max(1200, T.STAY - (Date.now() - since))); }      // the Shabad again, or other words
});
bus.on("fm:jaap", d => { if (!d || !d.t) return; clearTimeout(coming); const go = () => { say("jaap", [d.t]); leave(T.CALM_JAAP); }; if (d.end || said && said.id === "jaap " + d.t) go(); else coming = setTimeout(go, T.SLOW); });

/* A Pramaan: { key, idx: the one sung or chosen, at: the one shown bright, his finger's or that, more: with those beside it, it, own: that Shabad's panktis }, a chosen one also { i, n }: which of how many; put: the text of the one put away */
let put = "", seq = 0, chosen = [], nth = 0, take = 0;
const text = (q, i) => cleanText(q.it.lines[i].text);
function quoted() {
  const { own, at, more, key, n, i: which } = quote(), q = quote(), i = own.indexOf(at); for (const x of more ? [own[i - 1], at, own[i + 1]] : [at]) if (x != null) words.appendChild(el("p", text(q, x), x === at ? "on" : "")); const s = el("small", "Pramaan"); s.appendChild(el("span", placeName(key))); words.appendChild(s);
  if (n > 1) { const d = el("i"); d.setAttribute("aria-hidden", "true"); for (let k = 0; k < n; k++) d.appendChild(el("b", null, k === which ? "on" : "")); words.appendChild(d); }
  words.setAttribute("role", "button"); words.tabIndex = 0; words.setAttribute("aria-label", "Pramaan, " + (n > 1 ? which + 1 + " of " + n + ", " : "") + placeName(key) + ". Open its Shabad");
}
/* as many as fit in four rows: what comes next gives way first, the one sung never */
function trim() { const P = () => [...words.querySelectorAll("p")]; for (let L = P(); L.length > 1 && L.reduce((n, p) => n + p.offsetHeight, 0) > (T.ROWS + .5) * (parseFloat(getComputedStyle(L[0]).lineHeight) || 34); L = P()) (L[L.length - 1].className ? L[0] : L[L.length - 1]).remove(); }
/* the rest of its Shabad, for what stands beside it and for a finger on it */
async function rest(q) {
  const P = await One.partsOf(q.key, q.idx).catch(() => null), x = P && P.find(x => x.key === q.key); if (!x || q !== hand && !(sung && sung.key === q.key)) return; if (q !== hand) q = sung;
  const L = q.it.lines.map((l, i) => i).filter(i => i >= x.from && i <= x.to && !q.it.lines[i].hdr); if (L.includes(q.at)) { q.own = L; if (q.more && q === quote()) { was = ""; draw(); } }
}
async function shows(p) {
  const my = ++seq; if (!p) { put = ""; if (sung) { sung = null; draw(); } return; } if (put === p.key) return; const it = await getItem(p.key).catch(() => null); if (my !== seq || !it || !it.lines[p.idx]) return; put = "";
  const same = sung && sung.key === p.key && p.more, own = same ? sung.own : [p.idx]; sung = { key: p.key, idx: p.idx, at: p.idx, more: !!p.more, it, own: own.includes(p.idx) ? own : [...own, p.idx].sort((a, b) => a - b) }; flog("pill", { is: "pramaan", at: p.key + ":" + p.idx, more: p.more || undefined, shut: shut || undefined }); draw(); if (!same) rest(sung);
}
bus.on("fm:pramaan", shows);
/* those chosen for the Shabad on the page (pramaans.js): L [{ key, idx }], i: the one to show, open: not folded */
export function choose(L, i = 0, open = !away) { chosen = L; away = !open; turn(L.length ? Math.min(i, L.length - 1) : 0); }
async function turn(i) {
  const my = ++take, c = chosen[i], n = chosen.length; nth = i; if (!c) { hand = null; draw(); return; } const it = await getItem(c.key).catch(() => null); if (my !== take) return; hand = it && it.lines[c.idx] ? { key: c.key, idx: c.idx, at: c.idx, more: false, it, own: [c.idx], i, n } : null; draw(); if (hand) rest(hand);
}
/* a finger on it: up and down through its Shabad; to the side away, or among those chosen to the next; a press opens it */
let y0 = null, x0 = 0, dx = 0, from = 0, moved = "";
words.addEventListener("pointerdown", e => { const q = quote(); if (said || !q) return; y0 = e.clientY; x0 = e.clientX; dx = 0; from = q.own.indexOf(q.at); moved = ""; try { words.setPointerCapture(e.pointerId); } catch {} });
words.addEventListener("pointermove", e => {
  const q = quote(); if (y0 == null || said || !q) return; const dy = e.clientY - y0; dx = e.clientX - x0; if (!moved && Math.abs(dx) < 7 && Math.abs(dy) < 7) return; if (!moved) moved = Math.abs(dx) > Math.abs(dy) ? "x" : "y"; if (moved === "x") { words.classList.add("held"); words.style.translate = (q.n && !chosen[nth - Math.sign(dx)] ? dx / 4 : dx) + "px"; return; }
  const L = q.own, n = Math.max(0, Math.min(L.length - 1, from - Math.trunc(dy / 36))); if (L[n] !== q.at) { q.at = L[n]; q.more = true; draw(); }
});
const up = e => { if (y0 == null) return; y0 = null; words.classList.remove("held"); words.style.translate = ""; const q = quote(); if (e.type === "pointercancel" || said || !q) return; if (moved === "x") { if (Math.abs(dx) > 44) { if (!q.n) { put = q.key; sung = null; draw(); } else if (chosen[nth - Math.sign(dx)]) turn(nth - Math.sign(dx)); } } else if (!moved) open(); };
["pointerup", "pointercancel"].forEach(k => words.addEventListener(k, up)); words.addEventListener("keydown", e => { const q = quote(); if (!q || said) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && q.n) { e.preventDefault(); e.stopPropagation(); if (chosen[nth + d]) turn(nth + d); } });
async function open() {
  const q = quote(), to = { key: q.key, idx: q.at }, h = getHead(), back = h && { key: headKey(h), idx: h.idx }; seq++; sung = null; draw(); await One.look(to.key, to.idx); if (back) flung({ fm: true, go: () => One.look(back.key, back.idx), on: () => One.look(to.key, to.idx) });
}

bus.on("fm", x => { if (!x || !x.on) { quiet(); shows(null); shut = false; draw(); } });
bus.on("audio:play", () => { quiet(); shows(null); draw(); }); bus.on("audio:pause", draw);
