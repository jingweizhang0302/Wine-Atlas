# Assembles wine-atlas/piedmont.html from page.html + data (pie_data.js, mga.json) + region_core.js + page.js + backnav.js + labels.js
# + the shared base-map add-on.
# Run: python3 build/piedmont/build.py [output_dir]   (default: the wine-atlas folder)
# Data steps before it: data.py <dem dir> <overture dir> -> bmap.py <overture dir>
import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'      # build/piedmont/
B=os.path.dirname(D.rstrip('/'))+'/'                   # build/
R=os.path.dirname(B.rstrip('/'))+'/'                   # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
sys.path.insert(0,B); import xidx
xs=xidx.js_for('piedmont')
# MGA (cru) outlines + per-village MGA lists, traced from the Consorzio/Enogea maps (CW-018); how it was made:
# handoff/notes/CW-018-piedmont-mga-crus.md. Emitted as `const MGA=` right after PIE.
mga=json.load(open(D+'mga.json')); assert set(mga)=={'mga','vm'} and len(mga['mga'])>=241
mjs='const MGA='+json.dumps(mga,ensure_ascii=False,separators=(',',':'))+';'
pie=open(D+'pie_data.js').read()
data_js=pie+'\n'+mjs+'\n'+open(D+'osm_piedmont.js').read()
js=xs+open(B+'mapnav.js').read()+'\n'+open(B+'region_core.js').read()+'\n'+open(D+'page.js').read()+'\n'+open(B+'backnav.js').read()+'\n;'+open(B+'labels.js').read()+'\n'+open(B+'basemap/osm_addon.js').read()
assert '</script' not in data_js.lower() and '</script' not in js.lower()
s=open(D+'page.html').read(); assert s.count('/*@REGION_BASE_CSS@*/')==1 and s.count('<!--DATA-->')==1
assert '/*@REGION_BASE_CSS@*/' in s, 'missing REGION_BASE_CSS marker'; s=s.replace('/*@REGION_BASE_CSS@*/',open(B+'region_base.css').read(),1)
s=s.replace('<!--DATA-->','<script data-wa-bundle="1">\n'+data_js+'\n</script>\n<script>\n'+js+'\n</script>')
open(OUT+'piedmont.html','w').write(s); print("piedmont",len(s))
