/* The daily goal on the account, beside the places: in the same document, with the
   sign-in the reader's own sync already holds (DESIGN 5e).
     rg_goal        {g:{bani,n,auto}|null, ts}   the goal; the latest change wins
     rg_goal_d_<id> {day:{bani:rounds}}          what one device counted
     rg_goal_p      {bani, d, c, r, at}          what went by of the round under way,
                                                 and how many were counted before it
     rg_days        {t, g}                       ticks for each day, since when a goal
                                                 runs (days.js): two copies make one
     rg_paaths      {id: {d, g, t}}              Sehaj Paaths completed or deleted
                                                 (paaths.js): the later word wins
   Each device writes only its own counts and the day is their sum, so no round is
   counted twice, none is written over, and one read offline goes up later. */
import { bus, ls } from "gr/util.js";
import { goalState, takeGoal } from "rg/goal.js";
import { daysState, takeDays, merge } from "rg/days.js";
import { paathState, takePaaths, merge as both } from "rg/paaths.js";

const OWN = "rg_goal_d_" + ((ls.get("sync-v2", null) || {}).cid || "none");
const read = s => { try { return JSON.parse(s); } catch { return null; } };
/* what the account says: the goal, and the other devices' counts */
export function fromDoc(doc, own = OWN) {
  const others = {};
  for (const f in doc) if (f.startsWith("rg_goal_d_") && f !== own) { const d = read(doc[f]); if (d && typeof d === "object") others[f.slice(10)] = d; }
  const goal = read(doc.rg_goal || "null"); return { goal: goal && goal.ts ? goal : null, others, part: read(doc.rg_goal_p || "null"), days: read(doc.rg_days || "null"), paaths: read(doc.rg_paaths || "null") };
}
/* what of this device's the account doesn't have yet */
export function toDoc(doc, st, own = OWN, D = daysState(), S = paathState()) {
  const up = {}, days = JSON.stringify(st.days), c = fromDoc(doc, own).goal;
  if (doc[own] !== days && (doc[own] || days !== "{}")) up[own] = days;
  const there = read(doc.rg_days || "null"), one = JSON.stringify(merge(there, D)); if (one !== '{"t":{},"g":{}}' && one !== JSON.stringify(merge(there, null))) up.rg_days = one;
  const said = read(doc.rg_paaths || "null"), all = JSON.stringify(both(said, S)); if (all !== JSON.stringify(both(said, null))) up.rg_paaths = all;
  const p = st.part, q = read(doc.rg_goal_p || "null"); if (p && !(q && q.at >= p.at)) up.rg_goal_p = JSON.stringify(p);
  if (st.goal.ts > (c ? c.ts : 0)) up.rg_goal = JSON.stringify(st.goal);
  return up;
}
let ref = null, stop = null, doc = null, t = 0;
function push() {
  clearTimeout(t); if (!ref || !doc) return; const up = toDoc(doc, goalState()); if (!Object.keys(up).length) return;
  ref.set(up, { merge: true }).catch(() => { clearTimeout(t); t = setTimeout(push, 20000); });
}
function listen(r) {
  stop = r.onSnapshot(s => { if (s.metadata.fromCache && !doc) return; doc = s.data() || {}; const x = fromDoc(doc); takeDays(x.days); takePaaths(x.paaths); takeGoal(x.goal, x.others, x.part); clearTimeout(t); t = setTimeout(push, 500); },
    () => { setTimeout(() => { if (ref === r) listen(r); }, 20000); });
}
function user(u) { if (stop) stop(); stop = null; doc = null; ref = u ? firebase.firestore().collection("progress").doc(u.uid) : null; if (ref) listen(ref); }
/* the reader's sync loads the account's code only for a device that signed in */
(function look() { const F = window.firebase; if (F && F.apps && F.apps.length && F.auth && F.firestore) F.auth().onAuthStateChanged(user); else setTimeout(look, 2000); })();
["goal", "days", "paath-said"].forEach(ev => bus.on(ev, () => { clearTimeout(t); t = setTimeout(push, 1200); }));
/* the round under way goes up once a minute at most, and when the app is left */
let partT = 0; bus.on("goal:part", () => { if (!partT) partT = setTimeout(() => { partT = 0; push(); }, 60000); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") push(); });
