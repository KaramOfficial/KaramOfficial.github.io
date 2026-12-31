/* What is sung or said and isn't on the page, over the pill's own row (DESIGN 5q, "The pill"; SPEC 3.12; Karam, 30 December: it "can have Jaap, Pramaans, Fateh"). Follow me says what it is: Fateh (`fm:aside`), Jaap
   and its words (`fm:jaap`). One thing at a time. It is part of the pill, so it has its colours, and with the controls away it stands there alone. The page never moves for it. */
import { bus } from "gr/util.js";
import { flog } from "gr/fmlog.js";
import { player } from "gr/audio.js";
import { ico } from "rg/ui.js";

const css = document.createElement("style"), OPEN = ".over:not(.over-shut,.dock-full)"; css.textContent = `
#over{display:none}
${OPEN} #island{border-radius:28px}
${OPEN} #over{display:block;margin:0 14px 5px;padding:26px 0 11px;border-bottom:1px solid var(--rule);text-align:center;animation:over .22s cubic-bezier(.2,.7,.2,1)}
@keyframes over{from{opacity:0}}
#over p{margin:0;font:600 21px/1.6 "Noto Sans Gurmukhi",sans-serif;color:var(--ink);text-wrap:balance}
#over button{position:absolute;top:0;left:50%;width:120px;height:44px;margin-left:-60px;display:flex;justify-content:center;padding-top:5px;color:var(--ink-2)}
#over svg{width:20px;height:20px;transform:rotate(90deg)}
${OPEN}.bars-hidden #island{transform:translateX(-50%);visibility:visible}
${OPEN}.bars-hidden #island>.dk-row{display:none}
${OPEN}.bars-hidden #over{border:0;margin-bottom:0}
.over-shut.over:not(.dock-full) #over{display:block}
.over-shut #over p{display:none}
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

/* STAY: it is there as long at least, so that it can be read. CALM: nothing more heard, and the Shabad not gone on with: it goes. SLOW: a name may still have more words to come */
export const T = { STAY: 4000, CALM: 15000, CALM_JAAP: 20000, SLOW: 1400 };
const FATEH = ["ਵਾਹਿਗੁਰੂ ਜੀ ਕਾ ਖ਼ਾਲਸਾ", "ਵਾਹਿਗੁਰੂ ਜੀ ਕੀ ਫ਼ਤਹਿ"];
let now = "", since = 0, shut = false, going = 0, coming = 0;
const drawn = () => { body.classList.toggle("over", !!now); body.classList.toggle("over-shut", !!now && shut); fold.setAttribute("aria-label", shut ? "Show what is being sung" : "Fold it away"); fold.setAttribute("aria-expanded", String(!shut)); const h = shut ? 0 : box.offsetHeight; if (h) body.style.setProperty("--over", h + "px"); };
const leave = ms => { clearTimeout(going); going = setTimeout(hide, ms); };
function hide() { clearTimeout(going); clearTimeout(coming); if (!now) return; now = ""; drawn(); }
function put(kind, lines) {
  clearTimeout(coming); const id = kind + lines.join(); if (id !== now) { since = Date.now(); now = id; words.innerHTML = ""; lines.forEach(t => { const p = document.createElement("p"); p.textContent = t; words.appendChild(p); }); flog("pill", { is: kind.slice(0, -1), t: lines[0], shut: shut || undefined }); drawn(); }
}
fold.addEventListener("click", () => { shut = !shut; drawn(); });

bus.on("fm:aside", d => {
  const is = d && d.is; if (is === "fateh") { put("fateh|", FATEH); leave(T.CALM); } else if (is === "jaap") { if (now.startsWith("jaap|")) leave(T.CALM_JAAP); }
  else { clearTimeout(coming); if (now) leave(Math.max(1200, T.STAY - (Date.now() - since))); }      // the Shabad again, or other words
});
bus.on("fm:jaap", d => { if (!d || !d.t) return; clearTimeout(coming); const go = () => { put("jaap|", [d.t]); leave(T.CALM_JAAP); }; if (d.end || now === "jaap|" + d.t) go(); else coming = setTimeout(go, T.SLOW); });
bus.on("fm", x => { if (!x || !x.on) { hide(); shut = false; } });
player.addEventListener("play", hide);
