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
need = ["body:not(.dock-full) #island{width:min(300px,calc(100% - 20px))}", "body:not(.dock-full) #playBtn{width:48px;height:48px;justify-self:center;flex:none}", ".dk-row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}", ".dk-row :is(.ic,#speedMini){width:46px;flex:none}", "body.fm-dock:not(.dock-full) #playBtn{margin:0 4px}", "#followBtn.live{width:auto;flex:1;height:48px}", "@media (max-width:350px){body:not(.dock-full) #island{padding-inline:6px}body:not(.dock-full) #playBtn{width:44px;height:44px}body.fm-dock:not(.dock-full) .dk-row :is(.ic,#speedMini){width:44px}", "#followBtn.live{width:calc(104px + (100% - 272px)/4)", "gap:4px;padding:0 9px;font-size:15px", "@media (max-width:359px){#followBtn.live .fm-dot{display:none!important}}", "@media (max-width:380px){.dock-full #followBtn.live{font-size:14px;padding:0 8px}}", "@media (max-width:350px){.dk-row #followBtn.live{font-size:14px}.dock-full #followBtn.live{font-size:13px}.dock-full #playBtn{width:52px;height:52px}}", "@media (max-width:330px){.dk-row #followBtn.live{font-size:13px;padding:0 6px!important}}", "#followBtn.live .fm-x{width:14px;height:14px}", "@media (max-width:439px){.dock-full #followBtn.live .fm-dot{display:none}}"]
bad = ["css no longer has " + n for n in need if css.count(n) != 1]
def pill(width, fm=False, playing=False):
    """[(name, x, w)] in the page's own px, the pill's x and w: equal shares of the row, or with Follow me on its wide button and the rest closed up"""
    small = width <= 350; pad = 6 if small else 8; W = min(300, width - 20); inner = W - 2 * pad; pl = 44 if small else 48; X = (width - W) / 2; x = X + pad; out = []
    names = ["mic", "play", "speed" if playing else "save", "more"] if fm or not playing else ["prev", "pause", "next", "speed", "more"]
    if not fm:
        c = inner / len(names)
        for n in names: out.append((n, x + (c - pl) / 2, pl) if n in ("play", "pause") else (n, x, c)); x += c
        return out, X, W
    ic = 44 if small else 46; w = {n: ic for n in names}; w["play"] = pl; w["mic"] = inner - 2 * ic - pl - 8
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
            if [o[1:] for o in pill(width, 1, 1)[0]] != [o[1:] for o in pill(width, 1, 0)[0]]: bad.append(who + ": something moves as the voice starts")
        elif not playing:
            m = out[1][1] + out[1][2] / 2; q = pill(width, 0, 1)[0][1]
            if not q[1] < m < q[1] + q[2]: bad.append(who + ": the second press doesn't find Pause where Listen was")
        mids = [x + w / 2 for n, x, w in out][2 if fm else 0:]; gaps = [b_ - a_ for a_, b_ in zip(mids, mids[1:])]
        if max(gaps) - min(gaps) > .01: bad.append(who + ": not evenly spaced")
    a, b = bar(width), bar(width, True)
    for n in ("play", "next", "save"):
        p, q = [[(x, w) for m, x, w in k[0] if m == n][0] for k in (a, b)]
        if abs(p[0] - q[0]) > (3 if width <= 350 else 1.5): bad.append(f"full bar {width}: {n} moved {q[0] - p[0]:.1f}")
    r, px = word_room(width, b[0][0][2], True)
    for t in ("Following", "Listening", "Paused", "Offline"):
        if tw(t, px, 600) > r: bad.append(f"full bar {width}: {t} is cut, {tw(t, px, 600):.0f} in {r:.0f}")
if "#way{position:fixed;z-index:39;left:50%;width:max-content;max-width:calc(100% - 20px);flex-wrap:wrap" not in css: bad.append("the row over the pill doesn't wrap")
for width in (320, 344, 360):
    for mid in ("Whole Ang", "Whole Bani"):      # DESIGN 5f: Previous, Whole Ang, Next in one row
        p, px = (20, 15) if width <= 350 else (32, 16); w = sum(tw(t, px, 600) for t in ("Previous", mid, "Next")) + 3 * p - (0 if width <= 350 else 8) + 40 + 2
        if w > width - 20: bad.append(f"{width} px: a Shabad's row is wider than the screen, {w:.0f}")
    for t in ("Back to the line",):
        if tw(t, 16, 600) + (28 if width <= 350 else 44) > width - 20: bad.append(f"{width} px: '{t}' is wider than the screen")
# DESIGN 5e: a Bani's name, its round and how far it is, in one row: Home's lead (27 px) and the lists (23 px)
for width in range(320, 481, 2):
    for name in ("ਜਪੁਜੀ ਸਾਹਿਬ", "ਸੁਖਮਨੀ ਸਾਹਿਬ", "ਰਹਰਾਸਿ ਸਾਹਿਬ", "ਤ੍ਵ ਪ੍ਰਸਾਦਿ ਸਵੱਯੇ"):
        right = max(tw("15/15", 14, 450), tw("99%", 14, 450)) if width <= 350 else tw("15/15 · 99%", 14, 450)
        for px, w, room in ((27, 700, width - 44 - 37 - 4 - 12), (23, 650, width - 44 - 38 - 4 - 12)):
            if tw(name, px, w) + right > room: bad.append(f"{width} px: {name} and 15/15 · 99% don't fit in a row, {tw(name, px, w) + right:.0f} in {room}")
# DESIGN 5, Library: the Ang's number, whole, between its two buttons: 1 to 4 digits, the ink of the last one within the field
f = ImageFont.truetype(FONT, 760); f.set_variation_by_axes([800] if len(f.get_variation_axes()) == 1 else [800, 100]); past = max(f.getbbox(c)[2] - f.getlength(c) for c in "੦੧੨੩੪੫੬੭੮੯") / 760 + .03
if past > .08: bad.append(f"the Ang's last digit is cut: {past:.3f} em past its place")
if "font-size:min(76px,calc((100vw - 214px)/2.4))" not in css or css.count("padding:0 .08em") != 2: bad.append("the Ang's number has other sums")
for width in range(320, 481, 2):
    px = min(76, (width - 214) / 2.4); n = tw("੧੪੩੦", px, 800) - 4 * .03 * px + .16 * px; room = width - 44 - 2 * 52 - 16
    if n + 10 + tw("ਅੰਗ", 22, 650) > room: bad.append(f"{width} px: ਅੰਗ ੧੪੩੦ is {n + 10 + tw('ਅੰਗ', 22, 650):.0f} in {room}")
# DESIGN 4: the mark of a press is a circle, never the button's own box
if ".ic:not(.live):active{background:radial-gradient(closest-side" not in css or css.count("center/min(100%,44px) min(100%,44px) no-repeat") != 4: bad.append("a pressed icon has no circle of its own")
for m in re.findall(r"([^{}]*\.ic\b[^{}]*:(?:active|focus-visible)[^{}]*)\{([^}]*)", css):
    if "background" in m[1] and "radial-gradient" not in m[1]: bad.append("a press fills the button's own box: " + m[0].strip())
print("\n".join(bad) if bad else "the pill and the bar, 320 to 480 px: ALL OK")
if len(sys.argv) > 1:
    import cairosvg
    sym = {m[0]: m[1] for m in re.findall(r'<symbol id="i-(\w+)"[^>]*>(.*?)</symbol>', html, re.S)}
    C = dict(page="#0c1730", bar="#0f244a", act="#f8d340", on="#17428e", ink="#fff", ink2="#c6d4ee", rule="rgba(255,255,255,.24)"); o = []; UI = "font-family='Inter'"
    def icon(n, cx, cy, s, col): o.append(f"<g transform='translate({cx - s / 2} {cy - s / 2}) scale({s / 24})' color='{col}' stroke='{col}'>" + sym[n].replace('class="s"', 'fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"').replace('fill="currentColor"', f'fill="{col}" stroke="none"') + "</g>")
    def text(t, x, y, px, w, col, a="start"): o.append(f"<text x='{x}' y='{y}' font-size='{px}' font-weight='{w}' fill='{col}' text-anchor='{a}' {UI}>{t}</text>")
    def rr(x, y, w, h, r, fill, extra=""): o.append(f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{r}' fill='{fill}' {extra}/>")
    I = dict(mic="mic", save="yours", more="up", prev="prev", next="next")
    def yellow(x, cy, w, h, width, full):
        rr(x, cy - h / 2, w, h, h / 2, C["act"]); dot, p, px = look(width, full); tx = x + p
        if dot: o.append(f"<circle cx='{tx + 4}' cy='{cy}' r='4' fill='{C['on']}'/>"); tx += 12
        text("Following", tx, cy + px * .355, px, 600, C["on"]); icon("close", x + w - p - 7, cy, 14, C["on"])
    def draw_pill(ox, cy, width, fm, playing=False):
        out, X, W = pill(width, fm, playing); rr(ox + X, cy - 31, W, 62, 31, C["bar"])
        for n, x, w in out:
            cx = ox + x + w / 2
            if n == "mic" and fm: yellow(ox + x, cy, w, 48, width, False)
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
