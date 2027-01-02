/* The end of a Bani without a goal, once it is complete: the goal's own line, whole, with its tick (DESIGN 5a, SPEC 13.3c; Karam, 30 December:
   "Like currently the goal complete"). It comes when the page is still, and nothing above it moves. */
import { bus } from "gr/util.js";
import { baniById } from "gr/config.js";
import { player } from "gr/audio.js";
import * as S from "gr/stream.js";
import * as Rounds from "rg/rounds.js";
import { ended, over, dayStart, dayState, lapsed, lenOf } from "rg/today.js";
import { dayOf } from "rg/days.js";
import { showFloat, hideFloat, placeName } from "rg/ui.js";
import { fmOn } from "gr/followme.js";
import { getHead, activeCtx } from "gr/store.js";
import * as E from "gr/engine.js";
import { timesRead } from "rg/goal.js";
import "rg/bhog.js";
import("rg/tie.js").catch(() => {}); import("rg/roll.js").catch(() => {}); import("rg/learn.js").catch(() => {}); import("rg/hukams.js").then(() => import("rg/kirtans.js")).then(() => import("rg/fold.js")).catch(() => {});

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

/* On over a Bani's end into one read partway today (SPEC 6.7; Karam, 30 December: "already read until this pankti today, go there?"): its place goes along with him,
   so where it was is said once, on the card a place has. Follow me on, it waits until that is off */
const NEAR = 12; let left = null;
const say = () => { const x = left; if (!x || fmOn()) return; left = null; const at = E.headRef(); if (activeCtx() !== "bani:" + x.id || !at || Math.abs(at.idx - x.idx) <= NEAR) return;
  showFloat([["pl-top", x.top || "Already read up to here today"], ["pl-sec", placeName("b:" + x.id)], ["pl-line", x.pv]], [["Go there", () => E.arriveIn("bani:" + x.id, "b:" + x.id, x.idx)]], 12000, "partway"); };
bus.on("into", (id, at) => { const h = getHead("bani:" + id); hideFloat("partway"); left = h && h.ts >= dayStart() && h.pv && Math.abs(h.idx - at.idx) > NEAR && !ended(id) && !over(id) ? { id, idx: h.idx, pv: h.pv } : null; if (left) setTimeout(say, 200); });
/* a Bani of the Nitnem begun today, left partway on an earlier day (SPEC 7.1c): where, said once; never its last panktis, nor one completed that day */
bus.on("anew", (id, h) => { const o = dayState(dayOf(h.ts))[id]; if (!lapsed(id, h) || !h.pv || h.idx <= NEAR || h.idx >= lenOf(id) - NEAR || o && o.done) return; left = { id, idx: h.idx, pv: h.pv, top: "You stopped here last time" }; setTimeout(say, 200); });
bus.on("fm", f => { if (!f.on) setTimeout(say, 400); }); bus.on("ctx:entered", () => { left = null; hideFloat("partway"); });
