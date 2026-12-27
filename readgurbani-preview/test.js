/* test harness, in the preview folder only: ?t=nitnem reads Japji Sahib by hand into Jaap Sahib, fast */
(function () {
  var Q = new URLSearchParams(location.search), t = Q.get("t"), acts = Q.get("s"); if (!t && !acts) return; t = t || "show";
  if (Q.get("h")) { var hh = +Q.get("h"); Date.prototype.getHours = function () { return hh; }; }
  /* every opening of the page: did it move, with what, how soon and how long */
  var VT = []; if (document.startViewTransition) { var o_ = document.startViewTransition.bind(document); document.startViewTransition = function (f) { var e = { at: performance.now() }; VT.push(e); var v = o_(f); v.ready.then(function () { e.ready = performance.now(); e.groups = [...new Set(document.getAnimations().map(function (a) { return a.effect && a.effect.pseudoElement; }).filter(Boolean).map(function (p) { return (/\((.*)\)/.exec(p) || [])[1]; }))].join("+"); }, function (x) { e.skip = String(x && x.name || x); }); v.finished.then(function () { e.end = performance.now(); }, function () {}); return v; }; }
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
          else if (k_ === "seed") { var now_s = Date.now() - 36e5, S_ = {}; v_.split(",").forEach(function (p) { var q = p.split("="), n_ = 100; S_["b:" + q[0]] = { n: n_, r: [[0, Math.max(0, Math.round(n_ * q[1] / 100) - 1)]] }; }); var id_ = "seed" + Math.random().toString(36).slice(2, 6), rm = {}; rm[id_] = { id: id_, start: now_s, end: now_s + 18e5, act: 18e5, w: now_s + 18e5, ctx: "bani:japji", g: "bani:japji", name: "", how: { hand: 18e5 }, jumps: [], j: [], order: Object.keys(S_), items: S_ }; var fn = Object.keys(H).filter(function (x) { return /merge|remote|apply/i.test(x); }); out("hist fns", fn); try { (H.applyRemoteHistory || H.mergeRemote || H[fn.filter(function (x) { return x !== "mergeHist"; })[0]])(rm); } catch (e) { out("seed", String(e)); } }
          else if (k_ === "paath") { var P_ = S.getPaaths().list, q_ = v_.split(","); for (var z_ = 0; z_ < q_.length; z_++) { if (!P_[z_]) { S.addPaath(); P_ = S.getPaaths().list; } var y_ = q_[z_].split("/"); await E.enterCtx("paath:" + P_[z_].id, { target: { key: "a:" + y_[0], idx: +y_[1] } }); } }
          else if (k_ === "goal") { var gq = v_.split(","), GO = await import("rg/goal.js"), dd_ = {}; if (gq[2]) { for (var e_ = 0; e_ < 7; e_++) { var t_ = new Date((await import("rg/today.js")).dayStart() - (6 - e_) * 864e5 + 216e5); dd_[t_.getFullYear() + "-" + String(t_.getMonth() + 1).padStart(2, "0") + "-" + String(t_.getDate()).padStart(2, "0")] = {}; dd_[Object.keys(dd_).pop()][gq[0]] = +gq[2 + e_] || 0; } (await import("gr/util.js")).ls.set("rg-goal-days", dd_); (await import("gr/util.js")).ls.set("rg-goal", { bani: gq[0], n: +gq[1], auto: true }); if (!Q.get("again")) { Q.set("again", "1"); location.href = location.pathname + "?" + Q.toString(); await wait(9000); } } else GO.setGoal(gq[0] ? { bani: gq[0], n: +gq[1] } : null); }
          else if (k_ === "dump") { await wait(2500); var pre = location.pathname.split("/")[1] + ":", now_ = {}; Object.keys(localStorage).forEach(function (x) { if (x.indexOf(pre) === 0) now_[x.slice(pre.length)] = localStorage.getItem(x); }); now_["= today"] = JSON.stringify((await import("rg/today.js")).today());
            if (v_ === "A") { sessionStorage.setItem("dumpA", JSON.stringify(now_)); out("saved " + window.RG.version, Object.keys(now_).length + " things"); }
            else { var old_ = JSON.parse(sessionStorage.getItem("dumpA")), same_ = []; Object.keys(Object.assign({}, old_, now_)).sort().forEach(function (x) { if (old_[x] === now_[x]) same_.push(x); else { var dd = []; (function df(a, b, p) { if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === "object" && typeof b === "object") Object.keys(Object.assign({}, a, b)).forEach(function (k) { df(a[k], b[k], p + "." + k); }); else dd.push(p + ": " + JSON.stringify(a) + " > " + JSON.stringify(b)); })(JSON.parse(old_[x] || "null"), JSON.parse(now_[x] || "null"), ""); out("CHANGED " + x, dd.length + " " + dd.slice(0, 14).join(" | ").slice(0, 1500)); } }); out("same", same_.join(", ")); out("version", window.RG.version + " goal module " + !!document.querySelector('script[type=importmap]').textContent.match(/goal/)); } }
          else if (k_ === "tick") { var TT = await import("rg/today.js"); TT.tick(v_.split(",")); } else if (k_ === "tap") { var xy = v_.split(","), e_ = document.elementFromPoint(+xy[0], +xy[1]); e_.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: +xy[0], clientY: +xy[1] })); }
          else if (k_ === "css") { var st = document.createElement("style"); st.textContent = v_.replace(/~/g, ";"); document.head.appendChild(st); }
          await wait(250);
        }
        out("bars", document.body.className + " full:" + !!document.fullscreenElement);
      }
      if (t === "open") {
        var hs = function () { return document.querySelector("#scrHome"); }, dots = function () { return [...hs().querySelectorAll(".dots button")]; };
        for (var pass = 0; pass < 2; pass++) for (var k2 = 0; k2 < dots().length; k2++) {
          var dd = dots()[k2]; if (!dd.classList.contains("on")) { dd.click(); await wait(700); }
          var line_ = [...hs().querySelectorAll(".hero-line")][k2], txt = line_.textContent.slice(0, 26), cta_ = hs().querySelector(".cta"), lab = cta_.textContent; VT.length = 0; var t0 = performance.now(); cta_.click();
          for (var z = 0; z < 60 && document.body.dataset.screen !== "read"; z++) await wait(20); var shown = performance.now() - t0; await wait(1100);
          var v_ = VT[VT.length - 1], at_ = St.lineAtY(E.readingY());
          out("open " + (pass + 1) + "." + k2, lab + " | " + txt + " | page after " + Math.round(shown) + " ms | " + (v_ ? (v_.skip ? "SKIPPED " + v_.skip : "moves " + v_.groups + ", starts " + Math.round((v_.ready || 0) - t0) + ", ends " + Math.round((v_.end || 0) - t0)) : "NO MOTION") + " | at " + (at_ && at_.key + "/" + at_.idx));
          document.getElementById("topBack").click(); await wait(500);
        }
        var rows_ = [...hs().querySelectorAll(".nitnem .row,.nitnem .chip,.nitnem .nb-go,.blk .row.bani")].slice(0, 2); for (var r_ of rows_) { VT.length = 0; t0 = performance.now(); r_.click(); await wait(1600); v_ = VT[VT.length - 1]; out("row", r_.textContent.slice(0, 24) + " | " + (v_ ? (v_.skip ? "SKIPPED " + v_.skip : "moves " + v_.groups + ", starts " + Math.round(v_.ready - t0) + ", ends " + Math.round((v_.end || 0) - t0)) : "NO MOTION")); document.getElementById("topBack").click(); await wait(600); break; }
      }
      if (t === "over") {
        var P = (await import("gr/audio.js")).player, bus_ = (await import("gr/util.js")).bus, st_ = function () { return S.activeCtx() + " " + (S.getHead() ? S.headKey(S.getHead()) + "/" + S.getHead().idx : "-") + " plays " + P.key + " " + Math.round(P.currentTime) + (P.paused ? " paused" : ""); };
        ["landed", "ctx", "audio:ended", "audio:pause", "audio:play", "ctx:entered"].forEach(function (e) { bus_.on(e, function (a, b) { out("  " + e, a + " " + b + " -> " + st_()); }); });
        await E.openTarget("b:japji", 380); scr.show("read"); await wait(1200); out("click now", ""); await new Promise(function (r) { addEventListener("click", r, { once: true, capture: true }); }); E.playFrom("b:japji", 382, 0); await wait(2500); E.seekTo(P.duration - 4); for (var o_1 = 0; o_1 < 14; o_1++) { await wait(1000); out("t" + o_1, st_()); } P.pause(); await wait(500); out("paused", st_()); scr.show("home"); await wait(600); out("home", st_()); document.querySelector("#scrHome .cta").click(); await wait(2500); out("continue", st_()); location.hash = ""; await E.enterCtx("free"); await wait(800); await E.enterCtx("bani:jaap"); await wait(1500); out("left and back", st_());
      }
      if (t === "rounds" || t === "ears") {
        var GO_ = await import("rg/goal.js"), P_ = (await import("gr/audio.js")).player, bs_ = (await import("gr/util.js")).bus, off_ = 0, fast_ = 1, r0 = Date.now(), v0 = r0, real_ = Date.now.bind(Date);
        Date.now = function () { return Math.round(v0 + (real_() - r0) * fast_ + off_); }; var speed_ = function (x) { v0 = Date.now() - off_; r0 = real_(); fast_ = x; };
        var g_ = function () { var g = GO_.goal(), a = St.lineAtY(E.readingY()), notes = [...document.querySelectorAll(".note.on,.toast.on,.note,.toast")].filter(function (x) { return x.offsetParent && x.textContent.trim(); }).map(function (x) { return x.textContent.trim().slice(0, 70); }); return (g ? g.done + " of " + g.n : "no goal") + " | at " + (a ? a.key + "/" + a.idx : "-") + (P_.key ? " | plays " + P_.key + " " + Math.round(P_.currentTime) + "/" + Math.round(P_.duration) + (P_.paused ? " paused" : "") : "") + " | notes " + JSON.stringify([...new Set(notes)]) + " | round " + (localStorage.getItem("rg-goal-round") || "-").slice(0, 90); };
        var bani_ = Q.get("b") || "japji"; GO_.setGoal(null); var Lz = (await import("gr/util.js")).ls; GO_.setGoal({ bani: bani_, n: +(Q.get("n") || 2), auto: true }); while (GO_.goal().done > 0) GO_.addRound(-1);
        bs_.on("goal", function (x) { if (x) out("  counted", g_()); });
        var walk = async function (to) { speed_(40); var key = "b:" + bani_, last_ = -1, still = 0; for (var i = 0; i < 6000; i++) { var a = St.lineAtY(E.readingY()); if (a && a.key !== key || a && to != null && a.idx >= to) break; var y = scrollY; window.scrollBy(0, 34); await wait(24); if (scrollY === y) { if (++still > 40) break; } else still = 0; } speed_(1); await wait(900); };
        await E.openTarget("b:" + bani_, 0); scr.show("read"); await wait(1500); out("begin", g_());
        if (t === "rounds") {
          await walk(); out("read to the end", g_());
          var nx = [...document.querySelectorAll("button")].find(function (b) { return b.offsetParent && /^Next /.test(b.textContent); }); if (nx) { nx.click(); await wait(1800); out("pressed Next", g_()); } else { out("NO NEXT BUTTON", ""); await E.openTarget("b:" + bani_, 0); await wait(1200); }
          await walk(); out("read again", g_()); [...document.querySelectorAll("button")].filter(function (b) { return b.offsetParent && /^Next /.test(b.textContent); }).forEach(function (b) { out("button", b.textContent); });
          await E.openTarget("b:" + bani_, 0); await wait(900); var it9 = await D.getItem("b:" + bani_); await E.openTarget("b:" + bani_, it9.lines.length - 6); await wait(900); await walk(); out("jump to the end", g_());
          scr.show("home"); await wait(900); out("home", document.querySelector("#scrHome .hero").textContent.slice(0, 200)); scr.show("yours"); await wait(500); out("yours", [...document.querySelectorAll("#scrYours .fold")].map(function (x) { return x.textContent.slice(0, 60); }).join(" | "));
        } else {
          out("click now", ""); await new Promise(function (r) { addEventListener("click", r, { once: true, capture: true }); }); E.playFrom("b:" + bani_, 0, 0); await wait(2500); out("playing", g_());
          for (var rd = 0; rd < +(Q.get("n") || 2) + 1; rd++) {
            var k9 = P_.key; if (k9 !== "b:" + bani_) break;
            while (P_.key === k9 && P_.duration - P_.currentTime > 40) { off_ += 30000; E.seekTo(P_.currentTime + 30); await wait(420); document.dispatchEvent(new Event("visibilitychange")); }
            var leftS = P_.duration - P_.currentTime - 6; off_ += leftS * 1000; E.seekTo(P_.duration - 6); await wait(500); document.dispatchEvent(new Event("visibilitychange")); out("near the end", g_()); for (var o9 = 0; o9 < 14; o9++) { await wait(1000); if (o9 % 3 === 2) out("t" + o9, g_()); }
          }
          P_.pause(); await wait(500); out("paused", g_());
        }
      }
      if (t === "theme") {
        var look = function () { var c = document.documentElement.classList, b = $("themeBtn"); return (c.contains("night") ? "night" + (c.contains("night-3") ? " bright" : c.contains("night-2") ? " medium" : " dim") : c.contains("dark") ? "dark" : "light") + " | " + b.getAttribute("aria-label") + " | " + b.querySelector("use").getAttribute("href") + " dots " + b.querySelectorAll(".lv-dots i").length + " lit " + [...b.querySelectorAll(".lv-dots i")].findIndex(function (x) { return x.className === "on"; }) + " | bg " + getComputedStyle(document.body).backgroundColor + " | notes " + document.querySelectorAll(".note,#themeBar,.toast.on").length; };
        await E.openTarget("a:26", 8); scr.show("read"); await wait(900); (await import("rg/ui.js")).setTheme("light"); out("start", look()); for (var th = 1; th < 8; th++) { $("themeBtn").click(); await wait(150); out("tap " + th, look()); }
        (await import("rg/ui.js")).setTheme("auto"); await wait(100); out("auto", look()); $("themeBtn").click(); await wait(100); out("tap from auto", look()); scr.show("home"); await wait(500); document.querySelector("#scrHome .theme-btn").click(); await wait(200); out("on Home", look() + " home icon " + document.querySelector("#scrHome .theme-btn use").getAttribute("href")); (await import("rg/ui.js")).setTheme("light");
      }
      if (t === "audit") {
        const VERSE_END = /॥\s*[੦-੯]+\s*॥\s*$/, RAHAO_END = /ਰਹਾਉ[^॥]*॥[\s੦-੯॥]*$/;
        function paraBreaks(lines) {
          const brk = {};
          lines.forEach((l, i) => {
            const next = lines[i + 1]; if (!next) return;
            if (l.hdr) { if (next.groupStart && !next.hdr) brk[i] = true; return; }
            if (next.hdr || next.groupStart || VERSE_END.test(l.text) || RAHAO_END.test(l.text)) brk[i] = true;
          });
          return brk;
        }
        
        
        var D3 = await import("gr/data.js"), C3 = await import("gr/config.js"), ks = [], T3 = {}, ad = function (k, x) { T3[k] = (T3[k] || 0) + 1; (Sm[k] = Sm[k] || []).length < 7 && Sm[k].push(x); }, Sm = {};
        for (var a3 = 1; a3 <= 1430; a3++) ks.push("a:" + a3); C3.BANIS.forEach(function (b) { ks.push("b:" + b.id); });
        for (var o3 = 0; o3 < ks.length; o3 += 24) await Promise.all(ks.slice(o3, o3 + 24).map(async function (k) { try { var it = await D3.getItem(k), L = it.lines, B = paraBreaks(L), run = 0, st = 0; T3.lines = (T3.lines || 0) + L.length; L.forEach(function (l, i) { run++; var at = k + "/" + i + " " + l.text.slice(-46) + (L[i + 1] ? " >> " + L[i + 1].text.slice(0, 22) : ""), h = l.hdr, n = L[i + 1];
          if (B[i]) T3.breaks = (T3.breaks || 0) + 1;
          if (!h && n && !B[i] && /[੦-੯]\s*॥?\s*$/.test(l.text)) ad("number at the end, no break", at);
          if (n && !B[i] && /ਰਹਾਉ/.test(l.text)) ad("rahao word, no break", at);
          if (h && n && n.hdr && n.groupStart) ad("title run over a new section", at);
          if (h && n && n.hdr && B[i]) ad("TITLES SPLIT", at);
          if (h && /॥\s*[੦-੯]+\s*॥\s*$/.test(l.text) && l.text.length > 30) ad("title that ends like a verse", at);
          if (h && !n) ad("title is the page's last line", at);
          if (!h && n && !B[i] && /॥\s*[੦-੯]+\s*॥/.test(l.text)) ad("verse number inside, no break", at);
          if (B[i] || !n) { if (run > 14) ad("paragraph over 14 lines", at + " (" + run + ")"); if (run === 1 && !h && n) ad("one line paragraphs", at); run = 0; } }); } catch (e) { ad("ERR", k + " " + e); } }));
        out("audit", T3); Object.keys(Sm).forEach(function (k) { out("* " + k, Sm[k].join("  ##  ")); });
      }
      if (t === "paras") {   /* every Ang asked for: how its paragraphs come out, against its verses */
        var D2 = await import("gr/data.js"), keys = Q.get("k").split(","), tot = {}, add = function (k, v) { tot[k] = (tot[k] || 0) + v; };
        var brks = function (L) { var brk = {}, count = 0; L.forEach(function (l, i) { if (l.hdr || l.groupStart) { if (count > 0 && i > 0) brk[i - 1] = true; count = 0; } count++; if (l.text.includes("ਰਹਾਉ")) { brk[i] = true; count = 0; } else if (count >= 5 && /[੦-੯]\s*॥\s*$/.test(l.text)) { brk[i] = true; count = 0; } }); return brk; };
        for (var k_1 of keys) { var r_ = k_1.split("-"), a0 = +r_[0].replace(/\D/g, ""), a1 = +(r_[1] || a0); for (var a_ = a0; a_ <= a1; a_++) { var it_ = await D2.getItem(/^[a-z]/.test(k_1) ? "b:" + k_1 : "a:" + a_), L_ = it_.lines, B_ = brks(L_);
          if (keys.length < 4 && a0 === a1) L_.forEach(function (l, i) { out(it_.key + "/" + i, (l.hdr ? "[H] " : "") + l.text + (B_[i] ? "   ⏎" : "")); });
          L_.forEach(function (l, i) { var ends = /[੦-੯]\s*॥\s*$/.test(l.text); add("lines", 1); if (ends) add("verses", 1); if (ends && !B_[i] && L_[i + 1] && !L_[i + 1].hdr) add("verse ends with no space after", 1); if (B_[i] && !ends && !/ਰਹਾਉ/.test(l.text) && L_[i + 1] && !(l.hdr)) add("break inside a verse", 1); if (B_[i] && l.hdr && L_[i + 1] && L_[i + 1].hdr) add("title split from title", 1); if (/ਰਹਾਉ/.test(l.text) && !/ਰਹਾਉ( ਦੂਜਾ| ॥|॥|[੦-੯ ॥])*$/.test(l.text)) { add("rahao word inside", 1); if (keys.length > 3 || a1 > a0) out("rahao?", it_.key + "/" + i + " " + l.text.slice(0, 90)); } if (/ਰਹਾਉ/.test(l.text) && i && !B_[i - 1] && !L_[i - 1].hdr) add("rahao with no space before", 1); if (/[੦-੯]\s*॥\s*\S/.test(l.text.replace(/[੦-੯\s॥]+$/, ""))) { add("verse end in mid line", 1); if (tot["verse end in mid line"] < 12) out("mid", it_.key + "/" + i + " " + l.text.slice(0, 100)); } });
        } } out("totals", tot);
      }
      if (t === "cold") {   /* the very first press, as soon as the button is there */
        VT.length = 0; for (var c_ = 0; c_ < 400 && !(document.querySelector("#scrHome .cta") && document.querySelector("#scrHome .hero-line span")); c_++) await wait(5);
        var cl = document.querySelector("#scrHome .hero-line").textContent.slice(0, 26), c0 = performance.now(); document.querySelector("#scrHome .cta").click(); document.querySelector("#scrHome .cta").click(); await wait(2600); var cv = VT[VT.length - 1], ca = St.lineAtY(E.readingY());
        out("cold", cl + " | pressed " + Math.round(c0) + " ms after loading | " + (cv ? (cv.skip ? "SKIPPED " + cv.skip : "moves " + cv.groups + ", starts " + Math.round(cv.ready - c0) + ", ends " + Math.round(cv.end - c0)) : "NO MOTION") + " | moves in all " + VT.length + " | at " + (ca && ca.key + "/" + ca.idx) + " " + document.body.dataset.screen);
      }
      if (t === "sheets") {
        var sh = document.getElementById("sheet"), sc = document.getElementById("scrim"), snap = async function (name, act, ms) { var F = [], t1 = performance.now(), go_ = true; act(); (function f() { var r = sh.getBoundingClientRect(), c = getComputedStyle(sc); F.push(Math.round(performance.now() - t1) + ":" + Math.round(r.top) + "/" + Math.round(r.height) + "/" + (c.backgroundColor === "rgba(0, 0, 0, 0)" ? "0" : (+c.opacity).toFixed(2))); if (go_) requestAnimationFrame(f); })(); await wait(ms); go_ = false; out(name, F.filter(function (x, i) { return i % 2 === 0; }).join(" ")); };
        await E.openTarget("a:26", 8); scr.show("read"); await wait(1200); var M = await import("rg/sheets.js"), names_ = Q.get("sheets").split(",");
        for (var nm of names_) { await snap("open " + nm, function () { M[nm](); }, 600); await snap("close " + nm, function () { document.getElementById("shClose").click(); }, 600); await wait(300); }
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
