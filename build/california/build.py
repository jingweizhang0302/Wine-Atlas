# Assembles wine-atlas/california.html (CC-041) from page.html + ca_data.js + appinfo + page.js + backnav.js + the shared base-map add-on.
# Run: python3 build/california/build.py [output_dir]   (default: the wine-atlas folder)
# Data steps before it: fetch.py -> process.py -> data.py -> bmap.py, and land.py for each winery's land (see the note at the top of each)
import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'      # build/california/
B=os.path.dirname(D.rstrip('/'))+'/'                   # build/
R=os.path.dirname(B.rstrip('/'))+'/'                   # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
sys.path.insert(0,D); import appinfo
def esc(o): return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
data=open(D+'ca_data.js').read(); J=json.loads(data[data.index('=')+1:].strip().rstrip(';'))
AI=appinfo.build(J['apps'])
PG=dict(tab='california',rk=None,name='California',other='',title='California Atlas',blurb='')
sys.path.insert(0,B); import xidx
xs=xidx.js_for('california')
data_js=data+'\n'+open(D+'land_data.js').read()+open(D+'osm_california.js').read()
js=(xs+'const PG='+esc(PG)+';\nconst AI='+esc(AI)+';\n'
    +open(B+'mapnav.js').read()+'\n'+open(B+'region_core.js').read()+'\n'+open(D+'page.js').read()+'\n'+open(B+'backnav.js').read()+'\n;'+open(B+'labels.js').read()+'\n'+open(B+'basemap/osm_addon.js').read())   # labels.js: town names give way to page labels
assert '</script' not in data_js.lower() and '</script' not in js.lower()
s=open(D+'page.html').read(); assert s.count('/*@REGION_BASE_CSS@*/')==1 and s.count('<!--DATA-->')==1
assert '/*@REGION_BASE_CSS@*/' in s, 'missing REGION_BASE_CSS marker'; s=s.replace('/*@REGION_BASE_CSS@*/',open(B+'region_base.css').read(),1)
s=s.replace('<!--DATA-->','<script data-wa-bundle="1">\n'+data_js+'\n</script>\n<script>\n'+js+'\n</script>')
open(OUT+'california.html','w').write(s); print('california',len(s))
