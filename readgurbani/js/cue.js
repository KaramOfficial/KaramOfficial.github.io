/* Opt-in pause prompt in Follow me (SPEC 3.14, DESIGN 5c, FOLLOW.md):
   Off by default so Follow me has zero Web Audio / decode overhead unless enabled.
   Driven by confirmation head movement (`fm:head`) and the transcribed words
   signal (`fm:words`). Wait before playing is either "auto" — adapted to the
   reader's live word speed measured from confirmed lines read so far, Stayer's
   pace, and the transcribed words rate — or a custom wait in seconds. */
import { bus } from "gr/util.js";
import { flog } from "gr/fmlog.js";
import { player } from "gr/audio.js";
import { getItem, peekItem } from "gr/data.js";
import { stream, nextIn, lineEl } from "gr/stream.js";
import { fmOn, fmLive, fmHeadState, sayLine, warmLine, stopWord } from "gr/followme.js";
import { own } from "rg/ui.js";
import { volume } from "rg/volume.js";

export const DEFAULT_WPS = 2.0;
export const MIN_WPS = 0.6;
export const MAX_WPS = 5.5;
const AUTO_MIN_MS = 1400;
const AUTO_MAX_MS = 4000;
const MID_CAP_MS = 3500;
const INTERIM_MS = 500;
const DEFER_CAP_MS = 1500;
const WARM_DELAY_MS = 800;
const WINDOW_MS = 30000;
const MAX_SAMPLES = 30;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function autoWaitMs(wps) {
  return clamp(Math.round(1100 + 2200 / Math.max(MIN_WPS, wps || DEFAULT_WPS)), AUTO_MIN_MS, AUTO_MAX_MS);
}

export function computeWaitMs({ setting = "auto", wps = DEFAULT_WPS, left = 0, openWords = 0 } = {}) {
  const custom = typeof setting === "number" && Number.isFinite(setting) && setting > 0 ? Math.round(setting * 1000) : null;
  const base = custom ?? autoWaitMs(wps);
  const mid = left > 0 ? Math.min(MID_CAP_MS, Math.round((left / Math.max(0.8, wps || DEFAULT_WPS)) * 1000)) : 0;
  const interim = openWords > 0 ? INTERIM_MS : 0;
  return base + mid + interim;
}

/* Tracks reader speed (words/s) from:
   1. confirmed head advancement across words/lines (`onHead`),
   2. incoming transcribed words burst rate (`onWords`),
   3. Stayer's `pace` estimate passed on `fm:head`. */
export function createSpeedTracker() {
  let prevHead = null, pace = 0;
  let headSamples = [];
  let wordSamples = [];
  let prevWordT = 0, prevOpen = 0;

  const prune = (arr, now) => {
    const cutoff = now - WINDOW_MS;
    while (arr.length && arr[0].t < cutoff) arr.shift();
    while (arr.length > MAX_SAMPLES) arr.shift();
  };
  const rateOf = (arr, minW, minDt) => {
    let w = 0, dt = 0;
    for (const s of arr) { w += s.w; dt += s.dt; }
    if (w < minW || dt < minDt) return { wps: 0, w, dt };
    return { wps: clamp(w / dt, MIN_WPS, MAX_WPS), w, dt };
  };

  return {
    reset() {
      prevHead = null; pace = 0;
      headSamples = []; wordSamples = [];
      prevWordT = 0; prevOpen = 0;
    },
    onHead(h) {
      if (!h) return;
      const t = h.t || Date.now();
      if (h.pace > 0) pace = h.pace;
      if (prevHead && prevHead.key === h.key && t > prevHead.t) {
        const dt = (t - prevHead.t) / 1000;
        let dw = 0;
        if (h.idx === prevHead.idx && h.tok > prevHead.tok) {
          dw = h.tok - prevHead.tok;
        } else if (h.idx > prevHead.idx && h.idx - prevHead.idx <= 2) {
          const restPrev = Math.max(0, (prevHead.total || 0) - 1 - prevHead.tok);
          dw = restPrev + (h.tok + 1) + (h.idx - prevHead.idx === 2 ? 4 : 0);
        }
        dw = Math.min(15, dw);
        if (dw >= 1 && dt > 0.08 && dt <= 4.0) {
          headSamples.push({ t, w: dw, dt });
          prune(headSamples, t);
        }
      }
      prevHead = { t, key: h.key, idx: h.idx, tok: h.tok, total: h.total || 0 };
    },
    onWords(w) {
      if (!w) return;
      const t = w.t || Date.now();
      const done = w.done || 0, open = w.open || 0;
      const added = done + Math.max(0, open - prevOpen);
      if (added > 0 && prevWordT > 0 && t > prevWordT) {
        const dt = (t - prevWordT) / 1000;
        if (dt > 0.1 && dt <= 3.0) {
          wordSamples.push({ t, w: added, dt });
          prune(wordSamples, t);
        }
      }
      if (added > 0) prevWordT = t;
      prevOpen = w.final ? 0 : open;
    },
    wps() {
      const now = Date.now();
      prune(headSamples, now);
      prune(wordSamples, now);
      const line = rateOf(headSamples, 2, 0.4);
      const asr = rateOf(wordSamples, 3, 0.5);
      let out = DEFAULT_WPS;
      if (line.w >= 4 && line.wps) {
        out = 0.65 * line.wps + 0.20 * (pace || line.wps) + 0.15 * (asr.wps || line.wps);
      } else if (line.w >= 2 && line.wps) {
        out = 0.50 * line.wps + 0.30 * (pace || line.wps) + 0.20 * (asr.wps || line.wps);
      } else if (pace > 0 && asr.wps) {
        out = 0.60 * pace + 0.40 * asr.wps;
      } else {
        out = pace || asr.wps || DEFAULT_WPS;
      }
      return clamp(out, MIN_WPS, MAX_WPS);
    },
    stats() {
      const line = rateOf(headSamples, 2, 0.4);
      const asr = rateOf(wordSamples, 3, 0.5);
      return { lineWps: line.wps, lineWords: line.w, asrWps: asr.wps, asrWords: asr.w, pace };
    },
  };
}

const css = document.createElement("style"); css.textContent = `
body.fm-on:not(.fm-playing) .line.fm-cue{--cue:color-mix(in srgb,var(--mark) 13%,transparent);opacity:1!important}
:root.night body.fm-on:not(.fm-playing) .line.fm-cue{--cue:rgba(var(--glow),.24)}
body.fm-on:not(.fm-playing) :is(.lay-lines,.rv-card) .line.fm-cue::before{content:"";position:absolute;z-index:-1;inset:var(--hi);border-radius:14px;background:var(--cue);animation:fade .25s}
body.fm-on:not(.fm-playing) .item:is(.lay-para,.lay-print) .line.fm-cue{background:linear-gradient(var(--cue),var(--cue)) 0 0/100% calc(100% - .15em) no-repeat;box-shadow:0 var(--hb) var(--cue)}`;
document.head.appendChild(css);

const tracker = createSpeedTracker();
let on = fmOn(), phase = on && document.body.classList.contains("fm-following") ? "follow" : on ? "search" : "off", live = fmLive();
let handOff = false, sings = false, aside = "";
let cur = null, left = 0, openWords = 0, headAt = 0;
let cued = false, timer = 0, warmTimer = 0, gen = 0, playing = null, sounding = false, cueEl = null, warmed = "";

const enabled = () => own.fmCue === true;
const waitSetting = () => own.fmCueWait || "auto";
const canCue = () => enabled() && on && phase === "follow" && live && !handOff && player.paused && document.visibilityState !== "hidden" && !sings && !aside && volume() > 0 && !!cur && cur.key != null && cur.idx >= 0;

function paintCue(target) {
  if (cueEl) { cueEl.classList.remove("fm-cue"); cueEl = null; }
  if (!target || target.wrap) return;
  const el = lineEl(target.key, target.idx);
  if (el && el.isConnected) { el.classList.add("fm-cue"); cueEl = el; }
}
function stopCue(disarm = false) {
  gen++;
  clearTimeout(timer); timer = 0;
  clearTimeout(warmTimer); warmTimer = 0;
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

function scheduleWarm() {
  clearTimeout(warmTimer); warmTimer = 0;
  if (!canCue()) return;
  const k = cur.key + ":" + cur.idx;
  if (k === warmed) return;
  const from = { ...cur };
  warmTimer = setTimeout(() => {
    warmTimer = 0;
    if (!canCue() || !cur || cur.key !== from.key || cur.idx !== from.idx) return;
    warmed = k;
    nextPankti(from.key, from.idx).then(n => { if (n && canCue()) warmLine(n.key, n.idx); }).catch(() => {});
  }, WARM_DELAY_MS);
}

function arm(delay = computeWaitMs({ setting: waitSetting(), wps: tracker.wps(), left, openWords })) {
  clearTimeout(timer); timer = 0;
  if (cued || !canCue()) return;
  timer = setTimeout(fire, Math.max(0, delay));
}

async function fire() {
  timer = 0;
  if (cued || !canCue()) return;
  const my = ++gen, from = { ...cur };
  const wps = tracker.wps(), setting = waitSetting();
  const waitMs = computeWaitMs({ setting, wps, left, openWords });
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
      flog("cue.play", { from: from.key + ":" + from.idx, to: next.key + ":" + next.idx, dur: +dur.toFixed(2), pauseMs: Date.now() - headAt, wps: +wps.toFixed(2), wait: setting, waitMs, left });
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
  if (!on || phase !== "follow") {
    stopCue(true); cur = null; left = 0; openWords = 0; warmed = "";
    if (!on) { handOff = false; sings = false; aside = ""; tracker.reset(); }
  }
});
bus.on("fm:mic", m => {
  live = !!(m && m.live);
  if (!live) {
    if (playing) stopCue(false);
    else { clearTimeout(timer); timer = 0; clearTimeout(warmTimer); warmTimer = 0; }
  } else if (!cued && !playing && canCue() && headAt > 0) {
    const rem = computeWaitMs({ setting: waitSetting(), wps: tracker.wps(), left, openWords }) - (Date.now() - headAt);
    arm(Math.max(200, rem));
  }
});
bus.on("fm:head", h => {
  if (!h) return;
  sings = !!h.sings;
  aside = h.aside || "";
  cur = { key: h.key, idx: h.idx, tok: h.tok };
  left = typeof h.left === "number" ? h.left : 0;
  if (h.put) { stopCue(true); tracker.reset(); return; }
  tracker.onHead(h);
  headAt = h.t || Date.now();
  openWords = 0;
  cued = false;
  stopCue(false);
  scheduleWarm();
  arm();
});
bus.on("fm:words", w => {
  if (!w) return;
  tracker.onWords(w);
  if (w.moved) return;
  const matching = !w.waiting && (w.sure == null || w.sure >= 0.5);
  openWords = !w.final && matching ? (w.open || 0) : 0;
  if (sounding) return;
  const now = w.t || Date.now();
  const baseWait = computeWaitMs({ setting: waitSetting(), wps: tracker.wps(), left, openWords });
  const headDeadline = headAt + baseWait;
  if (matching && !w.final && w.open > 0) {
    if (now - headAt < baseWait + DEFER_CAP_MS) {
      if (playing) { stopCue(false); cued = false; }
      if (!cued && canCue()) {
        const capRem = Math.max(0, (headDeadline + DEFER_CAP_MS) - now);
        const target = Math.min(capRem, Math.max(headDeadline - now, 900));
        if (target > 0) arm(target);
      }
    }
  } else if (w.final && !w.open && !cued && !playing && canCue()) {
    const rem = computeWaitMs({ setting: waitSetting(), wps: tracker.wps(), left, openWords: 0 }) - (now - headAt);
    arm(Math.max(200, rem));
  }
});
bus.on("fm:at", a => { if (!a) { stopCue(true); cur = null; left = 0; warmed = ""; } });
bus.on("fm:put", () => stopCue(true));
bus.on("fm:hand", v => { handOff = !!v; if (handOff) stopCue(true); });
bus.on("fm:text", () => { stopCue(true); cur = null; left = 0; openWords = 0; warmed = ""; tracker.reset(); });
bus.on("fm:sings", d => { sings = !!(d && d.on); if (sings) stopCue(true); });
bus.on("fm:aside", d => { const is = d && d.is; aside = is && is !== "-" ? is : ""; if (aside) stopCue(true); });
bus.on("fm:cue", v => { if (!v) stopCue(true); else { warmed = ""; if (!cued && canCue()) { scheduleWarm(); arm(); } } });
bus.on("fm:cue-wait", () => {
  if (!cued && !playing && canCue()) {
    const rem = computeWaitMs({ setting: waitSetting(), wps: tracker.wps(), left, openWords }) - (Date.now() - headAt);
    arm(Math.max(150, rem));
  }
});
bus.on("volume", v => { if (!(v > 0)) stopCue(false); });
bus.on("audio:play", () => stopCue(true));
bus.on("stream:changed", () => { if (playing && sounding) paintCue(playing); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") stopCue(true); });

/* if enabled mid-session, seed from the last confirmed head so pausing works at once */
if (on && phase === "follow") {
  const h = fmHeadState && fmHeadState();
  if (h && !h.put) {
    sings = !!h.sings;
    aside = h.aside || "";
    cur = { key: h.key, idx: h.idx, tok: h.tok };
    left = typeof h.left === "number" ? h.left : 0;
    headAt = h.t || Date.now();
    tracker.onHead(h);
    if (canCue()) { scheduleWarm(); arm(); }
  }
}
