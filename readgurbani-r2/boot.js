/* ReadGurbani r2: runs before anything else, in this order.
   1. Storage of its own. The Gurbani reader's engine names its storage
      "gurbani-reader"; r2 is on the same address, so every such name is
      turned into r2's own here, before the engine loads. r2 can read the
      reader's places (raw, below) and can never write them.
   2. First visit: copy the reader's places, marks and history into r2's own.
   3. The look (light, text size) before the first paint.
   4. The engine: the live reader's own modules at its current build, with
      r2's ui, sheets, nav and install in place of the reader's. */
(function () {
  var R2 = window.R2 = { build: "r2.1", home: new URL(".", document.currentScript.src).pathname, engine: "/gurbani-reader/" };
  var OLD = "gurbani-reader:", NEW = "readgurbani-r2:";
  var S = Storage.prototype, get = S.getItem, set = S.setItem, del = S.removeItem, key = S.key;
  function m(k) { k = String(k); return k.indexOf(OLD) === 0 ? NEW + k.slice(OLD.length) : k; }
  S.getItem = function (k) { return get.call(this, m(k)); };
  S.setItem = function (k, v) { return set.call(this, m(k), v); };
  S.removeItem = function (k) { return del.call(this, m(k)); };
  S.key = function (i) {
    var k = key.call(this, i); if (k == null) return k;
    return k.indexOf(NEW) === 0 ? OLD + k.slice(NEW.length) : k.indexOf(OLD) === 0 ? "(reader)" + k : k;
  };
  var open = IDBFactory.prototype.open, drop = IDBFactory.prototype.deleteDatabase;
  IDBFactory.prototype.open = function (n, v) { n = "readgurbani-r2/" + n; return v === undefined ? open.call(this, n) : open.call(this, n, v); };
  IDBFactory.prototype.deleteDatabase = function (n) { return drop.call(this, "readgurbani-r2/" + n); };

  /* the reader's own storage, to read only */
  R2.reader = function (k) { try { return JSON.parse(get.call(localStorage, OLD + k)); } catch (e) { return null; } };
  var raw = function (k) { try { return get.call(localStorage, OLD + k); } catch (e) { return null; } };
  var put = function (k, v) { try { if (v != null) set.call(localStorage, NEW + k, v); } catch (e) {} };
  /* the reader's durable place record (IndexedDB), newer than its mirror when the phone closed it */
  function readerPlace() {
    return new Promise(function (res) {
      if (!indexedDB.databases) return res(null);
      setTimeout(function () { res(null); }, 1200);
      indexedDB.databases().then(function (ds) {
        if (!ds.some(function (d) { return d.name === "gurbani-reader"; })) return res(null);
        var r = open.call(indexedDB, "gurbani-reader");
        r.onerror = r.onblocked = function () { res(null); };
        r.onsuccess = function () {
          try {
            var db = r.result, q = db.transaction("kv").objectStore("kv").get("place");
            q.onsuccess = function () { db.close(); res(q.result || null); };
            q.onerror = function () { db.close(); res(null); };
          } catch (e) { res(null); }
        };
      }, function () { res(null); });
    });
  }
  R2.hasReader = function () { return !!raw("contexts-v2"); };
  /* copy the reader's places, marks and history over r2's */
  R2.bring = function () {
    return readerPlace().then(function (p) {
      ["paaths-v1", "contexts-v2", "favs-v1"].forEach(function (k) { put(k, raw(k)); });
      if (p && p.rev > (parseInt(raw("rev"), 10) || 0)) {
        if (p.paaths) put("paaths-v1", JSON.stringify(p.paaths));
        if (p.ctx) put("contexts-v2", JSON.stringify(p.ctx));
        if (p.favs) put("favs-v1", JSON.stringify(p.favs));
      }
      var h = R2.reader("history-v1");
      if (h && Array.isArray(h.list)) {
        if (h.cur && h.cur.id && h.cur.act >= 60000 && !h.cur.exc) h.list = h.list.concat(h.cur);
        put("history-v1", JSON.stringify({ list: h.list, cur: null, del: h.del || {} }));
      }
    });
  };
  function first() {
    if (get.call(localStorage, NEW + "bring")) {           // asked for in Settings: done here, before the engine holds anything
      del.call(localStorage, NEW + "bring");
      return R2.bring().then(function () { put("rev", String(Date.now())); });
    }
    if (get.call(localStorage, NEW + "seeded")) return Promise.resolve();
    ["speed-v1", "autoscroll-v1", "advanced-v1", "vishraam-v1", "nightlift-v1", "review-sort", "meaning-ok-v1"].forEach(function (k) { put(k, raw(k)); });
    var hl = raw("hlmode-v1"); put("hlmode-v1", hl === "sentence" ? "sentence" : "word");
    put("gurfont-v1", "santlipi"); put("fontsize-v1", innerWidth >= 1024 ? "6" : "5");
    var was = R2.hasReader();
    return (was ? R2.bring() : Promise.resolve()).then(function () { put("seeded", "1"); R2.brought = was; });
  }

  /* the look, before the first paint */
  var root = document.documentElement;
  try {
    var L = get.call(localStorage, NEW + "r2-light") || "auto", nl = get.call(localStorage, NEW + "nightlift-v1");
    root.dataset.light = L; root.dataset.lift = nl === "1" || nl === "2" ? nl : "0";
    var F = [20, 22, 24, 26, 29, 32, 36, 40, 44, 48, 53, 58, 64, 70, 77], fs = parseInt(get.call(localStorage, NEW + "fontsize-v1"), 10);
    root.style.setProperty("--reader-fs", (F[fs] || 32) + "px");
    var gf = get.call(localStorage, NEW + "gurfont-v1") || "santlipi"; if (gf !== "noto") root.classList.add("gf-" + gf);
    if (get.call(localStorage, NEW + "vishraam-v1") === "0") root.classList.add("no-vis");
  } catch (e) {}
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); window.__bip = e; dispatchEvent(new Event("gr:bip")); });

  /* the engine */
  var ENGINE = "ascii audio camera config data download engine fmlog followcore followme history meaning meaningmodel search sources store stream sync texts util".split(" ");
  var OWN = "ui sheets nav install".split(" ");
  var MINE = "main dom reader edge home feed kept days finish granth share nudge".split(" ");
  function token() {
    var last = get.call(localStorage, NEW + "engine-ok");
    try { var f = sessionStorage.getItem("r2-engine"); if (f) { sessionStorage.removeItem("r2-engine"); return Promise.resolve(f); } } catch (e) {}
    var slow = new Promise(function (_, no) { setTimeout(function () { no(new Error("slow")); }, last ? 2500 : 15000); });
    return Promise.race([fetch(R2.engine + "js/config.js", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }), slow])
      .then(function (t) { return /BUILD\s*=\s*"([\w.-]+)"/.exec(t)[1]; })
      .catch(function (e) { if (last) return last; throw e; });
  }
  function start(tok) {
    R2.token = tok;
    var imports = {}, eng = function (n) { return R2.engine + "js/" + n + ".js?v=" + tok; }, mine = function (n) { return R2.home + "js/" + n + ".js?v=" + R2.build; };
    ENGINE.forEach(function (n) { imports["gr/" + n] = eng(n); });
    OWN.forEach(function (n) { imports["gr/" + n] = mine(n); imports[eng(n)] = mine(n); });
    MINE.forEach(function (n) { imports["r2/" + n] = mine(n); });
    var s = document.createElement("script"); s.type = "importmap"; s.textContent = JSON.stringify({ imports: imports }); document.head.appendChild(s);
    ENGINE.forEach(function (n) { if (!/download|meaning/.test(n)) { var l = document.createElement("link"); l.rel = "modulepreload"; l.href = eng(n); document.head.appendChild(l); } });
    return import(mine("main")).then(function () { put("engine-ok", tok); });
  }
  function fail(e) {
    console.error("[r2] start", e);
    var last = get.call(localStorage, NEW + "engine-ok");
    if (last && R2.token && last !== R2.token) { try { sessionStorage.setItem("r2-engine", last); location.reload(); return; } catch (x) {} }
    var b = document.getElementById("wait"); if (b) { b.className = "said"; b.innerHTML = "<p>ReadGurbani couldn't open. Check your connection and try again.</p><button class='btn'>Try again</button>"; b.querySelector("button").onclick = function () { location.reload(); }; }
  }
  R2.start = function () { return Promise.all([token(), first()]).then(function (a) { return start(a[0]); }).catch(fail); };
})();
