/* Volume, 0 to 200%, the way VLC does it.
   Up to 100% it is the player's own volume and nothing else changes. A browser
   won't take that past 100%, so the first time it goes above, the sound is led
   through a gain and a limiter: the gain makes it louder, the limiter holds the
   peaks under full scale so it doesn't crackle. Once led there the player stays
   there until the app is opened again (a browser can't undo it), with the
   limiter out of the way at 100% and below.
   The recordings come from this site or from memory, so the browser lets their
   sound through. The one outside copy, used when a file is missing here, is
   asked for with permission and gives an error, never silence. */
import { bus, clamp } from "gr/util.js";
import { player } from "gr/audio.js";
import { own, setOwn } from "rg/ui.js";

export const MAX = 200;
export const volume = () => { const v = own.vol; return Number.isFinite(v) ? clamp(v, 0, MAX) : 100; };
const el = player.el, Ctx = window.AudioContext || window.webkitAudioContext;
export const canBoost = !!(Ctx && Ctx.prototype.createMediaElementSource && Ctx.prototype.createDynamicsCompressor);
/* an iPhone keeps an element's own volume at 1: there even quieter needs the gain */
const ownVol = (() => { try { const a = document.createElement("audio"); a.volume = .5; return a.volume === .5; } catch { return false; } })();

/* The limiter: -3 dB, hard knee. A browser's compressor adds makeup of its own,
   (1/g)^0.6 where g is what it does to full scale: here 1.71 dB, taken off
   first so that 200% is twice the level and not a little more. */
const KNEE = -3, RATIO = 20, MAKEUP = Math.pow(10, (-(KNEE - KNEE / RATIO) * .6) / 20);
export function chain(ctx, out) {
  const g = ctx.createGain(), lim = ctx.createDynamicsCompressor(); let on = null;
  lim.threshold.value = KNEE; lim.knee.value = 0; lim.ratio.value = RATIO; lim.attack.value = .002; lim.release.value = .12;
  lim.connect(out);
  const set = v => {
    const hot = v > 1; g.gain.setTargetAtTime ? g.gain.setTargetAtTime(hot ? v / MAKEUP : v, ctx.currentTime, .015) : g.gain.value = v;
    if (hot === on) return; if (on !== null) g.disconnect(); on = hot; g.connect(hot ? lim : out);
  };
  return { input: g, set };
}

let ctx = null, main = null, led = false;
const want = () => canBoost && (volume() > 100 || (!ownVol && volume() !== 100));
const outside = () => { try { const s = el.currentSrc || el.src; return !!s && !s.startsWith("blob:") && new URL(s, location.href).origin !== location.origin; } catch { return false; } };
/* led only once the context runs: a sleeping one would leave the player silent */
function lead() {
  if (led || !ctx || ctx.state !== "running" || outside()) return;
  try { el.crossOrigin = "anonymous"; const s = ctx.createMediaElementSource(el); main = chain(ctx, ctx.destination); main.set(volume() / 100); s.connect(main.input); led = true; if (ownVol) el.volume = 1; } catch {}
}
function wake() {
  if (!want() && !led) return;
  try { if (!ctx) { ctx = new Ctx({ latencyHint: "playback" }); ctx.addEventListener("statechange", () => { lead(); if (led && !el.paused && ctx.state !== "running") ctx.resume().catch(() => {}); }); } if (ctx.state !== "running") ctx.resume().then(lead, () => {}); else lead(); } catch {}
}
function apply() {
  const v = volume();
  wake();
  if (led) main.set(v / 100); else if (ownVol) el.volume = Math.min(1, v / 100);
}
export function setVolume(v) { setOwn("vol", clamp(Math.round(v), 0, MAX)); apply(); bus.emit("volume", volume()); }
el.addEventListener("play", () => { apply(); if (!volume()) bus.emit("toast", "The volume is at 0%."); });
["pointerdown", "keydown"].forEach(ev => addEventListener(ev, () => { if (want() || led) wake(); }, { capture: true, passive: true }));
document.addEventListener("visibilitychange", () => { if (led && !el.paused) wake(); });

export const state = () => ({ led, node: main && main.input, ctx: ctx && ctx.state, el: el.volume });
apply();

/* the slider: 100% has a notch and a little pull, so it is easy to come back to */
const says = v => v + "%";
export function volumeRow() {
  const w = document.createElement("div"); w.className = "vol";
  w.innerHTML = `<button class="ic" aria-label="Mute"><svg><use href="#i-vol"/></svg></button><span class="vol-t"><input type="range" min="0" max="${canBoost ? MAX : 100}" step="1" aria-label="Volume"><i aria-hidden="true">100%</i></span><b></b>`;
  const [b, t, n] = w.children, r = t.firstChild, top = +r.max; let before = 100;
  if (top === 100) w.classList.add("only");
  const paint = () => { const v = volume(); r.value = v; r.setAttribute("aria-valuetext", says(v)); r.style.setProperty("--p", v / top * 100 + "%"); n.textContent = says(v); w.classList.toggle("hot", v > 100); b.setAttribute("aria-label", v ? "Mute" : "Unmute"); b.querySelector("use").setAttribute("href", v ? "#i-vol" : "#i-mute"); };
  r.addEventListener("input", () => { let v = +r.value; if (Math.abs(v - 100) <= 4) v = 100; setVolume(v); });
  b.addEventListener("click", () => { if (volume()) { before = volume(); setVolume(0); } else setVolume(before || 100); });
  let seen = false; const off = bus.on("volume", () => { if (w.isConnected) seen = true; else if (seen) { off(); return; } paint(); }); paint(); return w;
}
