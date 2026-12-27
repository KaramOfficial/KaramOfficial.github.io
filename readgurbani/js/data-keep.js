/* What is open on the page is known for as long as it is open. The reader's data.js keeps the forty Angs and Banis it
   loaded last, and all that follows a reader asks it for the open one: its place, the lit pankti, where Play begins, what
   was read. In the reader nothing but reading loads any. Here Home and History do too, and what they load can arrive a
   while after they were left: forty files later the open Bani was forgotten, and all of it stood still without a word.
   (Karam, 27 December, Jaap Sahib: "it jumped back to where I had paused".) So the engine and this app ask here
   (index.html's import map), and the page itself answers for what stands on it. A folder is built anew when it changes, so
   it is left to the reader. */
import * as data from "gr/data-own.js";
export * from "gr/data-own.js";
let open = () => null; export const pageSays = f => { open = f; };
export const peekItem = key => data.peekItem(key) || (key && !key.startsWith("f:") ? open(key) : null);
export const getItem = key => { const it = peekItem(key); return it && !data.peekItem(key) ? Promise.resolve(it) : data.getItem(key); };
