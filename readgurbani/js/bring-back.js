/* For three days, once: r1.43 to r1.46 could stop following a Bani read by hand after the voice was paused, and its place
   stayed at the pause (data-keep.js). What was read is in History all the same. Where that goes on well past the place,
   the way there is offered. Goes out of the app after 30 December 2026. */
import { ls, cleanText } from "gr/util.js";
import { baniById } from "gr/config.js";
import { getItem } from "gr/data.js";
import { getHead } from "gr/store.js";
import { sessions } from "gr/history.js";
import * as E from "gr/engine.js";
import { showFloat, flung } from "rg/ui.js";
import { read } from "rg/screens.js";
import { closed } from "rg/today.js";
const FROM = Date.UTC(2026, 11, 27, 16, 45);
export async function bringBack() {
  const told = ls.get("rg-back", 0) || 0; if (told > 2) return;
  for (const s of sessions().filter(s => s.end > FROM).sort((a, b) => b.end - a.end)) for (const key of Object.keys(s.items || {})) {
    const id = key.slice(2), b = key.startsWith("b:") && baniById(id), h = b && getHead("bani:" + id); if (!h || !(h.ts > 1)) continue;
    const on = closed(s.items[key].r.map(x => [...x]), 40).find(([x, y]) => h.idx >= x - 3 && y - h.idx > 25), it = on && await getItem(key).catch(() => null); if (!it || on[1] > it.lines.length - 6) continue;
    ls.set("rg-back", told + 1);
    showFloat([["pl-top", "You had read on to here"], ["pl-sec", b.pa], ["pl-line", cleanText(it.lines[on[1]].text)]], [["Go there", () => { ls.set("rg-back", 9); read(async () => { await E.arriveIn("bani:" + id, key, on[1]); flung(); }); }]], 0, "back");
    return;
  }
}
