/* Sheets over the page, one at a time; Back, a pull down or a press outside puts one away */

import { getLatest } from "rg/latest.js";
import { volumeRow } from "rg/volume.js";
import { $, bus, esc, paNum, cleanText } from "gr/util.js";
import { angKey, peekItem, itemPlace, parseKey, prevKey, nextKey } from "gr/data.js";
import { usesMse } from "gr/audio.js";
import { settings, setSetting, activeCtx, getFavs, favById, addFolder, removeFav, isReview, REVIEW, GUR_ASCII, speedLadder, getHead, headKey, folderLoops, setFolderLoop } from "gr/store.js";
import { BANIS } from "gr/config.js";
import * as E from "gr/engine.js";
import { toAscii } from "gr/ascii.js";
import { fmLogText, fmLogFile, fmLogSize, clearFmLog, restoreFmLog } from "gr/fmlog.js";
import { soundCan, soundArmed, armSound, soundMeta, soundFile, clearSound } from "gr/fmsound.js";
import { fmAvailable, warmAudio } from "gr/followme.js";
import { FOLLOW_ME } from "rg/follow-config.js";
import { SOURCES, sourceOf, sourceLine } from "gr/sources.js";
import { openSurface, closeSurface } from "rg/nav.js";
import { under } from "rg/paaths.js";
import { ico, toast, showFloat, onGo, own, setOwn, sungDim, stepFont, fontNow, pickFont, setRows, setRun, FONTS, currentLayout, setLayoutChoice, placeName, ctxName, toggleFull, canFull, folderOfCtx, setBars, toRound, theme, setTheme, shade, THEMES, LEVELS, SHADES, lastJump } from "rg/ui.js";
import * as Rounds from "rg/rounds.js";
import { h, angPicker, show, read, openAt, screen, cover, redraw, fillEntry, mySet, setMine } from "rg/screens.js";
import { installKind, promptInstall } from "rg/install.js";

const body = document.body, sheet = $("sheet");
let kind = null, fill = null, leaving = 0, opener = null; sheet.tabIndex = -1;
const btn = (cls, html, run, more = {}) => h("button", { class: cls, on: { click: run }, ...more }, html);

/* the sheet itself */
export function open(k, title, paint, { clear = false } = {}) {
  if (kind && kind !== k) closeSurface("sheet"); if (!kind) opener = document.activeElement;
  kind = k; fill = paint; clearTimeout(leaving);
  $("shTitle").textContent = title; $("shBody").innerHTML = ""; paint($("shBody")); $("shBody").scrollTop = 0;
  sheet.dataset.kind = k; sheet.style.translate = "";
  body.classList.add("sheet-on"); body.classList.toggle("see-through", clear); cover();
  openSurface("sheet", shut);
  setTimeout(() => { if (kind === k && !sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true }); }, 60);  // the keys go to the sheet once it can be seen, and back to what opened it (shut)
}
const redo = () => { if (!kind) return; const b = $("shBody"); redraw(b, () => { b.innerHTML = ""; fill(b); }); };
export const again = k => { if (kind === k) redo(); };
export function shut() {
  if (!kind) return;
  if (document.activeElement && sheet.contains(document.activeElement)) { document.activeElement.blur(); if (opener && opener.isConnected && opener.matches("button")) opener.focus({ preventScroll: true }); } opener = null;
  kind = null; closeSurface("sheet"); body.classList.remove("sheet-on"); cover();
  leaving = setTimeout(() => body.classList.remove("see-through"), 400);  // its height and its clear ground stay until it is down, or it grows and the page dims on the way out
 
  if (screen() === "read") setBars(true);
}
/* the engine's Search asks for its sheet to go away when a result is opened */
onGo(run => { shut(); if (screen() === "read") run(); else read(run); });
export function closeSheet() { shut(); if (screen() !== "read") show("read", { keep: true }); }
export function openFolderPeek(id, eid) { openPeek(id, eid); }
$("shClose").onclick = shut; $("scrim").onclick = shut;
addEventListener("keydown", e => { if (e.key === "Escape" && kind) shut(); });
let y0 = null, dy = 0, t0 = 0;
const grab = [$("shGrab"), sheet.querySelector("header")];
grab.forEach(g => {
  g.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; y0 = e.clientY; dy = 0; t0 = e.timeStamp; sheet.classList.add("held"); g.setPointerCapture(e.pointerId); });
  g.addEventListener("pointermove", e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); sheet.style.translate = `0 ${dy}px`; });  // beside its transform, which on a wide screen holds it in the middle
  ["pointerup", "pointercancel"].forEach(ev => g.addEventListener(ev, e => { if (y0 == null) return; y0 = null; sheet.classList.remove("held"); sheet.style.translate = ""; if (ev === "pointerup" && (dy > 90 || dy > 24 && dy / (e.timeStamp - t0) > .5)) shut(); }));  // far enough, or a quick flick
});

const seg = (opts, val, pick, label) => { const s = h("div", { class: "seg", role: "group", "aria-label": label }); opts.forEach(([v, t]) => s.appendChild(btn(v === val ? "on" : "", esc(t), () => { pick(v); redo(); }, { "aria-pressed": v === val ? "true" : "false" }))); return s; };
const line = (label, control, note) => { const r = h("div", { class: "set" }, `<div><b>${esc(label)}</b>${note ? `<span>${esc(note)}</span>` : ""}</div>`); r.appendChild(control); return r; };
const sw = (on, run, label) => btn("switch", "<i></i>", () => { run(!on); redo(); }, { role: "switch", "aria-checked": on ? "true" : "false", "aria-label": label });

/* where to: this Ang's neighbours, its shabads, any other Ang */
export function openJump() {
  const key = E.viewedItemKey(); if (!key) return;
  const k = parseKey(key), it = peekItem(key), solo = k.kind === "fav";
  open("jump", placeName(key), b => {
    b.appendChild(h("p", { class: "sh-sub" }, esc(ctxName())));
    const go = x => { shut(); E.gotoItem(x); }, from = lastJump();
    if (from && E.canUndo()) b.appendChild(btn("chip way-back", ico("undo") + "Back to " + esc(placeName(from.key)), () => { shut(); E.undo(); }));
    if (k.kind === "ang") b.appendChild(angPicker(k.id, a => go(angKey(a)), { word: "Go to" }));
    else if (Rounds.on(key) && Rounds.label()) {
      const r = h("div", { class: "pair" }), l = Rounds.label(), nx = Rounds.after(key), tag = (no, n) => n ? `${no}/${n}` : String(no);
      r.append(btn("chip", ico("chev-l") + tag(l.no - 1, l.n), () => { shut(); toRound(-1); }, { hidden: l.no < 2 }), !l.n || l.no < l.n || Rounds.more(key) ? btn("chip", tag(l.no + 1, l.n) + ico("chev-r"), () => { shut(); toRound(1); }) : btn("chip pa", nx ? esc(placeName(nx)) + ico("chev-r") : "", () => go(nx), { hidden: !nx }));
      b.appendChild(r);
    }
    else if (!solo && (prevKey(key) || nextKey(key))) {
      const r = h("div", { class: "pair" });
      [[prevKey(key), "chev-l"], [nextKey(key), "chev-r"]].forEach(([x, i], n) => r.appendChild(btn("chip pa", x ? (n ? esc(placeName(x)) + ico(i) : ico(i) + esc(placeName(x))) : "", () => x && go(x), { hidden: !x })));
      b.appendChild(r);
    }
    if (!it || solo) return;
    const starts = it.sectionStarts.filter((i, n, a) => !(n && it.lines[i].hdr && it.lines[i - 1] && it.lines[i - 1].hdr && a[n - 1] === i - 1));
    if (starts.length < 2) return;
    b.appendChild(h("h3", {}, k.kind === "ang" ? "On this Ang" : "In this Bani"));
    const hd = getHead(), at = hd && headKey(hd) === key ? hd.idx : -1, cur = [...starts].reverse().find(i => i <= at), rows = h("div", { class: "rows" });
    starts.forEach(i => {
      let j = i; while (it.lines[j + 1] && it.lines[j].hdr) j++;  // its titles, then its first pankti
      const l = it.lines[i], t = l.groupTitle, over = t ? [] : it.lines.slice(i, j);  // every title, as it stands there (SPEC 7.6)
      rows.appendChild(btn("row pk" + (i === cur ? " here" : ""), `<span class="r-t">${over.map(x => `<span class="pa">${esc(cleanText(x.text))}</span>`).join("")}<b class="gb">${esc(cleanText(it.lines[j].text))}</b>${t ? `<span class="pa">${esc(t)}</span>` : ""}</span>`, () => { shut(); E.arriveIn(activeCtx(), key, i); }));
    });
    b.appendChild(rows);
  });
}
$("topTitle").onclick = openJump;

/* how it looks: changes show on the page behind, live */
const THEME_NOTE = {
  gursevak: "Learn Shudh Gurbani's blue and gold.", legacy: "The old Learn Shudh Gurbani app, with its letters.",
  sepia: "Warm paper, brown letters and gold.", night: "Black, with dim letters, for a dark room.",
};
function look(b) {
  const size = h("div", { class: "sizes" });
  size.append(btn("ic", "<span style='font-size:15px'>Aa</span>", () => stepFont(-1), { "aria-label": "Smaller text" }), h("span", {}, "Text size"), btn("ic", "<span style='font-size:24px'>Aa</span>", () => stepFont(1), { "aria-label": "Larger text" }));
  b.appendChild(size); if (activeCtx() === "fav:" + REVIEW) b.appendChild(h("p", { class: "sh-sub" }, "For the reading pages. Review, being a list, keeps its own size."));
  /* another theme comes in the shade that is on: from the dark, its dark one */
  const th = h("div", { class: "themes" }), now = theme(), dark = now === "night" || shade() === 1 ? 1 : 0;
  THEMES.forEach(([t, name]) => th.appendChild(btn("theme t-" + t + (t === now ? " on" : ""), `<i class="gb">ਸਤਿ</i><span>${name}</span>`, () => { if (t !== theme()) setTheme(t, t === "night" ? settings.nightLift : dark); redo(); }, { "aria-pressed": t === now ? "true" : "false" })));
  b.append(th, h("p", { class: "sh-sub theme-note" }, THEME_NOTE[now]));
  b.appendChild(now === "night" ? line("Level", seg(LEVELS.map((n, i) => [i, n]), settings.nightLift, v => setTheme("night", v), "Night level")) : line("Shade", seg(SHADES.map((n, i) => [i, n]), shade(), v => setTheme(now, v), "Shade")));
  const fonts = h("div", { class: "fonts" });
  FONTS.forEach(([id, name]) => fonts.appendChild(btn("font" + (fontNow() === id ? " on" : ""), `<i data-font="${id}">${esc(GUR_ASCII.has(id) ? toAscii("ਸਤਿਨਾਮੁ") : "ਸਤਿਨਾਮੁ")}</i><span>${esc(name)}</span>`, () => { pickFont(id); const x = b.querySelector(".fonts").scrollLeft; redo(); $("shBody").querySelector(".fonts").scrollLeft = x; }, { "aria-pressed": fontNow() === id ? "true" : "false" })));
  b.appendChild(fonts);
  b.appendChild(line("Layout", seg([["lines", "Lines"], ["para", "Paragraphs"], ["print", "Print"]], currentLayout(), setLayoutChoice, "Layout")));
  if (fontNow() === "legacy") b.appendChild(line("Spacing", seg([["old", "Old app"], ["even", "Other fonts"]], own.rows === "even" ? "even" : "old", setRows, "Spacing"), own.rows === "even" ? "As the other fonts have it" : "Closer rows, as in the old app"));
  if (currentLayout() === "lines") b.appendChild(line("Lines start", seg([["left", "Left"], ["centre", "Centred"]], own.align, v => setOwn("align", v), "Alignment")));
  if (currentLayout() === "para") b.appendChild(line("Titles", seg([["inline", "Inline"], ["own", "Own line"]], settings.paraHead, v => setSetting("paraHead", v), "Titles")));
  b.appendChild(line("Larivaar", sw(!!own.run, setRun, "Larivaar"), "Words run together"));
  b.appendChild(line("Vishraam colours", sw(settings.vishraam, v => setSetting("vishraam", v), "Vishraam colours")));
  if (settings.appearance === "night") b.appendChild(line("Dim outside the line", seg([["none", "Off"], ["partial", "Below"], ["full", "Both"]], settings.falloff, v => setSetting("falloff", v), "Dim outside the line")));
  if (canFull) b.appendChild(line("Full screen", btn("chip", ico("full") + "Turn on or off", () => { shut(); toggleFull(); })));
}
$("topSet").onclick = () => openSettings();

/* listening */
function listen(b) {
  const sp = h("div", { class: "speeds" }), L = speedLadder().slice(); if (!L.includes(settings.speed)) { L.push(settings.speed); L.sort((x, y) => x - y); }
  L.forEach(s => sp.appendChild(btn(s === settings.speed ? "on" : "", s + "×", () => { setSetting("speed", s); redo(); }, { "aria-pressed": s === settings.speed ? "true" : "false" })));
  b.appendChild(sp);
  const n = h("div", { class: "pair" }); n.append(btn("chip", ico("back5") + "5 seconds back", () => E.nudge(-5)), btn("chip", ico("fwd5") + "5 seconds on", () => E.nudge(5))); b.appendChild(n);
  follow(b);
  const id = folderOfCtx(); if (id) b.appendChild(line("Loop this folder", sw(folderLoops(id), v => setFolderLoop(id, v), "Loop")));
  if (fmAvailable) fmLit(b);
}
/* what is lit and what steps back (DESIGN 5c) */
function lit(b, who, L, setL, D, setD, [read, rest]) {
  b.appendChild(line("Highlight", seg([["none", "Off"], ["line", "Pankti"], ["word", "Word"]], L, setL, who + " highlight")));
  b.appendChild(line("Dim", seg([["none", "Off"], ["read", "Read"], ["rest", "Others"]], D, setD, who + " dim"), D === "read" ? read : D === "rest" ? rest : L === "none" ? "Nothing shows your place" : "Everything stays clear"));
}
function fmLit(b) { b.appendChild(h("h3", {}, "Follow me")); lit(b, "Follow me", own.fmLight, v => setOwn("fmLight", v), own.fmDim, v => setOwn("fmDim", v), ["Only what you have read", "All but your pankti"]); }
function follow(b) {
  b.appendChild(line("The page follows the audio", sw(settings.autoScroll, v => setSetting("autoScroll", v), "Follow the audio")));
  /* the first choice of either keeps the other as it is (SPEC 5.4) */
  const D = sungDim(), M = { off: "none", sentence: "line", word: "word" }, keep = () => setOwn("sungDim", D);
  lit(b, "Audio", M[settings.hlMode], v => { keep(); setSetting("hlMode", Object.keys(M).find(k => M[k] === v)); }, D, v => setOwn("sungDim", v), settings.autoScroll ? ["Only what has been sung", "All but the pankti being sung"] : Array(2).fill("When the page follows the audio"));
  b.appendChild(line("Faster speeds", sw(settings.advanced, v => setSetting("advanced", v), "Faster speeds"), "Up to 4×"));
}
export function openListen() { open("listen", "Listening", listen, { clear: true }); }
$("speedBtn").onclick = openListen;

/* one pankti: read it large, its meaning, keep it */
export function openPankti() {
  const at = E.capturePankti(); if (!at) { toast("Scroll to a pankti first."); return; }
  const it = peekItem(at.key), l = it && it.lines[at.idx]; if (!l) return;
  const text = cleanText(l.text), textOnly = at.key.startsWith("t:");
  let scope = "one", n = 4, mean;
  open("pankti", itemPlace(at.key), b => {
    b.appendChild(h("p", { class: "big-pk gb" }, esc(text)));
    const m = h("p", { class: "mean" }); b.appendChild(m);
    const put = r => { mean = r; if (r) m.innerHTML = `${esc(r.en)}<small>${esc(r.by)}</small>`; else m.remove(); };
    if (mean !== undefined) put(mean); else if (textOnly) m.remove(); else { m.classList.add("wait"); import("rg/meanings.js").then(M => M.meaningOf(at.key, at.idx)).then(r => { m.classList.remove("wait"); put(r); }).catch(() => m.remove()); }
    const acts = h("div", { class: "pair" });
    acts.appendChild(btn("chip", ico("copy") + "Copy", async () => { try { await navigator.clipboard.writeText(text + "\n" + itemPlace(at.key)); toast("Copied"); } catch { toast("Copying isn't allowed here."); } }));
    if (navigator.share) acts.appendChild(btn("chip", ico("share") + "Share", () => navigator.share({ text: text + "\n" + itemPlace(at.key) }).catch(() => {})));
    b.appendChild(acts);
    if (textOnly) { b.appendChild(h("p", { class: "sh-sub" }, "Saving needs a recording, and this text has none yet.")); return; }
    b.appendChild(h("h3", {}, "Save"));
    b.appendChild(seg([["one", "This pankti"], ["n", "Several"], ["shabad", "Whole shabad"]], scope, v => { scope = v; }, "How much"));
    if (scope === "n") { const r = h("div", { class: "count" }), v = h("b", {}, n + " panktis"), st = d => { n = Math.max(2, Math.min(60, n + d)); v.textContent = n + " panktis"; }; r.append(btn("ic", ico("minus"), () => st(-1), { "aria-label": "Fewer" }), v, btn("ic", ico("plus"), () => st(1), { "aria-label": "More" })); b.appendChild(r); }
    const save = async f => {
      const r = await E.saveFav(f.id, at, scope, n).catch(() => null); shut();
      if (!r) { toast("That couldn't be saved. Check your connection and try again."); return; }
      showFloat(`Saved to ${f.name} · ${paNum(r.count)} ${r.count === 1 ? "ਪੰਕਤੀ" : "ਪੰਕਤੀਆਂ"}`, [["Open", () => openPeek(f.id, r.e.id)], ["Undo", () => removeFav(f.id, r.e.id)]], 7000);
    };
    const c = h("div", { class: "chips wrap" });
    getFavs().folders.filter(f => !isReview(f.id)).sort((x, y) => (y.used || 0) - (x.used || 0)).forEach(f => c.appendChild(btn("chip pa act", esc(f.name), () => save(f))));
    c.appendChild(btn("chip act", ico("plus") + "New folder", () => save(addFolder())));
    b.appendChild(c);
    const line_ = E.captureAssignLine();
    if (line_) {
      b.appendChild(h("h3", {}, "Make this the place in a Sehaj Paath"));
      const p = h("div", { class: "chips wrap" });
      under().forEach(x => p.appendChild(btn("chip pa act", esc(x.name), async () => {
        const r = await E.assignTo(x.id, line_); shut(); if (!r) return;
        showFloat(`${x.name} is now at ਅੰਗ ${paNum(line_.key.slice(2))}`, [["Go there", () => activeCtx() === "paath:" + x.id ? E.recenter() : E.enterCtx("paath:" + x.id)], ["Undo", () => E.unassign(x.id, r.prev)]], 7000);
      })));
      b.appendChild(p);
    }
  });
}
$("saveBtn").onclick = openPankti;

/* a folder's contents, newest first (§12.10) */
export function openPeek(id, eid) {
  const f0 = favById(id); if (!f0) return;
  open("peek", f0.name, b => {
    const f = favById(id); if (!f) return;
    if (!f.items.length) { b.appendChild(h("p", { class: "sh-sub" }, "Nothing here yet.")); return; }
    b.appendChild(btn("cta", "Read and play all", () => { shut(); read(() => E.openFav(id)); }));
    const rows = h("div", { class: "rows" });
    f.items.filter(e => !e.done).reverse().forEach(e => {
      const p = e.parts[0], cnt = e.parts.reduce((a, x) => a + x.to - x.from + 1, 0);
      const r = btn("row pk" + (e.id === eid ? " here" : ""), `<span class="r-t"><b class="gb"></b><span>${esc(itemPlace(p.key))}${cnt > 1 ? " · " + cnt + " panktis" : ""}</span></span>`, () => { shut(); read(() => openAt(id, e.id)); });
      fillEntry(r.querySelector("b"), e);
      rows.appendChild(r);
    });
    b.appendChild(rows);
  });
}
bus.on("favs", () => { if (kind === "peek") redo(); });

/* whose Nitnem */
export function openNitnem() {
  open("nitnem", "Your Nitnem", b => {
    b.appendChild(h("p", { class: "sh-sub" }, "The Banis you read each day. Home puts the ones still open first, and starts afresh at 2 in the morning."));
    BANIS.forEach(x => { const on = mySet().includes(x.id), r = h("div", { class: "set" }, `<div><b class="pa">${esc(x.pa)}</b><span>${esc(x.en)}</span></div>`); r.appendChild(sw(on, v => setMine(x.id, v), x.en)); b.appendChild(r); });
  });
}

/* a name */
export function openName(value, label, save) {
  open("name", label, b => {
    const f = h("form", { class: "nameform" }, `<input class="pa" maxlength="60" autocomplete="off" aria-label="${esc(label)}"><button class="cta">Save</button>`), i = f.firstChild; i.value = value;
    f.addEventListener("submit", e => { e.preventDefault(); const err = save(i.value); if (err) { toast(err); return; } shut(); });
    b.appendChild(f); setTimeout(() => { i.focus(); i.select(); }, 280);
  });
}

/* settings */
const named = () => `ReadGurbani ${window.RG.version}, Follow me ${FOLLOW_ME}, on the reader named below\n`;  // Follow me's log names the reader it runs on in its own first line
const voiceOf = () => { const s = soundMeta(); return s && s.pieces ? s : null; };
const CUE_WAIT = [["auto", "Auto"], [1.5, "1.5 s"], [2, "2 s"], [3, "3 s"], [5, "5 s"]];
function followMe(b) {
  fmLit(b);
  const cueOn = own.fmCue === true, cw = own.fmCueWait || "auto";
  b.appendChild(line("Play next pankti on pause", sw(cueOn, v => { setOwn("fmCue", v); if (v) warmAudio(); bus.emit("fm:cue", v); redo(); }, "Play next pankti on pause"), "Plays the next pankti when you pause in Follow me"));
  if (cueOn) b.appendChild(line("Wait before playing", seg(CUE_WAIT, cw, v => { setOwn("fmCueWait", v); bus.emit("fm:cue-wait", v); redo(); }, "Wait before playing"), cw === "auto" ? "Adapts automatically to your reading speed" : `Waits ${cw} s after a pankti before playing the next`));
  bus.emit("ears", b, line, seg); const snd = soundMeta();
  if (soundCan()) b.appendChild(line("Record my next Follow me", sw(soundArmed(), armSound, "Record my next Follow me"), snd && snd.said ? "Last time: " + snd.said : "Your voice beside the words it hears. It stays on this device until you send it."));
}
/* the logs: one Send, one Copy, one Clear (SPEC 16) */
const AGO = [[5, "5 min"], [15, "15 min"], [30, "30 min"], [0, "All"]];
const OF = [["fm", "Follow me"], ["app", "The app"], ["", "Both"]];
function logs(b) {
  const of = own.logOf || "", app_ = of !== "fm", fm_ = of !== "app", from = () => own.logFor ? Date.now() - own.logFor * 60e3 : 0, all = voiceOf(), snd = fm_ && all && all.t0 + all.secs * 1000 >= from() ? all : null, mins = snd ? Math.max(1, Math.round(snd.secs / 60)) : 0, voice = snd ? soundFile() : null, p = h("div", { class: "pair" }), L = () => import("rg/log.js");  // the voice is read before the press: a share has to follow it at once
  const heard = m => own.logFor && m ? m.since(fmLogText(), from(), true) : fmLogText();
  b.appendChild(h("h3", {}, "If something goes wrong"));
  b.appendChild(h("p", { class: "sh-sub" }, `What Follow me and the app did lately${mins ? `, with ${mins} min of your voice` : ""}. It stays on this device until you send it, and has no sign-in or email in it.`));
  b.appendChild(seg(OF, of, v => setOwn("logOf", v), "Which log to send"));
  b.appendChild(seg(AGO, own.logFor || 0, v => setOwn("logFor", v), "How much of the log to send, from the end"));
  p.append(btn("chip", "Send the log", async () => {
    const m = await L().catch(() => null), mine = app_ && m && await m.logFile(from()).catch(() => null), files = [mine, fm_ && fmLogSize() && (f => new File([named(), own.logFor && m ? heard(m) : f], f.name, { type: f.type }))(fmLogFile())].concat(await voice || []).filter(Boolean); if (!files.length) { toast("Nothing is kept yet."); return; }
    if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    for (const f of files) { const a = h("a", { href: URL.createObjectURL(f), download: f.name }); body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    toast("Saved to your downloads: " + files.map(f => f.name).join(", "));
  }), btn("chip", "Copy", async () => {
    /* short enough for a message, the newest first to stay (SPEC 16.6) */
    try { const m = await L(), x = await m.brief(of, from(), fmLogSize() ? heard(m) : "", named()); await navigator.clipboard.writeText(x.text); toast(x.cut ? `Copied the last ${x.secs < 90 ? Math.max(1, Math.round(x.secs)) + " seconds" : Math.floor(x.secs / 60) + " minutes"}, as much as fits in a message. Send gives all of it.` : "Log copied", x.cut ? 7000 : undefined); } catch { toast("Copying isn't allowed here."); }
  }), btn("chip", "Clear all", async () => {
    const back = await L().then(m => m.clearLog()).catch(() => () => {}), o = clearFmLog(), gone = all ? setTimeout(() => clearSound(all.t0), 7500) : 0; if (kind === "settings") redo(); showFloat(all ? "Log and recording cleared" : "Log cleared", [["Undo", () => { clearTimeout(gone); restoreFmLog(o); back(); if (kind === "settings") redo(); }]], 7000);
  }));
  b.appendChild(p);
}
const LEARN_MAX = [[1, "1"], [2, "2"], [3, "3"], [5, "5"], [10, "10"]];
export function openSettings() {
  open("settings", "Settings", b => {
    const k = installKind();
    if (k && screen() !== "read") b.appendChild(btn("row big", `<span class="r-t"><b>${k === "ios" ? "Add to Home Screen" : "Install the app"}</b><span>Its own icon and window</span></span>${ico("chev-r")}`, async () => { if (k === "ios") toast("In Safari, tap Share, then “Add to Home Screen”.", 7000); else { await promptInstall(); redo(); } }));
    look(b);
    b.appendChild(h("h3", {}, "Listening")); b.appendChild(line("Volume", volumeRow())); follow(b);
    if (fmAvailable) followMe(b);
    b.appendChild(h("h3", {}, "Learn mode"));
    b.appendChild(line("Max panktis a day", seg(LEARN_MAX, own.learnMax || 2, v => { setOwn("learnMax", v); bus.emit("learn:max", v); bus.emit("learn"); }, "Max panktis a day"), "New panktis per Bani each day"));
    b.appendChild(h("h3", {}, "Opening the app"));
    b.appendChild(line("Start on", seg([["home", "Home"], ["read", "The page"]], own.openTo, v => setOwn("openTo", v), "Start on")));
    b.appendChild(h("h3", {}, "Your devices"));
    const a = h("div", { id: "acctBox" }); b.appendChild(a); bus.emit("account:render", a);
    b.appendChild(h("p", { class: "sh-sub" }, "Signing in keeps your places, Paaths, folders, Review and History in step with the Gurbani Reader and your other devices. Until then this app keeps its own copy."));
    logs(b);
    b.appendChild(h("h3", {}, "About"));
    const key = E.viewedItemKey(), s = key && sourceOf(key), src = s && SOURCES[s.text];
    if (src) b.appendChild(h("p", { class: "sh-sub" }, `${esc(sourceLine(key))} · <a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.name)}</a>`));
    b.appendChild(h("p", { class: "sh-sub" }, `ReadGurbani ${esc(RG.version)}, Follow me ${FOLLOW_ME}, on Gurbani Reader ${esc(RG.engine)} · audio ${usesMse() ? "exact" : "decoded"}`));
    const p = h("div", { class: "pair" }); p.append(btn("chip", "Get the latest", getLatest), h("a", { class: "chip", href: "/gurbani-reader/" }, "Open the Gurbani Reader")); b.appendChild(p);
  }, { clear: screen() === "read" });
  const f = $("shBody").querySelector(".fonts"), on = f && f.querySelector(".on"); if (on) f.scrollLeft = on.offsetLeft - f.offsetLeft - 60;
}
bus.on("install", () => { if (kind === "settings") redo(); });
