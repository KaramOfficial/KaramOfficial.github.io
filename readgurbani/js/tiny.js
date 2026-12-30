/* Listening with TinyASR, on the phone itself (SPEC 3.8; Karam, 30 December: "Put in those as options that I can choose in settings", "Put TinyASR in there").
   It takes the place of the browser's speech recognition, in the same shape, so Follow me and Search are as they are everywhere else. The sound goes from the
   microphone to its own thread (tinyworker.js) and nowhere else. Fetched only by who chooses it. */
import { bus, ls } from "gr/util.js";
import { flog } from "gr/fmlog.js";
import { fmListenWith } from "gr/followme.js";
import { showFloat, toast, own, setOwn } from "rg/ui.js";
import { h } from "rg/screens.js";

const TAG = "c2e03f2", KEPT = "rg-tiny-v1", MB = 41, REST = 180000;                    // TAG as in tinyworker.js; ms after its last use its memory is given back
const EARLY = 40, FULL = 50, EASY = 8, SPAN = 300, HALF = 150, NOTHING = 4000;      // in tenths of a second of sound: kept while the model loads; waiting at most, then some is left out till so little waits; half of so many left out is too slow. ms with no sound at all
const body = document.body, following = () => body.classList.contains("fm-on"), log = (ev, d) => { if (following()) flog(ev, d); }, again = () => import("rg/sheets.js").then(m => m.again("settings"));
export const kept = () => ls.get(KEPT, "") === TAG;
const gone = () => { try { localStorage.removeItem("gurbani-reader:" + KEPT); } catch {} };
export const can = () => !!(window.WebAssembly && window.Worker && window.indexedDB && window.DecompressionStream && window.AudioWorkletNode && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

/* ---------- its thread ---------- */
let w = null, ready = false, loading = false, restT = 0, cur = null, bringing = null, n = 0;
function worker() {
  if (w) return w; ready = false; w = new Worker(import.meta.resolve("rg/tinyworker.js")); w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); bad("load", "no thread"); };
  w.onmessage = ({ data: m }) => { if (m.is === "part") { if (bringing) { bringing.n = m.n; bringing.all = m.all; paint(); } } else if (m.is === "kept") brought(); else if (m.is === "ready") { ready = m; if (cur) cur.go(); } else if (m.is === "words") { if (cur && cur.id === m.id) cur.words(m); } else if (m.is === "bad") bad(m.at, m.why); };
  return w;
}
function drop() { clearTimeout(restT); if (w) w.terminate(); w = null; ready = loading = false; }
const rest = () => { clearTimeout(restT); restT = setTimeout(() => { if (cur || bringing) rest(); else drop(); }, REST); };

/* ---------- it can't: said plainly, and the phone's own is back, where the reading is ---------- */
const WHY = { gone: "TinyASR is no longer on this device, so your phone's own listening is back. Settings can download it again.", slow: "This phone is too slow for TinyASR, so your phone's own listening is back.", hear: "TinyASR stopped working, so your phone's own listening is back.", load: "TinyASR couldn't start on this phone, so your phone's own listening is back." };
function bad(at, why) {
  if (bringing) { bringing = null; drop(); toast(/quota|room|space/i.test(why) ? "There isn't room on this device for TinyASR." : "TinyASR couldn't be downloaded. Check your connection and try again.", 6000); log("tiny.bad", { at, why }); again(); return; }
  if (at === "drop" || at === "close") return; const c = cur; log("tiny.bad", { at, why, ...(c ? c.sum() : {}) }); if (at === "gone") gone(); setOwn("ear", "auto"); out(); drop(); showFloat(WHY[at] || WHY.load, [], 12000, "ear"); again();
  if (c) { c.close(); c.tell("error", { error: "aborted" }); c.tell("end", {}); }      // Follow me and Search open the mic again by themselves, now the phone's own
}

/* ---------- in place of the browser's own ---------- */
class Tiny {
  start() { if (cur) cur.close(); cur = this; this.id = ++n; this.out = []; this.wait = []; this.sent = this.done = this.all = this.lost = this.ms = this.top = this.long = 0; this.last = []; this.skip = false; this.shown(); }
  /* only while the page is seen, as the browser's own */
  shown() {
    if (!document.hidden) { this.away = () => { if (document.hidden) { this.close(); this.tell("end", {}); } }; document.addEventListener("visibilitychange", this.away); this.open(true); return; }
    this.away = () => { if (document.hidden) return; document.removeEventListener("visibilitychange", this.away); this.shown(); }; document.addEventListener("visibilitychange", this.away);
  }
  tell(k, ev) { const f = this["on" + k]; if (f) f.call(this, ev); }
  fail(error, why) { log("tiny.mic", { error, why }); this.close(); this.tell("error", { error }); this.tell("end", {}); }
  async open(raw) {
    clearTimeout(restT); if (!loading) { loading = true; worker().postMessage({ do: "load" }); } let c = null, s = null; const mine = () => cur === this;
    try {
      c = new (window.AudioContext || window.webkitAudioContext)(); this.ctx = c;                    // inside the tap: an iPhone gives no sound otherwise
      s = await navigator.mediaDevices.getUserMedia({ audio: raw ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } : true }); if (!mine()) throw 0; this.mic = s;
      const u = URL.createObjectURL(new Blob([MIC], { type: "text/javascript" })); try { await c.audioWorklet.addModule(u); } finally { URL.revokeObjectURL(u); } if (!mine()) throw 0;
      const node = this.node = new AudioWorkletNode(c, "rg-mic"); node.port.onmessage = e => { if (mine() && this.node === node) this.sound(e.data); }; this.src = c.createMediaStreamSource(s); this.src.connect(node); if (c.state !== "running") await c.resume(); if (!mine()) throw 0;
    } catch (e) {
      if (s) s.getTracks().forEach(t => t.stop()); if (c && c.state !== "closed") c.close().catch(() => {}); if (!mine()) return; const k = e && e.name;
      this.fail(k === "NotAllowedError" || k === "SecurityError" ? "not-allowed" : k === "NotFoundError" ? "audio-capture" : "network", String(k || e)); return;
    }
    s.getAudioTracks()[0].onended = () => { if (mine()) this.fail("network", "the mic was taken"); }; this.at = Date.now(); this.raw = raw; this.peak = this.quiet = 0;
    clearInterval(this.watch); this.watch = setInterval(() => { if (Date.now() - this.at > NOTHING) { if (c.state !== "running" && !this.woke) { this.woke = true; c.resume().catch(() => {}); } else this.fail("network", "no sound comes"); } }, 1000);
    if (!this.told) { this.told = true; this.tell("start", {}); log("tiny.on", { ready: !!ready, hz: c.sampleRate }); } if (ready) this.go();
  }
  /* the model is there: what was said meanwhile goes first */
  go() { if (this.going || !this.told) return; this.going = true; log("tiny.ready", { ms: ready.ms, wasm: ready.wasm, waited: this.wait.length / 10 }); w.postMessage({ do: "open", id: this.id }); const W = this.wait; this.wait = []; W.forEach(x => this.send(x)); }
  send(x) { this.sent++; w.postMessage({ do: "hear", id: this.id, x }, [x.buffer]); }
  sound(x) {
    this.at = Date.now(); this.woke = false; this.all++;
    /* some phones give nothing but silence unless their own cleaning of the sound is on */
    if (this.raw && this.quiet < 20) { for (const v of x) if (v > this.peak || -v > this.peak) this.peak = Math.abs(v); if (++this.quiet === 20 && this.peak < 0.0005) { log("tiny.silent", {}); this.let(); this.open(false); return; } }
    if (!this.going) { this.wait.push(x); if (this.wait.length > EARLY) this.wait.shift(); return; }
    const behind = this.sent - this.done; if (behind > this.top) this.top = behind; if (behind > FULL) this.skip = true; else if (behind < EASY) this.skip = false;
    this.last.push(this.skip); if (this.last.length > SPAN) this.last.shift(); if (this.skip) this.lost++; else this.send(x); if (this.all % 200 === 0) log("tiny", this.sum());
    if (this.last.length === SPAN && this.last.filter(Boolean).length > HALF) bad("slow", "it can't keep up");
  }
  /* seconds heard and left out, the seconds waiting at most, how much of a second a second of sound takes, and the longest wait for one answer in ms */
  sum() { return { s: Math.round(this.all / 10), lost: Math.round(this.lost / 10), behind: this.top / 10, load: this.done ? +(this.ms / this.done / 100).toFixed(2) : 0, longest: Math.round(this.long) }; }
  /* a sentence it has settled is final; the one under way, with what it has only just heard, is a guess that is replaced */
  words({ ev, ms }) {
    this.done++; this.ms += ms; if (ms > this.long) this.long = ms; const O = this.out; let from = O.length && !O[O.length - 1].isFinal ? O.length - 1 : O.length, news = false;
    const text = L => L.map(x => x.text).join(" ").replace(/[^\u0A00-\u0A7F\s]+/g, " ").replace(/\s+/g, " ").trim(), set = (t, isFinal) => { if (O.length && !O[O.length - 1].isFinal) O.pop(); O.push(Object.assign([{ transcript: t, confidence: isFinal ? 0.9 : 0 }], { isFinal })); news = true; };
    for (const e of ev) { const t = e.type === "commit" ? text(e.words) : e.type === "partial" ? text([...(e.open || []), ...(e.tail || [])]) : ""; if (t) set(t, e.type === "commit"); }
    if (news) this.tell("result", { resultIndex: from, results: O });
  }
  let() { this.node = this.src = null; if (this.mic) this.mic.getTracks().forEach(t => { t.onended = null; t.stop(); }); this.mic = null; const c = this.ctx; this.ctx = null; if (c && c.state !== "closed") c.close().catch(() => {}); }
  close() { if (cur !== this) return; if (this.told) log("tiny.off", this.sum()); cur = null; clearInterval(this.watch); document.removeEventListener("visibilitychange", this.away); this.let(); if (w && this.going) w.postMessage({ do: "close" }); rest(); }
  /* Follow me starts a mic anew when it has long been quiet, for the browser's may have gone deaf. This one doesn't: only who lets go of it ends it */
  stop() { this.abort(); }
  abort() { if (!this.onresult) this.close(); }
}
/* the microphone's own thread: 16,000 samples a second in tenths of a second */
const MIC = `registerProcessor("rg-mic",class extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.t=0;this.p=0;this.q=0;this.o=new Float32Array(1600);this.n=0}
process(I){const c=I[0][0];if(!c)return true;const r=this.r,n=c.length;let q=this.q;const x=new Float32Array(n);for(let j=0;j<n;j++){const a=j?c[j-1]:this.p,b=c[j],d=j+1<n?c[j+1]:b;x[j]=r>=2?(a+b+d)/3:b}
let t=this.t;while(t<n-1){const k=Math.floor(t),f=t-k,a=k<0?q:x[k];this.o[this.n++]=a+(x[k+1]-a)*f;t+=r;if(this.n===1600){this.port.postMessage(this.o,[this.o.buffer]);this.o=new Float32Array(1600);this.n=0}}
this.t=t-n;this.p=c[n-1];this.q=x[n-1];return true}})`;

/* ---------- on and off: never in the middle of a reading ---------- */
let was, on = false, next = null; const later = f => { if (following()) next = f; else f(); }; bus.on("fm", x => { if (!x.on && next) { const f = next; next = null; f(); } });
const into = () => { if (on || own.ear !== "tiny") return; on = true; was = window.SpeechRecognition; window.SpeechRecognition = Tiny; fmListenWith(Tiny); window.RG.ear = "TinyASR"; };
function out() { if (!on) return; on = false; window.SpeechRecognition = was; fmListenWith(null); window.RG.ear = ""; }
export function begin() { if (own.ear === "tiny") { if (kept() && can()) later(into); else bad(kept() ? "load" : "gone", kept() ? "not in this browser" : "nothing kept"); } }

/* ---------- Settings (DESIGN 5c) ---------- */
let asked = false, chip = null;
export const wanted = () => asked || !!bringing;
/* TinyASR is pressed: the size first, unless it is here already */
export function want() { if (!can()) { toast("This browser can't run TinyASR.", 5000); return; } if (kept()) choose(); else asked = true; }
export function leave(v) { asked = false; stopBringing(); setOwn("ear", v); later(() => { if (own.ear !== "tiny") { out(); if (!cur) drop(); } }); }
function choose() { asked = false; setOwn("ear", "tiny"); later(into); }
function brought() { bringing = null; ls.set(KEPT, TAG); rest(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); choose(); toast(following() ? "TinyASR is ready. It listens from the next time you start Follow me." : "TinyASR is ready. It listens the next time you tap the mic.", 6000); again(); }
function stopBringing() { if (!bringing) return; bringing = null; drop(); }
const label = () => !bringing ? `Download ${MB} MB` : `Downloading ${Math.round(bringing.n / bringing.all * MB)} of ${MB} MB`;
function paint() { if (chip && chip.isConnected) chip.textContent = label(); }
export function more(b) {
  if (wanted()) {
    const p = h("div", { class: "pair" }); chip = h("button", { class: "chip", on: { click: () => { if (bringing) return; bringing = { n: 0, all: 1 }; worker().postMessage({ do: "bring" }); again(); } } }, label()); if (bringing) chip.disabled = true; p.append(chip, h("button", { class: "chip", on: { click: () => { asked = false; stopBringing(); again(); } } }, "Cancel")); b.appendChild(p);
  } else if (kept() && own.ear !== "tiny") b.appendChild(h("button", { class: "textbtn", on: { click: () => { gone(); drop(); worker().postMessage({ do: "drop" }); rest(); toast("TinyASR is removed from this device."); again(); } } }, `Remove TinyASR from this device (${MB} MB)`));
}
