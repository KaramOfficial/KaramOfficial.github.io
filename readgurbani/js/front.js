/* What an opening shows first is here already (SPEC 10.7; README, "Longer notes") */
import { ls, bus } from "gr/util.js";
import { getItem, peekItem } from "gr/data.js";
import { headKey } from "gr/store.js";
import { noted } from "rg/note.js";
const MOST = 40; let kept = ls.get("rg-front", null), saveT = 0; if (!kept || typeof kept !== "object" || Array.isArray(kept)) kept = {};
const save = () => { clearTimeout(saveT); saveT = 0; ls.set("rg-front", kept); };
/* k: the text's key and the pankti; kept: its words, their pankti, the lines noted with it (note.js), 3 where those stand above, 2 where not. 1 and 0, from before r1.126: only his own is shown. A folder's (f:) only while it begins as pv */
export const textOf = (k, pv) => { const x = kept[k]; return Array.isArray(x) && typeof x[0] === "string" && x[1] >= 0 && (k[0] !== "f" || pv && x[0].startsWith(pv.replace(/ …$/, ""))) ? x[2] && x[3] < 2 ? x.slice(0, 2) : x : null; };
export function keepText(k, text, j, by = "", up = false) {
  const x = [text, j, by, up ? 3 : 2]; if (String(kept[k]) === String(x)) return; delete kept[k]; kept[k] = x;
  const all = Object.keys(kept); all.slice(0, Math.max(0, all.length - MOST)).forEach(x => delete kept[x]); if (!saveT) saveT = setTimeout(save, 1500);
}
/* the place of each reading as it moves: the pankti the next opening shows */
const moved = new Map(); let moveT = 0;
function settle() { clearTimeout(moveT); moveT = 0; moved.forEach(h => { const n = noted(headKey(h), h.idx); if (n.text && !n.need) keepText(headKey(h) + "/" + h.idx, n.text, h.idx, n.by, n.up); }); moved.clear(); }
bus.on("head", (id, h) => { if (!h) return; moved.set(id, h); if (!moveT) moveT = setTimeout(settle, 2000); });
export const flush = () => { if (moved.size) settle(); if (saveT) save(); };

/* later: one at a time, once the app stands and has a moment */
const queue = []; let ready = false, busy = false;
const idle = f => typeof requestIdleCallback === "function" ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 60);
function next() { if (busy || !ready) return; let x; while ((x = queue.shift()) && !x.el.isConnected); if (!x) return; busy = true; idle(() => Promise.resolve().then(() => x.el.isConnected && x.f()).catch(() => {}).then(() => { busy = false; next(); })); }
export function later(el, f) { queue.push({ el, f }); next(); }
const go = () => { if (!ready) { ready = true; next(); } }; bus.on("booted", () => setTimeout(go, 300)); setTimeout(go, 8000);
export const load = key => getItem(key).catch(() => null);
