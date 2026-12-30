# Assembles wine-atlas/savoie.html (CC-042) from page.html + sav_data.js + page.js + the shared base-map add-on.
# Run: python3 build/savoie/build.py [output_dir]   (default: the wine-atlas folder)
# Data steps before it: bmap.py <overture dir> -> basemap/farmap.py -> data.py <dem dir> <overture dir>
import os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'      # build/savoie/
B=os.path.dirname(D.rstrip('/'))+'/'                   # build/
R=os.path.dirname(B.rstrip('/'))+'/'                   # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
sys.path.insert(0,B); import xidx
rd=lambda f:open(B+f).read()+'\n'
data_js=open(D+'sav_data.js').read()+'\n'+open(D+'osm_savoie.js').read()
js=(xidx.js_for('savoie')+rd('mapnav.js')+rd('region_core.js')+rd('appinfo_data.js')+open(D+'page.js').read()+'\n'
    +rd('backnav.js')+rd('appinfo.js')+rd('labels.js')+rd('basemap/osm_addon.js'))
assert '</script' not in data_js.lower() and '</script' not in js.lower()
s=open(D+'page.html').read(); assert s.count('/*@REGION_BASE_CSS@*/')==1 and s.count('<!--DATA-->')==1
s=s.replace('/*@REGION_BASE_CSS@*/',open(B+'region_base.css').read(),1)
s=s.replace('<!--DATA-->','<script data-wa-bundle="1">\n'+data_js+'\n</script>\n<script>\n'+js+'\n</script>')
open(OUT+'savoie.html','w').write(s); print('savoie',len(s))
