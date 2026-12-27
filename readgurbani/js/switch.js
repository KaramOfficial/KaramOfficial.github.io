/* From one reading to another: until the page has arrived there, what it still
   shows belongs to the reading before. The engine names the new reading first and
   moves the page after, and between the two History would put the old page's
   pankti in the new reading, and a scroll just made could become its place.
   (Karam, 26 December: a Sehaj Paath read at Ang 1377 "stopped" at Ang 48, where
   his other one stood.) Loaded before the engine, so it hears of the change
   first. popup-open is the engine's own word for "not being read now". */
import { bus } from "gr/util.js";
let on = false;
export const switching = () => on;
export function arrived() { if (on) set(false); }
function set(v) { on = v; document.body.classList.toggle("popup-open", v); }
/* Banis, folders and texts say themselves whose a pankti is; an Ang does not */
bus.on("ctx", id => { if (id === "free" || id.startsWith("paath:")) set(true); });
["landed", "audio:play"].forEach(ev => bus.on(ev, arrived)); bus.on("fm", f => { if (f && f.on) arrived(); });
