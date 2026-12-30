/* Boot: the place first, the page behind, Home in front. */
import "rg/switch.js";                                            // first: it must hear of a change before History does
import "rg/rounds.js";                                            // and this one the voice, before the engine
import { ios } from "rg/install.js";
import { viewOf } from "rg/keep.js";
import { $, rlog, ls, bus } from "gr/util.js";
import { ANG_MAX, baniById } from "gr/config.js";
import { angKey, baniKey } from "gr/data.js";
import { initStream } from "gr/stream.js";
import { activeCtx, ready, flushPlace } from "gr/store.js";
import * as E from "gr/engine.js";
import { initUI, own, showFloat } from "rg/ui.js";
import { show, openBani } from "rg/screens.js";
import "rg/sheets.js";
import "gr/history.js";
import { recover } from "rg/shabad.js";
import { flush } from "rg/front.js";
import { getLatest, ask } from "rg/latest.js";
import { initSync } from "gr/sync.js";

try { history.scrollRestoration = "manual"; } catch {}

/* ?ang=12, ?bani=japji, with &line=3: straight to the page */
function link() {
  const q = new URLSearchParams(location.search), ang = parseInt(q.get("ang"), 10), bani = q.get("bani"), n = parseInt(q.get("line"), 10);
  if ([...q.keys()].length) try { history.replaceState(history.state, "", location.pathname); } catch {}
  const idx = n >= 0 ? n : 0;
  return bani && baniById(bani) ? { key: baniKey(bani), idx } : ang >= 1 && ang <= ANG_MAX ? { key: angKey(ang), idx } : null;
}
/* an iPhone or iPad hears no Punjabi: there the phone listens in Hindi (iphone.js, SPEC 3.7). ?ear=hindi tries that on any phone, for one visit */
const apple = ios(), hindi = new URLSearchParams(location.search).get("ear") === "hindi";
if (apple || hindi) import("rg/iphone.js").then(m => m.hearHindi(apple)).catch(e => rlog("error", "hindi.fail", String(e)));
const keep = () => { E.saveViewNow(); viewOf(); flushPlace(); flush(); };
addEventListener("pagehide", keep);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") keep(); });

/* a newer version, of this app or of the reader's engine under it */
let looked = Date.now(), told = "";
async function fresh(first) {
  if (first !== true && Date.now() - looked < 60000) return; looked = Date.now();
  const get = (u, re) => fetch(u, { cache: "no-store" }).then(r => r.text()).then(t => (re.exec(t) || [])[1]).catch(() => null);
  const got = await ask("look"); if (got && got.why === "net") return;      // the worker says so once all of it is here
  const [mine, engine] = got && got.ok ? [got.v, got.t] : await Promise.all([get("/readgurbani/", /readgurbani:([\w.-]+)/), get("/gurbani-reader/index.html", /reader-build:([\w.-]+)/)]);
  const is = [mine || RG.version, engine || RG.engine].join(); if (is === told || is === [RG.version, RG.engine].join()) return; told = is;      // put away, it is not said again
  showFloat("A new version is ready", [["Refresh", getLatest]], 0, "version");
}
addEventListener("focus", fresh);

(async () => {
  await Promise.race([ready, new Promise(r => setTimeout(r, 9000))]);      // the phone's own store can hang; what it holds is also in the first one
  initStream($("stream")); initUI();
  const to = link(); let was = null; try { was = sessionStorage.getItem("gurbani-reader:screen"); } catch {}
  show(to || own.openTo === "read" || was === "read" ? "read" : "home");
  RG.shown = Math.round(performance.now()); $("bootMsg").hidden = true; import("rg/count.js").catch(() => {}); import("rg/ends.js").catch(() => {}); recover();      // the number to press, once there is one to see
  if (!to) await new Promise(r => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 100); });      // what is ready is seen first, then the page behind it is made
  if (to) await E.openTarget(to.key, to.idx); else { viewOf(); const c = activeCtx(); if (own.openTo === "read" && was !== "read" && c.startsWith("bani:")) await openBani(c.slice(5)); else await E.enterCtx(c); }
  bus.emit("booted"); RG.stood = Math.round(performance.now()); setTimeout(() => import("rg/log.js").catch(() => {}), 300); setTimeout(() => import("rg/goalsync.js").catch(() => {}), 200); setTimeout(() => fresh(true), 4000);      // the page came from the phone: is there a newer one?
  setTimeout(() => import("rg/words.js").catch(() => {}), 1500);      // Search's own thread
  initSync();
  if (/:copied$/.test(ls.raw("first") || "") && !ls.raw("told")) { ls.set("told", 1); showFloat("Your places and Paaths came across from the Gurbani Reader.", [], 5000); }
})().catch(e => { rlog("error", "boot.fail", String(e && e.stack || e)); if (RG.failed) RG.failed(); });
