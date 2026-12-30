/* A place that came from another device (README, "Longer notes") */
import { bus } from "gr/util.js";
import { activeCtx, headKey, clearView } from "gr/store.js";
import { lineEl } from "gr/stream.js";
import { itemPlace } from "gr/data.js";
import * as E from "gr/engine.js";
import { goThere } from "gr/sync.js";
import { showFloat, holdHand } from "rg/ui.js";
import { switching } from "rg/switch.js";

const came = {};                                                  // reading -> the place that came, until the page has shown it
/* where it is read: from the top of the page to a little past its middle */
export function onPage(key, idx) { const el = lineEl(key, idx), r = el && el.getBoundingClientRect(); return !!r && r.top > 20 && r.top < innerHeight * 0.55; }
/* a pankti was pressed: the page goes to it, unless it is there already */
export async function toPankti(key, idx) { if (onPage(key, idx)) return; clearView(activeCtx()); await E.land(key, idx, { mark: true }); }
/* back to the page from another screen: the reader's own "Go there", with its Undo */
export function toLatest() { const a = came[activeCtx()]; if (a && !onPage(a.key, a.idx)) goThere(); }

/* on the way to another reading: no hand, and nothing saved, until the page is there (switch.js) */
let free = null;
bus.on("ctx", () => { if (switching()) { E.app.landingUntil = Infinity; free = holdHand(); } });
["landed", "audio:play", "fm"].forEach(ev => bus.on(ev, () => { if (switching()) return; if (free) free(); free = null; if (E.app.landingUntil === Infinity) E.app.landingUntil = 0; }));
bus.on("landed", (key, idx) => { const a = came[activeCtx()]; if (a && a.key === key && a.idx === idx) delete came[activeCtx()]; });
bus.on("head", (id, h, o) => {
  if (o && o.remote) { if (E.app.placeless(id, h.idx, h.ts)) { delete came[id]; return; }      // a Bani completed there: nothing to go back to
    came[id] = { key: headKey(h), idx: h.idx }; return; }
  const a = came[id]; if (!a) return; delete came[id];
  if (!(o && o.follow) || document.body.dataset.screen === "read" && lineEl(a.key, a.idx) && onPage(a.key, a.idx)) return;   // a jump keeps its own way back
  showFloat("Your other device was at " + itemPlace(a.key), [["Go there", () => E.arriveIn(id, a.key, a.idx)]], 12000, "place");
});
