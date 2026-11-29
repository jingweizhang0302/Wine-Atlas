# Assembles wine-atlas/piedmont.html from page.html + data + page.js + backnav.js + labels.js (town names give way
# to page labels) + the shared base-map add-on. Not multiapp.js/appinfo.js: page.js draws its own (like the Rhône pages).
# Run: python3 build/piedmont/build.py [output_dir]   (default: the wine-atlas folder)
# Steps before it: data.py <dem dir> <overture dir> -> bmap.py <overture dir> -> mkpage.py -> mkhtml.py
import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'      # build/piedmont/
B=os.path.dirname(D.rstrip('/'))+'/'                   # build/
R=os.path.dirname(B.rstrip('/'))+'/'                   # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
sys.path.insert(0,B); import xidx
xs=xidx.js_for('piedmont')
js=open(D+'pie_data.js').read()+'\n'+open(D+'osm_piedmont.js').read()+'\n'+xs+open(D+'page.js').read()+'\n'+open(B+'backnav.js').read()+'\n;'+open(B+'labels.js').read()+'\n'+open(B+'basemap/osm_addon.js').read()
assert '</script' not in js.lower()
s=open(D+'page.html').read(); assert s.count('<!--DATA-->')==1
s=s.replace('<!--DATA-->','<script>\n'+js+'\n</script>')
open(OUT+'piedmont.html','w').write(s); print("piedmont",len(s))
