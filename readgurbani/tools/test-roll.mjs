/* The page goes on at his own speed (SPEC 3.13, DESIGN 5w): the offer, the speed in words, his hand, a tap, the end. A made-up hand, no real one. JSDOM=… GC=… GS=… GR=… node --experimental-vm-modules tools/test-roll.mjs [part] */
import { boot } from "./app.mjs"; let bad = 0; const part = process.argv[2] || "", ok = (n, c, w) => { console.log((c ? "ok   " : "FAIL ") + n, c ? "" : "-> " + (w ?? "")); if (!c) bad++; };
const letters = t => t.split(/\s+/).filter(x => /[\u0a05-\u0a39\u0a59-\u0a5e\u0a72-\u0a74]/.test(x)).length;
async function open(bani = "sukhmani", o = {}) { const a = await boot({ phone: true, mic: true, lh: 60, ...o }); await a.scr.read(() => a.scr.openBani(bani)); await a.pass(3500); a.ui.setBars(false); await a.pass(300); a.Roll = await a.imp("rg/roll"); a.$b = c => a.d.body.classList.contains(c); a.offer = () => a.$("#roll").classList.contains("on"); return a; }
/* read by hand at wps words a second: a push of a few panktis, a rest as long as they take */
async function hand(a, wps, secs, skew = [1, 1.1, 0.92]) { const S = await a.imp("gr/stream"), E = await a.imp("gr/engine"); let n = 0; for (let t = 0; t < secs && !a.offer();) { const e = a.eye(), it = a.data.peekItem(e.key); let w = 0; for (let i = e.idx; i < e.idx + 4 && i < it.lines.length; i++) w += letters(it.lines[i].text); const el = S.lineEl(e.key, Math.min(it.lines.length - 1, e.idx + 4)); await a.scroll(el.getBoundingClientRect().top - E.readingY() + 2, 300, 0); const ms = w / wps * 1000 * skew[n++ % skew.length] - 300; await a.pass(ms); t += ms / 1000 + 0.3; if (a.offer()) return t; } return 0; }
const at = a => a.eye().key + "/" + a.eye().idx, gone = (a, p, q) => { let w = 0; const it = a.data.peekItem(p.key); for (let i = p.idx; i < q.idx; i++) w += letters(it.lines[i].text); return w; };
const touch = async (a, dy, ms = 300) => { const t = a.$("#stream p.line"), f = (n, y) => { const e = new a.w.Event(n, { bubbles: true }); e.touches = n === "touchend" ? [] : [{ clientX: 100, clientY: y }]; t.dispatchEvent(e); }; f("touchstart", 500); await a.pass(60); if (dy) { f("touchmove", 500 - dy); a.setY(a.y + dy); } await a.pass(ms); f("touchend", 500 - dy); };
if (!part || part === "offer") {
  const a = await open(); ok("nothing before he has read", !a.offer()); { const t = await hand(a, 2.5, 150); ok("a settled speed for over a minute: the button is there", a.offer() && t > 62 && t < 115, t); } const y = a.y; await a.pass(3000); ok("the page doesn't move for it", a.y === y); await a.pass(6000); ok("left alone: gone", !a.offer()); await hand(a, 2.5, 150); ok("once a sitting", !a.offer()); ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 300));
}
if (!part || part === "none") {
  const a = await open(); for (const v of [1.4, 3.2, 1.6, 4, 2]) await hand(a, v, 32); ok("at no settled speed: no button", !a.offer()); await a.pass(40e3); await hand(a, 2.5, 58); await a.pass(30e3); await hand(a, 2.5, 58); ok("a pause between: it is measured anew", !a.offer()); ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 300));
}
if (!part || part === "roll") {
  const a = await open(); await hand(a, 2.5, 130); ok("(the button)", a.offer()); const p = { ...a.eye() }; a.press("#roll"); await a.pass(200); ok("pressed: no button, no controls, it runs", a.$b("rolling") && a.$b("bars-hidden") && !a.offer()); await a.pass(40e3); const q = a.eye(), w = gone(a, p, q); ok("40 s: about his 100 words", w > 78 && w < 122, w + " " + p.idx + "-" + q.idx); ok("his place goes along", Math.abs(+(a.head("bani:sukhmani") || "").split("/")[1] - q.idx) <= 1, a.head("bani:sukhmani") + " " + at(a));
  let big = 0, back = 0; for (let i = 0, y = a.y; i < 200; i++) { await a.pass(50); big = Math.max(big, a.y - y); back = Math.max(back, y - a.y); y = a.y; } ok("it glides: never a jump, never back", big < 14 && back < 0.5, big + " " + back);
  { const y = a.y; await touch(a, 0, 1500); ok("a finger down: it holds", Math.abs(a.y - y) < 3, a.y - y); await a.pass(1500); ok("let go: it goes on", a.y > y + 4); }
  { const y0 = a.y; await touch(a, 180, 200); const y = a.y; ok("a drag moves it", y > y0 + 170); await a.pass(400); ok("still for a moment", Math.abs(a.y - y) < 2); await a.pass(2500); ok("…and goes on from there", a.y > y + 5 && a.$b("rolling")); }
  a.press("#stream"); await a.pass(400); ok("a tap: the controls, it holds", !a.$b("bars-hidden") && a.$b("rolling")); { const y = a.y; await a.pass(5000); ok("  as long as he likes", a.y === y); const c = a.$("#rollX"); ok("  Scrolling ×", /Scrolling/.test(c.textContent)); a.press("#stream"); await a.pass(2500); ok("another tap: on again", a.$b("bars-hidden") && a.y > y + 4); }
  a.ui.setBars(true); await a.pass(200); a.press("#rollX"); await a.pass(300); { const y = a.y; a.ui.setBars(false); await a.pass(4000); ok("×: ended", !a.$b("rolling") && a.y === y); } ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 300));
}
if (!part || part === "speed") {
  const a = await open(); a.ui.setBars(true, { full: true }); await a.pass(200); ok("behind the pill's arrow", !!a.$("#rollBtn")); a.press("#rollBtn"); await a.pass(8000); ok("it runs without an offer, at a middling speed", a.$b("rolling") && a.$b("bars-hidden")); const v = () => JSON.parse(a.w.localStorage.getItem("gurbani-reader:rg-roll")).v, tell = async f => { await f(); a.ui.setBars(true); await a.pass(100); }; await a.pass(10e3); await touch(a, 120, 200); await a.pass(12e3); await touch(a, 120, 200); await a.pass(3000); a.ui.setBars(true); await a.pass(100); a.press("#rollX"); await a.pass(300); const fast = v(); ok("a little on by hand, twice: faster, a fifth at most each time", fast > 2.45 && fast <= 2.4 * 1.44 + 0.01, fast);
  a.ui.setBars(true, { full: true }); await a.pass(100); a.press("#rollBtn"); await a.pass(12e3); await touch(a, -150, 200); await a.pass(3000); a.ui.setBars(true); await a.pass(100); a.press("#rollX"); await a.pass(200); ok("back by hand: slower", v() < fast - 0.05 && v() >= fast * 0.8 - 0.01, fast + " " + v());
  a.ui.setBars(true, { full: true }); await a.pass(100); a.press("#rollBtn"); await a.pass(1500); a.press("#playBtn"); await a.pass(1500); ok("Play ends it", !a.$b("rolling")); ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 300));
}
if (!part || part === "end") {
  const a = await open("japji", { lh: 60 }), ends = []; a.bus.on("complete", (...x) => ends.push(x[0])); a.w.localStorage.setItem("gurbani-reader:rg-roll", JSON.stringify({ v: 6, no: 0 })); a.ui.setBars(true, { full: true }); await a.pass(100); a.press("#rollBtn"); let n = 0; while (a.$b("rolling") && a.eye().key === "b:japji" && n++ < 80) await a.pass(10e3); ok("a whole Bani, and on into the next", a.$b("rolling") && a.eye().key !== "b:japji", at(a) + " " + n); ok("read through: complete, as by hand", ends.includes("japji"), ends.join()); await a.pass(6000); ok("his place is in the next one", (await a.imp("gr/store")).activeCtx() !== "bani:japji"); a.scr.show("home"); await a.pass(600); ok("the page left: ended", !a.$b("rolling")); ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 300));
}
if (!part || part === "shabad") {
  const a = await open(), One = await a.imp("rg/shabad"); a.scr.show("search"); await a.pass(500); a.scr.show("read"); One.fromSearch("a:671", 12); await a.pass(3500); a.Roll.T.SPAN = 5; a.ui.setBars(false); await hand(a, 2.5, 20); ok("a Shabad from Search: no offer", !a.offer()); a.ui.setBars(true, { full: true }); await a.pass(100); a.press("#rollBtn"); let n = 0; while (a.$b("rolling") && n++ < 40) await a.pass(5000); ok("one Shabad: at its end it stops, the controls are there", !a.$b("rolling") && !a.$b("bars-hidden") && One.viewing(), n); ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 300));
}
if (!part || part === "recent") {
  const a = await open(); const r = a.Roll.recent;
  /* 100 slow words (1.5 wps) followed by 100 fast words (4.0 wps) -> ~4.0 wps */
  const mix = [
    { t: 0, w: 0 }, { t: 20, w: 30 }, { t: 40, w: 60 }, { t: 66.67, w: 100 },
    { t: 74.17, w: 130 }, { t: 81.67, w: 160 }, { t: 91.67, w: 200 },
  ];
  const rm = r(mix); ok("recent uses last 100 words after speed change", rm > 3.85 && rm < 4.15, rm);
  /* stops at pauses > GAP */
  const gap = [{ t: 0, w: 0 }, { t: 10, w: 20 }, { t: 40, w: 60 }, { t: 50, w: 100 }];
  const rg = r(gap); ok("recent stops at pauses over GAP", rg > 3.85 && rg < 4.15, rg);
  /* stops at backward scroll */
  const back = [{ t: 0, w: 0 }, { t: 10, w: 40 }, { t: 15, w: 35 }, { t: 25, w: 75 }];
  const rb = r(back); ok("recent stops at backward scroll", rb > 3.85 && rb < 4.15, rb);
  /* too few words or too short duration -> 0 */
  ok("recent returns 0 for < 20 words", r([{ t: 0, w: 0 }, { t: 5, w: 19 }]) === 0);
  ok("recent returns 0 for < 3 s", r([{ t: 0, w: 0 }, { t: 2.5, w: 20 }]) === 0);
  /* e2e: stale saved 1.5 wps overridden by ~100+ words read at 4.0 wps in current session */
  a.w.localStorage.setItem("gurbani-reader:rg-roll", JSON.stringify({ v: 1.5, no: 0 }));
  await hand(a, 4.0, 38);
  a.ui.setBars(true, { full: true }); await a.pass(200);
  a.press("#rollBtn"); await a.pass(200);
  const v = JSON.parse(a.w.localStorage.getItem("gurbani-reader:rg-roll")).v;
  ok("rollBtn learns last 100 words speed from session (~4.0, not stale 1.5)", a.$b("rolling") && v > 3.2 && v < 4.8, v);
  ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 300));
}
if (!part || part === "lock") {
  const a = await open(), notes = [], posStates = []; let closed = 0;
  const ms = { metadata: null, playbackState: "none", setActionHandler() {}, setPositionState: s => { if (s) posStates.push(s); } };
  Object.defineProperty(a.w, "Notification", { value: { permission: "granted" }, configurable: true });
  Object.defineProperty(a.w, "MediaMetadata", { value: function (o) { Object.assign(this, o); }, configurable: true });
  Object.defineProperty(a.w.navigator, "mediaSession", { value: ms, configurable: true });
  Object.defineProperty(a.w.navigator, "serviceWorker", { value: { ready: Promise.resolve({ showNotification: async (t, o) => { notes.push({ t, ...o }); }, getNotifications: async () => [{ close: () => { closed++; } }] }), addEventListener() {} }, configurable: true });
  a.w.localStorage.setItem("gurbani-reader:rg-roll", JSON.stringify({ v: 2.5, no: 0 }));
  a.ui.setBars(true, { full: true }); await a.pass(200);
  a.press("#rollBtn"); await a.pass(1000);
  const setVis = s => { Object.defineProperty(a.d, "visibilityState", { value: s, configurable: true }); a.d.dispatchEvent(new a.w.Event("visibilitychange")); };
  const p = { ...a.eye() }, y0 = a.y;
  setVis("hidden"); await a.pass(500);
  const firstNote = notes[0], firstMeta = ms.metadata;
  ok("MediaSession plays with current + next pankti on lock", ms.playbackState === "playing" && !!firstMeta && !!firstMeta.title && !!firstMeta.artist && firstMeta.title !== firstMeta.artist, JSON.stringify(firstMeta));
  ok("lock notification shown immediately in clean Option B layout with VLC progress bar, quiet", !!firstNote && firstNote.tag === "rg-roll" && firstNote.silent === true && !!firstNote.t && /▸ /.test(firstNote.body) && /────────/.test(firstNote.body) && /\d+:\d{2}\s+━*●─*\s+\d+:\d{2}/.test(firstNote.body) && firstNote.actions.some(x => x.action === "refresh") && firstNote.actions.some(x => x.action === "stop"), JSON.stringify(firstNote));
  await a.pass(5e3);
  ok("MediaSession updates quickly while locked", !!ms.metadata && (ms.metadata.title !== firstMeta.title || ms.metadata.artist !== firstMeta.artist), ms.metadata && (ms.metadata.title + " | " + ms.metadata.artist));
  await a.pass(3e3);
  const midNote = notes[notes.length - 1];
  ok("lock notification updates into Astpadi 1 with numbered title (1., not 8.)", notes.length >= 2 && !!midNote && midNote.tag === "rg-roll" && /1\. ਸਿਮਰਉ/.test(midNote.t) && /\d+:\d{2}\s+━*●─*\s+\d+:\d{2}/.test(midNote.body), midNote && (midNote.t + " | " + midNote.body));
  await a.pass(31.5e3);
  ok("while locked: page stays still", a.y === y0, a.y - y0);
  setVis("visible"); await a.pass(500);
  ok("on unlock: notification closed", closed > 0, closed);
  const q = a.eye(), w = gone(a, p, q);
  ok("on unlock: catches up ~100 words (40 s * 2.5 wps)", w > 78 && w < 122, w + " " + p.idx + "-" + q.idx);
  ok("still rolling after unlock", a.$b("rolling"));
  const y1 = a.y; await a.pass(3000);
  ok("continues gliding after catch-up", a.y > y1 + 4, a.y - y1);
  /* locking while paused does NOT advance */
  a.press("#stream"); await a.pass(400);
  const p2 = { ...a.eye() };
  setVis("hidden"); await a.pass(40e3); setVis("visible"); await a.pass(500);
  ok("locked while paused: does not advance", a.eye().idx === p2.idx, p2.idx + " " + a.eye().idx);
  ok("no errors", !a.errs.length, String(a.errs[0] && a.errs[0].stack).slice(0, 300));
  /* Japji Sahib at 4.5 wps: never misses a paurhi start, spaces long paurhis, skips paurhi ends, VLC bar resets per paurhi */
  const j = await open("japji"), jnotes = [], jpos = [];
  const jms = { metadata: null, playbackState: "none", setActionHandler() {}, setPositionState: s => { if (s) jpos.push({ title: jms.metadata && jms.metadata.title, ...s }); } };
  Object.defineProperty(j.w, "Notification", { value: { permission: "granted" }, configurable: true });
  Object.defineProperty(j.w, "MediaMetadata", { value: function (o) { Object.assign(this, o); }, configurable: true });
  Object.defineProperty(j.w.navigator, "mediaSession", { value: jms, configurable: true });
  Object.defineProperty(j.w.navigator, "serviceWorker", { value: { ready: Promise.resolve({ showNotification: async (t, o) => { jnotes.push({ t, at: Date.now(), ...o }); }, getNotifications: async () => [] }), addEventListener() {} }, configurable: true });
  j.w.localStorage.setItem("gurbani-reader:rg-roll", JSON.stringify({ v: 4.5, no: 0 }));
  j.ui.setBars(true, { full: true }); await j.pass(200);
  j.press("#rollBtn"); await j.pass(200);
  const setJVis = s => { Object.defineProperty(j.d, "visibilityState", { value: s, configurable: true }); j.d.dispatchEvent(new j.w.Event("visibilitychange")); };
  setJVis("hidden"); await j.pass(60e3);
  const titles = jnotes.map(n => n.t);
  ok("japji paurhi 1 start numbered in title", titles.some(t => /1\. ਸੋਚੈ/.test(t)), titles.join(" | "));
  ok("japji paurhi 2 start numbered in title", titles.some(t => /2\. ਹੁਕਮੀ/.test(t)), titles.join(" | "));
  ok("japji paurhi 3 start numbered in title", titles.some(t => /3\. ਗਾਵੈ ਕੋ ਤਾਣੁ/.test(t)), titles.join(" | "));
  const p2Note = jnotes.find(n => /2\. ਹੁਕਮੀ/.test(n.t));
  ok("japji clean Option B layout on paurhi 2 (prev/current/next + separators + VLC bar)", !!p2Note && /1\. ਸੋਚੈ/.test(p2Note.body) && /▸ 2\. ਹੁਕਮੀ/.test(p2Note.body) && /3\. ਗਾਵੈ ਕੋ ਤਾਣੁ/.test(p2Note.body) && /────────/.test(p2Note.body) && /\d+:\d{2}\s+━*●─*\s+\d+:\d{2}/.test(p2Note.body), p2Note && p2Note.body);
  const fillOf = n => ((n.body.match(/━*●─*/) || [""])[0].match(/━/g) || []).length;
  const p3Notes = jnotes.filter(n => /3\. ਗਾਵੈ ਕੋ ਤਾਣੁ/.test(n.t));
  const p3Fills = p3Notes.map(fillOf);
  const p4Note = jnotes.find(n => /4\. ਸਾਚਾ/.test(n.t));
  ok("japji VLC progress bar advances inside long paurhi 3 and resets at paurhi 4", p3Notes.length >= 2 && Math.max(...p3Fills) > Math.min(...p3Fills) && (!p4Note || fillOf(p4Note) < Math.max(...p3Fills)), JSON.stringify({ p3Fills, p4: p4Note && fillOf(p4Note) }));
  ok("japji total updates stay well under rate limit", jnotes.length <= 28, jnotes.length);
  const validPos = jpos.length > 5 && jpos.every(s => s.duration > 0 && s.position >= 0 && s.position <= s.duration);
  const resets = jpos.filter((s, i) => i > 0 && s.title !== jpos[i - 1].title && s.position < 1.5);
  ok("japji MediaSession progress bar valid, advances, and resets at paurhi changes", validPos && jpos.some(s => s.position > 1.5) && resets.length >= 2, JSON.stringify({ n: jpos.length, resets: resets.length, sample: jpos.slice(0, 4) }));
  setJVis("visible"); await j.pass(300);
  ok("japji no errors", !j.errs.length, String(j.errs[0] && j.errs[0].stack).slice(0, 300));
  /* Image card path: when Notification.prototype.image exists and canvas 2d works, sends BigPicture card + compact 1-line VLC body */
  const c = await open("japji"), cnotes = [];
  function FakeNotif() {}
  FakeNotif.permission = "granted";
  FakeNotif.prototype.image = "";
  const origCreate = c.d.createElement.bind(c.d);
  const noop = () => {};
  const fakeCtx = { clearRect: noop, fillRect: noop, beginPath: noop, moveTo: noop, arcTo: noop, arc: noop, closePath: noop, fill: noop, fillText: noop, measureText: t => ({ width: String(t).length * 10 }) };
  c.d.createElement = tag => tag === "canvas" ? { width: 0, height: 0, getContext: () => fakeCtx, toDataURL: () => "data:image/png;base64,TEST" } : origCreate(tag);
  Object.defineProperty(c.w, "Notification", { value: FakeNotif, configurable: true });
  Object.defineProperty(c.w.navigator, "serviceWorker", { value: { ready: Promise.resolve({ showNotification: async (t, o) => { cnotes.push({ t, ...o }); }, getNotifications: async () => [] }), addEventListener() {} }, configurable: true });
  c.w.localStorage.setItem("gurbani-reader:rg-roll", JSON.stringify({ v: 4.5, no: 0 }));
  c.ui.setBars(true, { full: true }); await c.pass(200);
  c.press("#rollBtn"); await c.pass(200);
  Object.defineProperty(c.d, "visibilityState", { value: "hidden", configurable: true }); c.d.dispatchEvent(new c.w.Event("visibilitychange"));
  await c.pass(600);
  const cn = cnotes[0];
  ok("image card sent with compact 1-line VLC body and action buttons", !!cn && cn.image === "data:image/png;base64,TEST" && /^\d+:\d{2}\s+━*●─*\s+\d+:\d{2}$/.test(cn.body) && !cn.body.includes("\n") && cn.actions.some(x => x.action === "refresh") && cn.actions.some(x => x.action === "stop"), JSON.stringify(cn));
  ok("image card no errors", !c.errs.length, String(c.errs[0] && c.errs[0].stack).slice(0, 300));
}
console.log(bad ? bad + " BAD" : "ALL OK"); process.exit(bad ? 1 : 0);
