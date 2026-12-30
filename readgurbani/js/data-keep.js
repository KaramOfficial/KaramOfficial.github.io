/* What is open on the page stays known while it is open (README, "Longer notes") */
import * as data from "gr/data-own.js";
export * from "gr/data-own.js";
import { paNum } from "gr/util.js";
let open = () => null; export const pageSays = f => { open = f; };
export const peekItem = key => data.peekItem(key) || (key && !key.startsWith("f:") ? open(key) : null);
export const getItem = key => { const it = peekItem(key); return it && !data.peekItem(key) ? Promise.resolve(it) : data.getItem(key); };
/* a Vaar goes by its own number, not by its file's */
export const textTitle = id => { const t = data.textTitle(id), m = /Vaar (\d+)/.exec(t.en); if (m) t.pa = t.pa.replace(/[੦-੯]+$/, paNum(m[1])); return t; }, itemPlace = k => k[0] === "t" ? textTitle(k.slice(2)).pa : data.itemPlace(k);
