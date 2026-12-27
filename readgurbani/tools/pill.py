"""The pill and the full bar reckoned at every width (DESIGN 5b), and drawn. No browser: the row's sums as CSS makes them.
   python3 tools/pill.py          the sums, ALL OK or what is wrong
   python3 tools/pill.py x.png    and a picture"""
import re, sys, itertools
from PIL import ImageFont
import os
R = os.path.dirname(os.path.abspath(__file__)) + "/../"; css = open(R + "css/app.css").read(); html = open(R + "index.html").read()
FONT = os.environ.get("PILL_FONT", "/home/claude/work/fonts/ttf/NS.ttf")
def tw(t, px, w):
    f = ImageFont.truetype(FONT, 200); f.set_variation_by_axes([w] if len(f.get_variation_axes()) == 1 else [w, 100]); return f.getlength(t) / 200 * px
need = ["max-width:calc(100% - 20px)", "flex:0 1 auto;min-width:44px", "max-width:calc(100% - 184px)", "padding:0 15px 0 10px;margin:0 4px;height:46px!important;gap:5px", "body:not(.dock-full) #followBtn{order:-2}", "body:not(.dock-full) #island{padding-inline:6px}"]
bad = ["css no longer has " + n for n in need if css.count(n) != 1]
def pill(width, big=1.0, fm=False, playing=False, speed="1.75×"):
    """[(name, x, w)] in the page's own px, the pill's x and w"""
    small = width <= 350; ic = 46 if small else 52; pad = 6 if small else 8
    names = (["mic", "speed", "pause", "theme", "more"] if fm else ["prev", "pause", "next", "speed", "theme", "more"]) if playing else ["mic", "save", "listen", "theme", "more"]
    word = 26 + 5 + tw("Listen", 15.5 * big, 650) + 25; base = {n: 52 if n == "pause" else word if n == "listen" else ic for n in names}; marg = {n: 4 if n == "listen" else 0 for n in names}
    full = sum(base.values()) + 2 * sum(marg.values()); inner = min(full, width - 20 - 2 * pad); w = dict(base)
    if "listen" in w: w["listen"] = max(44, min(word, inner - 184))
    over = sum(w.values()) + 2 * sum(marg.values()) - inner
    if over > 0:
        s = [n for n in names if n != "listen"]; t = sum(w[n] for n in s)
        for n in s: w[n] = max(44, w[n] - over * base[n] / t)
    used = sum(w.values()) + 2 * sum(marg.values()); W = inner + 2 * pad; X = (width - W) / 2; x = X + pad + (inner - used) / 2; out = []
    for n in names: x += marg[n]; out.append((n, x, w[n])); x += w[n] + marg[n]
    return out, X, W, "listen" in w and w["listen"] < word - 0.01
def bar(width, fm=False):
    W = min(520, width - 24); X = (width - W) / 2; names = ["mic", "play", "save"] if fm else ["mic", "prev", "play", "next", "save"]; w = {n: 64 if n == "play" else 52 for n in names}; inner = W - 28; gap = (inner - sum(w.values())) / (len(names) - 1); x = X + 14; out = []
    for n in names: out.append((n, x, w[n])); x += w[n] + gap
    return out, X, W
for width, big, fm, playing in itertools.product([320, 344, 360, 375, 393, 412, 430, 480], [1, 1.15, 1.3, 1.5], [0, 1], [0, 1]):
    out, X, W, cut = pill(width, big, fm, playing); who = f"{width} px, text ×{big}, mic {'on' if fm else 'off'}, {'playing' if playing else 'by hand'}"
    if X < 9.9 or out[0][1] < X + 5.9 or out[-1][1] + out[-1][2] > X + W - 5.9: bad.append(who + ": out of the pill")
    if min(w for _, _, w in out) < 43.99: bad.append(who + ": under 44 px")
    if any(a[1] + a[2] > b[1] + .01 for a, b in zip(out, out[1:])): bad.append(who + ": over each other")
    mid = [x + w / 2 for n, x, w in out if n in ("listen", "pause")][0]
    if (fm or not playing) and abs(mid - width / 2) > .6: bad.append(who + f": Play is off the middle by {mid - width / 2:.1f}")
    if big == 1 and cut and width >= 344: bad.append(who + ": the word Listen is gone")
    if fm and not playing and out != pill(width, big, 0, 0)[0]: bad.append(who + ": something moved")
for width in [320, 344, 360, 393, 412, 480]:
    a, b = bar(width), bar(width, True)
    for n in ("mic", "play", "save"):
        p, q = [[(x, w) for m, x, w in k[0] if m == n][0] for k in (a, b)]
        if abs(p[0] - q[0]) > .01: bad.append(f"full bar {width}: {n} moved")
    if abs(sum(next((x, w / 2) for n, x, w in a[0] if n == "play")) - width / 2) > .01: bad.append(f"full bar {width}: Play off the middle")
print("\n".join(bad) if bad else "the pill and the bar, 320 to 480 px, text to ×1.5: ALL OK")
if len(sys.argv) > 1:
    import cairosvg
    sym = {m[0]: m[1] for m in re.findall(r'<symbol id="i-(\w+)"[^>]*>(.*?)</symbol>', html, re.S)}
    C = dict(page="#0c1730", bar="#0f244a", act="#f8d340", on="#17428e", ink="#fff", ink2="#c6d4ee", rule="rgba(255,255,255,.24)"); o = []; UI = "font-family='Inter'"
    def icon(n, cx, cy, s, col): o.append(f"<g transform='translate({cx - s / 2} {cy - s / 2}) scale({s / 24})' color='{col}' stroke='{col}'>" + sym[n].replace('class="s"', 'fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"').replace('fill="currentColor"', f'fill="{col}" stroke="none"') + "</g>")
    def text(t, x, y, px, w, col, a="start"): o.append(f"<text x='{x}' y='{y}' font-size='{px}' font-weight='{w}' fill='{col}' text-anchor='{a}' {UI}>{t}</text>")
    def rr(x, y, w, h, r, fill, extra=""): o.append(f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{r}' fill='{fill}' {extra}/>")
    I = dict(mic="mic", save="yours", theme="moon", more="up", prev="prev", next="next")
    def mic(cx, cy, st):
        if st in ("listening", "following"): o.append(f"<circle cx='{cx}' cy='{cy}' r='22' fill='{C['act']}'/>")
        if st == "listening": o.append(f"<circle cx='{cx}' cy='{cy}' r='25' fill='none' stroke='{C['act']}' stroke-opacity='.45' stroke-width='2'/>")
        if st == "paused": o.append(f"<circle cx='{cx}' cy='{cy}' r='21' fill='none' stroke='{C['act']}' stroke-width='2'/>")
        icon("mic", cx, cy, 24, C["on"] if st in ("listening", "following") else C["act"])
    def draw_pill(ox, cy, width, st="", playing=False):
        out, X, W, cut = pill(width, 1, bool(st), playing, "1×"); rr(ox + X, cy - 31, W, 62, 31, C["bar"])
        for n, x, w in out:
            cx = ox + x + w / 2
            if n == "mic": mic(cx, cy, st)
            elif n == "listen":
                q = bool(st); rr(ox + x + (.75 if q else 0), cy - 23 + (.75 if q else 0), w - (1.5 if q else 0), 46 - (1.5 if q else 0), 23, "none" if q else C["act"], f"stroke='{C['act']}' stroke-opacity='.55' stroke-width='1.5'" if q else ""); k = C["act"] if q else C["on"]; icon("play", ox + x + 23, cy, 26, k); text("Listen", ox + x + 41, cy + 5.5, 15.5, 650, k)
            elif n == "pause": o.append(f"<circle cx='{cx}' cy='{cy}' r='26' fill='{C['act']}'/>"); icon("pause", cx, cy, 26, C["on"])
            elif n == "speed": text("1×", cx, cy + 5.5, 16, 600, C["act"], "middle")
            else: icon(I[n], cx, cy, 24, C["act"])
    def draw_bar(ox, y, width, st=""):
        out, X, W = bar(width, bool(st)); rr(ox + X, y, W, 122, 28, C["bar"]); ly = y + 28
        if st: text("Follow me", ox + X + 20, ly + 5, 15, 650, C["ink"]); text(st.capitalize(), ox + X + W - 20, ly + 5, 15, 450, C["ink2"], "end")
        else: text("0:00", ox + X + 14, ly + 5, 13, 450, C["ink2"]); rr(ox + X + 56, ly - 2.5, W - 170, 5, 2.5, C["rule"]); o.append(f"<circle cx='{ox + X + 65}' cy='{ly}' r='9' fill='{C['act']}'/>"); text("13:37", ox + X + W - 68, ly + 5, 13, 450, C["ink2"], "end"); text("1×", ox + X + W - 18, ly + 5, 15, 600, C["act"], "end")
        for n, x, w in out:
            cx, cy = ox + x + w / 2, y + 80
            if n == "mic": mic(cx, cy, st)
            elif n == "play":
                q = bool(st); o.append(f"<circle cx='{cx}' cy='{cy}' r='{31.25 if q else 32}' fill='{'none' if q else C['act']}'" + (f" stroke='{C['act']}' stroke-opacity='.55' stroke-width='1.5'" if q else "") + "/>"); icon("play", cx, cy, 32, C["act"] if q else C["on"])
            else: icon(I[n], cx, cy, 24, C["act"])
    def first(ox, y, width, on):                       # the first r1's bar, in today's colours
        W = width - 24; X = 12; rr(ox + X, y, W, 122, 28, C["bar"]); ly = y + 28; text("0:00", ox + X + 14, ly + 5, 13, 450, C["ink2"]); rr(ox + X + 56, ly - 2.5, W - 170, 5, 2.5, C["rule"]); o.append(f"<circle cx='{ox + X + 65}' cy='{ly}' r='9' fill='{C['act']}'/>"); text("13:37", ox + X + W - 68, ly + 5, 13, 450, C["ink2"], "end"); text("1×", ox + X + W - 18, ly + 5, 15, 600, C["act"], "end"); cy = y + 80
        if not on:
            for n, x, w in bar(width)[0]:
                cx = ox + x + w / 2
                if n == "play": o.append(f"<circle cx='{cx}' cy='{cy}' r='32' fill='{C['act']}'/>"); icon("play", cx, cy, 32, C["on"])
                else: icon(I[n], cx, cy, 24, C["act"])
        else:
            fw = W - 28 - 64 - 52 - 12 - 8; fx = ox + X + 14; rr(fx, cy - 26, fw, 52, 26, C["act"]); o.append(f"<circle cx='{fx + 21}' cy='{cy}' r='5' fill='{C['on']}'/>"); text("Following", fx + 36, cy + 5.5, 16, 600, C["on"]); icon("close", fx + fw - 25, cy, 18, C["on"]); o.append(f"<circle cx='{fx + fw + 16 + 32}' cy='{cy}' r='32' fill='{C['act']}'/>"); icon("play", fx + fw + 48, cy, 32, C["on"]); icon("yours", ox + X + W - 40, cy, 24, C["act"])
    w = 360; g = 24; H = 0; rows = [("First r1, in today's colors", lambda x, y, on: first(x, y, w, on), 122), ("r1.31, the pill", lambda x, y, on: draw_pill(x, y + 31, w, "following" if on else ""), 62), ("r1.31, the full menu", lambda x, y, on: draw_bar(x, y, w, "following" if on else ""), 122)]
    y = 26; text("Mic off", g + w / 2, y + 8, 17, 700, C["ink"], "middle"); text("Mic on", g * 2 + w * 1.5, y + 8, 17, 700, C["ink"], "middle"); y += 34
    for name, f, h in rows:
        text(name, g + 14, y + 12, 14, 600, C["ink2"]); y += 26; f(g, y, False); f(g * 2 + w, y, True); y += h + 26
    text("r1.31, other moments with the mic on", g + 14, y + 12, 14, 600, C["ink2"]); y += 26; draw_pill(g, y + 31, w, "listening"); draw_pill(g * 2 + w, y + 31, w, "paused", True); y += 82; text("Finding your place", g + w / 2, y, 14, 450, C["ink2"], "middle"); text("The voice plays, the mic waits", g * 2 + w * 1.5, y, 14, 450, C["ink2"], "middle"); y += 24
    svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w * 2 + g * 3} {y}' width='{(w * 2 + g * 3) * 2}' height='{y * 2}'><rect width='100%' height='100%' fill='{C['page']}'/>{''.join(o)}</svg>"; cairosvg.svg2png(svg.encode(), write_to=sys.argv[1])
sys.exit(1 if bad else 0)
