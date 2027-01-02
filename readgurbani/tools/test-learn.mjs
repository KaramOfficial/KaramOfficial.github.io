/* Learn mode (SPEC 3.15): active recall with Follow me's mic, tap-to-flash peek,
   confirmation-head reveal, daily max per Bani (default 2), Settings control,
   and Home preview rotation showing next pankti + last few learned.
   JSDOM=… GC=… GS=… GR=… node --experimental-vm-modules tools/test-learn.mjs */
import { boot } from "./app.mjs";
let bad = 0;
const ok = (n, c, w) => { console.log((c ? "ok   " : "FAIL ") + n, c ? "" : "-> " + (w ?? "")); if (!c) bad++; };
const P = "gurbani-reader:";

async function open(bani = "japji", o = {}) {
  const a = await boot({ phone: true, mic: true, lh: 60, ...o });
  await a.scr.read(() => a.scr.openBani(bani));
  await a.pass(2500);
  a.Learn = await a.imp("rg/learn");
  a.S = await a.imp("gr/stream");
  a.dayOf = (await a.imp("rg/days")).dayOf;
  return a;
}
const shown = (a, key, i) => { const el = a.S.lineEl(key, i); return !!(el && el.classList.contains("lrn-show")); };
const peeked = (a, key, i) => { const el = a.S.lineEl(key, i); return !!(el && el.classList.contains("lrn-peek")); };

/* 1. Default max = 2, Settings updates own.learnMax */
{
  const a = await open("japji");
  ok("default max panktis per day is 2", a.Learn.maxPerDay() === 2, a.Learn.maxPerDay());
  const sh = await a.imp("rg/sheets");
  sh.openSettings(); await a.pass(300);
  const g = [...a.d.querySelectorAll("#sheet .seg")].find(x => x.getAttribute("aria-label") === "Max panktis a day");
  ok("Settings has Max panktis a day control", !!g && [...g.children].some(b => b.textContent === "2" && b.classList.contains("on")));
  [...g.children].find(b => b.textContent === "3").click(); await a.pass(100);
  ok("changing setting updates maxPerDay to 3", a.Learn.maxPerDay() === 3 && a.ui.own.learnMax === 3, a.ui.own.learnMax);
  [...g.children].find(b => b.textContent === "2").click(); await a.pass(100);
  sh.shut(); await a.pass(200);
  ok("settings no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack));
}

/* 2. Hiding, tap-to-flash peek, confirmation-head reveal, and daily cap of 2 */
{
  const a = await open("japji");
  const it = a.data.peekItem("b:japji");
  const real = [];
  for (let i = 0; i < it.lines.length; i++) if (a.Learn.isLearnPankti(it.lines[i])) real.push(i);
  const [r0, r1, r2] = real;
  a.ui.setBars(true, { full: true }); await a.pass(200);
  ok("Learn mode button behind pill arrow", !!a.$("#learnBtn"));
  a.press("#learnBtn"); await a.pass(500);
  ok("Learn mode starts: body.learning, #learnX visible, all panktis hidden", a.d.body.classList.contains("learning") && !!a.$("#learnX") && !shown(a, "b:japji", r0) && !shown(a, "b:japji", r1), `r0=${shown(a,"b:japji",r0)} r1=${shown(a,"b:japji",r1)}`);

  /* tap flashes next pankti without revealing permanently or adding to Review */
  const rv0 = (a.store.favById(a.store.REVIEW) || { items: [] }).items.length;
  const target = a.S.lineEl("b:japji", r0) || a.$("#stream");
  target.dispatchEvent(new a.w.MouseEvent("click", { bubbles: true, cancelable: true, clientX: 150, clientY: 300 }));
  await a.pass(100);
  ok("tap flashes next pankti (.lrn-peek) without lrn-show", peeked(a, "b:japji", r0) && !shown(a, "b:japji", r0));
  await a.pass(1600);
  ok("peek fades back out after ~1.35 s and does not add to Review", !peeked(a, "b:japji", r0) && !shown(a, "b:japji", r0) && (a.store.favById(a.store.REVIEW) || { items: [] }).items.length === rv0);

  /* confirmation head on r0: r0 stays HIDDEN until confirmation head moves to r1 */
  a.bus.emit("fm:at", { key: "b:japji", idx: r0 }); await a.pass(100);
  ok("confirmation head on pankti 1 keeps pankti 1 hidden", !shown(a, "b:japji", r0));
  a.bus.emit("fm:at", { key: "b:japji", idx: r1 }); await a.pass(150);
  ok("confirmation head moving to pankti 2 reveals pankti 1 only", shown(a, "b:japji", r0) && !shown(a, "b:japji", r1));

  /* confirmation head finishes pankti 2 (left === 0): reveals pankti 2, hits daily cap 2/2, stops mic */
  a.bus.emit("fm:head", { t: Date.now(), key: "b:japji", idx: r1, tok: 3, left: 0, total: 4, pace: 2, flow: 0, sings: false, aside: "" });
  await a.pass(200);
  ok("final word of pankti 2 confirmed: reveals pankti 2, keeps pankti 3 hidden, hits 2/2 cap", shown(a, "b:japji", r1) && !shown(a, "b:japji", r2) && /2\/2/.test(a.$("#learnX span").textContent) && !a.d.body.classList.contains("fm-on"), a.$("#learnX span").textContent);

  /* further confirmation head events past cap must NOT reveal pankti 3 */
  a.bus.emit("fm:at", { key: "b:japji", idx: r2 + 1 }); await a.pass(100);
  ok("cannot exceed daily cap of 2", !shown(a, "b:japji", r2));

  /* persisted state contains upTo, todayN, nextIdx, nextText, lastFew */
  const st = JSON.parse(a.w.localStorage.getItem(P + "rg-learn") || "null");
  const rec = st && st.banis && st.banis.japji;
  ok("persists japji learning progress, next pankti, and lastFew", !!rec && rec.upTo === r1 && rec.todayN === 2 && rec.nextIdx === r2 && !!rec.nextText && Array.isArray(rec.lastFew) && rec.lastFew.length === 2, JSON.stringify(rec));

  /* raising max to 3 allows learning pankti 3 */
  a.ui.setOwn("learnMax", 3); a.bus.emit("learn:max", 3); await a.pass(200);
  a.bus.emit("fm:at", { key: "b:japji", idx: r2 + 1 }); await a.pass(150);
  ok("raising max to 3 unlocks and reveals pankti 3", shown(a, "b:japji", r2));

  /* stopping restores lines */
  a.press("#learnX"); await a.pass(200);
  ok("stopping Learn mode removes body.learning and lrn-show", !a.d.body.classList.contains("learning") && !shown(a, "b:japji", r0));
  ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack));
}

/* 3. Multiple Banis tracked + Home preview rotates by time of day & shows lastFew + nextText */
{
  const mk = (nowMs) => {
    const day = (() => { const d = new Date(nowMs); if (d.getHours() < 2) d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); })();
    return {
      [P + "rg-learn"]: JSON.stringify({
        banis: {
          japji: { upTo: 2, day, todayN: 0, ts: nowMs - 1000, nextIdx: 3, nextText: "ਹੁਕਮੀ ਹੋਵਨਿ ਆਕਾਰ ਹੁਕਮੁ ਨ ਕਹਿਆ ਜਾਈ ॥", lastFew: ["ੴ ਸਤਿ ਨਾਮੁ ਕਰਤਾ ਪੁਰਖੁ", "ਸੋਚੈ ਸੋਚਿ ਨ ਹੋਵਈ"], learned: 2, total: 100, done: false },
          chaupai: { upTo: 1, day, todayN: 0, ts: nowMs - 500, nextIdx: 2, nextText: "ਸਭੈ ਕਾਜ ਸਵਾਰੇ ਹਮਰੇ ॥", lastFew: ["ਹਮਰੀ ਕਰੋ ਹਾਥ ਦੈ ਰਛਾ ॥"], learned: 1, total: 100, done: false },
        },
      }),
    };
  };
  const morning = new Date(2026, 11, 28, 7, 30).getTime();
  const afternoon = new Date(2026, 11, 28, 14, 0).getTime();
  const a1 = await boot({ phone: true, mic: true, now: morning, ls: mk(morning) });
  await a1.pass(1500);
  const s1 = [...a1.d.querySelectorAll("#scrHome .slide")].filter(s => /Learn/.test(s.textContent));
  ok("Home preview shows slides for both tracked Banis", s1.length === 2, s1.map(x => x.textContent).join(" | "));
  ok("Learn slide shows lastFew (<small>) above next pankti (.own)", s1.every(s => s.querySelectorAll(".hero-line small").length >= 1 && !!s.querySelector(".hero-line .own")), s1[0] && s1[0].innerHTML.slice(0, 300));
  const order1 = s1.map(s => /ਜਪੁਜੀ/.test(s.textContent) ? "japji" : "chaupai").join(",");

  const a2 = await boot({ phone: true, mic: true, now: afternoon, ls: mk(afternoon) });
  await a2.pass(1500);
  const slides2 = [...a2.d.querySelectorAll("#scrHome .slide")];
  const s2 = slides2.filter(s => /Learn/.test(s.textContent));
  const order2 = s2.map(s => /ਜਪੁਜੀ/.test(s.textContent) ? "japji" : "chaupai").join(",");
  ok("Home preview rotates tracked Learn Banis between morning and afternoon", order1 !== order2, `${order1} vs ${order2}`);
  ok("Afternoon puts an open Learn slide first on Home", /Learn/.test(slides2[0].textContent), slides2[0] && slides2[0].textContent);

  /* clicking Learn CTA opens Bani straight into Learn mode */
  a2.$("#scrHome .cta").click(); await a2.pass(2500);
  ok("pressing Learn CTA opens the Bani in Learn mode", a2.d.body.dataset.screen === "read" && a2.d.body.classList.contains("learning"), `${a2.d.body.dataset.screen} learning=${a2.d.body.classList.contains("learning")}`);
  ok("Home preview no errors", !a1.errs.length && !a2.errs.length, String((a1.errs[0] || a2.errs[0]) && (a1.errs[0] || a2.errs[0]).stack));
}

/* 4. Starting Learn mode from current active position mid-Bani */
{
  const a = await open("japji");
  const it = a.data.peekItem("b:japji");
  const real = [];
  for (let i = 0; i < it.lines.length; i++) if (a.Learn.isLearnPankti(it.lines[i])) real.push(i);
  const start = real[10], next = real[11], before = real[9];
  await a.E.openTarget("b:japji", start); await a.pass(2000);
  const yBefore = a.y;
  a.ui.setBars(true, { full: true }); await a.pass(200);
  a.press("#learnBtn"); await a.pass(500);
  ok("mid-Bani start keeps prior lines visible and hides active position onward", shown(a, "b:japji", before) && !shown(a, "b:japji", start) && !shown(a, "b:japji", next), `before=${shown(a,"b:japji",before)} start=${shown(a,"b:japji",start)} next=${shown(a,"b:japji",next)}`);
  ok("mid-Bani start does not jump back to line 0", Math.abs(a.y - yBefore) < 200, `${yBefore} -> ${a.y}`);
  a.bus.emit("fm:at", { key: "b:japji", idx: next }); await a.pass(150);
  const st = JSON.parse(a.w.localStorage.getItem(P + "rg-learn") || "null");
  const rec = st && st.banis && st.banis.japji;
  ok("confirming mid-Bani line reveals it and tracks from=start", shown(a, "b:japji", start) && !shown(a, "b:japji", next) && rec && rec.from === start && rec.upTo === start && rec.todayN === 1 && rec.lastFew.length === 1, JSON.stringify(rec));
  ok("mid-Bani start no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack));
}

console.log(bad ? bad + " BAD" : "ALL OK");
process.exit(bad ? 1 : 0);
