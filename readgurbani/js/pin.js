/* Kirtan's refrain, held at the top of the page (DESIGN 5q, SPEC 3.9). The reader's Follow me says which pankti it is, or which two, and which of them is being sung (`fm:refrain`), and leaves the
   page where it was while one is. Here they are shown: each where it would stand if it stuck to the top as the page went by, so it is one thing and not two; while it is on the screen itself
   there is no other. One as a rule, two when he comes back to both; none while a hand has the page, or the app's own audio plays. */
import { bus } from "gr/util.js";
import * as S from "gr/stream.js";
import { zone } from "gr/camera.js";

const css = document.createElement("style"); css.textContent = `
#pin{position:fixed;z-index:21;inset:0 0 auto;padding:calc(14px + var(--safe-t,0px)) 0 14px;background:var(--paper);border-bottom:1px solid var(--rule);overflow:hidden;box-sizing:border-box;visibility:hidden}
#pin.on{visibility:visible}
body:not(.bars-hidden) #pin{padding-top:calc(var(--top-h,60px) + 6px)}
#pin .line{margin:0!important;opacity:1}
#pin .line + .line{margin-top:.46em!important}
#pin .line.away{display:none!important}
body:not(.fd-none) #pin .line.off{opacity:var(--rest)}
body.fm-held:not(.fm-playing,.fd-none) #stream .fm-here{opacity:var(--rest)}
body.fm-held:not(.fm-playing) #stream .fm-line{opacity:1!important}`;
document.head.appendChild(css);

const box = document.createElement("div"); box.id = "pin"; box.setAttribute("aria-hidden", "true"); document.body.appendChild(box);
const body = document.body, SIZES = [1, 0.85, 0.7, 0.6], $top = document.getElementById("top"), is = (a, b) => !!a && !!b && a.key === b.key && a.idx === b.idx;
let at = null, away = false, held = [], raf = 0, sized = "", seen = null;      // held: [{ key, idx, real: the page's own pankti, copy }], as they stand in the text

const before = (a, b) => a.key === b.key ? a.idx - b.idx : +a.key.slice(2) - +b.key.slice(2);
const own = p => { const el = S.lineEl(p.key, p.idx); return el && el.isConnected && el.matches(".line") ? el : null; };
/* the page's own panktis, each with whatever is lit in it */
function draw() {
  const want = [{ key: at.key, idx: at.idx }, at.with].filter(Boolean).sort(before).map(p => ({ ...p, real: own(p) })).filter(p => p.real);
  if (want.length === held.length && want.every((p, i) => p.real === held[i].real)) return want.length > 0; drop(); if (!want.length) return false;
  const it = document.createElement("div"), ls = document.createElement("div"); it.className = "item lay-lines"; ls.className = "lines"; it.appendChild(ls); box.appendChild(it);
  held = want.map(p => { const copy = p.real.cloneNode(true); copy.removeAttribute("id"); copy.style.display = "block"; ls.appendChild(copy); if (seen) seen.observe(p.real, { subtree: true, attributes: true, attributeFilter: ["class", "style"] }); return { ...p, copy }; }); lit(); return true;
}
function drop() { if (seen) seen.disconnect(); held = []; sized = ""; box.textContent = ""; }
function lit() {
  for (const { real, copy, key, idx } of held) {
    const cls = [...real.classList].filter(c => c !== "found" && c !== "opens"), a = real.querySelectorAll("*"), b = copy.querySelectorAll("*"); if (a.length !== b.length) { drop(); soon(); return; }
    if (at && !is(at.at, { key, idx })) cls.push("off"); if (copy.classList.contains("away")) cls.push("away"); const c = cls.join(" "); if (copy.className !== c) copy.className = c;
    a.forEach((x, i) => { if (b[i].getAttribute("class") !== x.getAttribute("class")) b[i].setAttribute("class", x.getAttribute("class") || ""); const t = x.style && x.style.getPropertyValue("--fm-t"); if (t) b[i].style.setProperty("--fm-t", t); });
  }
}
if (window.MutationObserver) seen = new MutationObserver(lit);
/* in their own size where that leaves the row being sung free, else smaller; never lower than that row. Of two, as if both stood there, so neither changes size as the other comes */
function size() {
  const z = zone(), r = held[0].real.parentElement.getBoundingClientRect(), bars = !body.classList.contains("bars-hidden"), k = [innerWidth, z.top, z.lh, bars, r.left, r.width, held.map(p => p.real.textContent.length)].join(); if (k === sized) return; sized = k;
  box.style.setProperty("--top-h", ($top ? $top.offsetHeight : 0) + "px"); const it = box.firstChild; it.style.marginLeft = r.left + "px"; it.style.width = r.width + "px"; const most = Math.max(40, z.top - 0.3 * z.lh); box.style.maxHeight = most + "px";
  held.forEach(p => p.copy.classList.remove("away")); for (const s of SIZES) { held.forEach(p => { p.copy.style.zoom = s === 1 ? "" : s; }); if (box.scrollHeight <= most + 1) break; }
}
/* which are off the page: the one above first, for the other stands under it */
function out() {
  let n = 0; for (const { real, copy } of held) { copy.classList.remove("away"); const r = real.getBoundingClientRect(), gone = r.top < copy.getBoundingClientRect().top - 0.5 || r.top > S.vh() - 120; if (gone) n++; else copy.classList.add("away"); } return n;
}
function look() {
  raf = 0; const up = at && !away && !body.classList.contains("fm-playing") && draw(), h = !!(at && at.on); if (body.classList.contains("fm-held") !== h) body.classList.toggle("fm-held", h);
  let n = 0; if (up) { lit(); size(); n = out(); }
  if (box.classList.contains("on") !== n > 0) box.classList.toggle("on", n > 0);
}
const soon = () => { if (at && !raf) raf = requestAnimationFrame(look); };
bus.on("fm:refrain", r => { at = r; look(); if (!r) drop(); });
bus.on("fm:hand", v => { away = !!v; look(); }); bus.on("fm", f => { if (!f.on) { away = false; at = null; look(); drop(); } });
["audio:play", "audio:pause", "stream:changed", "stream:mounted"].forEach(ev => bus.on(ev, () => setTimeout(soon, 0)));
addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon, { passive: true }); new MutationObserver(soon).observe(body, { attributes: true, attributeFilter: ["class"] });

/* a press on one is a press on the pankti itself */
box.addEventListener("click", e => {
  e.stopPropagation(); const p = held.find(p => p.copy.contains(e.target)); if (!p) return; const x = e.target.closest(".w,.p"), i = x ? [...p.copy.querySelectorAll("*")].indexOf(x) : -1, to = i < 0 ? p.real : p.real.querySelectorAll("*")[i];
  to.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, composed: true, clientX: e.clientX, clientY: e.clientY }));
});
