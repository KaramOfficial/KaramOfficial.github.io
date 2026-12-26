/* ReadGurbani r2's worker: opening with no connection, and reminders.
   It looks after r2's own caches only, all named readgurbani-r2-…, and never
   handles a page outside /readgurbani-r2/. (The Gurbani reader's worker
   clears every cache on this address when a new one of it starts; r2's then
   fills again by itself.) */
const V = "r2.1", HOME = new URL("./", self.location).pathname, P = "readgurbani-r2-", APP = P + "app-" + V, ENG = P + "engine", DATA = P + "data", SOUND = P + "sound", KEPT = P + "nitnem", STATE = P + "state";
const MINE = "main dom reader edge home feed kept days finish granth share nudge ui sheets nav install".split(" ").map(n => `js/${n}.js?v=${V}`);
const FILES = ["", "boot.js?v=" + V, "app.css?v=" + V, "feed.json?v=" + V, "manifest.webmanifest", "icon-192.png", "fonts/SantLipi-VF.woff2", "fonts/anek-gurmukhi-latin-wght-normal.woff2", "fonts/anek-gurmukhi-gurmukhi-wght-normal.woff2", ...MINE];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(APP).then(c => Promise.all(FILES.map(f => fetch(HOME + f, { cache: "no-cache" }).then(r => r.ok && c.put(HOME + f, r)).catch(() => {}))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(P + "app-") && k !== APP).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const put = (name, req, res) => { if (res && res.ok && res.status === 200) { const c = res.clone(); caches.open(name).then(x => x.put(req, c)).catch(() => {}); } return res; };
const late = ms => new Promise((_, no) => setTimeout(no, ms));
const cached = async (req, ...names) => { for (const n of names) { const r = await (await caches.open(n)).match(req); if (r) return r; } return null; };
async function network(e, name, ms) {
  const net = fetch(e.request.mode === "navigate" ? e.request : new Request(e.request, { cache: "no-cache" })).then(r => put(name, e.request.mode === "navigate" ? HOME : e.request, r));
  e.waitUntil(net.catch(() => {})); const key = e.request.mode === "navigate" ? HOME : e.request;
  try { return await Promise.race([net, late(ms)]); } catch { return (await cached(key, name)) || net; }
}
/* from the phone at once, refreshed behind it */
async function quick(e, name, ...also) {
  const got = await cached(e.request, ...also, name), net = fetch(e.request).then(r => put(name, e.request, r));
  if (got) { e.waitUntil(net.catch(() => {})); return got; } return net;
}
/* an engine file is kept under its build, and only if what it imports is of the same build
   (while a new build is being published the two can differ for a minute) */
async function engine(e, tok) {
  const got = await cached(e.request, ENG); if (got) return got;
  const r = await fetch(e.request); if (!r.ok) return r;
  const t = await r.clone().text(); if ([...t.matchAll(/\.js\?v=([\w.-]+)["']/g)].every(m => m[1] === tok)) put(ENG, e.request, r); return r;
}
async function sound(e) {
  const got = await cached(e.request, KEPT, SOUND); if (got) return got;
  const r = await fetch(e.request); if (r.ok && r.status === 200) { const c = await caches.open(SOUND), copy = r.clone(); e.waitUntil(c.put(e.request, copy).then(async () => { const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - 40))) await c.delete(x); }).catch(() => {})); } return r;
}
self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url); if (q.method !== "GET" || q.headers.has("range")) return;
  if (q.mode === "navigate") { if (u.pathname === HOME || u.pathname === HOME + "index.html") e.respondWith(network(e, APP, 3500)); return; }
  if (u.host !== self.location.host && u.host !== "karamofficial.github.io") return;
  const v = u.searchParams.get("v"), p = u.pathname;
  if (p.startsWith(HOME)) { if (v === V || /\.woff2$/.test(p)) e.respondWith(cached(q, APP).then(r => r || fetch(q).then(x => put(APP, q, x)))); else if (!v) e.respondWith(network(e, APP, 3500)); return; }
  if (p.startsWith("/gurbani-reader/js/")) { if (p.endsWith("config.js") && !v) e.respondWith(network(e, ENG, 2500)); else if (v) e.respondWith(engine(e, v)); return; }
  if (p.startsWith("/gurbani-reader/meaning/") && !/\/docs\//.test(p)) return;                     // the 45 MB search model keeps itself
  if (/\.mp3$/.test(p)) return e.respondWith(sound(e));
  if (/^\/(gurbani-reader|gurbani-checker|gurbani-voice-search|_gc)\//.test(p) && /\.(json|js|mjs|wasm|woff2|gz|bin)$/.test(p)) e.respondWith(quick(e, DATA, KEPT));
});

/* ---------- reminders ---------- */
const id = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
async function nudge(test) {
  const c = await caches.open(STATE), r = await c.match(HOME + "_nudge"); if (!r) return; const s = await r.json(); if (!s.on && !test) return;
  const t = new Date(), day = id(t); let slot = "now";
  if (!test) {
    if (s.day === day) return;                                                                      // already read today
    const at = s.times.filter(x => x[2]).map(x => { const [a, b] = x[1].split(":").map(Number), d = new Date(t); d.setHours(a, b, 0, 0); return [t - d, x[1]]; }).filter(x => x[0] >= -6e4 && x[0] < 4 * 36e5).sort((a, b) => a[0] - b[0])[0];
    if (!at) return; slot = day + " " + at[1]; if (s.shown[slot]) return;
  }
  const say = s.say && s.say.length ? s.say[s.n % s.say.length] : { title: "ਗੁਰਬਾਣੀ", body: "Your page is open where you left it" };
  if (!test) { s.shown = { [slot]: 1 }; } s.n = (s.n || 0) + 1;
  await c.put(HOME + "_nudge", new Response(JSON.stringify(s)));
  await self.registration.showNotification(say.title, { body: say.body, icon: HOME + "icon-192.png", badge: HOME + "badge.png", tag: "r2-nudge", lang: "pa", data: HOME + (say.url || "") });
}
self.addEventListener("message", e => {
  const m = e.data || {};
  if (m.r2 === "nudge") e.waitUntil(nudge(m.test));
  if (m.r2 === "engine" && m.token) e.waitUntil(caches.open(ENG).then(async c => { for (const k of await c.keys()) { const v = new URL(k.url).searchParams.get("v"); if (v && v !== m.token) await c.delete(k); } }));
});
self.addEventListener("periodicsync", e => { if (e.tag === "r2-nudge") e.waitUntil(nudge()); });
self.addEventListener("notificationclick", e => {
  e.notification.close(); const to = e.notification.data || HOME;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { const c = cs.find(x => new URL(x.url).pathname.startsWith(HOME)); if (c && to === HOME) return c.focus(); return c ? c.navigate(to).then(x => x && x.focus()) : self.clients.openWindow(to); }));
});
