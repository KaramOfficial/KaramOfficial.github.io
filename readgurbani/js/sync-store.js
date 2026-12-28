/* What the reader's account sync sees in the store's place (the import map's scopes,
   index.html): while one Shabad is on the page, the reading it borrows still stands
   where it stood, so a look-up never travels to another device. */
export * from "gr/store.js";
export { placeFor as getHead } from "rg/shabad.js";
/* a Paath deleted here is not offered as the place another device left off at */
import { validCtxId as valid } from "gr/store.js";
import { gone } from "rg/paaths.js";
export const validCtxId = id => valid(id) && !(String(id).startsWith("paath:") && gone(id.slice(6)));
