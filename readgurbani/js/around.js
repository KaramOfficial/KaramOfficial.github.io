/* What was it: a hukam, Kirtan of its own, or a few panktis sung within a Paath? All that History decides by itself is decided here and nowhere else (HISTORY.md; Karam, 30 December: "It's should be an
   intelligent decision"). Nothing here keeps, draws or listens: it is given what was heard and the sittings around it, and says what that was. What he says by hand is never asked again. */
export const RULE = {
  HALF: 18e5,        // a hukam follows a Bhog within half an hour
  SUNG: 90e3,        // Kirtan is sung this long at least: in his logs the shortest real one is over two minutes, the longest taken for one by mistake 69 seconds
  SHABAD: 30e3,      // one Shabad of it: under this it was a pankti from another Shabad
  REST: 12e4,        // sung again within two minutes, it is the same singing
  PAUSE: 6e5,        // the next Shabad within ten minutes is the same Kirtan
  READ: 8,           // so many panktis read right before or right after say that the Paath stood there
  BEFORE: 18e5,      // ... in a sitting that was still going half an hour before
  AFTER: 864e5,      // ... or one that went on from there within a day
  GAP: 3,            // a title or a pankti not heard between them is no gap
};

/* a hukam: one Shabad, read and not sung, its end heard, and two of three: half of it, Fateh after its end, its beginning again after its end */
export const hukam = s => !!s.end && !s.sung && (s.heard >= s.of * 0.5) + !!s.fateh + !!s.again >= 2;
/* the Bhog it followed: bhogs [{id, t: when, from: its Japji Sahib's end or the Bhog's own, has: a hukam already}] */
export const afterBhog = (t, bhogs) => { const b = bhogs.find(b => b.t <= t && t - b.from <= RULE.HALF && !b.has); return b ? b.id : ""; };

/* how many panktis were read without a gap up to a place, or on from it. at: {key, idx}; it goes over an Ang's edge */
const step = (key, n) => /^a:/.test(key) ? "a:" + (+key.slice(2) + n) : "";
export function reach(sits, at, dir) {
  const of = key => sits.flatMap(s => s.items && s.items[key] ? s.items[key].r.map(([a, b]) => [a, b, s.items[key].n]) : []); let { key, idx } = at, n = 0, miss = 0;
  for (let k = 0; key && k < 3 && n < 40; k++) {
    const R = of(key); if (!R.length) break; const len = Math.max(...R.map(r => r[2] || r[1] + 1)); let i = k ? dir > 0 ? 0 : len - 1 : idx + dir;
    for (; i >= 0 && i < len && miss <= RULE.GAP; i += dir) if (R.some(([a, b]) => i >= a && i <= b)) { n++; miss = 0; } else miss++;
    if (miss > RULE.GAP) break; key = step(key, dir);
  }
  return n;
}
/* sung long enough to be Kirtan at all; soon after a Kirtan of its own one Shabad's length is enough. ago: since that one ended */
export const kirtan = (ms, ago = Infinity) => ms >= (ago <= RULE.PAUSE ? RULE.SHABAD : RULE.SUNG);
/* where it belongs. x: {g: the reading it was sung in, t, e, first, last: its panktis from and to, shabads}; sits: History's sittings. The reading's name when it was sung at that reading's own place, with reading
   before or after it there; "" for Kirtan of its own: elsewhere, or several Shabads in a row */
export function within(x, sits) {
  if (x.shabads > 1) return ""; const near = g => { const own = sits.filter(s => s.g === g), was = own.filter(s => s.start <= x.t && s.end >= x.t - RULE.BEFORE), on = own.filter(s => s.end > x.e && s.start < x.e + RULE.AFTER); return [reach(was, x.first, -1) >= RULE.READ, reach(on, x.last, 1) >= RULE.READ]; };
  const [a, b] = near(x.g); if (a || b) return x.g;
  return [...new Set(sits.map(s => s.g))].find(g => g !== x.g && /^paath:/.test(g) && near(g).every(Boolean)) || "";  // looked at in a page of its own, in the middle of a Paath
}
/* the same Kirtan as the one before it? w, x: {t, e}; read: panktis read on from the first in between */
export const goesOn = (w, x, read) => x.t - w.e <= RULE.PAUSE && x.t >= w.t && read < RULE.READ;
