/* Pause prompt in Follow me (SPEC 3.14, DESIGN 5c, FOLLOW.md):
   When the user pauses for more than 2 s on a pankti in Follow mode, play the
   audio of the next pankti once through followme.js's sayLine, which hushes
   the mic and never moves the place, the page or the main player.
   Accounts for mid-pankti remaining words, open interim utterances, and
   browser speechstart/speechend so it never cuts in while speaking the same pankti. */
import { bus } from "gr/util.js";
import { flog } from "gr/fmlog.js";
import { player } from "gr/audio.js";
import { getItem, peekItem } from "gr/data.js";
import { stream, nextIn, lineEl } from "gr/stream.js";
import { fmOn, fmLive, sayLine, warmLine, stopWord } from "gr/followme.js";
import { own } from "rg/ui.js";
import { volume } from "rg/volume.js";

export const PAUSE_MS = 2200;       // >2 s of real quiet after finishing a pankti
const INTERIM_MS = 700;             // extra grace while ASR utterance is still open (interim)
const MID_CAP_MS = 3500;            // max extra allowance for remaining words in the same pankti
const FLOW_MAX = 0.25;              // matches watchMic() in gr/followme.js: fast speech dropouts are not pauses

export function waitMs({ left = 0, pace = 2, final = true } = {}) {
  const rem = left > 0 ? Math.min(MID_CAP_MS, Math.round((left / Math.max(1.2, pace)) * 1000)) : 0;
  return PAUSE_MS + rem + (final ? 0 : INTERIM_MS);
}

const css = document.createElement("style"); css.textContent = `
body.fm-on:not(.fm-playing) .line.fm-cue{--cue:color-mix(in srgb,var(--mark) 13%,transparent);opacity:1!important}
:root.night body.fm-on:not(.fm-playing) .line.fm-cue{--cue:rgba(var(--glow),.24)}
body.fm-on:not(.fm-playing) :is(.lay-lines,.rv-card) .line.fm-cue::before{content:"";position:absolute;z-index:-1;inset:var(--hi);border-radius:14px;background:var(--cue);animation:fade .25s}
body.fm-on:not(.fm-playing) .item:is(.lay-para,.lay-print) .line.fm-cue{background:linear-gradient(var(--cue),var(--cue)) 0 0/100% calc(100% - .15em) no-repeat;box-shadow:0 var(--hb) var(--cue)}`;
document.head.appendChild(css);

let on = fmOn(), phase = on && document.body.classList.contains("fm-following") ? "follow" : on ? "search" : "off", live = fmLive();
let handOff = false, sings = false, aside = "", flow = 0;
let cur = null, left = 0, pace = 2, isFinal = true, heardAt = 0;
let cued = false, timer = 0, gen = 0, playing = null, sounding = false, cueEl = null, warmed = "";

const enabled = () => own.fmCue !== false;
const canCue = () => enabled() && on && phase === "follow" && live && !handOff && player.paused && document.visibilityState !== "hidden" && !sings && !aside && flow <= FLOW_MAX && volume() > 0 && !!cur && cur.key != null && cur.idx >= 0;

function paintCue(target) {
  if (cueEl) { cueEl.classList.remove("fm-cue"); cueEl = null; }
  if (!target || target.wrap) return;
  const el = lineEl(target.key, target.idx);
  if (el && el.isConnected) { el.classList.add("fm-cue"); cueEl = el; }
}
function stopCue(disarm = false) {
  gen++;
  clearTimeout(timer); timer = 0;
  sounding = false;
  if (playing) { playing = null; paintCue(null); stopWord(); }
  else if (cueEl) paintCue(null);
  if (disarm) cued = true;
}
/* next playable pankti after (key, idx): stays inside stream.only (one Shabad);
   follows nextIn across Angs, Banis, rounds, and a Sehaj Paath's Bhog; skips
   link or zero-duration lines */
export async function nextPankti(key, idx) {
  let k = key, i = idx, wrap = false;
  for (let step = 0; step < 6; step++) {
    const it = peekItem(k) || await getItem(k).catch(() => null);
    if (!it || !it.lines || it.kind === "text") return null;
    const only = stream.only;
    if (only) {
      const pi = only.findIndex(x => x.key === k && i >= x.from && i <= x.to);
      if (pi < 0) return null;
      const part = only[pi];
      if (i + 1 <= part.to && i + 1 < it.lines.length) i++;
      else { const np = only[pi + 1]; if (!np) return null; k = np.key; i = np.from; }
    } else if (i + 1 < it.lines.length) {
      i++;
    } else {
      const nk = nextIn(k);
      if (!nk) return null;
      if (nk === key) wrap = true;
      k = nk; i = 0;
    }
    const nit = k === it.key ? it : (peekItem(k) || await getItem(k).catch(() => null));
    const l = nit && nit.lines && nit.lines[i];
    if (!nit || nit.kind === "text" || !l) return null;
    if (!l.link && l.end > l.start && nit.segs && nit.segs.length) return { key: k, idx: i, wrap };
  }
  return null;
}
function warmNext() {
  if (!canCue()) return;
  const k = cur.key + ":" + cur.idx;
  if (k === warmed) return;
  warmed = k;
  nextPankti(cur.key, cur.idx).then(n => { if (n && canCue()) warmLine(n.key, n.idx); }).catch(() => {});
}
function arm(delay = waitMs({ left, pace, final: isFinal })) {
  clearTimeout(timer); timer = 0;
  if (cued || !canCue()) return;
  timer = setTimeout(fire, Math.max(0, delay));
}
async function fire() {
  timer = 0;
  if (cued || !canCue()) return;
  const my = ++gen, from = { ...cur };
  const next = await nextPankti(from.key, from.idx);
  if (my !== gen || cued || !canCue()) return;
  if (!next) { cued = true; flog("cue.skip", { why: "end", from: from.key + ":" + from.idx }); return; }
  cued = true;
  const marker = { ...next };
  playing = marker; sounding = false;
  const ok = await sayLine(next.key, next.idx, {
    gain: Math.min(1, volume() / 100),
    onStart(dur) {
      if (my !== gen) return;
      sounding = true;
      paintCue(next);
      flog("cue.play", { from: from.key + ":" + from.idx, to: next.key + ":" + next.idx, dur: +dur.toFixed(2), pauseMs: Date.now() - heardAt, left });
    },
    onEnd(why) {
      if (playing === marker) { playing = null; sounding = false; }
      paintCue(null);
      flog("cue.end", { to: next.key + ":" + next.idx, why });
    },
  });
  if (!ok && playing === marker) {
    playing = null; sounding = false;
    paintCue(null);
    flog("cue.skip", { why: "unavailable", to: next.key + ":" + next.idx });
  }
}

bus.on("fm", f => {
  on = !!(f && f.on);
  phase = f && f.phase || "off";
  if (!on || phase !== "follow") { stopCue(true); cur = null; left = 0; warmed = ""; if (!on) { handOff = false; sings = false; aside = ""; flow = 0; } }
});
bus.on("fm:mic", m => { live = !!(m && m.live); if (!live) stopCue(false); });
bus.on("fm:heard", h => {
  if (!h) return;
  phase = h.phase || phase;
  flow = h.flow || 0;
  sings = !!h.sings;
  aside = h.aside || "";
  if (h.key != null && h.idx >= 0) cur = { key: h.key, idx: h.idx };
  if (typeof h.left === "number") left = h.left;
  if (h.pace > 0) pace = h.pace;
  const now = h.t || Date.now();
  const settleOnly = h.final === true && h.changed === false && heardAt > 0;
  isFinal = h.final !== false;
  if (settleOnly) {
    // Late finalization of an already-heard phrase: tighten from interim grace to final wait
    if (!cued && !playing && canCue()) arm(Math.max(200, waitMs({ left, pace, final: true }) - (now - heardAt)));
    return;
  }
  heardAt = now;
  cued = false;
  stopCue(false);
  warmNext();
  arm();
});
bus.on("fm:speech", s => {
  if (!s || sounding) return;
  if (s.on) {
    // Voice started: push the timer back and cancel any loading fetch so we never cut in
    heardAt = s.t || Date.now();
    isFinal = false;
    if (playing) { stopCue(false); cued = false; } else { clearTimeout(timer); timer = 0; }
    if (!cued) arm();
  } else if (!cued && !playing && canCue()) {
    // Speech ended: count pause from when voice actually stopped
    isFinal = true;
    heardAt = Math.max(heardAt, s.t || Date.now());
    arm();
  }
});
bus.on("fm:at", a => { if (!a) { stopCue(true); cur = null; left = 0; warmed = ""; } else cur = { key: a.key, idx: a.idx }; });
bus.on("fm:put", () => stopCue(true));
bus.on("fm:hand", v => { handOff = !!v; if (handOff) stopCue(true); });
bus.on("fm:text", () => { stopCue(true); cur = null; left = 0; warmed = ""; });
bus.on("fm:sings", d => { sings = !!(d && d.on); if (sings) stopCue(true); });
bus.on("fm:aside", d => { const is = d && d.is; aside = is && is !== "-" ? is : ""; if (aside) stopCue(true); });
bus.on("fm:cue", v => { if (!v) stopCue(true); else warmed = ""; });
bus.on("volume", v => { if (!(v > 0)) stopCue(false); });
bus.on("audio:play", () => stopCue(true));
bus.on("stream:changed", () => { if (playing && sounding) paintCue(playing); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") stopCue(true); });
