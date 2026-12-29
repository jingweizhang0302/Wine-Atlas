# Assembles wine-atlas/nrhone.html and srhone.html (v36: one page per region; was rhone.html, v30-v34)
# from page.html + the region's data + appinfo + page.js + backnav.js + the shared base-map add-on.
# Run: python3 build/rhone/build.py [output_dir]   (default: the wine-atlas folder)
# Data steps before it: process.py <overture dir> -> data.py <dem dir> <overture dir> north|south -> bmap.py <overture dir> north|south
import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'      # build/rhone/
B=os.path.dirname(D.rstrip('/'))+'/'                   # build/
R=os.path.dirname(B.rstrip('/'))+'/'                   # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
sys.path.insert(0,D); import appinfo
def esc(o): return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
PAGES=[
 dict(tab='nrhone',rk='north',name='Northern Rhône',other='Southern Rhône',title='Northern Rhône Atlas',
  sub="The Northern Rhône's eight appellations, from Côte-Rôtie down to Saint-Péray, and the vines of its well-known domaines, drawn plot by plot from the French land registry, with the geology under every plot. Pick an appellation; click any coloured plot to open its domaine.",
  blurb="A narrow strip of steep granite and schist slopes above the river, from Vienne down to Valence. Syrah is the only red grape; Viognier, Marsanne and Roussanne make the whites.",
  appnote="The Côtes du Rhône and the other regional appellations are not drawn on this page."),
 dict(tab='srhone',rk='south',name='Southern Rhône',other='Northern Rhône',title='Southern Rhône Atlas',
  sub="The Southern Rhône's crus, from Vinsobres down to Tavel, the Côtes du Rhône around them, and the vines of its well-known domaines, drawn plot by plot from the French land registry, with the geology under every plot. Pick an appellation; click any coloured plot to open its domaine.",
  blurb="A wide plain of old river terraces, rolled pebbles, sand and limestone hills on both banks of the Rhône, from Montélimar down to Avignon. Grenache leads the blends, with Syrah and Mourvèdre; the Côtes du Rhône covers most of it, with the crus inside.",
  appnote="The Côtes du Rhône is drawn for the south only, from features of the same layer; vines inside a cru are counted in the cru. The Côtes du Rhône Villages and the other regional appellations are not drawn apart."),
]
sys.path.insert(0,B); import xidx
import wineinfo
AI=dict(st=appinfo.ST,gr=appinfo.GR,note=appinfo.NOTE,top=wineinfo.TOP)
from domaines import APPS
tail=open(B+'backnav.js').read()+'\n' if os.path.exists(B+'backnav.js') else ''
for P in PAGES:
    pg={k:P[k] for k in ('tab','rk','name','other','title','blurb')}
    pg['otab']='srhone' if P['rk']=='north' else 'nrhone'; pg['onames']=[[k,n] for k,n,r,_ in APPS if r!=P['rk']]
    otab='srhone' if P['rk']=='north' else 'nrhone'
    xsr=xidx.js_for(P['tab'],order_first=(otab,))
    data_js=open(D+'rh_%s.js'%P['rk']).read()+'\n'+open(D+'osm_%s.js'%P['rk']).read()
    js=(xsr+'const PG='+esc(pg)+';\nconst AI='+esc(AI)+';\n'+open(B+'mapnav.js').read()+'\n'+open(B+'region_core.js').read()+'\n'+open(D+'page.js').read()+'\n'+tail+(open(B+'labels.js').read()+'\n' if os.path.exists(B+'labels.js') else '')+open(B+'basemap/osm_addon.js').read())
    assert '</script' not in data_js.lower() and '</script' not in js.lower()
    s=open(D+'page.html').read(); assert s.count('/*@REGION_BASE_CSS@*/')==1 and s.count('<!--DATA-->')==1
    assert '/*@REGION_BASE_CSS@*/' in s, 'missing REGION_BASE_CSS marker'; s=s.replace('/*@REGION_BASE_CSS@*/',open(B+'region_base.css').read(),1)
    for k in ('TITLE','NAME','SUB','APPNOTE'): s=s.replace('%%'+k+'%%',P[k.lower()] if k!='TITLE' else P['title'])
    assert '%%' not in s
    s=s.replace('<!--DATA-->','<script data-wa-bundle="1">\n'+data_js+'\n</script>\n<script>\n'+js+'\n</script>')
    open(OUT+P['tab']+'.html','w').write(s); print(P['tab'],len(s))
