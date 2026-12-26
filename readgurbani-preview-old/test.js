/* test harness, in the preview folder only: ?t=nitnem reads Japji Sahib by hand into Jaap Sahib, fast */
(function () {
  var t = new URLSearchParams(location.search).get("t"); if (!t) return;
  var log = [], box = document.createElement("div"); box.id = "log"; box.setAttribute("role", "log"); box.style.cssText = "position:fixed;z-index:999;left:0;bottom:0;width:1px;height:1px;overflow:hidden";
  var out = function (k, v) { log.push(k + ": " + (typeof v === "string" ? v : JSON.stringify(v))); box.textContent = "LOG " + log.join(" | "); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  addEventListener("load", async function () {
    document.body.appendChild(box); out("start", t);
    while (document.body.dataset.screen === "boot") await wait(100);
    await wait(1500);
    try {
      var H = await import("gr/history.js"), S = await import("gr/store.js"), St = await import("gr/stream.js"), E = await import("gr/engine.js"), D = await import("gr/data.js");
      var scr = await import("rg/screens.js"), $ = function (i) { return document.getElementById(i); };
      H.HIST.PACE.hand = 0.02; H.HIST.PACE.audio = 0.01;
      var undo = [], places = new Set();
      var watch = setInterval(function () { var h = S.getHead(); if (!$("undoBtn").hidden && getComputedStyle($("way")).display !== "none") undo.push(S.activeCtx() + "/" + (h && h.idx)); }, 200);
      var by = function (y) { dispatchEvent(new WheelEvent("wheel", { deltaY: y, bubbles: true })); window.scrollBy(0, y); };
      var home = function () { return { slides: [...document.querySelectorAll(".slide")].map(function (s) { return s.innerText.replace(/\s+/g, " "); }), cta: (document.querySelector(".hero .cta") || {}).textContent, rows: [...document.querySelectorAll("#scrHome .row.bani,#scrHome .chip")].map(function (r) { return (r.getAttribute("aria-label") || r.innerText).replace(/\s+/g, " ") + (r.querySelector(".st") || r.classList.contains("done") ? " [" + (r.classList.contains("done") || r.classList.contains("is-done") ? "tick" : r.querySelector(".st").innerText) + "]" : ""); }) }; };
      if (t === "nitnem") {
        await scr.openBani("japji"); scr.show("read"); await wait(1200);
        var n = 0, jaap = 0, crossed = 0;
        while (n++ < 260 && jaap < 24) {
          by(innerHeight * 0.45); await wait(n % 5 === 0 ? 1000 : 200);
          var at = St.lineAtY(E.readingY()); if (at && at.key === "b:jaap") { jaap++; if (!crossed) { crossed = 1; out("crossed at step", n); } }
        }
        await wait(1500);
        var a = St.lineAtY(E.readingY()); out("eye", a.key + "/" + a.idx); out("ctx", S.activeCtx()); out("head", D.parseKey ? S.headKey(S.getHead()) + "/" + S.getHead().idx : ""); out("title", $("ttPlace").textContent + " " + $("ttName").textContent);
        out("undo shown", undo.length + " times " + [...new Set(undo)].slice(0, 6).join(",")); out("undo stack", (E.app.hist[S.activeCtx()] || { undo: [] }).undo.length);
        var top0 = window.scrollY; scr.show("home"); await wait(2500); out("home", home());
        document.querySelector(".hero .cta").click(); await wait(1500); out("continue lands", (function () { var b = St.lineAtY(E.readingY()); return b.key + "/" + b.idx + " moved " + Math.round(window.scrollY - top0); })());
        scr.show("home"); await wait(600);
        var R = Date, shift = 864e5; var F = function () { return arguments.length ? new (Function.prototype.bind.apply(R, [null].concat([].slice.call(arguments))))() : new R(R.now() + shift); }; F.prototype = R.prototype; F.now = function () { return R.now() + shift; }; F.parse = R.parse; F.UTC = R.UTC; window.Date = F;
        document.dispatchEvent(new Event("visibilitychange")); await wait(1500); out("NEXT DAY", home()); window.Date = R;
      }
      if (t === "fast") {
        await E.openTarget("a:802", 0); scr.show("read"); await wait(1500); undo.length = 0;
        for (var k = 0; k < 5; k++) { for (var q = 0; q < 8; q++) { by(innerHeight * 0.6); await wait(40); } await wait(1300); }
        out("fast scroll, undo shown", undo.length); undo.length = 0;
        await E.gotoItem("a:1000"); await wait(1500); out("jump to 1000, undo shown", undo.length); by(200); await wait(600); out("after a scroll, undo hidden", $("undoBtn").hidden);
      }
      clearInterval(watch); out("END", "ok");
    } catch (e) { out("ERR", String(e && e.stack || e)); }
  });
})();
