/* What is open on the page is known for as long as it is open. The reader's data.js keeps the forty Angs and Banis loaded
   last; here Home and History load some too, and forty files later the open one was forgotten (Karam, 27 December, Jaap Sahib:
   "it jumped back to where I had paused"). So the engine and this app ask here (index.html's import map), and the page itself
   answers for what stands on it. A folder is built anew when it changes, so it is left to the reader. */
import * as data from "gr/data-own.js";
export * from "gr/data-own.js";
let open = () => null; export const pageSays = f => { open = f; };
/* Angs 1 and 11 came without vishraams. These are the same panktis' marks in the same source's Japji Sahib and Rehraas Sahib
   (tools/vishraams.py): a sign to a word, "-" for none. An Ang with marks of its own is left alone */
const GIVEN = {
  "a:1": "- - -; --; .--; .--; .--; ---; .-;. --; --;. --; --; --; ---; ---; --; --; -; -; -; -; -;",
  "a:11": "---,--; -.--; --.--; ----;. -.---;-. -.---;-. -.--,---; -.----;-. -.----;. ---.---;-. -----; ---.--; ---,---;-, ---,----; ----,--; -----;-. ---,----; -----; -----; -.----; - --; --.-;--. -; ---; -; --; -; -; -; -.; ---; -; --; -;",
}, NUM = /^[॥।੦-੯]+$/, HAS = /[;,.](\s|$)/;
for (const k in GIVEN) GIVEN[k] = GIVEN[k].split(" ");
function mark(l, S) {
  if (!S || l.marked || HAS.test(l.text)) return; l.marked = true; let n = 0; const give = w => NUM.test(w) ? w : (s => s && s !== "-" ? w + s : w)(S[n++]);
  l.text = l.text.split(" ").map(give).join(" "); n = 0; l.words.forEach(w => { w.word = give(w.word); });
}
const marked = it => {
  if (it && !it.given) { it.given = true; const G = GIVEN[it.key]; if (G || it.kind === "fav") it.lines.forEach((l, i) => mark(l, G ? G[i] : l.src && GIVEN[l.src.key] && GIVEN[l.src.key][l.src.idx])); }
  return it;
};
export const peekItem = key => marked(data.peekItem(key)) || (key && !key.startsWith("f:") ? open(key) : null);
export const getItem = key => { const it = peekItem(key); return it && !data.peekItem(key) ? Promise.resolve(it) : data.getItem(key).then(marked); };
