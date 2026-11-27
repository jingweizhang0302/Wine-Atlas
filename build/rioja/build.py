# Assembles wine-atlas/rioja.html (v38) from page.html + rj_data.js + appinfo + page.js + backnav.js + the shared base-map add-on.
# Run: python3 build/rioja/build.py [output_dir]   (default: the wine-atlas folder)
# Data steps before it: process.py <overture dir> -> data.py <dem dir> -> bmap.py <overture dir>
import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'      # build/rioja/
B=os.path.dirname(D.rstrip('/'))+'/'                   # build/
R=os.path.dirname(B.rstrip('/'))+'/'                   # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
sys.path.insert(0,D); import appinfo
def esc(o): return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
data=open(D+'rj_data.js').read(); J=json.loads(data[data.index('=')+1:].strip().rstrip(';'))
AI=appinfo.build(J['apps'])
PG=dict(tab='rioja',rk=None,name='Rioja',other='',title='Rioja Atlas',blurb='')
xs='const XIDXS=['+','.join('["%s","%s",%s]'%(t,n,esc(json.load(open(B+'idx_%s.json'%t)))) for t,n in [('burgundy','Burgundy Atlas'),('chablis','Chablis Atlas')])+'];\n'
js=(data+'\n'+open(D+'osm_rioja.js').read()+'\n'+xs+'const PG='+esc(PG)+';\nconst AI='+esc(AI)+';\n'
    +open(D+'page.js').read()+'\n'+open(B+'backnav.js').read()+'\n;'+open(B+'labels.js').read()+'\n'+open(B+'basemap/osm_addon.js').read())   # labels.js: town names give way to page labels
assert '</script' not in js.lower()
s=open(D+'page.html').read(); assert s.count('<!--DATA-->')==1
s=s.replace('<!--DATA-->','<script>\n'+js+'\n</script>')
open(OUT+'rioja.html','w').write(s); print('rioja',len(s))
