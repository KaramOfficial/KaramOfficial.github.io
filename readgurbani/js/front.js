/* What an opening shows first is here already (SPEC 10.7). Home shows one pankti of each reading, and had every one of those
   Banis and Angs loaded for it: eleven texts, Sukhmani Sahib among them, before the first of them was read (since r1.1).
   So the panktis themselves are kept, and what is not on the screen waits until the app stands. */
import { ls, bus } from "gr/util.js";
import { getItem, peekItem } from "gr/data.js";
import { headKey } from "gr/store.js";
const MOST = 40; let kept = ls.get("rg-front", null), saveT = 0; if (!kept || typeof kept !== "object" || Array.isArray(kept)) kept = {};
const save = () => { clearTimeout(saveT); saveT = 0; ls.set("rg-front", kept); };
/* k: the text's key and the pankti; what is kept: its words, and the pankti they are (a reading not begun shows a later one) */
export const textOf = k => { const x = kept[k]; return Array.isArray(x) && typeof x[0] === "string" && x[1] >= 0 ? x : null; };
export function keepText(k, text, j) {
  const was = kept[k]; if (k.startsWith("f:") || was && was[0] === text && was[1] === j) return; delete kept[k]; kept[k] = [text, j];
  const all = Object.keys(kept); all.slice(0, Math.max(0, all.length - MOST)).forEach(x => delete kept[x]); if (!saveT) saveT = setTimeout(save, 1500);
}
/* the place of each reading as it moves: the pankti the next opening shows */
const moved = new Map(); let moveT = 0;
function settle() { clearTimeout(moveT); moveT = 0; moved.forEach(h => { const it = peekItem(headKey(h)), l = it && it.lines[h.idx]; if (l) keepText(headKey(h) + "/" + h.idx, l.text, h.idx); }); moved.clear(); }
bus.on("head", (id, h) => { if (!h) return; moved.set(id, h); if (!moveT) moveT = setTimeout(settle, 2000); });
export const flush = () => { if (moved.size) settle(); if (saveT) save(); };

/* ---------- later: one at a time, once the app stands and has a moment ---------- */
const queue = []; let ready = false, busy = false;
const idle = f => typeof requestIdleCallback === "function" ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 60);
function next() { if (busy || !ready) return; let x; while ((x = queue.shift()) && !x.el.isConnected); if (!x) return; busy = true; idle(() => Promise.resolve().then(() => x.el.isConnected && x.f()).catch(() => {}).then(() => { busy = false; next(); })); }
export function later(el, f) { queue.push({ el, f }); next(); }
const go = () => { if (!ready) { ready = true; next(); } }; bus.on("booted", () => setTimeout(go, 300)); setTimeout(go, 8000);
export const load = key => getItem(key).catch(() => null);
