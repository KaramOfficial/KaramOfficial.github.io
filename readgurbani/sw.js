/* What the phone keeps, so that opening the app waits for nothing (SPEC 10).
   A version is one whole: the page, the build of the reader under it, and every file the two ask for, each file named by
   what is in it. It is written down in one stroke, once all of it is here; until then the version before it is what opens.
   So a file that is the same in the next version is not fetched again, and two versions never mix. No version here, or
   anything wrong: everything comes from the network, as it always did. This app keeps only names that begin with "rg-";
   the reader next door shares the address, and its own worker clears all of them when it changes: then this starts anew. */
const HOME = "/readgurbani/", READER = "/gurbani-reader/", APP = "rg-app", KEPT = "rg-kept", NOW = HOME + "@now";
const wait = ms => new Promise(r => setTimeout(r, ms)), any = { ignoreVary: true };
const why = (w, e) => Object.assign(new Error(w + ": " + (e && e.message || e)), { why: w });
const get = (u, cache) => Promise.race([fetch(u, { cache }), wait(20000).then(() => { throw new Error("too slow"); })]).then(r => { if (!r.ok) throw new Error(r.status + " " + u); return r; }).catch(e => { throw why("net", e); });
const now = () => caches.match(NOW, { cacheName: APP }).then(r => r && r.json()).catch(() => null);
async function isIt(u, r) {                                         // is this the file its name says?
  if (u.startsWith(HOME)) { const h = await crypto.subtle.digest("SHA-256", await r.arrayBuffer()); return [...new Uint8Array(h)].slice(0, 5).map(x => x.toString(16).padStart(2, "0")).join("") === new URL(u, location).searchParams.get("v"); }
  const t = new URL(u, location).searchParams.get("v"); return [...(await r.text()).matchAll(NEXT)].every(m => m[2] === t);
}
const NEXT = /["']\.\/([\w-]+\.js)\?v=([\w.-]+)["']/g;              // the reader's files name each other

/* ---------- the newest version, all of it ---------- */
let going = null, looked = 0;
const look = force => going || (!force && Date.now() - looked < 20000 ? now().then(n => n || newest()) : newest());
const newest = () => going = going || bring().then(n => { looked = Date.now(); return n; }).finally(() => { going = null; });
async function bring() {
  const [page, reader] = await Promise.all([get(HOME, "no-cache").then(r => r.text()), get(READER + "index.html", "no-cache").then(r => r.text())]), was = await now();
  const t = (/reader-build:([\w.-]+)/.exec(reader) || [])[1], v = (/readgurbani:([\w.-]+)/.exec(page) || [])[1], F = JSON.parse((/ F = (\{.*\});/.exec(page) || [])[1] || "null"); if (!t || !v || !F) throw why("net", "no list");
  if (was && was.page === page && was.t === t) return was;
  let c, have; try { c = await caches.open(APP); have = new Set((await c.keys()).map(r => { const u = new URL(r.url); return u.pathname + u.search; })); } catch (e) { throw why("room", e); }
  const files = [HOME + "css/app.css?v=" + F.css, ...Object.keys(F.js).map(n => `${HOME}js/${n}.js?v=${F.js[n]}`)], theirs = F.reader.map(n => `${READER}js/${n}.js?v=${t}`), all = new Set([...files, ...theirs]);
  const one = async u => {
    let r = have.has(u) ? await c.match(u, any) : null;
    if (!r) { r = await get(u, "default"); if (!await isIt(u, r.clone())) { r = await get(u, "reload"); if (!await isIt(u, r.clone())) throw why("net", "not yet the same everywhere: " + u); } try { await c.put(u, r.clone()); } catch (e) { throw why("room", e); } }
    if (!u.startsWith(READER)) return; const more = [];             // what these name in turn, but for those this app has its own of
    for (const m of (await r.text()).matchAll(NEXT)) { const x = READER + "js/" + m[1] + "?v=" + m[2]; if (!F.swap.includes(m[1].slice(0, -3)) && !all.has(x)) { all.add(x); more.push(x); } } await Promise.all(more.map(one));
  };
  await Promise.all([...all].map(one));
  const n = { v, t, page, files: [...all] }; try { await c.put(NOW, new Response(JSON.stringify(n))); } catch (e) { throw why("room", e); }
  const keep = new Set([...n.files, ...(was ? was.files : [])]); await Promise.all([...have].filter(u => u !== NOW && !keep.has(u)).map(u => c.delete(u))).catch(() => {});      // the page that is open may still ask for one of the last
  return n;
}

/* ---------- answering ---------- */
async function page(e) {
  const n = await now(); if (!n) return fetch(e.request, { cache: "no-cache" }).catch(() => fetch(e.request));
  return new Response(n.page.replace("<html ", `<html data-engine="${n.t}" `), { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
async function file(e, u) {
  const r = await caches.match(u, { cacheName: APP, ...any }).catch(() => null); if (r) return r;
  const x = await fetch(e.request); if (x.ok && await now() && u.startsWith(HOME) && !await isIt(u, x.clone())) return Response.error();      // gone from here and changed there: the start mends itself
  return x;
}
/* letters and texts: what is here at once, and looked at again behind it, for the next time */
async function kept(e, u, old) {
  const c = await caches.open(KEPT).catch(() => null), hit = c && await c.match(u, any).catch(() => null);
  const load = () => fetch(e.request).then(r => { if (!c || r.status !== 200) return r; const k = r.clone(); return c.put(u, k).then(() => trim(c)).then(() => r, () => r); });
  if (!hit) return load(); if (!(Date.now() - Date.parse(hit.headers.get("date")) < old)) e.waitUntil(wait(4000).then(load).catch(() => {})); return hit;
}
async function trim(c) { const k = (await c.keys()).filter(r => /\.json/.test(r.url)); if (k.length > 120) await Promise.all(k.slice(0, k.length - 100).map(r => c.delete(r))); }

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("message", e => { if (e.data && e.data.rgAsk) { e.waitUntil(ask(e.data.rgAsk)); return; } if (e.data && e.data.rgRoll) { e.waitUntil(rollNote(e.data.rgRoll)); return; } const p = e.ports[0], q = e.data && e.data.rg; if (!p || !q) return; e.waitUntil(look(q === "latest").then(n => p.postMessage({ ok: true, v: n.v, t: n.t }), x => p.postMessage({ ok: false, why: x.why || "room" }))); });
self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url), p = u.pathname; if (q.method !== "GET" || u.origin !== location.origin) return;
  if (q.mode === "navigate") { if (p === HOME || p === HOME + "index.html") { e.waitUntil(wait(9000).then(() => look()).catch(() => {})); e.respondWith(page(e)); } return; }
  if (q.cache === "no-store" || q.cache === "reload" || q.headers.has("range")) return;
  if (u.searchParams.has("v") && /^\/(readgurbani\/(js|css)|gurbani-reader\/js)\//.test(p)) e.respondWith(file(e, p + u.search));
  else if (/\.(woff2|ttf)$/.test(p)) e.respondWith(kept(e, p + u.search, 7 * 864e5));
  else if (/^\/gurbani-checker\/reader-v6fast\/(ang|bani)\/\w+\.json$/.test(p)) e.respondWith(kept(e, p + u.search, 6e5));
});

/* after a Sehaj Paath's Bhog, as he leaves the app: which hukam came after it? (SPEC 17.9). One, quiet, and it stays. What he presses is left for the app to read (js/hukams.js) */
const ASK = "rg-hukam", ask = a => self.registration.showNotification("Which hukam came after the Bhog?", { tag: ASK, body: a.name, silent: true, requireInteraction: true, icon: HOME + "icons/icon-192.png", data: { id: a.id }, actions: [{ action: "add", title: "Add it" }, { action: "none", title: "No hukam" }] });
const said = async (id, what) => (await caches.open(KEPT)).put(HOME + "@hukam", new Response(JSON.stringify({ id, do: what }))), here = () => self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(L => L.filter(c => new URL(c.url).pathname.startsWith(HOME)));
/* quiet lock-screen notification showing the current paurhi card and VLC progress bar while auto-scrolling with the screen locked (SPEC 3.13b) */
const ROLL = "rg-roll", rollNote = d => d === "off"
  ? self.registration.getNotifications({ tag: ROLL }).then(L => L.forEach(n => n.close()))
  : self.registration.showNotification(d.title, { tag: ROLL, body: d.body, silent: true, renotify: false, icon: HOME + "icons/icon-192.png", ...(d.image ? { image: d.image } : {}), actions: [{ action: "refresh", title: "Refresh" }, { action: "stop", title: "Stop scrolling" }] });
self.addEventListener("notificationclick", e => {
  const n = e.notification;
  if (n.tag === ROLL) {
    if (e.action === "refresh") { e.waitUntil(here().then(L => L.forEach(c => c.postMessage({ rgRollRefresh: 1 })))); return; }
    n.close(); e.waitUntil(here().then(L => e.action === "stop" ? L.forEach(c => c.postMessage({ rgRollStop: 1 })) : L[0] ? L[0].focus() : self.clients.openWindow(HOME))); return;
  }
  if (n.tag !== ASK) return; n.close(); const no = e.action === "none";
  e.waitUntil(said(n.data.id, no ? "none" : "add").then(here).then(L => { L.forEach(c => c.postMessage({ rgHukam: 1 })); return no ? null : L[0] ? L[0].focus() : self.clients.openWindow(HOME); }));
});
/* swiped away it is no answer: the app asks by its own card */
