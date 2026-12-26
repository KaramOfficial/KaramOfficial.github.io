/* Installing r2, and its own service worker (offline, reminders). */
import { bus } from "gr/util";
const alone = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
let done = alone();
addEventListener("gr:bip", () => bus.emit("install"));
addEventListener("appinstalled", () => { done = true; window.__bip = null; bus.emit("install"); });
export const installed = () => done || alone();
export function installKind() {
  if (installed()) return null;
  if (window.__bip) return "prompt";
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ? "ios" : null;
}
export async function promptInstall() {
  const e = window.__bip; if (!e) return "unavailable";
  window.__bip = null;
  try { await e.prompt(); const c = await e.userChoice; if (c && c.outcome === "accepted") done = true; bus.emit("install"); return c && c.outcome; } catch { return "unavailable"; }
}
export const worker = "serviceWorker" in navigator
  ? navigator.serviceWorker.register(R2.home + "sw.js", { scope: R2.home }).catch(() => null) : Promise.resolve(null);
