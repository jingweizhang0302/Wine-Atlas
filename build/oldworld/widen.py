# v36: redraws the neighbouring countries (base.nb) of ow_data.js over a much wider box and records that
# box as base.cover, which page.js keeps every view inside, so zooming out or panning never runs past
# the land data into empty sea. usage: python3 widen.py <ne_10m_admin_0_countries.geojson>
import json, sys, os
from shapely.geometry import shape, box
from shapely.ops import transform
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'
T=Transformer.from_crs(4326,3035,always_xy=True).transform
P=lambda g: transform(T,g)
s=open(H+'ow_data.js').read(); pre='window.FRG='; assert s.startswith(pre)
G=json.loads(s[len(pre):s.rindex(';')])
fx,fy,fw,fh=G['base']['frame']; M=1400   # km beyond the frame on every side
C=[fx-M,fy-M,fx+fw+M,fy+fh+M]; CB=box(C[0]*1000,-C[3]*1000,C[2]*1000,-C[1]*1000)
def ring_path(g,tol):
    g=g.simplify(tol,preserve_topology=True); d=[]
    for p in ([g] if g.geom_type=='Polygon' else list(getattr(g,'geoms',[]))):
        if p.geom_type!='Polygon' or p.area<(tol*3)**2: continue
        for r in [p.exterior]+list(p.interiors):
            cs=list(r.coords)[:-1]
            if len(cs)>=3: d.append('M'+'L'.join('%.1f,%.1f'%(x/1000,-y/1000) for x,y in cs)+'Z')
    return ''.join(d)
nb=[]
for f in json.load(open(sys.argv[1]))['features']:
    a3=f['properties']['ADM0_A3']
    if a3 in ('FRA','ESP','ITA','AND','MCO','SMR','VAT'): continue
    g=shape(f['geometry']).buffer(0)
    g=g.intersection(box(-45,10,60,80))
    if g.is_empty: continue
    g=P(g).buffer(0).intersection(CB)
    if not g.is_empty: nb.append(ring_path(g,1500))
G['base']['nb']=''.join(nb); G['base']['cover']=[round(v,1) for v in C]
open(H+'ow_data.js','w').write(pre+json.dumps(G,ensure_ascii=False,separators=(',',':'))+';\n')
print('nb',len(G['base']['nb']),'cover',G['base']['cover'])
