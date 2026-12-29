/* A place as a reader notes it in a notebook: the title and the pankti under it (DESIGN 5o, SPEC 7.6; Karam, 29 December) */
import { peekItem } from "gr/data.js";
/* the Angs that end in a title: only there, and on the Ang after, does the pair reach over an Ang's end (tools/test-note.mjs counts them again) */
export const ENDS = [87, 179, 181, 190, 306, 321, 372, 373, 390, 482, 551, 593, 628, 645, 668, 748, 827, 865, 898, 961, 985, 1002, 1090, 1121, 1313, 1319, 1347];
const title = l => !!l && !!l.hdr && !l.mool, ang = k => k.startsWith("a:") ? +k.slice(2) : 0;
/* of a run of titles, the one a pankti goes by: the last, and ੴ ਸਤਿਗੁਰ ਪ੍ਰਸਾਦਿ only where there is no other */
const last = (L, end) => { let a = end; while (title(L[a - 1])) a--; for (let i = end; i >= a; i--) if (!/^ੴ/.test(L[i].text)) return L[i].text; return L[end].text; };
/* {text: his own line, by: the one that goes with it, up: it stands above, need: what has to be here before that can be said} */
export function noted(key, i, it = peekItem(key)) {
  const L = it ? it.lines : [], l = L[i], n = ang(key), out = { text: l ? l.text : "", by: "", up: false, need: null }, with_ = x => !!x && x.eid === l.eid; if (!l) return out;
  if (title(l)) {
    let j = i; while (title(L[j]) && with_(L[j])) j++; if (L[j]) return with_(L[j]) ? { ...out, by: L[j].text } : out;
    if (!ENDS.includes(n)) return out; const k = "a:" + (n + 1), x = peekItem(k); if (!x) return { ...out, need: k }; const p = x.lines.find(y => !title(y)); return p ? { ...out, by: p.text } : out;
  }
  if (i) return title(L[i - 1]) && with_(L[i - 1]) ? { ...out, by: last(L, i - 1), up: true } : out;
  if (!ENDS.includes(n - 1)) return out; const k = "a:" + (n - 1), x = peekItem(k); return x ? { ...out, by: last(x.lines, x.lines.length - 1), up: true } : { ...out, need: k };
}
/* the two run on as one, where a preview is small. His own line is never pushed out: a title above it is left off where there is one short row, and when it is long */
export const run = (n, short = false) => !n.by || n.up && (short || n.by.split(" ").length > 7) ? n.text : n.up ? n.by + " " + n.text : n.text + " " + n.by;
