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
need = ["#island{width:min(340px,calc(100% - 20px))}", ":is(.ic,#speedMini){width:46px;min-width:0;flex:none}", "#playBtn{width:48px;height:48px!important;padding:0;margin:0 4px;flex:none", "#followBtn.live{width:auto;flex:1;height:48px}", "#followBtn.live{width:calc(104px + (100% - 272px)/4)", "gap:4px;padding:0 9px;font-size:15px", "@media (max-width:359px){#followBtn.live .fm-dot{display:none!important}}", "@media (max-width:380px){.dock-full #followBtn.live{font-size:14px;padding:0 8px}}", "@media (max-width:350px){.dk-row #followBtn.live{font-size:14px}.dock-full #followBtn.live{font-size:13px}.dock-full #playBtn{width:52px;height:52px}}", "@media (max-width:330px){.dk-row #followBtn.live{font-size:13px;padding:0 6px!important}}", "#followBtn.live .fm-x{width:14px;height:14px}", "#playBtn{width:44px}", "body:not(.dock-full) #island{padding-inline:6px}", "@media (max-width:439px){.dock-full #followBtn.live .fm-dot{display:none}}"]
bad = ["css no longer has " + n for n in need if css.count(n) != 1]
def pill(width, fm=False, playing=False):
    """[(name, x, w)] in the page's own px, the pill's x and w. Playing without Follow me: the round row, sized by what it holds"""
    small = width <= 350; pad = 6 if small else 8
    if playing and not fm:
        names = ["prev", "pause", "next", "speed", "theme", "more"]; ic = 46 if small else 52; w = {n: 52 if n == "pause" else ic for n in names}; W = min(sum(w.values()) + 2 * pad, width - 20); over = sum(w.values()) + 2 * pad - W
        for n in w: w[n] -= over * w[n] / sum(w.values()) if over > 0 else 0
    else:
        W = min(340, width - 20); ic = 44 if small else 46; pl = 44 if small else 48; inner = W - 2 * pad; names = ["mic", "play", "speed" if playing else "save", "theme", "more"]; w = {n: pl if n == "play" else ic for n in names}
        if fm: w["mic"] = inner - 3 * ic - pl - 8
        else: w["play"] = inner - 4 * ic - 8
    X = (width - W) / 2; x = X + pad; out = []
    for n in names: m = 4 if n == "play" else 0; x += m; out.append((n, x, w[n])); x += w[n] + m
    return out, X, W
def bar(width, fm=False):
    W = min(520, width - 24); X = (width - W) / 2; R = W - 28; names = ["mic", "play", "next", "save"] if fm else ["mic", "prev", "play", "next", "save"]; w = {n: 64 if n == "play" and width > 350 else 52 for n in names}
    if fm: w["mic"] = 104 + (R - 272) / 4
    over = sum(w.values()) - R
    if over > 0:
        t = sum(w.values())
        for n in w: w[n] -= over * w[n] / t
    gap = max(0, (R - sum(w.values())) / (len(names) - 1)); x = X + 14; out = []
    for n in names: out.append((n, x, w[n])); x += w[n] + gap
    return out, X, W
def look(width, full):                                # the yellow button's dot, padding and word size
    return not (width <= 359 or full and width <= 439), 6 if width <= 330 else 8 if full and width <= 380 else 9, 13 if width <= (350 if full else 330) else 14 if width <= (380 if full else 350) else 15
def word_room(width, w, full):
    dot, p, px = look(width, full); return w - 2 * p - 14 - 4 - (12 if dot else 0), px
for width in range(320, 481, 2):
    for fm, playing in itertools.product([0, 1], [0, 1]):
        out, X, W = pill(width, fm, playing); who = f"{width} px, mic {'on' if fm else 'off'}, {'playing' if playing else 'by hand'}"
        if X < 9.9 or out[0][1] < X + 5.9 or out[-1][1] + out[-1][2] > X + W - 5.9: bad.append(who + ": out of the pill")
        if min(w for _, _, w in out) < 43.99: bad.append(who + ": under 44 px")
        if any(a[1] + a[2] > b[1] + .01 for a, b in zip(out, out[1:])): bad.append(who + ": over each other")
        if fm:
            r, px = word_room(width, out[0][2], False)
            for t in ("Following", "Listening", "Paused", "Offline"):
                if tw(t, px, 600) > r: bad.append(who + f": {t} is cut, {tw(t, px, 600):.0f} in {r:.0f}")
            off = pill(width)
            if off[2] != W or abs(off[0][1][1] + off[0][1][2] - out[1][1] - out[1][2]) > .01 or [o[1:] for o in off[0][2:]] != [o[1:] for o in out[2:]]: bad.append(who + ": something moved")
        elif not playing and 26 + 5 + tw("Listen", 15.5, 650) + 25 > out[1][2] and width >= 344: bad.append(who + ": the word Listen is gone")
    a, b = bar(width), bar(width, True)
    for n in ("play", "next", "save"):
        p, q = [[(x, w) for m, x, w in k[0] if m == n][0] for k in (a, b)]
        if abs(p[0] - q[0]) > (3 if width <= 350 else 1.5): bad.append(f"full bar {width}: {n} moved {q[0] - p[0]:.1f}")
    r, px = word_room(width, b[0][0][2], True)
    for t in ("Following", "Listening", "Paused", "Offline"):
        if tw(t, px, 600) > r: bad.append(f"full bar {width}: {t} is cut, {tw(t, px, 600):.0f} in {r:.0f}")
if "#way{position:fixed;z-index:39;left:50%;width:max-content;max-width:calc(100% - 20px);flex-wrap:wrap" not in css: bad.append("the row over the pill doesn't wrap")
for width in (320, 344, 360):
    for t in ("Back to the line", "See in Sri Guru Granth Sahib Ji"):
        if tw(t, 16, 600) + (28 if width <= 350 else 44) > width - 20: bad.append(f"{width} px: '{t}' is wider than the screen")
print("\n".join(bad) if bad else "the pill and the bar, 320 to 480 px: ALL OK")
if len(sys.argv) > 1:
    import cairosvg
    sym = {m[0]: m[1] for m in re.findall(r'<symbol id="i-(\w+)"[^>]*>(.*?)</symbol>', html, re.S)}
    C = dict(page="#0c1730", bar="#0f244a", act="#f8d340", on="#17428e", ink="#fff", ink2="#c6d4ee", rule="rgba(255,255,255,.24)"); o = []; UI = "font-family='Inter'"
    def icon(n, cx, cy, s, col): o.append(f"<g transform='translate({cx - s / 2} {cy - s / 2}) scale({s / 24})' color='{col}' stroke='{col}'>" + sym[n].replace('class="s"', 'fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"').replace('fill="currentColor"', f'fill="{col}" stroke="none"') + "</g>")
    def text(t, x, y, px, w, col, a="start"): o.append(f"<text x='{x}' y='{y}' font-size='{px}' font-weight='{w}' fill='{col}' text-anchor='{a}' {UI}>{t}</text>")
    def rr(x, y, w, h, r, fill, extra=""): o.append(f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{r}' fill='{fill}' {extra}/>")
    I = dict(mic="mic", save="yours", theme="moon", more="up", prev="prev", next="next")
    def yellow(x, cy, w, h, width, full):
        rr(x, cy - h / 2, w, h, h / 2, C["act"]); dot, p, px = look(width, full); tx = x + p
        if dot: o.append(f"<circle cx='{tx + 4}' cy='{cy}' r='4' fill='{C['on']}'/>"); tx += 12
        text("Following", tx, cy + px * .355, px, 600, C["on"]); icon("close", x + w - p - 7, cy, 14, C["on"])
    def draw_pill(ox, cy, width, fm, playing=False):
        out, X, W = pill(width, fm, playing); rr(ox + X, cy - 31, W, 62, 31, C["bar"])
        for n, x, w in out:
            cx = ox + x + w / 2
            if n == "mic" and fm: yellow(ox + x, cy, w, 48, width, False)
            elif n == "play" and not fm: rr(ox + x, cy - 23, w, 46, 23, C["act"]); lw = 26 + 5 + tw("Listen", 15.5, 650) + 5; lx = cx - lw / 2; icon("play", lx + 13, cy, 26, C["on"]); text("Listen", lx + 31, cy + 5.5, 15.5, 650, C["on"])
            elif n in ("play", "pause"): o.append(f"<circle cx='{cx}' cy='{cy}' r='{w / 2}' fill='{C['act']}'/>"); icon("pause" if playing else "play", cx, cy, 26, C["on"])
            elif n == "speed": text("1×", cx, cy + 5.5, 16, 600, C["act"], "middle")
            else: icon(I[n], cx, cy, 24, C["act"])
    def draw_bar(ox, y, width, fm):
        out, X, W = bar(width, fm); rr(ox + X, y, W, 122, 28, C["bar"]); ly = y + 28; cy = y + 80
        text("0:00", ox + X + 14, ly + 5, 13, 450, C["ink2"]); rr(ox + X + 56, ly - 2.5, W - 170, 5, 2.5, C["rule"]); o.append(f"<circle cx='{ox + X + 65}' cy='{ly}' r='9' fill='{C['act']}'/>"); text("13:37", ox + X + W - 68, ly + 5, 13, 450, C["ink2"], "end"); text("1×", ox + X + W - 18, ly + 5, 15, 600, C["act"], "end")
        for n, x, w in out:
            cx = ox + x + w / 2
            if n == "mic" and fm: yellow(ox + x, cy, w, 52, width, True)
            elif n == "play": o.append(f"<circle cx='{cx}' cy='{cy}' r='{w / 2}' fill='{C['act']}'/>"); icon("play", cx, cy, 32, C["on"])
            else: icon(I[n], cx, cy, 24, C["act"])
    w = int(sys.argv[2]) if len(sys.argv) > 2 else 360; g = 24; y = 26
    text("Follow me off", g + w / 2, y + 8, 17, 700, C["ink"], "middle"); text("Follow me on", g * 2 + w * 1.5, y + 8, 17, 700, C["ink"], "middle"); y += 34
    for name, f, h in [("The pill", lambda x, y, on: draw_pill(x, y + 31, w, on), 62), ("While the voice plays", lambda x, y, on: draw_pill(x, y + 31, w, on, True), 62), ("The full menu", lambda x, y, on: draw_bar(x, y, w, on), 122)]:
        text(name, g + 14, y + 12, 14, 600, C["ink2"]); y += 26; f(g, y, False); f(g * 2 + w, y, True); y += h + 26
    svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w * 2 + g * 3} {y}' width='{(w * 2 + g * 3) * 2}' height='{y * 2}'><rect width='100%' height='100%' fill='{C['page']}'/>{''.join(o)}</svg>"; cairosvg.svg2png(svg.encode(), write_to=sys.argv[1])
sys.exit(1 if bad else 0)
