/* A place as a reader notes it: the title and the pankti under it (DESIGN 5o, SPEC 7.6) */
import { peekItem } from "gr/data.js";
/* the Angs that end in a title: only there do they reach over an Ang's end (tools/test-note.mjs counts them again) */
export const ENDS = [87, 179, 181, 190, 306, 321, 372, 373, 390, 482, 551, 593, 628, 645, 668, 748, 827, 865, 898, 961, 985, 1002, 1090, 1121, 1313, 1319, 1347];
const title = l => !!l && !!l.hdr && !l.mool, ang = k => k.startsWith("a:") ? +k.slice(2) : 0;
/* always a run of lines as they stand there, none left out between two (SPEC 7.6). above: from the last title that is no ੴ, to `end` */
const text = L => L.map(l => l.text).join("\n"), above = (L, end, ok = title) => { let a = end; while (/^ੴ/.test(L[a].text) && ok(L[a - 1])) a--; return text(L.slice(/^ੴ/.test(L[a].text) ? end : a, end + 1)); };
/* {text: his own line, by: the lines that go with it, up: they stand above, need: what has to be here before that can be said} */
export function noted(key, i, it = peekItem(key)) {
  const L = it ? it.lines : [], l = L[i], n = ang(key), out = { text: l ? l.text : "", by: "", up: false, need: null }, with_ = x => !!x && x.eid === l.eid; if (!l) return out;
  if (title(l)) {
    let j = i + 1; while (title(L[j]) && with_(L[j])) j++; if (L[j]) return with_(L[j]) ? { ...out, by: text(L.slice(i + 1, j + 1)) } : out;
    if (j < L.length || !ENDS.includes(n)) return out; const k = "a:" + (n + 1), x = peekItem(k); if (!x) return { ...out, need: k }; const p = x.lines.findIndex(y => !title(y)); return p < 0 ? out : { ...out, by: text([...L.slice(i + 1), ...x.lines.slice(0, p + 1)]) };
  }
  if (i) return title(L[i - 1]) && with_(L[i - 1]) ? { ...out, by: above(L, i - 1, x => title(x) && with_(x)), up: true } : out;
  if (!ENDS.includes(n - 1)) return out; const k = "a:" + (n - 1), x = peekItem(k); return x ? { ...out, by: above(x.lines, x.lines.length - 1), up: true } : { ...out, need: k };
}
/* as one, where a preview is small; what is long above his own line is left off, whole */
export const run = (n, short = false) => !n.by || n.up && (short || n.by.split(/\s/).length > 7) ? n.text : (n.up ? n.by + " " + n.text : n.text + " " + n.by).replace(/\n/g, " ");
