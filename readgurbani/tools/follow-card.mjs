/* Follow me here beside Follow me in the Gurbani Reader: the same made-up readings (the reader's tools/followme, its §13.13) spoken to both
   whole apps, and what a person sees on each page scored by the reader's own rules.  GR GC GS=… node tools/follow-card.mjs [only]  → a line a reading, both ways */
import fs from "fs"; import { boot } from "./app.mjs"; const GR = process.env.GR, F = GR + "/tools/followme/", { rng, readAloud, listen, score } = await import(F + "sim.mjs"), { items } = await import(F + "data.mjs"), only = process.argv[2];
export const CASES = [
  ["Japji, steady", { key: "b:japji", li: 0 }, [{ key: "b:japji", li: 0, words: 150 }], { wps: 2.2 }, {}],
  ["Japji, fast", { key: "b:japji", li: 40 }, [{ key: "b:japji", li: 41, words: 200 }], { wps: 3.6 }, {}],
  ["Japji Paudis 8 to 15, on a phone", { key: "b:japji", li: 75 }, [{ key: "b:japji", li: 75, words: 170 }], { wps: 2.4 }, { style: "cum" }],
  ["Chaupai, slow, long breaths, noise", { key: "b:chaupai", li: 0 }, [{ key: "b:chaupai", li: 0, words: 90 }], { wps: 1.2, breath: [.8, 2] }, { noise: 1.6 }],
  ["Anand, a stop, then on", { key: "b:anand", li: 5 }, [{ key: "b:anand", li: 5, lines: 6 }, { key: "b:anand", li: 11, lines: 6, pause: 20, ev: "resume" }], { wps: 2.2 }, {}],
  ["An Ang, over its end", { key: "a:729", li: 30 }, [{ key: "a:729", li: 30, words: 140 }], { wps: 2.2 }, {}],
  ["Skips nine panktis", { key: "b:japji", li: 20 }, [{ key: "b:japji", li: 20, lines: 5 }, { key: "b:japji", li: 34, lines: 9, ev: "skip" }], { wps: 2.2 }, {}],
];
/* one reading spoken to an app that is open; the place lit on the page, ten times a second */
export async function speak(a, near, plan, read, { acts = [], ...hears }, seed = 7) {      // acts: [[s, what the reader does then]]
  const words = readAloud(plan, read.items || items, { ...read, r: rng(seed) }), { ev, end } = listen(words, { r: rng(seed + 1), ...hears });
  a.d.querySelector("#followBtn").click(); await a.pass(1200); const t0 = a.T, shown = []; let last = null, on = [];
  const look = () => { const l = a.d.querySelector("#stream .fm-line"), w = l && l.querySelector(".fm-now,.fm-next"), s = l && l.closest("[data-k]"), li = l ? [...a.S.sectionOf(s.dataset.k).lineEls || []].indexOf(l) : -1, i = l && l.dataset.i != null ? +l.dataset.i : li, tok = w ? [...l.querySelectorAll(":scope > .w, :scope > .p")].indexOf(w) : 0, k = l ? s.dataset.k + ":" + i + "." + tok : ""; if (k !== last) { last = k; shown.push(l ? { t: (a.T - t0) / 1000, key: s.dataset.k, li: i, tok } : { t: (a.T - t0) / 1000, key: null }); } on.push(a.y); };
  const todo = acts.slice(), till = async t => { while ((a.T - t0) / 1000 < t - 1e-6) { await a.pass(Math.min(100, t * 1000 - (a.T - t0))); while (todo.length && (a.T - t0) / 1000 >= todo[0][0]) await todo.shift()[1](); look(); } };
  for (const e of ev) { await till(e.t); const r = a.mics[a.mics.length - 1]; if (!r) continue; if (e.type === "speech") r.onspeechstart && r.onspeechstart({}); else if (e.type === "end") r.onend && r.onend({}); else if (e.type === "result" && r.onresult) r.onresult({ resultIndex: e.index, results: e.results.map(x => Object.assign([{ transcript: x.text, confidence: x.conf }], { isFinal: x.final })) }); }
  await till(end + 1); return { words, shown, ys: on, s: score(words, shown) };
}
export const go = async (a, near) => { const f = () => near.key[0] === "b" ? a.E.enterCtx("bani:" + near.key.slice(2), { target: { key: near.key, idx: near.li } }) : a.E.openTarget(near.key, near.li); if (a.scr) await a.scr.read(f); else await f(); await a.pass(3000); };
export const said = s => ({ right: +(100 * s.right / Math.max(1, s.looks)).toFixed(1), lag: +([...s.lags].sort((x, y) => x - y)[s.lags.length >> 1] || 0).toFixed(2), jumps: s.jumps, find: s.find == null ? null : +s.find.toFixed(1), still: +s.still.toFixed(1), over: s.over });
if (process.argv[1].endsWith("follow-card.mjs")) {
  const all = {}; for (const reader of [true, false]) for (const [name, near, plan, read, hears] of CASES) { if (only && !name.includes(only)) continue; const a = await boot({ reader, phone: true, mic: true }); await go(a, near); const x = await speak(a, near, plan, read, hears); (all[name] = all[name] || []).push(said(x.s)); if (a.errs.length) console.log("ERR", name, reader, String(a.errs[0].stack).slice(0, 300)); if (process.env.DUMP) fs.writeFileSync(`/tmp/fc-${reader ? "gr" : "rg"}.json`, JSON.stringify(x.shown)); }
  for (const n in all) { console.log(n); all[n].forEach((x, i) => console.log(i ? "  here  " : "  reader", JSON.stringify(x))); } process.exit(0);
}
