/* Installing: Chrome's own sheet where it offers one, words on an iPhone. */
import { bus } from "gr/util.js";
const standalone = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let installed = standalone();
addEventListener("rg:bip", () => bus.emit("install"));
addEventListener("appinstalled", () => { installed = true; window.__bip = null; bus.emit("install"); });
export function installKind() { return installed || standalone() ? null : window.__bip ? "prompt" : ios() ? "ios" : null; }
export async function promptInstall() {
  const e = window.__bip; if (!e) return "unavailable";
  window.__bip = null;
  try { await e.prompt(); const c = await e.userChoice; if (c && c.outcome === "accepted") installed = true; bus.emit("install"); return c ? c.outcome : "dismissed"; }
  catch { bus.emit("install"); return "unavailable"; }
}
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  const reg = () => navigator.serviceWorker.register("/readgurbani-preview-old/sw.js", { scope: "/readgurbani-preview-old/" }).catch(() => {});
  if (document.readyState === "complete") reg(); else addEventListener("load", reg);
}
