/* Pause prompt in Follow me (SPEC 3.14, DESIGN 5c, FOLLOW.md; Follow me 1.29, reader t145):
   When the user pauses for >2 s on a pankti in Follow mode, play the next playable pankti's audio
   once through sayLine (gapless across segments, mic hushed, place/head/page/player untouched,
   skipped in fast flow, Kirtan, Fateh/Jaap, mic-down, hand-off, mute, end of Shabad, text-only).
   GR GC JSDOM */
import { boot, checker } from "./app.mjs";
import { go } from "./follow-card.mjs";
const ok = checker(), P = "gurbani-reader:";
process.setMaxListeners(30);

function makeCtxEnv() {
  const env = { ctxs: [], plays: [], fetchedUrls: [], fetchDelay: 0, failMp3: false, bufDur: 600, state: "running", resumeOk: true, throwCtx: false, curves: [] };
  class FakeParam {
    constructor() { this.value = 0; }
    setValueCurveAtTime(curve, t0, dur) {
      if (!(dur > 0)) throw new Error("bad curve dur " + dur);
      if (env.curves.length && env.curves[env.curves.length - 1].param === this && t0 < env.curves[env.curves.length - 1].end - 1e-9)
        throw new Error("overlapping curve");
      env.curves.push({ param: this, t0, dur, end: t0 + dur, min: Math.min(...curve), max: Math.max(...curve) });
    }
    setTargetAtTime(v) { this.value = v; }
  }
  class FakeGain {
    constructor() { this.gain = new FakeParam(); this.connected = []; }
    connect(n) { this.connected.push(n); }
    disconnect() { this.connected = []; }
  }
  class FakeSrc {
    constructor(ctx) { this.ctx = ctx; this.buffer = null; this.onended = null; this.stopped = false; this.started = false; this.rec = null; }
    connect(n) { this.gainNode = n; }
    start(when = 0, off = 0, dur = 0) {
      this.started = true;
      const rec = this.rec = { url: this.buffer && this.buffer.url, when, off, dur, stopped: false, ended: false, atMs: env.now(), gainMax: this.gainNode ? Math.max(...env.curves.filter(c => c.param === this.gainNode.gain).slice(-2).map(c => c.max)) : 1 };
      env.plays.push(rec);
      const endMs = Math.max(10, Math.round(((when - this.ctx.currentTime) + dur) * 1000));
      this._t = env.setTimeout(() => {
        if (this.stopped) return;
        rec.ended = true;
        if (this.onended) this.onended();
      }, endMs);
    }
    stop() {
      if (this.stopped) return;
      this.stopped = true;
      env.clearTimeout(this._t);
      if (this.rec && !this.rec.ended) this.rec.stopped = true;
    }
  }
  class FakeAudioContext {
    constructor() {
      if (env.throwCtx) throw new Error("AudioContext blocked");
      this.state = env.state;
      this.destination = { id: "dest" };
      this._t0 = env.now();
      this.resumes = 0;
      env.ctxs.push(this);
    }
    get currentTime() { return (env.now() - this._t0) / 1000; }
    resume() {
      this.resumes++;
      if (!env.resumeOk) return Promise.reject(new Error("autoplay blocked"));
      this.state = "running";
      return Promise.resolve();
    }
    createGain() { return new FakeGain(); }
    createBufferSource() { return new FakeSrc(this); }
    decodeAudioData(ab, res) {
      const url = ab && ab._url || "mock.mp3";
      const out = { url, duration: env.bufDur, numberOfChannels: 1, sampleRate: 44100 };
      if (res) res(out);
      return Promise.resolve(out);
    }
  }
  env.AudioContext = FakeAudioContext;
  env.reset = () => { env.plays = []; env.curves = []; env.fetchedUrls = []; env.fetchDelay = 0; env.failMp3 = false; env.bufDur = 600; env.state = "running"; env.resumeOk = true; };
  return env;
}

async function setup({ ls = {}, env = makeCtxEnv(), noCtx = false } = {}) {
  ls = { [P + "rg-own"]: JSON.stringify({ toldFull: 1 }), ...ls };
  const b = await boot({
    phone: true, mic: true, ls,
    spy: ({ w, give }) => {
      env.now = () => give.Date.now();
      env.setTimeout = give.setTimeout;
      env.clearTimeout = give.clearTimeout;
      if (!noCtx) { w.AudioContext = env.AudioContext; give.AudioContext = env.AudioContext; }
      const origFetch = give.fetch;
      give.fetch = async (u, o) => {
        const s = String(u);
        if (/\.mp3(\?|$)/.test(s)) {
          env.fetchedUrls.push(s);
          if (env.fetchDelay) await new Promise(r => give.setTimeout(r, env.fetchDelay));
          if (env.failMp3) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
          const ab = new ArrayBuffer(16); ab._url = s;
          return { ok: true, status: 200, arrayBuffer: async () => ab };
        }
        return origFetch(u, o);
      };
      w.fetch = give.fetch;
    },
  });
  await b.imp("rg/cue");
  const hit = q => b.$(q).dispatchEvent(new b.w.MouseEvent("click", { bubbles: true, cancelable: true }));
  const mic = () => b.mics[b.mics.length - 1];
  const say = async (text, { final = true, gap = 400 } = {}) => {
    const m = mic(); if (!m || !m.onresult) return;
    m.done = m.done || [];
    const res = [...m.done, Object.assign([{ transcript: text, confidence: 0.9 }], { isFinal: final })];
    m.onresult({ resultIndex: m.done.length, results: res });
    if (final) m.done.push(Object.assign([{ transcript: text, confidence: 0.9 }], { isFinal: true }));
    if (gap) await b.pass(gap);
  };
  const lineText = (k, i) => b.data.peekItem(k).lines[i].text.replace(/[॥;,.੦-੯]/g, " ").trim().replace(/\s+/g, " ");
  const sayLineWords = async (k, i, each = 380) => {
    const ws = lineText(k, i).split(" ").filter(Boolean);
    const m = mic(); m.done = m.done || [];
    for (let z = 1; z <= ws.length; z++) {
      const res = [...m.done, Object.assign([{ transcript: ws.slice(0, z).join(" "), confidence: 0.9 }], { isFinal: false })];
      m.onresult({ resultIndex: m.done.length, results: res });
      await b.pass(each);
    }
    m.done.push(Object.assign([{ transcript: ws.join(" "), confidence: 0.9 }], { isFinal: true }));
    m.onresult({ resultIndex: m.done.length - 1, results: [...m.done] });
    await b.pass(40);
  };
  const fmLog = async () => (await b.imp("gr/fmlog")).fmLogText();
  const cueEl = () => b.d.querySelector("#stream .fm-cue");
  const toast = () => b.$("#toast").classList.contains("on") ? b.$("#toast").textContent : "";
  const ev = (el, type, more = {}) => {
    const e = new b.w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: 100, clientY: 300, button: 0, ...more });
    Object.defineProperties(e, { isPrimary: { value: true }, pointerType: { value: "touch" } });
    el.dispatchEvent(e); return e;
  };
  return { b, env, hit, mic, say, sayLineWords, lineText, fmLog, cueEl, toast, ev };
}

/* 1-6. Core pause >2s, exact slice, once per pause, hush echo, resume, slow long pankti */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit, say, sayLineWords, lineText, fmLog, cueEl, toast } = s;
  await go(b, { key: "b:japji", li: 2 });
  hit("#followBtn");
  await b.pass(500);
  ok("AudioContext warmed on Follow me tap", env.ctxs.length === 1);
  let lastAt = null;
  b.bus.on("fm:at", a => { if (a) lastAt = a; });
  await sayLineWords("b:japji", 2, 350);
  await sayLineWords("b:japji", 3, 350);
  const litBefore = b.head();
  const yBefore = b.y;
  const it = b.data.peekItem("b:japji");
  const nextL = it.lines[4];
  ok("locked onto recited line 3 (fm:at)", b.d.body.classList.contains("fm-following") && lastAt && lastAt.key === "b:japji" && lastAt.idx === 3, JSON.stringify({ lastAt, head: b.head() }));

  env.plays = [];
  await b.pass(2000);
  ok("pause 2.0 s: nothing plays yet", env.plays.length === 0 && !cueEl(), JSON.stringify(env.plays));

  await b.pass(400); // now ~2.4s since last word
  ok("pause > 2.2 s: plays exact next pankti (line 4)", env.plays.length === 1, JSON.stringify(env.plays));
  const p0 = env.plays[0];
  ok("  exact start offset & duration", p0 && Math.abs(p0.off - nextL.start) < 0.05 && Math.abs(p0.dur - (nextL.end - nextL.start)) < 0.05, JSON.stringify({ p0, start: nextL.start, end: nextL.end }));
  ok("  highlights next pankti with .fm-cue", cueEl() && +cueEl().dataset.i === 4, cueEl() && cueEl().dataset.i);
  ok("  does not move head, page, or main player; pill stays Following", b.head() === litBefore && b.y === yBefore && b.player.paused && b.$("#followBtn .fm-label").textContent === "Following", `${b.head()} ${litBefore} ${b.$("#followBtn .fm-label").textContent}`);
  ok("  no toast", toast() === "", toast());

  // 4. Echo during cue + hush tail must NOT move Follow me or trigger another cue
  const logBeforeEcho = (await fmLog()).split(" word ").length;
  await say(lineText("b:japji", 4), { final: false, gap: 300 });
  await say(lineText("b:japji", 4), { final: true, gap: 300 });
  ok("echo during cue playback is hushed", b.head() === litBefore && (await fmLog()).split(" word ").length === logBeforeEcho, b.head());

  // Wait until 200ms after the cue ends (strictly inside the 900ms hush tail)
  const cueEndAt = p0.atMs + Math.ceil(p0.dur * 1000) + 200;
  await b.pass(Math.max(0, cueEndAt - b.T));
  ok("cue finished: .fm-cue removed", !cueEl());
  // Echo inside the 900ms hush tail (at +200ms after cue ended)
  await say("ਸੋਚੈ ਸੋਚਿ ਨ ਹੋਵਈ", { final: true, gap: 200 });
  ok("echo inside 900 ms hush tail is hushed", lastAt && lastAt.key === "b:japji" && lastAt.idx === 3 && (await fmLog()).split(" word ").length === logBeforeEcho, JSON.stringify({ lastAt, head: b.head(), words: (await fmLog()).split(" word ").length, before: logBeforeEcho }));

  // 3. Stay silent for 10 more seconds: must NOT replay!
  await b.pass(10000);
  ok("still paused 10 s later: plays only once per pause", env.plays.length === 1, String(env.plays.length));

  // 5. User resumes and reads line 4, then pauses >2.2s -> cues line 5!
  await sayLineWords("b:japji", 4, 350);
  await b.pass(2400);
  ok("after reciting line 4 and pausing >2.2 s: cues line 5", env.plays.length === 2 && Math.abs(env.plays[1].off - it.lines[5].start) < 0.05, JSON.stringify(env.plays[1]));
  await b.pass(12000);

  // 6. Long pankti read slowly (words every 1.2s for >5s): timer resets every word, NEVER fires mid-pankti
  const playsBefore = env.plays.length;
  const words5 = lineText("b:japji", 5).split(" ").filter(Boolean);
  await sayLineWords("b:japji", 5, 1200);
  ok("long pankti read slowly (1.2 s/word): never fires mid-pankti", env.plays.length === playsBefore && words5.length >= 4, `${env.plays.length - playsBefore} ${words5.length}`);

  ok("no errors (group 1)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

/* 7. User resumes reciting DURING async mp3 fetch -> canceled before playing, NOT hushed */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit, say, sayLineWords, cueEl } = s;
  await go(b, { key: "b:japji", li: 2 });
  hit("#followBtn"); await b.pass(500);
  await sayLineWords("b:japji", 2, 350);
  await sayLineWords("b:japji", 3, 350);
  // Force a fresh uncached URL by switching to Ang 700 or simulating slow fetch on line 4
  await go(b, { key: "a:700", li: 5 });
  await b.pass(1000);
  env.plays = [];
  env.fetchDelay = 800;
  // Re-lock on a:700:5 via put + heard
  await b.imp("gr/followme").then(m => m.fmPut("a:700", 5, 0));
  await b.pass(100);
  // Wait for a fresh chunk fetch on a:700 by clearing decoded indirectly? Use a:701, a:702, then a:700!
  await go(b, { key: "a:701", li: 0 }); await b.pass(600);
  await b.imp("gr/followme").then(m => m.warmLine("a:701", 0)); await b.pass(100);
  await go(b, { key: "a:702", li: 0 }); await b.pass(600);
  await b.imp("gr/followme").then(m => m.warmLine("a:702", 0)); await b.pass(100);
  // Now a:700 mp3 is evicted from the 2-entry cache!
  await go(b, { key: "a:700", li: 5 }); await b.pass(600);
  // Set up saveData so warmNext won't pre-decode it
  b.nav.connection = { saveData: true };
  const m = b.mics[b.mics.length - 1]; m.done = [];
  await sayLineWords("a:700", 5, 300);
  await b.pass(2300); // fires, begins fetching a:700 (800ms delay)
  ok("during slow fetch: nothing playing yet", env.plays.length === 0);
  await say("ਵਾਹਿਗੁਰੂ", { final: false, gap: 100 }); // user resumes mid-fetch!
  await b.pass(1000); // fetch resolves
  ok("user resumed during fetch: cue canceled and never played", env.plays.length === 0 && !cueEl(), JSON.stringify(env.plays));
  ok("no errors (group 2)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

/* 8. Multi-segment pankti (real chunk boundary in b:japji) plays BOTH slices gaplessly */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit } = s;
  await go(b, { key: "b:japji", li: 0 });
  const it = b.data.peekItem("b:japji");
  const crossIdx = it.lines.findIndex(l => {
    const s0 = it.segs.findIndex(sg => sg.start <= l.start + 1e-3 && l.start < sg.start + sg.dur);
    const s1 = it.segs.findIndex(sg => sg.start <= l.end - 1e-3 && l.end <= sg.start + sg.dur + 1e-3);
    return s0 >= 0 && s1 >= 0 && s0 !== s1;
  });
  ok("found a real cross-segment pankti in Japji Sahib", crossIdx > 0, String(crossIdx));
  hit("#followBtn"); await b.pass(500);
  env.plays = [];
  const fm = await b.imp("gr/followme");
  let startedDur = 0, endWhy = "";
  const okPlay = await fm.sayLine("b:japji", crossIdx, { gain: 1, onStart: d => { startedDur = d; }, onEnd: w => { endWhy = w; } });
  ok("cross-segment pankti played both slices back-to-back", okPlay && env.plays.length === 2, JSON.stringify(env.plays));
  if (env.plays.length === 2) {
    const [a, c] = env.plays;
    ok("  slices are contiguous with exact total duration", Math.abs((a.when + a.dur) - c.when) < 1e-3 && Math.abs(startedDur - (it.lines[crossIdx].end - it.lines[crossIdx].start)) < 0.05 && a.url !== c.url, JSON.stringify({ a, c, startedDur }));
    await b.pass(Math.ceil(startedDur * 1000) + 100);
    ok("  onEnd('done') fired after last slice", endWhy === "done", endWhy);
  }
  ok("no errors (group 3)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

/* 9. Ang boundary (a:729 last line -> a:730 line 0) */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit } = s;
  await go(b, { key: "a:729", li: 38 });
  const it729 = await b.data.getItem("a:729"), it730 = await b.data.getItem("a:730");
  const cue = await b.imp("rg/cue");
  const nx = await cue.nextPankti("a:729", it729.lines.length - 1);
  ok("Ang boundary: last line of 729 -> first line of 730", nx && nx.key === "a:730" && nx.idx === 0 && !nx.wrap, JSON.stringify(nx));
  hit("#followBtn"); await b.pass(500);
  env.plays = [];
  b.bus.emit("fm", { on: true, phase: "follow" });
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "a:729", idx: it729.lines.length - 1, left: 0, final: true, changed: true, flow: 0, aside: "", sings: false });
  await b.pass(2400);
  ok("  plays Ang 730 line 0 audio", env.plays.length === 1 && /730\.mp3/.test(env.plays[0].url) && Math.abs(env.plays[0].off - it730.lines[0].start) < 0.05, JSON.stringify(env.plays));
  ok("no errors (group 4)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

/* 10. One Shabad view (stream.only): crosses internal Ang boundary, silent at end of Shabad */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit } = s;
  const One = await b.imp("rg/shabad"), cue = await b.imp("rg/cue");
  b.scr.show("search"); await b.pass(300); b.scr.show("read");
  One.fromSearch("a:703", 24); await b.pass(3500);
  const only = b.S.stream.only;
  ok("One Shabad loaded across 2 Angs", only && only.length === 2, JSON.stringify(only));
  const mid = await cue.nextPankti(only[0].key, only[0].to);
  ok("One Shabad mid-boundary: crosses into part 2", mid && mid.key === only[1].key && mid.idx === only[1].from, JSON.stringify(mid));
  const end = await cue.nextPankti(only[1].key, only[1].to);
  ok("One Shabad end: returns null (never leaves or wraps)", end === null, JSON.stringify(end));
  hit("#followBtn"); await b.pass(500);
  env.plays = [];
  b.bus.emit("fm", { on: true, phase: "follow" });
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: only[1].key, idx: only[1].to, flow: 0, aside: "", sings: false });
  await b.pass(2500);
  ok("One Shabad end: plays nothing", env.plays.length === 0, JSON.stringify(env.plays));
  ok("no errors (group 5)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

/* 11-17. Guards: fast flow, Kirtan, Fateh/Jaap, mic down, hand-off, main player, tap/put */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit, cueEl } = s;
  await go(b, { key: "b:japji", li: 4 });
  hit("#followBtn"); await b.pass(500);
  const emitHeard = (more = {}) => b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "b:japji", idx: 4, flow: 0, aside: "", sings: false, ...more });
  b.bus.emit("fm", { on: true, phase: "follow" });
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });

  env.plays = []; emitHeard({ flow: 0.6 }); await b.pass(2500);
  ok("fast flow (flow > 0.25): silent", env.plays.length === 0);

  env.plays = []; emitHeard({ sings: true }); await b.pass(2500);
  ok("Kirtan (sings): silent", env.plays.length === 0);

  env.plays = []; emitHeard({ aside: "fateh" }); await b.pass(2500);
  ok("Fateh (aside): silent", env.plays.length === 0);

  env.plays = []; emitHeard({ aside: "jaap" }); await b.pass(2500);
  ok("Jaap (aside): silent", env.plays.length === 0);

  env.plays = []; b.bus.emit("fm:mic", { live: false, online: false, fails: 1 }); emitHeard(); await b.pass(2500);
  ok("mic down / offline: silent", env.plays.length === 0);
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });

  // Hand-off cancels both pending timer and active playback
  env.plays = []; emitHeard(); await b.pass(1000); b.bus.emit("fm:hand", true); await b.pass(1500);
  ok("hand scrolled away cancels pending cue", env.plays.length === 0);
  b.bus.emit("fm:hand", false);
  env.plays = []; emitHeard(); await b.pass(2400);
  ok("cue playing before hand-off", env.plays.length === 1 && !env.plays[0].stopped && !!cueEl());
  b.bus.emit("fm:hand", true); await b.pass(100);
  ok("hand scrolled away stops playing cue and removes .fm-cue", env.plays[0].stopped && !cueEl());
  b.bus.emit("fm:hand", false);

  // Word tap / fm:put cancels cue and does NOT re-arm after 2.5 s
  env.plays = []; emitHeard(); await b.pass(2400);
  ok("cue playing before fm:put", env.plays.length === 1 && !env.plays[0].stopped);
  b.bus.emit("fm:put", { key: "b:japji", idx: 4 }); await b.pass(100);
  ok("fm:put stops playing cue", env.plays[0].stopped && !cueEl());
  await b.pass(2500);
  ok("no auto-cue after fm:put until user speaks again", env.plays.length === 1);

  // Main player playing cancels cue
  env.plays = []; emitHeard(); await b.pass(2400);
  ok("cue playing before audio:play", env.plays.length === 1 && !env.plays[0].stopped);
  b.bus.emit("audio:play"); await b.pass(100);
  ok("audio:play stops playing cue", env.plays[0].stopped && !cueEl());
  b.bus.emit("audio:pause");

  // Follow me turned off mid-cue stops cue cleanly
  env.plays = []; emitHeard(); await b.pass(2400);
  ok("cue playing before stop", env.plays.length === 1 && !env.plays[0].stopped);
  hit("#followBtn"); await b.pass(200);
  ok("Follow me stopped mid-cue stops audio and clears .fm-cue", env.plays[0].stopped && !cueEl());

  ok("no errors (group 6)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

/* 18-19. Settings toggle & volume 0% */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit, cueEl } = s;
  await go(b, { key: "b:japji", li: 4 });
  const sheets = await b.imp("rg/sheets");
  sheets.openSettings(); await b.pass(300);
  const swEl = [...b.d.querySelectorAll('#shBody button[role="switch"]')].find(x => x.getAttribute("aria-label") === "Play next pankti on pause");
  ok("Settings switch exists and defaults ON", !!swEl && swEl.getAttribute("aria-checked") === "true");
  swEl.click(); await b.pass(200);
  ok("Settings switch turns OFF", b.ui.own.fmCue === false);
  sheets.shut(); await b.pass(200);
  hit("#followBtn"); await b.pass(500);
  b.bus.emit("fm", { on: true, phase: "follow" });
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  env.plays = [];
  b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "b:japji", idx: 4, flow: 0, aside: "", sings: false });
  await b.pass(2500);
  ok("setting OFF: nothing plays", env.plays.length === 0);

  // Turn back ON, then test volume 0% mute
  sheets.openSettings(); await b.pass(200);
  const sw2 = [...b.d.querySelectorAll('#shBody button[role="switch"]')].find(x => x.getAttribute("aria-label") === "Play next pankti on pause");
  sw2.click(); await b.pass(200); sheets.shut(); await b.pass(200);
  const vol = await b.imp("rg/volume");
  vol.setVolume(0);
  env.plays = [];
  b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "b:japji", idx: 4, flow: 0, aside: "", sings: false });
  await b.pass(2500);
  ok("volume 0%: skips silently", env.plays.length === 0);

  // Restore volume, verify turning setting OFF stops an already-playing cue
  vol.setVolume(100);
  env.plays = [];
  b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "b:japji", idx: 4, left: 0, final: true, changed: true, flow: 0, aside: "", sings: false });
  await b.pass(2400);
  ok("volume restored: cue plays", env.plays.length === 1 && !env.plays[0].stopped);
  b.bus.emit("fm:cue", false); await b.pass(100);
  ok("toggling setting OFF mid-cue stops playback", env.plays[0].stopped && !cueEl());
  ok("no errors (group 7)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

/* 20. Missing audio (404), no AudioContext, suspended AudioContext -> silent, no toast, no error */
{
  const env = makeCtxEnv();
  env.failMp3 = true;
  const s = await setup({ env });
  const { b, hit, toast } = s;
  await go(b, { key: "b:japji", li: 4 });
  hit("#followBtn"); await b.pass(500);
  b.bus.emit("fm", { on: true, phase: "follow" });
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "b:japji", idx: 4, flow: 0, aside: "", sings: false });
  await b.pass(2500);
  ok("404 mp3: fails silently with no toast or error", env.plays.length === 0 && toast() === "" && !b.errs.length, toast() + " " + b.errs.length);

  // Suspended AudioContext refusing resume
  env.failMp3 = false; env.state = "suspended"; env.resumeOk = false;
  const s2 = await setup({ env: makeCtxEnv() });
  const e2 = s2.env; e2.state = "suspended"; e2.resumeOk = false;
  await go(s2.b, { key: "b:japji", li: 4 });
  s2.hit("#followBtn"); await s2.b.pass(500);
  s2.b.bus.emit("fm", { on: true, phase: "follow" });
  s2.b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  s2.b.bus.emit("fm:heard", { t: s2.b.T, phase: "follow", kept: true, key: "b:japji", idx: 4, flow: 0, aside: "", sings: false });
  await s2.b.pass(2500);
  ok("blocked AudioContext: skips silently with no toast or error", e2.plays.length === 0 && s2.toast() === "" && !s2.b.errs.length);

  // No AudioContext at all
  const s3 = await setup({ noCtx: true });
  await go(s3.b, { key: "b:japji", li: 4 });
  s3.hit("#followBtn"); await s3.b.pass(500);
  s3.b.bus.emit("fm", { on: true, phase: "follow" });
  s3.b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  s3.b.bus.emit("fm:heard", { t: s3.b.T, phase: "follow", kept: true, key: "b:japji", idx: 4, flow: 0, aside: "", sings: false });
  await s3.b.pass(2500);
  ok("no AudioContext: skips silently with no toast or error", s3.toast() === "" && !s3.b.errs.length);
}

/* 21. Daily goal round wrap: last line of Japji Sahib cues line 0 without flashing round 1 line 0 */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit, cueEl } = s;
  const G = await b.imp("rg/goal"), cue = await b.imp("rg/cue");
  G.setGoal({ bani: "japji", n: 5 }); await b.pass(300);
  const it = await b.data.getItem("b:japji");
  await go(b, { key: "b:japji", li: it.lines.length - 2 });
  const nx = await cue.nextPankti("b:japji", it.lines.length - 1);
  ok("goal wrap: last line wraps to b:japji:0 with wrap=true", nx && nx.key === "b:japji" && nx.idx === 0 && nx.wrap === true, JSON.stringify(nx));
  hit("#followBtn"); await b.pass(500);
  env.plays = [];
  b.bus.emit("fm", { on: true, phase: "follow" });
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "b:japji", idx: it.lines.length - 1, left: 0, final: true, changed: true, flow: 0, aside: "", sings: false });
  await b.pass(2400);
  ok("  plays line 0 audio without highlighting round 1 line 0", env.plays.length === 1 && Math.abs(env.plays[0].off - it.lines[0].start) < 0.05 && !cueEl(), JSON.stringify(env.plays));
  ok("no errors (group 8)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

/* 22. Check text-only work (no audio) returns null silently */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const cue = await s.b.imp("rg/cue");
  const nx = await cue.nextPankti("t:bgv:1", 0);
  ok("text-only work: nextPankti returns null", nx === null);
}

/* 23. Follow me version & log entries */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit, fmLog } = s;
  const fc = await b.imp("rg/follow-config");
  ok("FOLLOW_ME bumped to 1.31", fc.FOLLOW_ME === "1.31", fc.FOLLOW_ME);
  await go(b, { key: "b:japji", li: 4 });
  hit("#followBtn"); await b.pass(500);
  b.bus.emit("fm", { on: true, phase: "follow" });
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "b:japji", idx: 4, left: 0, final: true, changed: true, flow: 0, aside: "", sings: false });
  await b.pass(2500);
  const L = await fmLog();
  ok("log records cue.play", / cue\.play /.test(L), L.slice(-300));
  ok("no errors (group 9)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

/* 24. waitMs unit checks & mid-pankti / speechstart / interim regression tests (Follow me 1.31, t147) */
{
  const env = makeCtxEnv();
  const s = await setup({ env });
  const { b, hit, mic, cueEl } = s;
  const cue = await b.imp("rg/cue");
  ok("waitMs end of pankti, final", cue.waitMs({ left: 0, final: true }) === 2200, cue.waitMs({ left: 0, final: true }));
  ok("waitMs end of pankti, interim", cue.waitMs({ left: 0, final: false }) === 2900, cue.waitMs({ left: 0, final: false }));
  ok("waitMs mid-pankti (left=4, pace=2, interim)", cue.waitMs({ left: 4, pace: 2, final: false }) === 4900, cue.waitMs({ left: 4, pace: 2, final: false }));
  ok("waitMs caps remaining-word allowance at 3500 ms", cue.waitMs({ left: 20, pace: 1.5, final: true }) === 5700, cue.waitMs({ left: 20, pace: 1.5, final: true }));

  await go(b, { key: "b:japji", li: 4 });
  hit("#followBtn"); await b.pass(500);
  b.bus.emit("fm", { on: true, phase: "follow" });
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  const emit = (more = {}) => b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "b:japji", idx: 4, left: 0, pace: 2, final: true, changed: true, flow: 0, aside: "", sings: false, ...more });

  // 24a. Mid-pankti speaking (left=4, pace=2, final=false): silent at 2.5s and 4.0s, fires past 4.9s
  env.plays = [];
  emit({ left: 4, pace: 2, final: false });
  await b.pass(2500);
  ok("mid-pankti (left=4, interim): silent at 2.5 s", env.plays.length === 0);
  await b.pass(1500); // 4.0 s total
  ok("mid-pankti (left=4, interim): silent at 4.0 s", env.plays.length === 0);
  await b.pass(1100); // 5.1 s total (> 4.9 s)
  ok("mid-pankti (left=4, interim): fires past 4.9 s when truly stuck", env.plays.length === 1);
  hit("#followBtn"); await b.pass(200); hit("#followBtn"); await b.pass(400);
  b.bus.emit("fm", { on: true, phase: "follow" });
  b.bus.emit("fm:mic", { live: true, online: true, fails: 0 });

  // 24b. Mid-pankti then finishes pankti before 4.9s -> resets and fires 2.2s after finish
  env.plays = [];
  emit({ left: 4, pace: 2, final: false });
  await b.pass(3000);
  ok("mid-pankti: still silent at 3.0 s before finishing", env.plays.length === 0);
  emit({ left: 0, pace: 2, final: true });
  await b.pass(1800);
  ok("after finishing pankti: silent at 1.8 s", env.plays.length === 0);
  await b.pass(600); // 2.4 s
  ok("after finishing pankti: fires after 2.2 s", env.plays.length === 1);
  b.bus.emit("fm:put", { key: "b:japji", idx: 4 }); await b.pass(100);

  // 24c. onspeechstart at 1.9 s after pankti end resets timer; onspeechend counts 2.2 s of real quiet
  env.plays = [];
  emit({ left: 0, pace: 2, final: true });
  await b.pass(1900);
  ok("before speechstart at 1.9 s: silent", env.plays.length === 0);
  const m = mic();
  m.onspeechstart && m.onspeechstart({});
  await b.pass(500); // 2.4 s since original heardAt, 0.5 s since speechstart
  ok("onspeechstart at 1.9 s prevents firing at 2.4 s", env.plays.length === 0);
  await b.pass(1000); // 1.5 s since speechstart, still speaking
  m.onspeechend && m.onspeechend({});
  await b.pass(2000); // 2.0 s after speechend
  ok("onspeechend: silent at 2.0 s of quiet", env.plays.length === 0);
  await b.pass(400); // 2.4 s after speechend
  ok("onspeechend: fires after 2.2 s of real quiet", env.plays.length === 1);
  b.bus.emit("fm:put", { key: "b:japji", idx: 4 }); await b.pass(100);

  // 24d. Repeated/revised interim onresult (changed: false) resets timer and never cuts in
  env.plays = [];
  emit({ left: 0, pace: 2, final: false, changed: true });
  await b.pass(2000);
  emit({ left: 0, pace: 2, final: false, changed: false });
  await b.pass(2000); // 4.0 s total, 2.0 s since revision
  ok("repeated interim revision (changed:false) resets timer", env.plays.length === 0);
  emit({ left: 0, pace: 2, final: false, changed: false });
  await b.pass(2000);
  ok("second interim revision keeps timer silent", env.plays.length === 0);

  // 24e. Late isFinal:true with changed:false tightens wait from 2.9 s interim grace to 2.2 s from original heardAt
  env.plays = [];
  emit({ left: 0, pace: 2, final: false, changed: true }); // heardAt = T0, interim timer = T0 + 2900
  await b.pass(1200); // T0 + 1200
  emit({ left: 0, pace: 2, final: true, changed: false }); // should tighten to T0 + 2200 (1000 ms left)
  await b.pass(800); // T0 + 2000
  ok("late finalization: silent before 2.2 s from original heardAt", env.plays.length === 0);
  await b.pass(400); // T0 + 2400 (> 2200, < 2900)
  ok("late finalization: tightens to 2.2 s instead of adding another 2.2 s", env.plays.length === 1);
  b.bus.emit("fm:put", { key: "b:japji", idx: 4 }); await b.pass(100);

  // 24f. onspeechstart during slow MP3 fetch cancels before playback starts
  await go(b, { key: "a:701", li: 0 }); await b.pass(400);
  await b.imp("gr/followme").then(fm => fm.warmLine("a:701", 0)); await b.pass(100);
  await go(b, { key: "a:702", li: 0 }); await b.pass(400);
  await b.imp("gr/followme").then(fm => fm.warmLine("a:702", 0)); await b.pass(100);
  await go(b, { key: "a:700", li: 5 }); await b.pass(400);
  b.nav.connection = { saveData: true };
  env.plays = [];
  env.fetchDelay = 800;
  b.bus.emit("fm:heard", { t: b.T, phase: "follow", kept: true, key: "a:700", idx: 5, left: 0, pace: 2, final: true, changed: true, flow: 0, aside: "", sings: false });
  await b.pass(2350); // fetch starts at 2200, still in flight
  ok("slow fetch started before speechstart", env.plays.length === 0);
  mic().onspeechstart && mic().onspeechstart({});
  await b.pass(1000); // fetch finishes
  ok("onspeechstart during slow fetch cancels playback", env.plays.length === 0 && !cueEl(), JSON.stringify(env.plays));

  ok("no errors (group 10)", !b.errs.length, String(b.errs[0] && b.errs[0].stack));
}

ok.end();
