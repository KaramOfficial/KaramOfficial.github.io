/* Network only: it caches nothing and clears nothing (the reader next door
   shares this address). It is here so every browser offers to install. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => { if (e.request.mode === "navigate") e.respondWith(fetch(e.request, { cache: "no-cache" }).catch(() => fetch(e.request))); });
