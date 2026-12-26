/* A pankti as a picture, made on the phone; and the Nitnem Banis kept on it. */
import { paNum, cleanText, ls } from "gr/util";
import { getItem, parseKey, itemPlace } from "gr/data";
import { BANIS, baniDataUrl } from "gr/config";
import { toast } from "gr/ui";
import { PARTS } from "r2/days";

const W = 1080, H = 1350;
/* the pankti set as large as it fits, black on the page, its numbers and its place in red */
export async function picture(key, from, to, english = "") {
  const it = await getItem(key), css = getComputedStyle(document.documentElement), dark = css.colorScheme === "dark", C = dark ? { page: "#14171C", ink: "#D6D8D4", red: "#E2705A", rule: "#2B3037", soft: "#8F969C" } : { page: "#F6F7F5", ink: "#14171B", red: "#B92D1B", rule: "#D8DCDA", soft: "#5B6168" };
  await Promise.all([document.fonts.load('600 60px "Sant Lipi"', "ਸਤਿ"), document.fonts.load('600 30px "Anek"', "ਅੰਗ A")]).catch(() => {});
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), L = 96, R = W - 150;
  g.fillStyle = C.page; g.fillRect(0, 0, W, H);
  const texts = it.lines.slice(from, to + 1).map(l => l.text.replace(/[;,.]/g, "").replace(/\s+(?=[॥।੦-੯]+(\s|$))/g, "\u00a0").split(/[ \n]+/).filter(Boolean));
  const wrap = (words, font, width) => { g.font = font; const out = []; let cur = []; words.forEach(w => { if (cur.length && g.measureText([...cur, w].join(" ")).width > width) { out.push(cur); cur = []; } cur.push(w); }); if (cur.length) out.push(cur); return out; };
  const enWords = english ? english.split(/\s+/) : [], enF = '450 36px "Anek", sans-serif';
  let size = 104, rows, en;
  for (; size > 40; size -= 4) { rows = texts.map(t => wrap(t, `600 ${size}px "Sant Lipi", serif`, R - L)); en = enWords.length ? wrap(enWords, enF, R - L) : []; if (rows.flat().length * size * 1.55 + rows.length * size * .3 + en.length * 52 < H - 420) break; }
  let y = 170 + size; const F = `600 ${size}px "Sant Lipi", serif`;
  rows.forEach(ls2 => { ls2.forEach(ws => { let x = L; g.font = F; ws.join(" ").split(/[ \u00a0]/).forEach(w => { g.fillStyle = /^[॥।੦-੯]+$/.test(w) && /[੦-੯]/.test(w) ? C.red : C.ink; g.fillText(w, x, y); x += g.measureText(w + " ").width; }); y += size * 1.55; }); y += size * .3; });
  if (en.length) { g.font = enF; g.fillStyle = C.soft; y += 6; en.forEach(ws => { g.fillText(ws.join(" "), L, y); y += 52; }); }
  const kd = parseKey(key), ang = kd && kd.kind === "ang" ? +kd.id : 0;
  g.fillStyle = C.red; g.font = '600 38px "Anek", sans-serif'; g.fillText((ang ? "ਸ੍ਰੀ ਗੁਰੂ ਗ੍ਰੰਥ ਸਾਹਿਬ ਜੀ, ਅੰਗ " + paNum(ang) : itemPlace(key)), L, H - 104);
  /* the line at the margin, with this pankti's place on it */
  const n = it.lines.length, p = ang ? ang / 1430 : from / n; g.fillStyle = C.rule; g.fillRect(W - 66, 0, 4, H); g.fillStyle = C.red; g.fillRect(W - 84, Math.max(20, H * p) - 3, 40, 6);
  return new Promise(r => c.toBlob(r, "image/png"));
}
export async function share(key, from, to, english = "") {
  try {
    const b = await picture(key, from, to, english), it = await getItem(key), place = itemPlace(key), f = new File([b], "pankti.png", { type: "image/png" });
    const text = it.lines.slice(from, to + 1).map(l => cleanText(l.text)).join("\n") + "\n" + place;
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text }); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "pankti.png"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("The picture is saved to this device.");
  } catch (e) { if (e && e.name !== "AbortError") toast("The picture couldn't be made. Try again."); }
}

/* the seven daily Banis, text and recording, for no connection */
let busy = false;
export async function keepOffline(note) {
  if (busy) return; if (!window.caches) { toast("This browser can't keep them."); return; } busy = true;
  const say = t => { if (note) note.textContent = t; };
  try {
    const box = await caches.open("readgurbani-r2-nitnem"), ids = PARTS.flatMap(p => p.banis), files = [];
    for (const id of ids) { const b = BANIS.find(x => x.id === id), u = baniDataUrl(b), r = await fetch(u); if (!r.ok) throw 0; await box.put(u, r); const it = await getItem("b:" + id); it.segs.forEach(s => files.push(s.urls[0])); }
    const todo = [...new Set(files)]; let i = 0;
    for (const u of todo) { say(`Keeping them: ${Math.round(++i / todo.length * 100)}%. Leave this open.`); if (await box.match(u)) continue; const r = await fetch(u); if (!r.ok) throw 0; await box.put(u, r); }
    ls.set("r2-offline", true); say("They are on this phone."); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch { say("It stopped before the end. Tap to go on when you have a connection."); }
  busy = false;
}
