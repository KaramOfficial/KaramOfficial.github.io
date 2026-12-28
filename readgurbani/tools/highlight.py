"""How the lit pankti's ground stands round its letters, in every font (SPEC 9.1c).
   python3 tools/highlight.py READER lines.json [picture.png]
   lines.json: [[pankti, the same in the old ASCII letters], ...], real ones. Needs fontTools, uharfbuzz, Pillow.
   Measures the ink of real panktis' first and last rows and checks app.css's --hi (rows) and --hb (Paragraph, Print): as much
   ground above as below, the signs clear of its edges. The picture is drawn from the fonts and the CSS; it is no screenshot."""
import sys, re, io, json, random, os
from fontTools.ttLib import TTFont
import uharfbuzz as hb
R, S = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__))); css = open(S + "/css/app.css", encoding="utf8").read()
FILE = dict(noto=(S + "/fonts/NotoSansGurmukhi-VF.woff2", 600), anek=(R + "/vendor/fonts/AnekGurmukhi-VF.woff2", 500), legacy=(S + "/fonts/AnmolUniBani-Heavy.woff2", 500), **{"legacy+": (S + "/fonts/AnmolUniBani-Heavy.woff2", 500)}, santlipi=(R + "/vendor/fonts/SantLipi-VF.woff2", 500), mukta=(S + "/fonts/MuktaMahee-500.woff2", 500), riyasti=(R + "/vendor/fonts/RiyastiHastlikhat.woff2", 500), utara=(R + "/vendor/fonts/Utara.woff2", 500))
root = re.search(r":root\{--ui:[^}]*\}", css)[0]
def var(k, n):
    own = re.search(r":root\.gf-%s\{([^}]*)\}" % k.replace("+", r"\.even"), css); own = re.search(r":root\.gf-legacy\{([^}]*)\}", css) if k == "legacy+" and not re.search(n + ":", own[1]) else own; m = own and re.search(r"%s:([^;}]*)" % n, own[1]) or re.search(r"%s:([^;}]*)" % n, root); return m[1]
em = lambda x: float(x.replace("em", ""))
class Font:
    def __init__(s, k):
        p, w = FILE[k]; t = TTFont(p); t.flavor = None; b = io.BytesIO(); t.save(b); s.k, s.w, s.data = k, w, b.getvalue(); s.f = hb.Font(hb.Face(s.data)); s.f.scale = (1000, 1000); s.axes = [a.axisTag for a in t["fvar"].axes] if "fvar" in t else []
        if s.axes: s.f.set_variations({"wght": w, "wdth": 100})
        u, o, h = t["head"].unitsPerEm, t["OS/2"], t["hhea"]; a, d = (o.sTypoAscender, -o.sTypoDescender) if o.fsSelection & 128 else (h.ascent, -h.descent); s.a, s.d = (.95, .33) if k == "anek" else (a / u, d / u)      # Anek's as css/fonts.css sets them
        s.gs = float(var(k, "--gs")); s.lh = float(var(k, "--gl")) / s.gs; s.base = (s.lh - s.a - s.d) / 2 + s.a; hi = var(k, "--hi").split(); s.top, s.bot, s.he = em(hi[0]), em(hi[2]), em(var(k, "--hb")); s.trim = .15 if k.startswith("legacy") else 0
    def ink(s, text):
        b = hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(s.f, b); top = bot = 0
        for g, p in zip(b.glyph_infos, b.glyph_positions):
            e = s.f.get_glyph_extents(g.codepoint)
            if e and e.height: top = max(top, p.y_offset + e.y_bearing); bot = min(bot, p.y_offset + e.y_bearing + e.height)
        return top / 1000, -bot / 1000
L = json.load(open(sys.argv[2])); random.seed(4); L = random.sample(L, min(len(L), 5000)); bad = 0
q = lambda A, p: sorted(A)[int(p * (len(A) - 1))]; mid = lambda A: (q(A, .5) + sum(A) / len(A)) / 2
F = {k: Font(k) for k in FILE}
for k, f in F.items():
    T, B = [], []
    for t, asc in L:
        w = [x for x in re.sub("[;,.]", "", asc if k == "riyasti" else t).split(" ") if x]; T.append(f.ink(" ".join(w[:4]))[0]); B.append(f.ink(" ".join(w[-3:]))[1])
    for what, over, under in (("rows", [f.base - x - f.top for x in T], [f.lh - f.base - x - f.bot for x in B]), ("paragraph", [f.a - x - f.he for x in T], [f.d - x + (f.he if f.he > 0 else 0) - f.trim for x in B])):
        a, b = mid(over), mid(under); ok = abs(a - b) < .075 and q(over, .02) > -.02 and q(under, .02) > -.02; bad += not ok
        print(f"{'ok  ' if ok else 'BAD '} {k:9}{what:10} above {a:.2f} em, below {b:.2f}; the tallest sign {q(over, .02):.2f} from the edge, the lowest {q(under, .02):.2f}")
    # clear of its neighbours: the ground's edge and the ink of the pankti above, and below
    gap = .46 if k != "legacy" else 12 / 60; near = min(gap + f.lh - f.base - q(B, .98) + f.top, gap + f.base - q(T, .98) + f.bot); ok = near > .02; bad += not ok; print(f"{'ok  ' if ok else 'BAD '} {k:9}{'neighbours':10} {near:.2f} em clear of the pankti above and below")
print("ALL OK" if not bad else f"{bad} BAD")
if len(sys.argv) > 3:
    from PIL import Image, ImageDraw, ImageFont
    PK = ["ਅਮੋਲ ਦਾਸੁ ਕਰਿ ਲੀਨੋ", "ਅਪਨਾ ॥੧॥"]; asc = ["Amol dwsu kir lIno", "Apnw ]1]"]; X, W, H = 2, 1500, 0; NAME = dict(noto="Noto Sans", anek="Anek", legacy="Legacy", santlipi="Sant Lipi", mukta="Mukta", riyasti="Riyasti", utara="Utara")
    fs = 52; rows = []; lab = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)
    def draw(im, f, x, y, top, bot, para, col, ink, orange):
        d = ImageDraw.Draw(im, "RGBA"); px = fs * f.gs; ft = ImageFont.truetype(io.BytesIO(f.data), round(px), layout_engine=ImageFont.Layout.RAQM)
        if f.axes: ft.set_variation_by_axes([f.w if a == "wght" else 100 for a in f.axes])
        lh = f.lh * px; t = asc if f.k == "riyasti" else PK
        if not para: d.rounded_rectangle((x - 20, y + top * px, x + 640, y + 2 * lh - bot * px), 28, fill=col)
        for i, line in enumerate(t):
            b = y + i * lh + f.base * px
            if para: ww = ft.getlength(line); d.rectangle((x, b - f.a * px + top * px, x + ww, b + f.d * px - bot * px), fill=col)
            d.text((x, b), line, font=ft, fill=ink, anchor="ls")
        return 2 * lh
    P = [(k, l) for k in F for l in ("rows",)]; hs = [2 * F[k].lh * fs * F[k].gs + 74 for k, _ in P]; im = Image.new("RGB", (W, int(sum(hs)) + 70), "#f4f4f4"); d = ImageDraw.Draw(im); d.text((40, 20), "Before", font=lab, fill="#555"); d.text((780, 20), "Now", font=lab, fill="#555"); y = 70
    for (k, _), h in zip(P, hs):
        f = F[k]; leg = k == "legacy"; page, ink = ("#e6e6e6", "#0063f8") if leg else ("#e8e8e8", "#17428e"); ImageDraw.Draw(im).rectangle((0, y - 6, W, y + h - 12), fill=page); d = ImageDraw.Draw(im); d.text((40, y), NAME[k], font=lab, fill="#666")
        old = "#dfd7bf" if leg else "#c7cedc"; new = old
        draw(im, f, 60, y + 40, -.02, -.02, 0, old, ink, 0); draw(im, f, 800, y + 40, f.top, f.bot, 0, new, ink, 0); y += h
    im.save(sys.argv[3])
sys.exit(bool(bad))
