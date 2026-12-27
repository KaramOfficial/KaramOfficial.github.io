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
import { favById, activeCtx, getHead, getView, clearView } from "gr/store.js";
const under = new Set();
export async function keep() {
  const keys = [...new Set([...stream.sections.map(s => s.key), player.key])].filter(k => k && !k.startsWith("f:") && !peekItem(k) && !under.has(k));
  await Promise.all(keys.map(k => { under.add(k); forgetItem(k); return getItem(k).catch(() => {}).then(() => under.delete(k)); }));
}
/* The pankti its audio stands on is taken out of a folder: the player would point past
   the folder's end, and fail at every look from then on. Before the engine hears of it,
   the audio goes back to the folder's start */
bus.on("favs", id => {
  const f = id && player.key === "f:" + id && favById(id), at = f && player.segs[player.seg]; if (!at || f.items.some(e => e.id === at.eid)) return;
  if (f.items.length && !player.paused) return; if (!player.paused) player.pause(); player.seg = -1; player.pendingAt = 0;
});
/* The screen a reading was left on (its view) is older than its place after a jump that
   nobody scrolled after: Home and back would open the old screen over the new place. In
   the reader there is no Home to come back from */
export function viewOf(ctx = activeCtx()) { const v = getView(ctx), h = getHead(ctx); if (v && h && h.ts > v.at + 1000) clearView(ctx); }
["landed", "stream:changed", "audio:play"].forEach(ev => bus.on(ev, keep));
document.addEventListener("visibilitychange", keep);
