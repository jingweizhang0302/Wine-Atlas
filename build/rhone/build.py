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
xs='const XIDXS=['+','.join('["%s","%s",%s]'%(t,n,esc(json.load(open(B+'idx_%s.json'%t)))) for t,n in [('burgundy','Burgundy Atlas'),('chablis','Chablis Atlas')])+'];\n'
import wineinfo
AI=dict(st=appinfo.ST,gr=appinfo.GR,note=appinfo.NOTE,top=wineinfo.TOP)
from domaines import APPS, C
ARG={x[0]:x[2] for x in APPS}; ANM={x[0]:x[1] for x in APPS}
def sib(rk):   # the other Rhône page's appellations and domaines, for "Also in the ... Atlas" search results
    return [['ap',k,n,'appellation'] for k,n,r,_ in APPS if r==rk]+[['ch',c['app'],c['name'],ANM[c['app']]] for c in C if ARG[c['app']]==rk]
tail=open(B+'backnav.js').read()+'\n' if os.path.exists(B+'backnav.js') else ''
for P in PAGES:
    pg={k:P[k] for k in ('tab','rk','name','other','title','blurb')}
    pg['otab']='srhone' if P['rk']=='north' else 'nrhone'; pg['onames']=[[k,n] for k,n,r,_ in APPS if r!=P['rk']]
    ork='south' if P['rk']=='north' else 'north'; otab='srhone' if P['rk']=='north' else 'nrhone'
    xsr=xs.replace('const XIDXS=[','const XIDXS=[["%s","%s",%s],'%(otab,P['other']+' Atlas',esc(sib(ork))),1)
    js=(open(D+'rh_%s.js'%P['rk']).read()+'\n'+open(D+'osm_%s.js'%P['rk']).read()+'\n'+xsr
        +'const PG='+esc(pg)+';\nconst AI='+esc(AI)+';\n'+open(D+'page.js').read()+'\n'+tail+(open(B+'labels.js').read()+'\n' if os.path.exists(B+'labels.js') else '')+open(B+'basemap/osm_addon.js').read())
    assert '</script' not in js.lower()
    s=open(D+'page.html').read(); assert s.count('<!--DATA-->')==1
    for k in ('TITLE','NAME','SUB','APPNOTE'): s=s.replace('%%'+k+'%%',P[k.lower()] if k!='TITLE' else P['title'])
    assert '%%' not in s
    s=s.replace('<!--DATA-->','<script>\n'+js+'\n</script>')
    open(OUT+P['tab']+'.html','w').write(s); print(P['tab'],len(s))
