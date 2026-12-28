/* What is on the page is known while it stands there (data-keep.js). The audio's own Bani or Ang may stand elsewhere: when the
   reader has let it go, it is asked for again here. (Karam, 26 December: Japji Sahib, "Active line not updated".) */
import { bus } from "gr/util.js";
import { sectionOf } from "gr/stream.js";
import { peekItem, getItem, forgetItem, pageSays } from "gr/data.js";
import { player } from "gr/audio.js";
import { favById, activeCtx, getHead, getView, clearView, headKey } from "gr/store.js";
pageSays(key => { const s = sectionOf(key); return s ? s.item : null; });
const under = new Set();
export async function keep() {
  const keys = [player.key].filter(k => k && !k.startsWith("f:") && !peekItem(k) && !under.has(k));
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
   the reader there is no Home to come back from. Nor is a screen kept whose top was still
   the end of the Bani before: opened again, only that one stood there, and the place went to it */
export function viewOf(ctx = activeCtx()) { const v = getView(ctx), h = getHead(ctx); if (v && h && (h.ts > v.at + 1000 || ctx.startsWith("bani:") && v.key !== headKey(h))) clearView(ctx); }
["landed", "stream:changed", "audio:play"].forEach(ev => bus.on(ev, keep));
document.addEventListener("visibilitychange", keep);
