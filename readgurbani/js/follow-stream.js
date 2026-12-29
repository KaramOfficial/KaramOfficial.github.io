/* The page as Follow me sees it (README, "Longer notes") */
import { lineEl as el } from "gr/stream.js"; import { lit } from "rg/rounds.js";
export * from "gr/stream.js";
export function lineEl(key, idx) { lit(key, idx); return el(key, idx); }
