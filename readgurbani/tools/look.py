# pictures of what look.mjs saved: python3 look.py NAME ... (OUT: where they are, TREE: this folder). WeasyPrint, pdftoppm, Pillow
import sys,json,subprocess,os,weasyprint
from PIL import Image
T=os.environ['TREE']; D=os.environ['OUT']
FF="".join(f'@font-face{{font-family:"{n}";src:url("file://{T}/fonts/{f}");font-weight:100 900}}' for n,f in [("Shudh UI","NotoSansGurmukhi-VF.woff2"),("Noto Sans Gurmukhi","NotoSansGurmukhi-VF.woff2")])
for name in sys.argv[1:]:
    j=json.load(open(f'{D}/{name}.json')); ims=[]
    for p in j['L']:
        W=p['w']; bg=p.get('bg','var(--paper)' if 'data-page' in p['html'] else 'var(--ground)')      # the reading page has a ground of its own
        h=f'''<html><style>{FF}@page{{size:{W}px {p.get("h",700)}px;margin:0}} :root{{{j["root"]}}} *{{box-sizing:border-box;margin:0;padding:0}} button{{border:0;background:none;color:inherit;font:inherit;text-align:left;letter-spacing:inherit}} h2,h3{{font-size:inherit}} svg{{display:block}} body{{font-family:"Shudh UI","Liberation Sans";color:var(--ink);background:{bg};width:{W}px;height:{p.get("h",700)}px;font-size:{16*p.get("big",1)}px;position:relative;{p.get("pad","")}}}</style><body>{p["html"]}</body></html>'''
        f=f'/tmp/look-{name}'; weasyprint.HTML(string=h).write_pdf(f+'.pdf'); subprocess.run(['pdftoppm','-r','144','-png','-f','1','-l','1','-singlefile',f+'.pdf',f]); ims.append(Image.open(f+'.png').convert('RGB'))
    H=max(i.height for i in ims); X=sum(i.width+20 for i in ims); o=Image.new('RGB',(X,H),'#888'); x=0
    for i in ims: o.paste(i,(x,0)); x+=i.width+20
    o.save(f'{D}/{name}.png'); print(name,o.size)
