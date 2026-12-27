/* What is on the page stays known. The reader's data.js keeps the last forty Angs and
   Banis it loaded, counted from when each was first loaded, and one that drops out is
   not taken up again when it is asked for. In the reader that hardly happens. Here
   Home loads others behind the page, a hukam from a random Ang each time, and after
   an evening of going back and forth the open Bani was forgotten: its place stood
   still, Next and Previous did nothing and nothing was counted, all without a word.
   (Karam, 26 December: Japji Sahib, "Active line not updated".) */
import { bus } from "gr/util.js";
import { stream } from "gr/stream.js";
import { peekItem, getItem, forgetItem } from "gr/data.js";
import { player } from "gr/audio.js";
const under = new Set();
export async function keep() {
  const keys = [...new Set([...stream.sections.map(s => s.key), player.key])].filter(k => k && !k.startsWith("f:") && !peekItem(k) && !under.has(k));
  await Promise.all(keys.map(k => { under.add(k); forgetItem(k); return getItem(k).catch(() => {}).then(() => under.delete(k)); }));
}
["landed", "stream:changed", "audio:play"].forEach(ev => bus.on(ev, keep));
document.addEventListener("visibilitychange", keep);
