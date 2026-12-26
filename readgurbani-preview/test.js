/* test harness, in the preview folder only: ?t=nitnem reads Japji Sahib by hand into Jaap Sahib, fast */
(function () {
  var Q = new URLSearchParams(location.search), t = Q.get("t"), acts = Q.get("s"); if (!t && !acts) return; t = t || "show";
  var log = [], box = document.createElement("div"); box.id = "log"; box.setAttribute("role", "log"); box.style.cssText = "position:fixed;z-index:999;left:0;bottom:0;width:1px;height:1px;overflow:hidden";
  var out = function (k, v) { v = typeof v === "string" ? v : JSON.stringify(v); for (var c = 0; c < v.length || !c; c += 380) { var p = document.createElement("p"); p.textContent = "LOG " + k + ": " + v.slice(c, c + 380); box.appendChild(p); } };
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
      var home = function () { return { slides: [...document.querySelectorAll(".slide")].map(function (s) { return s.innerText.replace(/\s+/g, " "); }), cta: (document.querySelector(".hero .cta") || {}).textContent, nit: ((document.querySelector(".nitnem") || {}).innerText || "").replace(/\s+/g, " "), rows: [...document.querySelectorAll("#scrHome .row.bani,#scrHome .chip")].map(function (r) { return (r.getAttribute("aria-label") || r.innerText).replace(/\s+/g, " ") + (r.querySelector(".st") || r.classList.contains("done") ? " [" + (r.classList.contains("done") || r.classList.contains("is-done") ? "tick" : r.querySelector(".st").innerText) + "]" : ""); }) }; };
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
      if (acts) {
        var U = await import("rg/ui.js"), fav = await import("gr/engine.js");
        for (var a_ of acts.split(";")) {
          var c = a_.indexOf(":"), k_ = c < 0 ? a_ : a_.slice(0, c), v_ = c < 0 ? "" : a_.slice(c + 1);
          if (k_ === "theme") U.setTheme(v_); else if (k_ === "lift") S.setSetting("nightLift", +v_); else if (k_ === "screen") scr.show(v_); else if (k_ === "scroll") (document.querySelector(".screen.on") || window).scrollTo(0, +v_);
          else if (k_ === "by") by(+v_); else if (k_ === "click") document.querySelector(v_).click(); else if (k_ === "wait") await wait(+v_); else if (k_ === "open") { await E.openTarget(v_.split("/")[0], +(v_.split("/")[1] || 0)); scr.show("read"); }
          else if (k_ === "lay") { U.setLayoutChoice(v_); } else if (k_ === "align") U.setOwn("align", v_); else if (k_ === "font") S.setSetting("fontIdx", +v_), U.applyFont(); else if (k_ === "review") { await E.addReview("a:802", 3, 1); await E.addReview("a:26", 5, 2); }
          else if (k_ === "play") { E.playFrom(v_.split("/")[0], +v_.split("/")[1], 0); } else if (k_ === "clear") { Object.keys(localStorage).forEach(function (x) { localStorage.removeItem(x); }); location.reload(); return; }
          else if (k_ === "tap") { var xy = v_.split(","), e_ = document.elementFromPoint(+xy[0], +xy[1]); e_.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: +xy[0], clientY: +xy[1] })); }
          else if (k_ === "css") { var st = document.createElement("style"); st.textContent = v_.replace(/~/g, ";"); document.head.appendChild(st); }
          await wait(250);
        }
        out("bars", document.body.className + " full:" + !!document.fullscreenElement);
      }
      if (t === "plan") {
        var T = await import("rg/today.js"), done = function (l, half) { var o = {}; l.forEach(function (x) { o[x] = { done: true, pct: 100, at: 1 }; }); if (half) o[half] = { done: false, pct: 40, at: 9 }; return o; };
        var am = ["japji", "jaap", "tav", "chaupai", "anand"], say = function (n, t_, p) { var P = T.plan(t_, p); out(n, P.groups.map(function (g) { return g.part + (g.past ? "(earlier)" : "") + ":" + (g.open.length ? g.open.join(",") : "all read"); }).join(" > ") + " | first=" + P.first + " | ask=" + (T.askMorning(t_, p) ? "yes" : "no")); };
        say("7 AM nothing", {}, "morning"); say("2 PM nothing", {}, "afternoon"); say("2 PM morning done", done(am), "afternoon"); say("4 PM two done", done(["japji", "jaap"]), "afternoon"); say("7 PM nothing", {}, "evening"); say("7 PM anand half", done(am.slice(0, 4), "anand"), "evening"); say("11 PM all but sohila", done(am.concat("rehraas")), "night"); say("11 PM all", done(am.concat("rehraas", "sohila")), "night");
        var at = function (h, m) { var d = new Date(2026, 11, 27, h, m); return T.dayId(d.getTime()); }; out("day at 1:30 AM / 2:10 AM", at(1, 30) + " / " + at(2, 10));
        var base = new Date(2026, 11, 27, 5, 0).getTime(), ses = function (a, b, r, n) { return { start: base + a * 6e4, end: base + b * 6e4, items: { "b:japji": { n: n || 100, r: r } } }; };
        out("two sittings", T.today([ses(0, 10, [[0, 50]]), ses(60, 70, [[45, 99]])], base + 72e5)); out("yesterday only", T.today([ses(-600, -590, [[0, 99]])], base)); out("80% to the end", T.today([ses(0, 5, [[0, 40], [58, 99]])], base + 36e5)); out("half", T.today([ses(0, 5, [[0, 49]])], base + 36e5));
      }
      clearInterval(watch); out("END", "ok");
    } catch (e) { out("ERR", String(e && e.stack || e)); }
  });
})();
