/* Opt-in pause prompt in Follow me (SPEC 3.14, DESIGN 5c, FOLLOW.md):
   - off by default (zero AudioContext / cue.js load)
   - Settings switch & conditional "Wait before playing" (Auto, 1.5 s, 2 s, 3 s, 5 s)
   - confirmation-head-driven (`fm:head`) + transcribed words signal (`fm:words`)
   - Auto speed adaptation from confirmed lines read so far, Stayer pace, and transcribed words
   - all safety guards (flow, sings, aside, hand-off, mic down, put, audio:play, mute, hidden, Shabad end)
   GR GC GS JSDOM */
import { boot, checker } from "./app.mjs";
import { go } from "./follow-card.mjs";
const ok = checker();

function makeCtxSpy(state) {
  return class FakeAudioContext {
    constructor() {
      state.created++;
      this.state = "running";
      this.currentTime = 0;
      this.destination = {};
    }
    resume() { this.state = "running"; return Promise.resolve(); }
    decodeAudioData(ab, res) {
      state.decoded++;
      res({ duration: 120, numberOfChannels: 1, length: 120 });
    }
    createGain() {
      return {
        gain: { value: 1, setValueCurveAtTime() {} },
        connect() {},
      };
    }
    createBufferSource() {
      const src = {
        buffer: null,
        onended: null,
        started: false,
        stopped: false,
        connect() {},
        start(when, off, len) {
          this.started = true;
          state.plays.push({ when, off, len, t: Date.now() });
          state.active.push(src);
        },
        stop() {
          this.stopped = true;
          state.stops++;
          const i = state.active.indexOf(src);
          if (i >= 0) state.active.splice(i, 1);
        },
      };
      return src;
    }
  };
}

async function openApp({ own = {}, key = "b:japji", li = 2, spy = null } = {}) {
  const audio = { created: 0, decoded: 0, plays: [], stops: 0, active: [] };
  const ls = { "gurbani-reader:rg-own": JSON.stringify(own) };
  const a = await boot({
    phone: true, mic: true, ls,
    spy: env => {
      const Ctx = makeCtxSpy(audio);
      env.give.AudioContext = Ctx;
      env.w.AudioContext = Ctx;
      const origFetch = env.give.fetch;
      const fakeFetch = async u => {
        if (/\.mp3(\?|$)/i.test(String(u))) {
          return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(16) };
        }
        return origFetch(u);
      };
      env.give.fetch = fakeFetch;
      env.w.fetch = fakeFetch;
      if (spy) spy(env);
    },
  });
  a.audio = audio;
  await go(a, { key, li });
  a.hit = q => a.$(q).dispatchEvent(new a.w.MouseEvent("click", { bubbles: true, cancelable: true }));
  a.log = async () => (await a.imp("gr/fmlog")).fmLogText();
  return a;
}

/* ---------- 1. Pure math: autoWaitMs, computeWaitMs, createSpeedTracker ---------- */
{
  const a = await openApp();
  const cue = await a.imp("rg/cue");
  ok("autoWaitMs scales inversely with speed and clamps to [1400, 4000]",
    cue.autoWaitMs(0.8) === 3850 &&
    cue.autoWaitMs(1.0) === 3300 &&
    cue.autoWaitMs(2.0) === 2200 &&
    cue.autoWaitMs(3.0) === 1833 &&
    cue.autoWaitMs(5.0) === 1540 &&
    cue.autoWaitMs(0.2) === 4000 &&
    cue.autoWaitMs(10) === 1400,
    JSON.stringify([0.8, 1, 2, 3, 5, 0.2, 10].map(cue.autoWaitMs)));

  ok("computeWaitMs uses custom wait when numeric, else Auto",
    cue.computeWaitMs({ setting: 1.5, wps: 0.8 }) === 1500 &&
    cue.computeWaitMs({ setting: 5, wps: 4.0 }) === 5000 &&
    cue.computeWaitMs({ setting: "auto", wps: 2.0 }) === 2200 &&
    cue.computeWaitMs({ setting: 2, wps: 2.0, left: 4, openWords: 2 }) === 2000 + 2000 + 500,
    JSON.stringify([
      cue.computeWaitMs({ setting: 1.5, wps: 0.8 }),
      cue.computeWaitMs({ setting: 5, wps: 4.0 }),
      cue.computeWaitMs({ setting: "auto", wps: 2.0 }),
      cue.computeWaitMs({ setting: 2, wps: 2.0, left: 4, openWords: 2 }),
    ]));

  const slow = cue.createSpeedTracker();
  let t = 10000;
  for (let i = 0; i < 6; i++) {
    slow.onHead({ t, key: "b:japji", idx: 1, tok: i, total: 6, pace: 1.0 });
    slow.onWords({ t, done: 1, open: 0, final: true });
    t += 1100;
  }
  const fast = cue.createSpeedTracker();
  t = 10000;
  for (let i = 0; i < 8; i++) {
    fast.onHead({ t, key: "b:japji", idx: 1, tok: i, total: 8, pace: 3.4 });
    fast.onWords({ t, done: 1, open: 0, final: true });
    t += 290;
  }
  ok("createSpeedTracker distinguishes slow (~0.9 wps) from fast (~3.4 wps)",
    slow.wps() > 0.7 && slow.wps() < 1.2 && fast.wps() > 2.8 && fast.wps() < 4.0 && slow.wps() < fast.wps(),
    JSON.stringify({ slow: slow.wps(), fast: fast.wps(), ss: slow.stats(), fs: fast.stats() }));
  // cross-line transition
  const cross = cue.createSpeedTracker();
  cross.onHead({ t: 1000, key: "b:japji", idx: 1, tok: 3, total: 5, pace: 2.0 });
  cross.onHead({ t: 2500, key: "b:japji", idx: 2, tok: 1, total: 6, pace: 2.0 });
  ok("createSpeedTracker counts words across consecutive lines",
    cross.stats().lineWords === 3 && Math.abs(cross.stats().lineWps - 2.0) < 0.05,
    JSON.stringify(cross.stats()));
}

/* ---------- 2. Default OFF: zero AudioContext & no cue firing ---------- */
{
  const a = await openApp();
  a.hit("#followBtn"); await a.pass(500);
  a.bus.emit("fm", { on: true, phase: "follow" });
  a.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: false });
  await a.pass(6000);
  ok("default OFF: no AudioContext created and no cue played",
    a.audio.created === 0 && a.audio.plays.length === 0 && !a.d.querySelector(".fm-cue"),
    JSON.stringify(a.audio));
  ok("default OFF: no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack));
}

/* ---------- 3. Settings UI: OFF hides wait control, ON reveals & loads cue.js ---------- */
{
  const a = await openApp();
  (await a.imp("rg/sheets")).openSettings(); await a.pass(300);
  const swEl = () => a.d.querySelector('#shBody [aria-label="Play next pankti on pause"]');
  const waitEl = () => a.d.querySelector('#shBody [aria-label="Wait before playing"]');
  ok("Settings: switch is OFF by default and Wait before playing is hidden",
    !!swEl() && swEl().getAttribute("aria-checked") === "false" && !waitEl());

  swEl().click(); await a.pass(400);
  ok("Settings: turning ON persists own.fmCue=true, warms AudioContext, and shows Wait before playing",
    a.ui.own.fmCue === true && a.audio.created >= 1 && !!waitEl());
  const opts = [...waitEl().querySelectorAll("button")].map(b => b.textContent.trim());
  ok("Settings: Wait before playing has Auto, 1.5 s, 2 s, 3 s, 5 s",
    JSON.stringify(opts) === JSON.stringify(["Auto", "1.5 s", "2 s", "3 s", "5 s"]),
    JSON.stringify(opts));

  [...waitEl().querySelectorAll("button")].find(b => b.textContent.trim() === "3 s").click(); await a.pass(200);
  ok("Settings: choosing 3 s persists own.fmCueWait=3", a.ui.own.fmCueWait === 3, String(a.ui.own.fmCueWait));

  swEl().click(); await a.pass(200);
  ok("Settings: turning OFF persists own.fmCue=false and hides Wait before playing",
    a.ui.own.fmCue === false && !waitEl());
}

/* ---------- 4. Confirmation-head firing, cancellation, mid-pankti & custom waits ---------- */
{
  const a = await openApp({ own: { fmCue: true, fmCueWait: 1.5 } });
  const h0 = a.head();
  a.hit("#followBtn"); await a.pass(500);
  a.bus.emit("fm", { on: true, phase: "follow" });
  a.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: false });
  await a.pass(1200);
  ok("custom 1.5 s: silent at 1.2 s", a.audio.plays.length === 0, String(a.audio.plays.length));
  await a.pass(600);
  ok("custom 1.5 s: plays next pankti after 1.5 s and paints .fm-cue",
    a.audio.plays.length >= 1 && !!a.d.querySelector('#stream section[data-k="b:japji"] p.line[data-i="3"].fm-cue'),
    JSON.stringify({ plays: a.audio.plays.length, hasCue: !!a.d.querySelector(".fm-cue") }));
  ok("place, head, and main player untouched", a.head() === h0 && a.player.paused);
  const L = await a.log();
  ok("logs cue.play with wps and wait metadata", /cue\.play.*"wps":.*"wait":1\.5/.test(L), L.slice(-300));

  // advancing confirmation head cancels active cue and re-arms
  const playsBefore = a.audio.plays.length, stopsBefore = a.audio.stops;
  a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 3, tok: 1, left: 4, total: 6, pace: 2.0, flow: 0, sings: false, aside: "", put: false });
  await a.pass(100);
  ok("next fm:head cancels playing cue and clears .fm-cue",
    a.audio.stops > stopsBefore && !a.d.querySelector(".fm-cue"),
    JSON.stringify({ stops: a.audio.stops, stopsBefore }));
  // mid-pankti (left: 4): slower measured speed gives up to +3500 ms extra -> <= 5000 ms total
  await a.pass(2000);
  ok("mid-pankti head (left: 4): still waiting at 2.1 s", a.audio.plays.length === playsBefore, String(a.audio.plays.length));
  await a.pass(3200);
  ok("mid-pankti head (left: 4): fires after extra allowance", a.audio.plays.length > playsBefore, String(a.audio.plays.length));

  // custom 5 s wait
  a.ui.setOwn("fmCueWait", 5); a.bus.emit("fm:cue-wait", 5);
  const p5 = a.audio.plays.length;
  a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 4, tok: 5, left: 0, total: 6, pace: 3.0, flow: 0, sings: false, aside: "", put: false });
  await a.pass(3500);
  ok("custom 5 s: still silent at 3.5 s", a.audio.plays.length === p5, String(a.audio.plays.length));
  await a.pass(2000);
  ok("custom 5 s: fires after 5 s", a.audio.plays.length > p5, String(a.audio.plays.length));
}

/* ---------- 5. Auto wait adapts to slow vs fast confirmed lines + fm:words deferral ---------- */
{
  // slow reader (~0.9 wps -> ~3500 ms auto wait)
  const slow = await openApp({ own: { fmCue: true, fmCueWait: "auto" } });
  slow.hit("#followBtn"); await slow.pass(500);
  slow.bus.emit("fm", { on: true, phase: "follow" });
  slow.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  for (let i = 0; i < 6; i++) {
    slow.bus.emit("fm:head", { t: slow.T, key: "b:japji", idx: 2, tok: i, left: 5 - i, total: 6, pace: 0.9, flow: 0, sings: false, aside: "", put: false });
    slow.bus.emit("fm:words", { t: slow.T, done: 1, open: 0, final: true, moved: true, waiting: false });
    if (i < 5) await slow.pass(1100);
  }
  await slow.pass(2200);
  ok("Auto (slow ~0.9 wps): still waiting at 2.2 s", slow.audio.plays.length === 0, String(slow.audio.plays.length));
  await slow.pass(2000);
  ok("Auto (slow ~0.9 wps): plays by 4.2 s", slow.audio.plays.length >= 1, String(slow.audio.plays.length));

  // fast reader (~3.2 wps -> ~1780 ms auto wait)
  const fast = await openApp({ own: { fmCue: true, fmCueWait: "auto" } });
  fast.hit("#followBtn"); await fast.pass(500);
  fast.bus.emit("fm", { on: true, phase: "follow" });
  fast.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  for (let i = 0; i < 6; i++) {
    fast.bus.emit("fm:head", { t: fast.T, key: "b:japji", idx: 2, tok: i, left: 5 - i, total: 6, pace: 3.2, flow: 0, sings: false, aside: "", put: false });
    fast.bus.emit("fm:words", { t: fast.T, done: 1, open: 0, final: true, moved: true, waiting: false });
    if (i < 5) await fast.pass(310);
  }
  await fast.pass(2200);
  ok("Auto (fast ~3.2 wps): plays by 2.2 s (sooner than slow reader)", fast.audio.plays.length >= 1, String(fast.audio.plays.length));

  // fm:words interim deferral and finalization tightening
  const dw = await openApp({ own: { fmCue: true, fmCueWait: 1.5 } });
  dw.hit("#followBtn"); await dw.pass(500);
  dw.bus.emit("fm", { on: true, phase: "follow" });
  dw.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  dw.bus.emit("fm:head", { t: dw.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: false });
  await dw.pass(1200);
  dw.bus.emit("fm:words", { t: dw.T, done: 0, open: 2, final: false, moved: false, waiting: false });
  await dw.pass(600);
  ok("fm:words interim non-waiting: defers past original 1.5 s", dw.audio.plays.length === 0, String(dw.audio.plays.length));
  dw.bus.emit("fm:words", { t: dw.T, done: 2, open: 0, final: true, moved: false, waiting: false });
  await dw.pass(600);
  ok("fm:words finalization: tightens and plays", dw.audio.plays.length >= 1, String(dw.audio.plays.length));
}

/* ---------- 6. Fast reading, mic.wake, background noise, and safety guards ---------- */
{
  // fast reader (4.5 wps, flow 0.625) DOES fire when paused after confirmation head stops
  const fr = await openApp({ own: { fmCue: true, fmCueWait: 1.5 } });
  fr.hit("#followBtn"); await fr.pass(500);
  fr.bus.emit("fm", { on: true, phase: "follow" });
  fr.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  fr.bus.emit("fm:head", { t: fr.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 4.5, flow: 0.625, sings: false, aside: "", put: false });
  await fr.pass(2000);
  ok("fast reader (4.5 wps, flow 0.625): plays cue on pause", fr.audio.plays.length >= 1, String(fr.audio.plays.length));

  // brief mic.wake restart (50 ms down -> up) during a pause still fires the cue cleanly
  const mw = await openApp({ own: { fmCue: true, fmCueWait: 1.5 } });
  mw.hit("#followBtn"); await mw.pass(500);
  mw.bus.emit("fm", { on: true, phase: "follow" });
  mw.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  mw.bus.emit("fm:head", { t: mw.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 4.0, flow: 0, sings: false, aside: "", put: false });
  await mw.pass(600);
  mw.bus.emit("fm:mic", { live: false, online: true, fails: 0 });
  await mw.pass(50);
  mw.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  await mw.pass(1500);
  ok("brief mic.wake restart during pause: re-arms and fires cue", mw.audio.plays.length >= 1, String(mw.audio.plays.length));

  // low-confidence background noise (sure < 0.5 or waiting) does NOT block the cue
  const bn = await openApp({ own: { fmCue: true, fmCueWait: 1.5 } });
  bn.hit("#followBtn"); await bn.pass(500);
  bn.bus.emit("fm", { on: true, phase: "follow" });
  bn.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  bn.bus.emit("fm:head", { t: bn.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 4.0, flow: 0.5, sings: false, aside: "", put: false });
  await bn.pass(800);
  bn.bus.emit("fm:words", { t: bn.T, done: 0, open: 2, final: false, moved: false, waiting: false, sure: 0.16 });
  await bn.pass(400);
  bn.bus.emit("fm:words", { t: bn.T, done: 0, open: 3, final: false, moved: false, waiting: true, sure: 0.05 });
  await bn.pass(1000);
  ok("low-confidence background noise does not block cue", bn.audio.plays.length >= 1, String(bn.audio.plays.length));

  // active matching interim deferral is capped at 1.5 s past head deadline
  const cp = await openApp({ own: { fmCue: true, fmCueWait: 1.5 } });
  cp.hit("#followBtn"); await cp.pass(500);
  cp.bus.emit("fm", { on: true, phase: "follow" });
  cp.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
  cp.bus.emit("fm:head", { t: cp.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: false });
  for (let i = 0; i < 8; i++) {
    await cp.pass(500);
    cp.bus.emit("fm:words", { t: cp.T, done: 0, open: i + 1, final: false, moved: false, waiting: false, sure: 0.85 });
  }
  ok("repeated matching interims cannot block cue past cap", cp.audio.plays.length >= 1, String(cp.audio.plays.length));

  const guard = async (name, setup) => {
    const a = await openApp({ own: { fmCue: true, fmCueWait: 1.5 } });
    a.hit("#followBtn"); await a.pass(500);
    a.bus.emit("fm", { on: true, phase: "follow" });
    a.bus.emit("fm:mic", { live: true, online: true, fails: 0 });
    await setup(a);
    await a.pass(4000);
    ok("guard: " + name, a.audio.plays.length === 0, String(a.audio.plays.length));
  };
  await guard("Kirtan sings", a => { a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 1.2, flow: 0, sings: true, aside: "", put: false }); });
  await guard("aside (Fateh/Jaap)", a => { a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 1.2, flow: 0, sings: false, aside: "fateh", put: false }); });
  await guard("hand scrolled away", a => { a.bus.emit("fm:hand", true); a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: false }); });
  await guard("mic down", a => { a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: false }); a.bus.emit("fm:mic", { live: false, online: false, fails: 1 }); });
  await guard("fm:head with put=true", a => a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 1, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: true }));
  await guard("volume muted (0%)", async a => { const V = await a.imp("rg/volume"); V.setVolume(0); a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: false }); });
  await guard("main audio playing", a => { a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: false }); a.bus.emit("audio:play"); });
  await guard("word tapped (fm:put)", a => { a.bus.emit("fm:head", { t: a.T, key: "b:japji", idx: 2, tok: 4, left: 0, total: 5, pace: 2.0, flow: 0, sings: false, aside: "", put: false }); a.bus.emit("fm:put", { key: "b:japji", idx: 2 }); });
  await guard("one Shabad end does not wrap", async a => {
    const One = await a.imp("rg/shabad");
    a.scr.show("search"); await a.pass(300); a.scr.show("read"); One.fromSearch("a:729", 17); await a.pass(2500);
    const P = One.parts(), last = P[P.length - 1];
    a.bus.emit("fm:head", { t: a.T, key: last.key, idx: last.to, tok: 3, left: 0, total: 4, pace: 2.0, flow: 0, sings: false, aside: "", put: false });
  });
}

/* ---------- 7. Cross-Ang nextPankti ---------- */
{
  const a = await openApp({ own: { fmCue: true, fmCueWait: 1.5 }, key: "a:729", li: 0 });
  const cue = await a.imp("rg/cue");
  const it = a.data.peekItem("a:729");
  const n = await cue.nextPankti("a:729", it.lines.length - 1);
  ok("nextPankti crosses Ang boundary into a:730", !!n && n.key === "a:730" && n.idx >= 0, JSON.stringify(n));
}

ok.end();
