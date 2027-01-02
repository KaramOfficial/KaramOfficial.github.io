/* The daily goals on the account, beside the places, with the sign-in the reader's own sync holds (DESIGN 5e). The fields: README.
   Each device writes only its own counts and the day is their sum: no round is counted twice, one read offline goes up later. */
import { bus, ls } from "gr/util.js";
import { goalState, takeGoal } from "rg/goal.js";
import { daysState, takeDays, merge } from "rg/days.js";
import { paathState, takePaaths, merge as both } from "rg/paaths.js";
import { findsState, takeFinds, merge as sought } from "rg/finds.js";
import { hukamsState, takeHukams, merge as noted } from "rg/hukams.js";
import { account } from "rg/fold.js";
import { kirtansState, takeKirtans, merge as sung } from "rg/kirtans.js";
import { learnState, takeLearn, mergeLearn } from "rg/learn.js";

const OWN = "rg_goal_d_" + ((ls.get("sync-v2", null) || {}).cid || "none");
const read = s => { try { return JSON.parse(s); } catch { return null; } };
const each = (x, ok) => { const o = {}; if (x && typeof x === "object" && !Array.isArray(x)) for (const k of Object.keys(x).sort()) if (ok(x[k])) o[k] = x[k]; return o; };
const okGoals = x => x && each(x, e => Array.isArray(e) && e.length === 3 && e.every(Number.isFinite)), okParts = x => x && each(x, p => p && typeof p === "object" && Array.isArray(p.r) && Number.isFinite(p.at) && typeof p.d === "string");
/* what the account says: the goals, and the other devices' counts */
export function fromDoc(doc, own = OWN) {
  const others = {};
  for (const f in doc) if (f.startsWith("rg_goal_d_") && f !== own) { const d = read(doc[f]); if (d && typeof d === "object") others[f.slice(10)] = d; }
  const goal = read(doc.rg_goal || "null"); return { goal: goal && goal.ts ? goal : null, others, part: read(doc.rg_goal_p || "null"), goals: okGoals(read(doc.rg_goals || "null")), parts: okParts(read(doc.rg_goal_ps || "null")), days: read(doc.rg_days || "null"), paaths: read(doc.rg_paaths || "null"), finds: read(doc.rg_finds || "null"), hukams: read(doc.rg_hukams || "null"), kirtans: read(doc.rg_kirtans || "null"), learn: read(doc.rg_learn || "null") };
}
/* what of this device's the account doesn't have yet */
export function toDoc(doc, st, own = OWN, D = daysState(), S = paathState(), F = findsState(), K = hukamsState(), Y = kirtansState(), L = learnState()) {
  const up = {}, days = JSON.stringify(st.days), c = fromDoc(doc, own).goal;
  if (doc[own] !== days && (doc[own] || days !== "{}")) up[own] = days;
  const there = read(doc.rg_days || "null"), one = JSON.stringify(merge(there, D)); if (one !== '{"t":{},"g":{}}' && one !== JSON.stringify(merge(there, null))) up.rg_days = one;
  const said = read(doc.rg_paaths || "null"), all = JSON.stringify(both(said, S)); if (all !== JSON.stringify(both(said, null))) up.rg_paaths = all;
  const f0 = read(doc.rg_finds || "null"), f = JSON.stringify(sought(f0, F)); if (f !== JSON.stringify(sought(f0, null))) up.rg_finds = f;
  const k0 = read(doc.rg_hukams || "null"), k = JSON.stringify(noted(k0, K)); if (k !== JSON.stringify(noted(k0, null))) up.rg_hukams = k;
  const y0 = read(doc.rg_kirtans || "null"), y = JSON.stringify(sung(y0, Y)); if (y !== JSON.stringify(sung(y0, null))) up.rg_kirtans = y;
  const l0 = read(doc.rg_learn || "null"), l = JSON.stringify(mergeLearn(l0, L)); if (l !== '{"banis":{}}' && l !== JSON.stringify(mergeLearn(l0, null))) up.rg_learn = l;
  const p = st.part, q = read(doc.rg_goal_p || "null"); if (p && !(q && q.at >= p.at)) up.rg_goal_p = JSON.stringify(p);
  const G = okGoals(read(doc.rg_goals || "null")) || {}, all_ = { ...G }; for (const k in st.goals || {}) if (!all_[k] || st.goals[k][2] > all_[k][2]) all_[k] = st.goals[k]; if (JSON.stringify(each(all_, () => true)) !== JSON.stringify(G)) up.rg_goals = JSON.stringify(each(all_, () => true));
  const Q = okParts(read(doc.rg_goal_ps || "null")) || {}, ps = {}; let later = false; for (const k in Q) if ((st.goals || {})[k] && st.goals[k][0]) ps[k] = Q[k]; for (const k in st.parts || {}) if (!ps[k] || st.parts[k].at > ps[k].at) { ps[k] = st.parts[k]; later = true; } if (later) up.rg_goal_ps = JSON.stringify(ps);
  if (st.goal.ts > (c ? c.ts : 0)) up.rg_goal = JSON.stringify(st.goal);
  return up;
}
let ref = null, stop = null, doc = null, t = 0;
function push() {
  clearTimeout(t); if (!ref || !doc) return; const up = toDoc(doc, goalState()); if (!Object.keys(up).length) return;
  ref.set(up, { merge: true }).catch(() => { clearTimeout(t); t = setTimeout(push, 20000); });
}
function listen(r) {
  stop = r.onSnapshot(s => { if (s.metadata.fromCache && !doc) return; const had = doc; doc = s.data() || {}; if (!had) account(r, read(doc.rg_hist || "null")); const x = fromDoc(doc); takeDays(x.days); takePaaths(x.paaths); takeFinds(x.finds); takeHukams(x.hukams); takeKirtans(x.kirtans); takeLearn(x.learn); takeGoal(x.goal, x.others, x.part, x.goals, x.parts); clearTimeout(t); t = setTimeout(push, 500); },
    () => { setTimeout(() => { if (ref === r) listen(r); }, 20000); });
}
function user(u) { if (stop) stop(); stop = null; doc = null; ref = u ? firebase.firestore().collection("progress").doc(u.uid) : null; if (!ref) account(null); if (ref) listen(ref); }
/* the reader's sync loads the account's code only for a device that signed in */
(function look() { const F = window.firebase; if (F && F.apps && F.apps.length && F.auth && F.firestore) F.auth().onAuthStateChanged(user); else setTimeout(look, 2000); })();
["goal", "days", "paath-said", "finds", "hukams", "kirtans", "learn"].forEach(ev => bus.on(ev, () => { clearTimeout(t); t = setTimeout(push, 1200); }));
/* the round under way goes up once a minute at most, and when the app is left */
let partT = 0; bus.on("goal:part", () => { if (!partT) partT = setTimeout(() => { partT = 0; push(); }, 60000); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") push(); });
