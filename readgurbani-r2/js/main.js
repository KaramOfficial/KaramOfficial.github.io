/* Boot. */
import "gr/install";
import { $, bus, rlog, ls } from "gr/util";
import { BUILD, ANG_MIN, ANG_MAX, baniById } from "gr/config";
import { angKey, baniKey } from "gr/data";
import { initStream } from "gr/stream";
import { activeCtx, lastAngCtx, ready, flushPlace } from "gr/store";
import * as E from "gr/engine";
import { initLook } from "gr/ui";
import { openPage, showPage } from "gr/sheets";
import "gr/followme";
import "gr/history";
import { initSync } from "gr/sync";
import { worker } from "gr/install";
import { initReader } from "r2/reader";
import { edgeSoon, glint } from "r2/edge";
import { go, warm } from "r2/home";
import { primeFinish, watchDay } from "r2/finish";
import { milestones } from "r2/days";
import { leaveNote, arm } from "r2/nudge";

try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch {}
addEventListener("error", e => rlog("error", "window.error", { msg: String(e.message), at: (e.filename || "").split("/").pop() + ":" + e.lineno }));
addEventListener("unhandledrejection", e => rlog("error", "unhandled", { msg: String(e.reason && (e.reason.message || e.reason)) }));

/* ?ang=12&line=3, ?bani=japji: a link to a place, dropped from the address at once */
function link() {
  const q = new URLSearchParams(location.search), ang = parseInt(q.get("ang"), 10), bani = q.get("bani"), l = q.get("line"), idx = l && !isNaN(+l) ? Math.max(0, parseInt(l, 10)) : null;
  if (q.has("ang") || q.has("bani") || q.has("line")) try { history.replaceState(history.state, "", location.pathname); } catch {}
  if (bani && baniById(bani)) return { key: baniKey(bani), idx };
  return ang >= ANG_MIN && ang <= ANG_MAX ? { key: angKey(ang), idx } : null;
}
await ready;
rlog("info", "boot", { r2: R2.build, engine: BUILD, ctx: activeCtx() });
/* a minute away and back: the page is still where it was; longer, Today opens */
const L = link(), away = Date.now() - (ls.get("r2-hid", 0) || 0), back = !L && ls.get("r2-was", "home") === "page" && away < 10 * 60e3;
milestones(); primeFinish();
initStream($("stream")); initLook(); initReader();
go("today");
const arrive = async () => {
  if (L && L.idx != null) return E.openTarget(L.key, L.idx);
  if (L && L.key.startsWith("b:")) return E.openBani(L.key.slice(2));
  if (L) { if (activeCtx().startsWith("bani:")) await E.enterCtx(lastAngCtx(), { noView: true }); return E.gotoItem(L.key); }
  return E.enterCtx(activeCtx());
};
if (L) openPage(arrive); else { if (back) showPage(); arrive().catch(e => rlog("error", "arrive", String(e))); }
document.documentElement.classList.add("ready");
initSync(); watchDay(glint); edgeSoon();
const leave = () => { E.saveViewNow(); flushPlace(); ls.set("r2-hid", Date.now()); };
addEventListener("pagehide", leave);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { leave(); leaveNote(); } });
const quiet = window.requestIdleCallback || (f => setTimeout(f, 1200));
quiet(() => { warm(); arm(); leaveNote(); worker.then(r => { const w = r && (r.active || r.waiting || r.installing); if (w) w.postMessage({ r2: "engine", token: R2.token }); }); }, { timeout: 4000 });
bus.on("r2:goal", () => {});
