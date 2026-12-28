/* From one reading to another: until the page has arrived there, what it still shows belongs to the reading before (README, "Longer notes"). Loaded
   before the engine, so it hears of the change first. popup-open is the engine's own word for "not being read now". */
import { bus } from "gr/util.js";
let on = false;
export const switching = () => on;
export function arrived() { if (on) set(false); }
function set(v) { on = v; document.body.classList.toggle("popup-open", v); }
/* Banis, folders and texts say themselves whose a pankti is; an Ang does not */
bus.on("ctx", id => { if (id === "free" || id.startsWith("paath:")) set(true); });
["landed", "audio:play"].forEach(ev => bus.on(ev, arrived)); bus.on("fm", f => { if (f && f.on) arrived(); });
