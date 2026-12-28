/* What one Shabad is, from the lines alone (DESIGN 5f). F: the lines around it as
   { key, idx, text, hdr }, in reading order; at: which of them was searched for.
   Returns [first, last] in F.
   - A Shabad runs from its title to the next title. Where the next one has no title
     of its own, it ends at its double number (॥੪॥੩॥).
   - In a Vaar, Sukhmani Sahib and wherever saloks lead up to a pauri, astpadi or
     chhant, those saloks and that pauri are read as one.
   - Saloks that stand by themselves (Kabir Ji, Farid Ji, Guru Tegh Bahadur Ji), and
     what is longer than a hundred panktis under one title (Japji Sahib, Anand
     Sahib), are taken a salok or a pauri at a time.
   cut: { start, end } where F stops before the Granth or the Bani does. */
export const LONG = 100;
const NUM = "॥\\s*[੦-੯]+\\s*", VERSE = new RegExp(NUM + "॥\\s*$"), DOUBLE = new RegExp(NUM + NUM + "॥[^॥]*$|" + NUM + NUM + "॥\\s*$");
const toks = t => t.replace(/[॥।;,.੦-੯0-9]/g, " ").split(/\s+/).filter(Boolean);
const SALOK = new Set("ਸਲੋਕ ਸਲੋਕੁ ਸਲੋਕਾ ਮਃ ਮਹਲਾ ਡਖਣੇ ਡਖਣਾ ਦੋਹਰਾ ਦੋਹਾ ਪਹਿਲਾ ਦੂਜਾ ਤੀਜਾ ਚਉਥਾ ਪੰਜਵਾ ਮਰਦਾਨਾ".split(" ")), PAURI = new Set("ਪਉੜੀ ਪਵੜੀ ਅਸਟਪਦੀ ਛੰਤੁ ਛੰਤ ਨਵੀ ਮਃ ਮਹਲਾ".split(" "));
function kind(title) {
  const w = toks(title); if (!w.length) return "";
  if (w.some(x => /^(ਪਉੜੀ|ਪਵੜੀ|ਅਸਟਪਦੀ|ਛੰਤੁ?)$/.test(x)) && w.every(x => PAURI.has(x))) return "pauri";
  return w.every(x => SALOK.has(x)) ? "salok" : "";
}
export const isT = l => l.hdr || l.text.startsWith("ੴ");               // a title, or the ੴ over or under one
/* what a title at s leads into: "salok" and "pauri" are read together (a Vaar), "saloks" stand by themselves */
export function leadsTo(F, s) { let e = s; while (F[e + 1] && isT(F[e + 1])) e++; while (e > s && (!F[e].hdr || F[e].text.startsWith("ੴ"))) e--; return kind(F[e].text) || (/ਸਲੋਕ/.test(F[e].text) ? "saloks" : ""); }
export function shabadRange(F, at, cut = {}) {
  const T = p => isT(F[p]);
  const starts = p => p === 0 || F[p].group || T(p) && !T(p - 1) || !T(p) && !T(p - 1) && DOUBLE.test(F[p - 1].text);
  const first = p => { while (!starts(p)) p--; return p; }, last = p => { p++; while (p < F.length && !starts(p)) p++; return p - 1; };
  const kindAt = s => T(s) ? leadsTo(F, s) : "";
  let a = first(at), b = last(at), k = kindAt(a);
  if (k === "salok") {
    let e = b, n = 0; while (e + 1 < F.length && n++ < 12 && kindAt(e + 1) === "salok") e = last(e + 1);
    if (e + 1 < F.length && kindAt(e + 1) === "pauri") { b = last(e + 1); k = "pauri"; }
  }
  if (k === "pauri") for (let n = 0; a > 0 && n < 12; n++) { const s = first(a - 1); if (kindAt(s) !== "salok") break; a = s; }
  if (k !== "pauri" && (b - a + 1 > LONG || k.startsWith("salok") && !DOUBLE.test(F[b].text) || a === 0 && cut.start || b === F.length - 1 && cut.end)) {
    const lo = a, hi = b; let s = at, e = at;
    while (s > lo && !VERSE.test(F[s - 1].text) && !T(s - 1)) s--;
    while (s > lo && T(s - 1)) s--;
    while (e < hi && (T(e) || !VERSE.test(F[e].text))) e++;
    return [s, e];
  }
  return [a, b];
}
