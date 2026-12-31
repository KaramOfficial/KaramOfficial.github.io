/* The end of a Sehaj Paath (DESIGN 5l, SPEC 15.8 to 15.10; Karam, 30 December, of a Bhog: "Should know about it and not take Sehaj Paath back to Japuji Sahib should mark it
   complete"). One idea: a Paath's end is as a Bani's. It is complete by the same signs (13.3), and the page goes on from it into Japji Sahib, a reading of its own. */
import { bus, ls, previewText } from "gr/util.js";
import { getItem, peekItem } from "gr/data.js";
import { activeCtx, setActiveCtx, getHead, setHead, headKey, clearView, getPaaths } from "gr/store.js";
import { player } from "gr/audio.js";
import * as S from "gr/stream.js";
import * as E from "gr/engine.js";
import { fmOn } from "gr/followme.js";
import * as One from "rg/shabad.js";
import { arrived } from "rg/switch.js";
import { put, done, gone, nameOf, under, when, paathState } from "rg/paaths.js";
import { sessions } from "gr/history.js";
import { showFloat } from "rg/ui.js";

const END = "a:1430", BHOG = 1426;  // Salok Mahalla 9 begins on Ang 1426
const paath = () => { const c = activeCtx(); return c.startsWith("paath:") && !One.viewing() ? c.slice(6) : ""; };
const count = k => { const it = peekItem(k); return it ? it.lines.length : 0; };
const place = (k, i) => { const l = (peekItem(k) || { lines: [] }).lines[i]; return l && { mode: k[0] === "a" ? "ang" : "bani", item: k[0] === "a" ? +k.slice(2) : k.slice(2), idx: i, start: l.start, t: l.start, ts: Date.now(), pv: previewText(l.text) }; };
S.stream.onto = k => k === END && (id => id && (!done(id) || id === now))(paath()) ? "b:japji" : null;  // one that was Sampooran before is only looked at

/* said once Follow me is off, as nothing covers what it follows */
let said = null, now = "", leapt = false;  // now: completed since the app was opened. leapt: its last panktis reached by a jump, not by reading
const say = () => { const id = said; if (!id || fmOn()) return; said = null; if (done(id)) { showFloat(nameOf(id) + " is Sampooran", [["Undo", () => put(id, { d: 0 })]], 8000, "paath"); bus.emit("sampooran:said", id); } };
bus.on("fm", f => { if (!f || !f.on) setTimeout(say, 400); });
function finish(id) { if (!id || leapt || done(id) || gone(id)) return; now = id; put(id, { d: Date.now() }); said = id; bus.emit("sampooran", id); setTimeout(say, 200); }

/* its last pankti followed, or spoken by the voice */
const last = (k, i) => k === END && count(END) > 0 && i >= count(END) - 1;
bus.on("fm:at", a => { if (a && !a.held && last(a.key, a.idx)) finish(paath()); });
/* or whole on the page where that rests, having come there by reading on */
let t = 0;
function rest() {
  const id = paath(), n = count(END), el = id && n && !done(id) && E.handReading() && !document.body.classList.contains("sheet-open") && S.lineEl(END, n - 1); if (!el) return;
  const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.bottom <= innerHeight - Math.max(110, innerHeight / 7)) { E.takeReadingNow(); finish(id); }
}
addEventListener("scroll", () => { if (!paath()) return; clearTimeout(t); t = setTimeout(rest, 400); }, { passive: true });

/* on into Japji Sahib, by hand, Follow me or the voice: the Paath stays at its last pankti, and what comes is that Bani's own */
bus.on("bhog", at => {
  const id = paath(), h = id && getHead("paath:" + id), to = "bani:" + at.key.slice(2), here = place(at.key, at.idx); if (!h || !here) return;
  if (h.item === 1430) { setHead("paath:" + id, place(END, count(END) - 1), { follow: true }); finish(id); }
  bus.emit("into", at.key.slice(2), at); clearView("paath:" + id); setActiveCtx("free"); setActiveCtx(to); setHead(to, here, { follow: true }); arrived();
});

/* Sampooran, a Paath stays at its end: an Ang opened from there is read in Default, not in it */
const kept = new Set(getPaaths().list.map(p => p.id).filter(id => { const h = getHead("paath:" + id); return h && h.item >= BHOG; }));
bus.on("head", (c, x, o) => {
  if (!c.startsWith("paath:")) return; const id = c.slice(6), h = getHead(c); if (c === activeCtx() && !(o && o.follow)) leapt = !!h && h.item === 1430 && h.idx >= count(END) - 3 && (leapt || !kept.has(id)); if (h && h.item >= BHOG) kept.add(id); else if (o && o.follow) kept.delete(id);
  if (h && c === activeCtx() && !player.paused && player.key === END && last(headKey(h), h.idx)) finish(id);
});
bus.on("landed", () => {
  const id = paath(), h = id && getHead(), end = place(END, count(END) - 1); if (!h || h.item >= BHOG || !done(id) || !kept.has(id)) return; const old = getHead("free"), here = { ...h };
  getItem(END).then(() => { setHead("paath:" + id, end || place(END, count(END) - 1), { follow: true }); clearView("paath:" + id); });
  setActiveCtx("free"); if (old && old.ts > 1) E.noteJumpFrom({ key: headKey(old), idx: old.idx }, "free"); setHead("free", here); arrived();
});

/* one read to its end before this app knew of it, or elsewhere (Karam, 30 December: "auto mark my ... Sehaj Paath as Sampooran now based on history"): its newest sitting that read on over the last
   pankti of Ang 1430, five of them in a row at least, so not one looked at; and nothing read in it after that past the Japji Sahib that follows a Bhog. What he said of it later stands: an Undo is for good */
const TAIL = 5, JAPJI = 8;
function ends(id) {
  const L = sessions().filter(s => s.g === "paath:" + id && !("live" in s)), at = L.findIndex(s => { const x = s.items[END]; return x && x.n && x.r.some(([a, b]) => b >= x.n - 2 && b - a >= TAIL - 1); }); if (at < 0) return 0; const s = L[at];
  if (L.slice(0, at).some(s => Object.keys(s.items).some(k => k[0] === "a" && +k.slice(2) > JAPJI && +k.slice(2) < BHOG))) return 0; const said = paathState()[id]; return said && said.t > s.end ? 0 : s.end;
}
/* looked at once, and again only when a sitting or a Paath has come or gone: its sum says so, whatever device it came from */
const LOOKED = "rg-looked"; let sum = ls.get(LOOKED, "");
async function back() {
  if (fmOn() || !player.paused || document.body.dataset.screen === "read") return; const U = under(), now = sessions().filter(s => !("live" in s)).reduce((n, s) => (n + (s.w || s.end)) % 1e15, 0) + " " + U.map(p => p.id).join(); if (now === sum) return; let whole = true;
  for (const p of under()) {
    const t = ends(p.id), c = "paath:" + p.id; if (!t) continue; if (!await getItem(END).catch(() => null)) { whole = false; continue; } if (done(p.id)) continue; const h = getHead(c), was = h && { ...h }, open = activeCtx() === c, moved = !h || h.item < BHOG; if (open) setActiveCtx("free");
    if (moved) { setHead(c, place(END, count(END) - 1), { follow: true }); clearView(c); } kept.add(p.id); put(p.id, { d: t });
    showFloat(p.name + " is Sampooran, read to its end on " + when(t), [["Undo", () => { put(p.id, { d: 0 }); if (moved) { was ? setHead(c, was, { follow: true }) : E.unassign(p.id, null); clearView(c); } if (open) setActiveCtx(c); }]], 12000, "paath-" + p.id);
  }
  if (whole) { sum = now; ls.set(LOOKED, sum); }
}
let look = 0; const later = ms => { clearTimeout(look); look = setTimeout(back, ms); }; later(2500); bus.on("history", () => later(3000)); new MutationObserver(() => later(1500)).observe(document.body, { attributes: true, attributeFilter: ["data-screen"] });
