# small below-the-line numbers (U+2080-2089) for each Gurbani font, from its own Gurmukhi digits
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.varLib.instancer import instantiateVariableFont
import os, sys
G=sys.argv[1].rstrip('/')+'/vendor/fonts/'; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','fonts','')
S=[('NotoSans',R+'NotoSansGurmukhi-VF.woff2',760),('NotoSerif',R+'NotoSerifGurmukhi-VF.woff2',640),('Mukta',R+'MuktaMahee-600.woff2',0),('Utara',G+'Utara.woff2',0),('SantLipi',G+'SantLipi-VF.woff2',640),('Anek',G+'AnekGurmukhi-VF.woff2',640),('Baloo',G+'BalooPaaji.woff2',0),('Baloo2',G+'BalooPaaji2-VF.woff2',640)]
K=.72
for name,src,w in S:
    f=TTFont(src)
    if 'fvar' in f:
        f=instantiateVariableFont(f,{a.axisTag:(max(a.minValue,min(a.maxValue,w)) if a.axisTag=='wght' else a.defaultValue) for a in f['fvar'].axes})
    gs=f.getGlyphSet(); c=f.getBestCmap(); upm=f['head'].unitsPerEm
    h=f['glyf'][c[0xA68]] if 'glyf' in f else None
    k=.84 if name=='Utara' else K   # Likhti's numbers are thin and a little short beside its letters
    drop=-.17*(h.yMax if h else .7*upm)
    order=['.notdef']; gl={'.notdef':TTGlyphPen(None).glyph()}; m={'.notdef':(int(upm*.4),0)}; cm={}
    for i in range(10):
        g=c[0xA66+i]; n='sub%d'%i; p=TTGlyphPen(None); gs[g].draw(TransformPen(Cu2QuPen(p,upm/1000,reverse_direction='glyf' not in f),(k,0,0,k,upm*.03,drop)))
        order.append(n); gl[n]=p.glyph(); m[n]=(int(gs[g].width*k+upm*.05),0); cm[0x2080+i]=n
    fb=FontBuilder(upm,isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cm); fb.setupGlyf(gl)
    fb.setupHorizontalMetrics({k:(v[0],fb.font['glyf'][k].xMin if hasattr(fb.font['glyf'][k],'xMin') else 0) for k,v in m.items()})
    hh=f['hhea']; fb.setupHorizontalHeader(ascent=hh.ascent,descent=hh.descent); fb.setupNameTable({'familyName':'RG Small Numbers '+name,'styleName':'Regular'})
    o=f['OS/2']; fb.setupOS2(sTypoAscender=o.sTypoAscender,sTypoDescender=o.sTypoDescender,sTypoLineGap=o.sTypoLineGap,usWinAscent=o.usWinAscent,usWinDescent=o.usWinDescent); fb.setupPost()
    fb.font.flavor='woff2'; out=R+'sub-'+name+'.woff2'; fb.save(out); print(name,os.path.getsize(out), h and (h.yMin,h.yMax,upm))
