/* The page as Follow me sees it: the reader's own stream, told to the rounds first (rounds.js). The light runs a word or
   two ahead of what was heard, so it is the first over a round's end: the next round has to be the real one before it is lit.
   Only gr/followme.js gets this in place of the reader's stream.js (the import map's scopes, index.html). */
import { lineEl as el } from "gr/stream.js"; import { lit } from "rg/rounds.js";
export * from "gr/stream.js";
export function lineEl(key, idx) { lit(key, idx); return el(key, idx); }
