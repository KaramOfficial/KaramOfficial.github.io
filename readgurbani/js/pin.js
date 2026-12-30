/* Kirtan's refrain, held at the top of the page (DESIGN 5q, SPEC 3.9). The reader's Follow me says which pankti it is, and whether it is being sung (`fm:refrain`), and leaves the page
   where it was while it is. Here it is shown: where the pankti would stand if it stuck to the top as the page went by, so it is one thing and not two; while it is on the screen itself
   there is no other. One at a time, and none while a hand has the page, or the app's own audio plays. */
import { bus } from "gr/util.js";
import * as S from "gr/stream.js";
import { zone } from "gr/camera.js";

const css = document.createElement("style"); css.textContent = `
#pin{position:fixed;z-index:21;inset:0 0 auto;padding:calc(14px + var(--safe-t,0px)) 0 14px;background:var(--paper);border-bottom:1px solid var(--rule);overflow:hidden;box-sizing:border-box;visibility:hidden}
#pin.on{visibility:visible}
body:not(.bars-hidden) #pin{padding-top:calc(var(--top-h,60px) + 6px)}
#pin .line{margin:0!important;opacity:1}
body:not(.fd-none) #pin.off .line{opacity:var(--rest)}
body.fm-held:not(.fm-playing,.fd-none) #stream .fm-here{opacity:var(--rest)}
body.fm-held:not(.fm-playing) #stream .fm-line{opacity:1!important}`;
document.head.appendChild(css);

const box = document.createElement("div"); box.id = "pin"; box.setAttribute("aria-hidden", "true"); document.body.appendChild(box);
const body = document.body, SIZES = [1, 0.85, 0.7, 0.6], $top = document.getElementById("top");
let at = null, away = false, real = null, copy = null, raf = 0, sized = "", seen = null;

/* the page's own pankti, with whatever is lit in it */
function draw() {
  const el = at && S.lineEl(at.key, at.idx); if (el && el === real && copy) return !!el; real = el && el.isConnected && el.matches(".line") ? el : null; copy = null; sized = ""; box.textContent = ""; if (seen) seen.disconnect(); if (!real) return false;
  const it = document.createElement("div"), ls = document.createElement("div"); it.className = "item lay-lines"; ls.className = "lines"; copy = real.cloneNode(true); copy.removeAttribute("id"); copy.style.display = "block"; ls.appendChild(copy); it.appendChild(ls); box.appendChild(it);
  if (seen) seen.observe(real, { subtree: true, attributes: true, attributeFilter: ["class", "style"] }); lit(); return true;
}
function lit() {
  if (!real || !copy) return; copy.className = real.className; copy.classList.remove("found", "opens"); const a = real.querySelectorAll("*"), b = copy.querySelectorAll("*"); if (a.length !== b.length) { real = null; look(); return; }
  a.forEach((x, i) => { if (b[i].getAttribute("class") !== x.getAttribute("class")) b[i].setAttribute("class", x.getAttribute("class") || ""); const t = x.style && x.style.getPropertyValue("--fm-t"); if (t) b[i].style.setProperty("--fm-t", t); });
}
if (window.MutationObserver) seen = new MutationObserver(lit);
/* in its own size where that leaves the row being sung free, else smaller; never lower than that row */
function size() {
  const z = zone(), r = real.parentElement.getBoundingClientRect(), bars = !body.classList.contains("bars-hidden"), k = [innerWidth, z.top, z.lh, bars, r.left, r.width, real.textContent.length].join(); if (k === sized) return; sized = k;
  const h = $top ? $top.offsetHeight : 0; box.style.setProperty("--top-h", h + "px"); const it = box.firstChild; it.style.marginLeft = r.left + "px"; it.style.width = r.width + "px"; const most = Math.max(40, z.top - 0.3 * z.lh); box.style.maxHeight = most + "px";
  for (const s of SIZES) { copy.style.zoom = s === 1 ? "" : s; if (box.scrollHeight <= most + 1) break; }
}
function look() {
  raf = 0; const up = at && !away && !body.classList.contains("fm-playing") && draw(); const h = !!(at && at.on); if (body.classList.contains("fm-held") !== h) body.classList.toggle("fm-held", h);
  let on = false; if (up) { size(); box.classList.toggle("off", !at.on); const r = real.getBoundingClientRect(), t = copy.getBoundingClientRect().top; on = r.top < t - 0.5 || r.top > S.vh() - 120; }
  if (box.classList.contains("on") !== on) box.classList.toggle("on", on);
}
const soon = () => { if (at && !raf) raf = requestAnimationFrame(look); };
bus.on("fm:refrain", r => { at = r; look(); if (!r) { if (seen) seen.disconnect(); real = copy = null; box.textContent = ""; } });
bus.on("fm:hand", v => { away = !!v; look(); }); bus.on("fm", f => { if (!f.on) { away = false; at = null; look(); } });
["audio:play", "audio:pause", "stream:changed", "stream:mounted"].forEach(ev => bus.on(ev, () => setTimeout(soon, 0)));
addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon, { passive: true }); new MutationObserver(soon).observe(body, { attributes: true, attributeFilter: ["class"] });

/* a press on it is a press on the pankti itself */
box.addEventListener("click", e => {
  e.stopPropagation(); if (!real || !copy) return; const x = e.target.closest(".w,.p"), i = x ? [...copy.querySelectorAll("*")].indexOf(x) : -1, to = i < 0 ? real : real.querySelectorAll("*")[i];
  to.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true, composed: true, clientX: e.clientX, clientY: e.clientY }));
});
