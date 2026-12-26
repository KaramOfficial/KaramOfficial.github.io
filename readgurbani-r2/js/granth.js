/* All 1430 Angs as one line (DESIGN.md 4, Find): slide it and see where you
   would be. The same control picks an Ang everywhere. */
import { h, esc, paNum, buzz, gur } from "r2/dom";
import { clamp, cleanText, latinNum, bus } from "gr/util";
import { getItem, angKey } from "gr/data";
import { getPaaths, getHead } from "gr/store";

/* where each raag begins: [Ang, line, its name in the book's own heading, English].
   Read off the reader's own Ang texts. */
export const RAAGS = [
  [1, 0, "ਜਪੁ", "Jap"],
  [8, 38, "ਸੋਦਰੁ", "So Dar"],
  [14, 1, "ਸਿਰੀਰਾਗੁ", "Sri Raag"],
  [94, 0, "ਮਾਝ", "Majh"],
  [151, 0, "ਗਉੜੀ", "Gauri"],
  [347, 1, "ਆਸਾ", "Asa"],
  [489, 1, "ਗੂਜਰੀ", "Gujri"],
  [527, 1, "ਦੇਵਗੰਧਾਰੀ", "Devgandhari"],
  [537, 1, "ਬਿਹਾਗੜਾ", "Bihagra"],
  [557, 1, "ਵਡਹੰਸੁ", "Vadhans"],
  [595, 1, "ਸੋਰਠਿ", "Sorath"],
  [660, 0, "ਧਨਾਸਰੀ", "Dhanasri"],
  [696, 0, "ਜੈਤਸਰੀ", "Jaitsri"],
  [711, 1, "ਟੋਡੀ", "Todi"],
  [719, 0, "ਬੈਰਾੜੀ", "Bairari"],
  [721, 0, "ਤਿਲੰਗ", "Tilang"],
  [728, 1, "ਸੂਹੀ", "Suhi"],
  [795, 1, "ਬਿਲਾਵਲੁ", "Bilaval"],
  [859, 1, "ਗੋਂਡ", "Gond"],
  [876, 0, "ਰਾਮਕਲੀ", "Ramkali"],
  [975, 0, "ਨਟ ਨਾਰਾਇਨ", "Nat Narain"],
  [984, 0, "ਮਾਲੀਗਉੜਾ", "Mali Gaura"],
  [989, 0, "ਮਾਰੂ", "Maru"],
  [1107, 0, "ਤੁਖਾਰੀ", "Tukhari"],
  [1118, 0, "ਕੇਦਾਰਾ", "Kedara"],
  [1125, 0, "ਭੈਰਉ", "Bhairo"],
  [1168, 0, "ਬਸੰਤੁ", "Basant"],
  [1197, 0, "ਸਾਰਗ", "Sarang"],
  [1254, 0, "ਮਲਾਰ", "Malar"],
  [1294, 0, "ਕਾਨੜਾ", "Kanra"],
  [1319, 0, "ਕਲਿਆਨ", "Kalyan"],
  [1327, 1, "ਪਰਭਾਤੀ", "Prabhati"],
  [1352, 1, "ਜੈਜਾਵੰਤੀ", "Jaijavanti"],
  [1353, 5, "ਸਲੋਕ", "Saloks"]
];
export const raagOf = ang => { let r = RAAGS[0]; for (const x of RAAGS) if (x[0] <= ang) r = x; else break; return r; };
export const raagEnd = r => { const n = RAAGS[RAAGS.indexOf(r) + 1]; return n ? (n[1] > 1 ? n[0] : n[0] - 1) : 1430; };

/* opts: start, read(ang), label */
export function granthLine({ start = 1, read, label = "Read" }) {
  let ang = clamp(start, 1, 1430), T = 0;
  const n = h("input", { class: "n", type: "text", inputmode: "numeric", "aria-label": "Ang number" });
  const rn = h("div", { class: "rn" }), pv = h("div", { class: "pv" }), fill = h("div", { class: "fill" }), dot = h("div", { class: "dot" });
  const go = h("button", { class: "btn", tap: () => read(ang) });
  const step = d => h("button", { class: "ic", "aria-label": d < 0 ? "One Ang back" : "One Ang on", tap: () => to(ang + d) }, h("b", {}, d < 0 ? "−1" : "+1"));
  const say = h("div", { class: "say" }, n, rn, pv, h("div", { class: "go" }, go, step(-1), step(1)));
  const zone = h("div", { class: "zone", role: "slider", "aria-label": "Slide through the Granth", "aria-valuemin": 1, "aria-valuemax": 1430, tabindex: 0 }, h("div", { class: "rail" }), fill, dot);
  const box = h("div", { class: "granth" }, say, zone);
  /* names where there is room for them */
  const place = () => {
    const H = zone.clientHeight; if (!H) return;
    zone.querySelectorAll(".rg,.pp").forEach(e => e.remove());
    let last = -99;
    RAAGS.forEach((r, i) => {
      const y = (r[0] - 1) / 1429 * H, next = RAAGS[i + 1] ? (RAAGS[i + 1][0] - 1) / 1429 * H : H;
      const big = next - y > 13, e = h("div", { class: "rg", style: `top:${y - 1}px` });
      if (y - last >= 20 && (big || y - last > 34)) { e.append(h("b", {}, r[2])); last = y; }
      zone.append(e);
    });
    getPaaths().list.forEach(p => { const hd = getHead("paath:" + p.id); if (hd && hd.item > 1) zone.append(h("div", { class: "pp", style: `top:${(hd.item - 1) / 1429 * H - 1}px`, title: p.name })); });
    paint();
  };
  function paint() {
    const H = zone.clientHeight || 1, y = (ang - 1) / 1429 * H;
    fill.style.height = y + "px"; dot.style.top = y + "px";
    if (document.activeElement !== n) n.value = paNum(ang);
    const r = raagOf(ang); rn.innerHTML = `${esc(r[2])} <span class="note">${esc(r[3])}</span>`;
    go.textContent = label + " ਅੰਗ " + paNum(ang);
    zone.setAttribute("aria-valuenow", ang); zone.setAttribute("aria-valuetext", "Ang " + ang + ", " + r[3]);
    const sh = say.offsetHeight; say.style.setProperty("--y", clamp(y - 60, 0, Math.max(0, box.clientHeight - sh)) + "px");
    clearTimeout(T); const a = ang;
    T = setTimeout(() => getItem(angKey(a)).then(it => { if (a !== ang) return; const l = it.lines.find(x => !x.hdr && x.text.length > 12) || it.lines[0]; pv.textContent = gur(cleanText(l.text)); }).catch(() => { pv.textContent = ""; }), 140);
  }
  function to(a, soft) {
    a = clamp(Math.round(a), 1, 1430); if (a === ang) return;
    if (soft && raagOf(a) !== raagOf(ang)) buzz(6);
    ang = a; paint();
  }
  let held = false;
  const at = e => { const r = zone.getBoundingClientRect(); to(1 + clamp((e.clientY - r.top) / r.height, 0, 1) * 1429, true); };
  zone.addEventListener("pointerdown", e => { held = true; try { zone.setPointerCapture(e.pointerId); } catch {} n.blur(); at(e); e.preventDefault(); });
  zone.addEventListener("pointermove", e => { if (held) at(e); });
  ["pointerup", "pointercancel"].forEach(v => zone.addEventListener(v, () => { held = false; }));
  zone.addEventListener("keydown", e => { const d = { ArrowDown: 1, ArrowUp: -1, PageDown: 20, PageUp: -20 }[e.key]; if (d) { e.preventDefault(); to(ang + d); } });
  n.addEventListener("focus", () => { n.value = ""; });
  n.addEventListener("input", () => { const v = parseInt(latinNum(n.value), 10); if (v >= 1 && v <= 1430) to(v); });
  n.addEventListener("blur", () => { n.value = paNum(ang); });
  n.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const v = parseInt(latinNum(n.value), 10);
    if (n.value.trim() && !(v >= 1 && v <= 1430)) { bus.emit("toast", "The Granth has Angs 1 to 1430."); return; }
    n.blur(); read(ang);
  });
  new ResizeObserver(place).observe(box);
  return box;
}
