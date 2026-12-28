# The letter of the Legacy theme (DESIGN 2c): Dr. Kulbir Singh Thind's AnmolUniBani Heavy 1.40, under the GNU GPL 2 that is written
# in the file itself, made ready for the web:  python3 tools/legacy-font.py fonts/legacy/AnmolUniBaniHeavy.ttf
# Changed: his udaat and yakash, which Unicode had no place for in 2004 (he typed them as a doubled half ਹ and half ਯ), stand at
# U+0A51 and U+0A75 too; ੴ is as wide as it is drawn, or its tail lies in the next word; the screen hints of that time are left
# out; the file is packed as WOFF2. No letter is redrawn.
import sys, os, copy
from fontTools.ttLib import TTFont
from fontTools import subset
import uharfbuzz as hb
src=sys.argv[1]; out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','fonts','AnmolUniBani-Heavy.woff2')
f=TTFont(src); face=hb.Face(hb.Blob.from_file_path(src)); order=list(f.getGlyphOrder())
m0=lambda n: f['hmtx'][n][0]
def shape(t):
    b=hb.Buffer(); b.add_str(t); b.guess_segment_properties(); hb.shape(hb.Font(face),b); return [(order[i.codepoint],p.x_advance,p.x_offset,p.y_offset) for i,p in zip(b.glyph_infos,b.glyph_positions)]
if len(sys.argv)>2:
    for t in sys.argv[2:]: print(t,shape(t))
    sys.exit()
ud=shape('ਨ੍ਹ੍ਹ')[1][0]; ya=shape('ਬ੍ਯ੍ਯ')[1][0]; assert ud!=ya and m0(ud)<100 and m0(ya)<100, (ud,ya); g=f['glyf']; m=f['hmtx']
for n,u in ((ud,0xA51),(ya,0xA75)):
    for t in f['cmap'].tables:
        if t.isUnicode() and t.format in (4,12): t.cmap[u]=n
ik=f.getBestCmap()[0xA74]; m[ik]=(g[ik].xMax-20,m[ik][1])
f['name'].setName(str(f['name'].getDebugName(10))+' Changed for ReadGurbani, December 2026: udaat and yakash at their own Unicode places, a wider ek onkar, screen hints left out.',10,3,1,0x409)
o=subset.Options(); o.layout_features=['*']; o.name_IDs=['*']; o.name_languages=['*']; o.notdef_outline=True; o.hinting=False; o.glyph_names=False; o.drop_tables+=['LTSH','VDMX','hdmx','kern']; o.flavor='woff2'
s=subset.Subsetter(o); s.populate(unicodes=[u for u in f.getBestCmap() if u<0x7f or u in (0xa0,0x964,0x965,0x200b,0x200c,0x200d,0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x2026,0x25cc) or 0xa00<=u<0xa80]); s.subset(f); f.flavor='woff2'; f.save(out); print(os.path.getsize(out),'bytes,',len(f.getGlyphOrder()),'glyphs')
