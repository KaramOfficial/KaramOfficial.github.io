/* Listening on an iPhone or iPad (SPEC 3.7; Karam, 30 December: "Maybe build it into this app and auto choose that based on detected iphone").
   Follow me and Search ask the browser for Punjabi. Apple has none, so every browser there refuses before it listens, in the same words it
   uses for a phone with Dictation off. This stands between them and the browser's own listening: it asks for Punjabi once, goes on in Hindi,
   and hands the words on in Gurmukhi (hindi.js), in the shape the phones they were built for send them. Neither knows of it. Not loaded elsewhere. */
import { bus, ls } from "gr/util.js";
import { flog } from "gr/fmlog.js";
import { fmListenWith } from "gr/followme.js";
import { showFloat } from "rg/ui.js";
import { gurmukhi, heardWords } from "rg/hindi.js";

const KEEP = 7, LONG = 12, STILL = 1500, GAP = 900;      // the last words of a long phrase left open, from how many on; ms a word has stood unchanged; ms of quiet after which a new beginning is one
const CUT = 75000, DEAF = 15000, SOON = 1000, NO = "service-not-allowed";
const body = document.body, following = () => body.classList.contains("fm-on"), app = () => navigator.standalone === true || !!(window.matchMedia && matchMedia("(display-mode: standalone)").matches);
const os = () => (/(?:iPhone|iPad|CPU)[^)]*? OS [\d_]+|Mac OS X/.exec(navigator.userAgent) || [""])[0] + " " + (/(?:Version|CriOS|FxiOS|EdgiOS)\/[\d.]+/.exec(navigator.userAgent) || [""])[0];      // Punjabi is asked for again when the phone is updated
const say = m => showFloat(m, [], 20000, "ear"), log = (ev, d) => { if (following()) flog(ev, d); };
const WHY = () => app() ? "This iPhone doesn't let the Home Screen app listen. Open ReadGurbani in Safari and tap the mic there. If it's the same, turn on Dictation: Settings, General, Keyboard, Enable Dictation."
  : "Listening is off on this iPhone. Turn on Dictation: Settings, General, Keyboard, Enable Dictation. Then tap the mic again.";
const SILENT = "Nothing heard yet. If you are reciting, swipe the browser away, open it again and tap the mic: some iPhones stop passing the sound on after the first time.";

let told = -1e12;
export function hearHindi(apple = true) {
  const Native = window.SpeechRecognition || window.webkitSpeechRecognition; if (!Native) return;
  class Hindi {
    constructor() { this.out = []; this.open = null; this.raw = ""; this.at = 0; this.got = false; this.n = null; this.gone = false; }
    /* away from the page nothing may listen, and an iPhone calls that a microphone refused: it begins when the page is back */
    start() { if (apple && document.hidden) { const f = () => { if (document.hidden) return; document.removeEventListener("visibilitychange", f); if (!this.gone) try { this.start(); } catch { this.tell("error", { error: "network" }); this.tell("end", {}); } }; document.addEventListener("visibilitychange", f); return; } this.ask(!apple || ls.get("ear-pa-v1", "") === os() ? "hi-IN" : "pa-IN"); }
    tell(k, ev) { const f = this["on" + k]; if (f) f.call(this, ev); }
    ask(lang, refused = false) {
      const n = this.n = new Native(), t0 = Date.now(); let err = "", on = false; n.lang = lang; n.continuous = n.interimResults = true; n.maxAlternatives = 1; const mine = f => ev => { if (this.n === n) f(ev || {}); };
      n.onstart = mine(ev => { on = true; this.at = Date.now(); if (refused) ls.set("ear-pa-v1", os()); log("hindi.on", { lang, punjabi: refused ? "refused" : lang === "pa-IN" ? "yes" : undefined, app: app() || undefined, phone: apple ? os() : "not an iPhone", ms: Date.now() - t0 }); this.tell("start", ev); if (apple) this.deaf = setTimeout(() => { log("hindi.silent", {}); if (Date.now() - told > 120000) { told = Date.now(); say(SILENT); } }, DEAF); });
      for (const e of ["speechstart", "soundstart", "speechend", "soundend"]) n["on" + e] = mine(ev => this.tell(e, ev));
      n.onresult = mine(ev => this.hear(ev));
      n.onerror = mine(ev => {
        err = ev.error; if (lang === "pa-IN" && !on && (err === NO || err === "language-not-supported")) { this.n = null; try { this.ask("hi-IN", true); } catch { this.tell("error", { error: "network" }); this.tell("end", {}); } return; }
        if (err === NO && apple) { const m = WHY(); if (following()) { log("mic.error", { err, said: ev.message, app: app() || undefined }); bus.emit("fm:stop"); say(m); } else this.tell("error", { error: err, say: m }); return; }
        this.tell("error", ev);
      });
      n.onend = mine(ev => { clearTimeout(this.deaf); this.close(); if (apple && !this.got && Date.now() - t0 < SOON && (!err || err === "aborted")) this.tell("error", { error: "network" }); this.tell("end", ev); });      // one that ends as it begins is a failure: tried again later and later, not at once for ever
      n.start();
    }
    /* Follow me starts a mic anew when it has been quiet; on an iPhone the next one may then hear nothing at all, so only a long quiet does it */
    stop() { this.end("stop"); }
    abort() { this.end("abort"); }
    end(how) {
      if (apple && this.onresult && this.at && Date.now() - this.at < CUT) return;
      this.gone = true; clearTimeout(this.deaf); if (!this.onresult) this.close(); const n = this.n; if (n) try { n[how] ? n[how]() : n.stop(); } catch {}
    }
    /* ---------- what it sends ----------
       An iPhone keeps all that was said in one phrase that only grows, or empties it after a pause and begins again without a word. Here a phrase
       is settled as it goes: all but its last words once they stand still, and the whole of it when another begins. */
    hear(ev) {
      if (!apple) { const L = [...ev.results]; for (let i = ev.resultIndex; i < L.length; i++) if (L[i].isFinal) { this.raw = (this.raw + " " + L[i][0].transcript).trim().slice(-400); log("hindi", L[i][0].transcript); } this.tell("result", { resultIndex: ev.resultIndex, results: L.map(r => Object.assign([{ transcript: gurmukhi(r[0].transcript), confidence: r[0].confidence }], { isFinal: r.isFinal })) }); return; }
      clearTimeout(this.deaf); const t = Date.now(); let from = this.out.length ? this.out.length - 1 : 0; if (this.out.length && this.out[from].isFinal) from++;
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i], w = heardWords(r[0].transcript); let o = this.open; if (!w.length && !r.isFinal) continue;
        if (o && (o.i !== i || this.anew(o.w, w, t - this.at))) { this.close(); o = null; }
        if (!o) { if (!w.length) continue; o = this.open = { i, w: [], since: [], done: 0 }; }
        if (w.length) { let k = 0; while (k < w.length && w[k] === o.w[k]) k++; o.since.length = k; while (o.since.length < w.length) o.since.push(t); o.w = w; this.got = true; }
        if (r.isFinal) { this.close(); continue; }
        if (o.w.length - o.done > LONG) { let k = o.done; while (k < o.w.length - KEEP && t - o.since[k] >= STILL) k++; if (k > o.done) this.settle(k); }
        if (o.w.length > o.done) this.put(o.w.slice(o.done), false); else this.drop();
      }
      this.at = t; if (this.out.length > from) this.tell("result", { resultIndex: from, results: this.out });
    }
    /* another phrase, or the same one written better? */
    anew(was, is, quiet) { const n = was.length, m = is.length; if (!m || !n) return false; const first = is[0] !== was[0]; return n > 3 && m < n / 2 || first && (n > 3 && m < n - 1 || quiet > GAP && m <= 2); }
    put(w, isFinal) { this.drop(); this.out.push(Object.assign([{ transcript: gurmukhi(w.join(" ")), confidence: isFinal ? 0.9 : 0 }], { isFinal })); }
    drop() { const n = this.out.length; if (n && !this.out[n - 1].isFinal) this.out.pop(); }
    settle(k) { const o = this.open, w = o.w.slice(o.done, k); this.put(w, true); o.done = k; this.raw = (this.raw + " " + w.join(" ")).trim().slice(-400); log("hindi", w.join(" ")); }
    close() { const o = this.open; this.open = null; if (o && o.w.length > o.done) { this.open = o; this.settle(o.w.length); this.open = null; } }
  }
  window.SpeechRecognition = Hindi; fmListenWith(Hindi);
}
