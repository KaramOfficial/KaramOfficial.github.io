/* What is open on the page stays known while it is open (README, "Longer notes") */
import * as data from "gr/data-own.js";
export * from "gr/data-own.js";
let open = () => null; export const pageSays = f => { open = f; };
export const peekItem = key => data.peekItem(key) || (key && !key.startsWith("f:") ? open(key) : null);
export const getItem = key => { const it = peekItem(key); return it && !data.peekItem(key) ? Promise.resolve(it) : data.getItem(key); };
