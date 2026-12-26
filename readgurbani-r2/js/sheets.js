/* What opens over the page: sheets from the foot, full screens, and moving
   between Today and the page. The engine's search calls closeSheet when a
   result is chosen. */
import { $, bus, paNum, cleanText, ls } from "gr/util";
import { player, usesMse } from "gr/audio";
import { peekItem, parseKey, getItem, itemPlace, angKey } from "gr/data";
import { settings, setSetting, speedLadder, getPaaths, addPaath, renamePaath, paathById, getFavs, addFolder, renameFolder, removeFolder, restoreFolder, removeFav, isReview, gurFonts, GUR_ASCII, activeCtx, getHead, headKey, lastFreeCtx } from "gr/store";
import { FONT_SIZES, BANIS, baniById } from "gr/config";
import { SOURCES, sourceLine, sourceOf } from "gr/sources";
import * as E from "gr/engine";
import { openSearchPanel, closeSearchPanel } from "gr/search";
import { fmLogText, fmLogSize, clearFmLog, restoreFmLog } from "gr/fmlog";
import { stop as fmStop } from "gr/followme";
import { toast, showFloat, setSize, topStep, LIGHTS, light, setLight, pickLayout, layout, applyLook } from "gr/ui";
import { openSurface, closeSurface, clearLayers } from "gr/nav";
import { installKind, promptInstall } from "gr/install";
import { h, ico, icon, seg, set, gur, pankti, many } from "r2/dom";
import { granthLine } from "r2/granth";
import { itemNow } from "r2/edge";
import { call, placeName, ctxName, setFull, wantsFull, canFull, folderNow } from "r2/reader";

const body = document.body, sheetEl = $("sheet"), fullEl = $("full");
let sheetOn = null, fullOn = null;
const cover = () => body.classList.toggle("sheet-open", body.classList.contains("at-home") || !!sheetOn || !!fullOn);

/* ---------- a sheet ---------- */
export function sheet(title, fill, { clear = false } = {}) {
  sheetOn = { title, fill }; sheetEl.textContent = "";
  sheetEl.append(h("div", { class: "top" }, h("h2", {}, title), icon("close", "Close", () => shutSheet())));
  sheetEl.setAttribute("aria-label", title); fill(sheetEl); sheetEl.scrollTop = 0;
  sheetEl.classList.add("on"); $("scrim").className = "on" + (clear ? " clear" : ""); cover(); openSurface("sheet", hideSheet);
}
function hideSheet() { sheetOn = null; sheetEl.classList.remove("on"); $("scrim").className = ""; cover(); if (!covered()) call(true); }
const covered = () => body.classList.contains("sheet-open");
export function shutSheet() { if (sheetOn) { hideSheet(); closeSurface("sheet"); } }
const again = () => { if (sheetOn) { const y = sheetEl.scrollTop, s = sheetOn; sheet(s.title, s.fill, { clear: $("scrim").classList.contains("clear") }); sheetEl.scrollTop = y; } };
$("scrim").onclick = shutSheet;

/* ---------- a full screen ---------- */
export function full(title, fill, { bare = false, gone } = {}) {
  if (fullOn && fullOn.gone) fullOn.gone();
  fullOn = { gone }; fullEl.textContent = ""; fullEl.setAttribute("aria-label", title);
  const w = h("div", { class: bare ? "" : "wrap" }, bare ? null : h("div", { class: "bar" }, icon("back", "Back", () => shutFull()), h("h1", {}, title)));
  fullEl.append(w); fill(w); fullEl.scrollTop = 0; fullEl.classList.add("on"); cover(); openSurface("full", hideFull);
}
function hideFull() { const f = fullOn; fullOn = null; fullEl.classList.remove("on"); if (f && f.gone) f.gone(); cover(); if (body.classList.contains("at-home")) bus.emit("r2:home"); }
export function shutFull() { if (fullOn) { hideFull(); closeSurface("full"); } }

/* ---------- Today and the page ---------- */
/* go(): what to open, started first so the page is already moving under Today */
export async function openPage(go, { play = false } = {}) {
  const p = go ? go() : null;
  shutSheet(); shutFull(); showPage();
  await p; if (play) E.playFromHead();
}
export function showPage() {
  if (!body.classList.contains("at-home")) return;
  body.classList.remove("at-home"); cover(); openSurface("page", goHome); ls.set("r2-was", "page"); call(true); bus.emit("r2:page");
}
function goHome() { E.saveViewNow(); body.classList.add("at-home"); cover(); clearLayers(); ls.set("r2-was", "home"); bus.emit("r2:home", true); }
/* a search result was chosen: the engine is already opening it */
export function closeSheet() { shutSheet(); shutFull(); showPage(); }

/* ---------- search ---------- */
export function openSearch() {
  full("Find a pankti", w => {
    const box = h("div"); w.append(box); openSearchPanel(box);
    setTimeout(() => { const i = box.querySelector("#searchInput"); if (i) i.focus({ preventScroll: true }); }, 60);
  }, { gone: closeSearchPanel });
}

/* ---------- where to go in this reading ---------- */
export function goSheet() {
  const k = itemNow(), kd = k && parseKey(k); if (!kd) return;
  if (kd.kind === "ang") return sheet("Go to an Ang", b => b.append(granthLine({ start: kd.id, read: a => { shutSheet(); E.gotoItem(angKey(a)); } })));
  if (kd.kind === "text") return sheet(ctxName(), b => {
    const [w, n] = kd.id.split(":"); let v = +n;
    const i = h("input", { class: "in", inputmode: "numeric", value: n, "aria-label": "Number" });
    b.append(h("p", { class: "note" }, placeName(k)), i, h("p", {}, h("button", { class: "btn", style: "margin-top:16px", tap: () => { v = parseInt(i.value, 10); shutSheet(); E.openText(w, Math.max(1, v || 1)); } }, "Read it")));
  });
  const it = peekItem(k); if (!it) return;
  sheet(kd.kind === "fav" ? ctxName() : baniById(kd.id).pa, b => {
    const l = h("div", { class: "rows" });
    it.sectionStarts.forEach(i => { const ln = it.lines[i], t = ln.groupTitle && kd.kind === "bani" ? ln.groupTitle : cleanText(ln.text); l.append(h("button", { class: "row", tap: () => { shutSheet(); E.arriveIn(activeCtx(), k, i); } }, h("span", { class: "g" + (ln.hdr ? " red" : ""), style: "font-size:21px" }, gur(t)))); });
    b.append(l);
  });
}

/* ---------- text and light ---------- */
export function textSheet() {
  sheet("Text and light", b => {
    const r = h("input", { type: "range", min: 0, max: topStep(), step: 1, "aria-label": "Text size", on: { input: e => setSize(+e.target.value) } }); r.value = settings.fontIdx;
    const bump = d => { r.value = +r.value + d; setSize(+r.value); };
    b.append(h("div", { class: "sizes" }, h("button", { style: "font-size:19px", "aria-label": "Smaller", tap: () => bump(-1) }, gur("ੳ")), r, h("button", { style: "font-size:36px", "aria-label": "Larger", tap: () => bump(1) }, gur("ੳ"))));
    b.append(set("Light", null, seg(LIGHTS, light(), v => { setLight(v); again(); }, "Light"),
      light() === "night" ? seg([[0, "Dim"], [1, "Brighter"], [2, "Brightest"]], settings.nightLift, v => setSetting("nightLift", v), "How bright") : null,
      light() === "night" ? set("Dim away from the pankti", null, seg([["none", "Off"], ["partial", "Below"], ["full", "Around"]], settings.falloff, v => setSetting("falloff", v), "Dim")) : null));
    const f = h("div", { class: "fonts" });
    gurFonts().forEach(([id, name]) => {
      const a = GUR_ASCII.has(id), s = h("span", { class: "smp " }, a ? "siqnwmu" : "ਸਤਿਨਾਮੁ");
      s.style.cssText = SAMPLE[id] || "font:500 27px 'Sant Lipi'";
      f.append(h("button", { class: settings.gurFont === id ? "active" : "", tap: e => { setSetting("gurFont", id); f.querySelectorAll("button").forEach(x => x.classList.toggle("active", x === e.currentTarget)); } }, s, h("span", { class: "note" }, name)));
    });
    b.append(set("Letters", null, f));
    b.append(set("Lay out as", null, seg([["lines", "Panktis"], ["para", "Paragraphs"], ["print", "Flowing"]], layout(), v => { pickLayout(v); again(); }, "Layout"), layout() === "para" ? seg([["inline", "Titles in the line"], ["own", "Titles apart"]], settings.paraHead, v => { setSetting("paraHead", v); pickLayout("para"); }, "Titles") : null));
    b.append(set("Vishraam in colour", "The word before each pause.", seg([[true, "On"], [false, "Off"]], settings.vishraam, v => setSetting("vishraam", v), "Vishraam")));
    b.append(set("The line at the margin", null, seg([["on", "Always"], ["off", "With the controls"]], ls.get("r2-edge", "on"), v => { ls.set("r2-edge", v); applyLook(); }, "The line")));
  }, { clear: true });
}
const SAMPLE = { santlipi: "font:500 28px 'Sant Lipi'", noto: "font:500 26px 'Noto Serif Gurmukhi'", mukta: "font:500 28px 'Mukta Mahee'", riyasti: "font:26px 'Riyasti Hastlikhat'", puratan: "font:17px 'Puratan Hastlikhat'", utara: "font:17px 'Utara'", baloo1: "font:26px 'Baloo Paaji'", baloo: "font:500 27px 'Baloo Paaji 2'",
  ...Object.fromEntries([["anek-condensed", 75], ["anek-semicondensed", 87.5], ["anek", 100], ["anek-semiexpanded", 112.5], ["anek-expanded", 125]].map(([k, w]) => [k, `font:500 26px 'Anek Gurmukhi';font-stretch:${w}%`])) };

/* ---------- listening ---------- */
export function listenSheet() {
  sheet("Listening", b => {
    const s = h("div", { class: "speeds" });
    speedLadder().concat(speedLadder().includes(settings.speed) ? [] : [settings.speed]).sort((a, c) => a - c).forEach(v => s.append(h("button", { class: v === settings.speed ? "active" : "", tap: () => { setSetting("speed", v); again(); } }, v + "×")));
    b.append(s, set("The page follows the voice", null, seg([[true, "On"], [false, "Off"]], settings.autoScroll, v => setSetting("autoScroll", v), "Follow the voice")));
    b.append(set("Light up", "What is being sung.", seg([["word", "Each word"], ["sentence", "The pankti"], ["off", "Nothing"]], settings.hlMode, v => setSetting("hlMode", v), "Light up")));
    if (canFull) b.append(set("Full screen while listening", null, seg([[true, "On"], [false, "Off"]], wantsFull(), setFull, "Full screen")));
    b.append(set("More speeds, more letters", "Up to 4×, and seven more fonts.", seg([[true, "On"], [false, "Off"]], settings.advanced, v => { setSetting("advanced", v); again(); }, "More")));
    const l = sourceLine(itemNow()); if (l) b.append(h("p", { class: "note", style: "padding-top:12px" }, l));
  }, { clear: true });
}

/* ---------- keep ---------- */
export async function keepSheet(at) {
  const line = at || E.capturePankti(); if (!line) return;
  const it = await getItem(line.key); let scope = "one", n = 2, whole = 0;
  E.favRange(line, "shabad").then(p => { whole = p.reduce((a, q) => a + q.to - q.from + 1, 0); if (sheetOn && sheetOn.keep === line) paint(); });
  let paint = () => {};
  sheet("Keep", b => {
    sheetOn.keep = line;
    if (line.key.startsWith("t:")) { b.append(h("p", {}, "This text has no recording yet, so it can't be kept.")); return; }
    b.append(h("div", { html: pankti(it.lines[line.idx]) }), h("p", { class: "note red" }, itemPlace(line.key)));
    const num = h("span", { class: "step" });
    paint = () => {
      num.textContent = "";
      if (scope === "n") num.append(h("button", { class: "ic", "aria-label": "Fewer", tap: () => { n = Math.max(2, n - 1); paint(); } }, h("b", {}, "−")), h("b", {}, n + " panktis from here"), h("button", { class: "ic", "aria-label": "More", tap: () => { n = Math.min(60, n + 1); paint(); } }, h("b", {}, "+")));
      else if (scope === "shabad") num.append(h("span", { class: "note" }, whole ? many(whole, "pankti") : "Finding where it begins and ends"));
    };
    b.append(h("div", { class: "set" }, seg([["one", "This pankti"], ["n", "A few"], ["shabad", "The whole shabad"]], scope, v => { scope = v; paint(); }, "How much"), num));
    const keep = async id => {
      const r = await E.saveFav(id, line, scope, n), f = getFavs().folders.find(x => x.id === id); shutSheet(); if (!r) return;
      showFloat(`Kept in ${f.name}: ${many(r.count, "pankti")}`, [["Open", () => openPage(() => E.openFavAt(id, r.e.id))], ["Undo", () => removeFav(id, r.e.id)]], 6000);
    };
    const list = h("div", { class: "rows" });
    getFavs().folders.filter(f => !isReview(f.id)).sort((a, c) => (c.used || 0) - (a.used || 0)).forEach(f => list.append(h("button", { class: "row", tap: () => keep(f.id) }, h("span", { class: "pa", style: "font-size:19px" }, f.name), h("span", { class: "note" }, f.items.length ? many(f.items.length, "kept", "kept") : "Empty"))));
    list.append(h("button", { class: "row plain", tap: () => keep(addFolder().id) }, "A new folder"));
    b.append(h("div", { class: "part" }, "Into"), list);
    if (line.key.startsWith("a:")) {
      const ps = h("div", { class: "rows" });
      getPaaths().list.forEach(p => { const hd = getHead("paath:" + p.id); ps.append(h("button", { class: "row", tap: async () => {
        const r = await E.assignTo(p.id, line); shutSheet(); if (!r) return;
        showFloat(`${p.name} is now at ${itemPlace(line.key)}`, [["Go there", () => openPage(() => activeCtx() === "paath:" + p.id ? E.recenter() : E.enterCtx("paath:" + p.id))], ["Undo", () => E.unassign(p.id, r.prev)]], 7000);
      } }, h("span", { class: "pa", style: "font-size:19px" }, p.name), h("span", { class: "note" }, hd ? "Now at " + itemPlace(headKey(hd)) : "Not begun"))); });
      b.append(h("div", { class: "part", style: "padding-top:22px" }, "Or go on from here in a Sehaj Paath"), ps);
    }
    b.append(h("button", { class: "plain", html: ico("share") + "Share this pankti", tap: () => { shutSheet(); import("r2/share").then(m => m.share(line.key, line.idx, line.idx)); } }));
    paint();
  });
}

/* ---------- names ---------- */
export function nameSheet(kind, id) {
  const o = kind === "paath" ? paathById(id) : getFavs().folders.find(f => f.id === id); if (!o) return;
  sheet(kind === "paath" ? "Name this Paath" : "Name this folder", b => {
    const i = h("input", { class: "in", value: o.name, maxlength: 40, "aria-label": "Name" }), err = h("p", { class: "note", style: "min-height:28px;padding-top:6px" });
    const ok = () => { const e = (kind === "paath" ? renamePaath : renameFolder)(id, i.value); if (e) { err.textContent = e; return; } shutSheet(); bus.emit("r2:home"); };
    i.addEventListener("keydown", e => { if (e.key === "Enter") ok(); });
    b.append(i, err, h("div", { style: "display:flex;gap:22px" }, h("button", { class: "btn", tap: ok }, "Save"),
      kind === "fav" ? h("button", { class: "plain", tap: () => { shutSheet(); const u = removeFolder(id); bus.emit("r2:home"); showFloat(o.name + " removed", [["Undo", () => { restoreFolder(u); bus.emit("r2:home"); }]], 8000); } }, "Remove this folder") : null));
  });
}

/* ---------- settings ---------- */
export function settingsPage() {
  full("Settings", w => {
    const row = (t, note, tap) => h("button", { class: "row", tap }, h("span", { class: "pa", style: "font-size:17px" }, t), note ? h("span", { class: "note" }, note) : null);
    const list = h("div", { class: "rows list" });
    list.append(row("Text and light", null, textSheet), row("Listening", null, listenSheet), row("Your day and reminders", null, () => import("r2/kept").then(m => m.linePage())));
    const k = installKind();
    if (k) list.append(row(k === "ios" ? "Add to your Home Screen" : "Put it on your home screen", "Opens on its own, and works without a connection.", async () => { if (k === "ios") toast("In Safari, tap Share, then Add to Home Screen.", 6000); else await promptInstall(); }));
    list.append(row("Keep the Nitnem Banis on this phone", ls.get("r2-offline", false) ? "They are on this phone." : "Text and recordings, to read and hear with no connection. About 40 MB.", e => { const n = e.currentTarget.querySelector(".note"); import("r2/share").then(m => m.keepOffline(n)); }));
    w.append(list, h("div", { class: "h2" }, "Your account"), h("p", { class: "note" }, "Sign in and r2 shares the same places, marks and history as the Gurbani reader on your devices: what you read in one moves the other. Signed out, r2 keeps its own."), h("div", { id: "acctBox" }));
    bus.emit("account:render", $("acctBox"));
    const l2 = h("div", { class: "rows list" });
    if (R2.hasReader()) l2.append(row("Bring my places from the Gurbani reader again", "Replaces r2's places, marks and history with a fresh copy. The reader itself isn't touched.", () => sheet("Bring them again?", b => b.append(h("p", {}, "r2's own Sehaj Paath places, Review, folders and history will be replaced by the reader's."), h("p", { style: "padding-top:16px" }, h("button", { class: "btn", tap: () => { localStorage.setItem("gurbani-reader:bring", "1"); location.reload(); } }, "Replace them"))))));
    if (fmLogSize()) l2.append(row("Copy the Follow me log", many(fmLogSize(), "entry", "entries") + ", on this phone only", async () => { try { await navigator.clipboard.writeText(fmLogText()); toast("Copied"); } catch { toast("It couldn't be copied here."); } }), row("Clear the Follow me log", null, () => { const o = clearFmLog(); showFloat("Follow me log cleared", [["Undo", () => restoreFmLog(o)]], 7000); }));
    w.append(h("div", { class: "h2" }, "More"), l2);
    const s = SOURCES.gursevak, o = SOURCES.shabados;
    w.append(h("p", { class: "note", style: "padding:22px 0 0", html: `Text and recordings from <a href="${s.url}" target="_blank" rel="noopener">${s.name}</a>, Sehaj Paath by Bhagat Jaswant Singh Ji. Dasam Granth, Bhai Gurdas, Bhai Nand Lal, Ardas and the English from <a href="${o.url}" target="_blank" rel="noopener">${o.name}</a> (SGGS: Dr. Sant Singh Khalsa). ReadGurbani ${R2.build}, on the Gurbani reader ${R2.token}. Sound: ${usesMse() ? "exact" : "decoded"}.` }));
  });
}
export { fmStop, sheetOn, player, BANIS, FONT_SIZES, lastFreeCtx, folderNow, addPaath, sourceOf };
