# Assembles wine-atlas/piedmont.html from page.html + data + page.js + backnav.js + labels.js (town names give way
# to page labels) + the shared base-map add-on. Not multiapp.js/appinfo.js: page.js draws its own (like the Rhône pages).
# Run: python3 build/piedmont/build.py [output_dir]   (default: the wine-atlas folder)
# Steps before it: data.py <dem dir> <overture dir> -> bmap.py <overture dir> -> mkpage.py -> mkhtml.py
import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'      # build/piedmont/
B=os.path.dirname(D.rstrip('/'))+'/'                   # build/
R=os.path.dirname(B.rstrip('/'))+'/'                   # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
def esc(o): return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
xs='const XIDXS=['+','.join('["%s","%s",%s]'%(t,n,esc(json.load(open(B+'idx_%s.json'%t)))) for t,n in [('burgundy','Burgundy Atlas'),('chablis','Chablis Atlas')])+'];\n'
js=open(D+'pie_data.js').read()+'\n'+open(D+'osm_piedmont.js').read()+'\n'+xs+open(D+'page.js').read()+'\n'+open(B+'backnav.js').read()+'\n;'+open(B+'labels.js').read()+'\n'+open(B+'basemap/osm_addon.js').read()
assert '</script' not in js.lower()
s=open(D+'page.html').read(); assert s.count('<!--DATA-->')==1
s=s.replace('<!--DATA-->','<script>\n'+js+'\n</script>')
open(OUT+'piedmont.html','w').write(s); print("piedmont",len(s))
