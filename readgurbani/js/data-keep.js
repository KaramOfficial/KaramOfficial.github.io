/* What is open on the page stays known while it is open (README, "Longer notes") */
import * as data from "gr/data-own.js";
export * from "gr/data-own.js";
import { paNum } from "gr/util.js";
let open = () => null; export const pageSays = f => { open = f; };
/* a folder comes from what is kept of it (folders.js) */
let F; const fold = () => import("rg/folders.js").then(m => F = m); setTimeout(() => fold().catch(() => {}), 6000);
export const forgetItem = k => { if (F) F.forget(k); data.forgetItem(k); };
export const peekItem = k => !k ? null : k[0] === "f" ? F && F.peek(k) || data.peekItem(k) : data.peekItem(k) || open(k);
export const getItem = k => { if (k[0] === "f") return fold().then(m => m.item(k), () => data.getItem(k)); const it = peekItem(k); return it && !data.peekItem(k) ? Promise.resolve(it) : data.getItem(k); };
/* a Vaar goes by its own number, not by its file's */
export const textTitle = id => { const t = data.textTitle(id), m = /Vaar (\d+)/.exec(t.en); if (m) t.pa = t.pa.replace(/[੦-੯]+$/, paNum(m[1])); return t; }, itemPlace = k => k[0] === "t" ? textTitle(k.slice(2)).pa : data.itemPlace(k);
