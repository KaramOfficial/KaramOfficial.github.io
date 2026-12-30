/* The end of a Bani without a goal, once it is complete: the goal's own line, whole, with its tick (DESIGN 5a, SPEC 13.3c; Karam, 30 December:
   "Like currently the goal complete"). It comes when the page is still, and nothing above it moves. */
import { bus } from "gr/util.js";
import { baniById } from "gr/config.js";
import { player } from "gr/audio.js";
import * as S from "gr/stream.js";
import * as Rounds from "rg/rounds.js";
import { ended } from "rg/today.js";
import { timesRead } from "rg/goal.js";

let t = 0;
function draw() {
  t = 0; S.stream.sections.forEach(s => {
    if (!s.key.startsWith("b:") || Rounds.on(s.key)) return; const k = s.key.slice(2), n = Rounds.standing() || !ended(k) ? 0 : timesRead(k); let el = s.el.querySelector(":scope > .reached"); if (!n) { if (el) el.remove(); return; }
    const b = baniById(k), says = `<b>${b.pa}</b><b class="rd" data-bani="${k}">${Rounds.saysDone(n)}</b><svg aria-hidden="true"><use href="#i-check"/></svg>`, fresh = !el;
    if (fresh) { const d = document.createElement("div"); d.innerHTML = S.sepHTML(s.item); el = d.firstChild; el.removeAttribute("id"); el.classList.add("round", "reached"); el.style.setProperty("--day", 0); }
    const x = el.querySelector(".ang-sep-label"); if (x.dataset.t !== says) { x.dataset.t = says; x.innerHTML = says; el.setAttribute("aria-label", b.en + ", " + Rounds.saysDone(n)); }
    if (fresh) { S.keepAnchor(() => s.el.appendChild(el), S.lineAtY(innerHeight * 0.35)); void el.offsetWidth; el.style.setProperty("--day", 1); }
  });
}
const soon = (ms = 700) => { clearTimeout(t); t = setTimeout(draw, ms); };
addEventListener("scroll", () => { if (t) soon(); }, { passive: true });
bus.on("complete", () => soon(player.paused ? 60 : 0)); ["goal", "end", "stream:changed"].forEach(ev => bus.on(ev, () => soon(200))); soon(200);
