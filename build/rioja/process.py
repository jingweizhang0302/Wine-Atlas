# Rioja atlas (v38) step 1: Overture parquet -> raw/stage.pkl (municipalities of the DOCa, their subzone,
# mapped vineyard, wineries). Usage: python3 process.py <overture dir with division_area, land_use, place>
# The DOCa is defined by municipalities. We take the Overture (OpenStreetMap) municipality outlines in
# La Rioja, Álava and Navarra that lie at least 30% inside the DOCa outline of the EU wine PDO inventory
# (PDO-ES-A0117, the Old World tab's shape, build/oldworld/ow_data.js). That gives 141 municipalities;
# the official count is 144 (several Álava villages are now parts of larger municipalities).
# Miranda de Ebro (Burgos) is left out: only its El Ternero estate is in the DOCa.
import json, sys, os, pickle, re, unicodedata, numpy as np, shapely, pyarrow.parquet as pq
from shapely.geometry import Polygon
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; OV=sys.argv[1]
s=open(H+'../oldworld/ow_data.js').read(); j=json.loads(s[s.index('=')+1:].strip().rstrip(';'))
inv=Transformer.from_crs(3035,4326,always_xy=True); T=Transformer.from_crs(4326,25830,always_xy=True)
polys=[]
for r in j['reg']['es_rioja']['d'].split('Z'):
    if not r: continue
    pts=[tuple(map(float,p.split(','))) for p in r.lstrip('M').split('L')]
    xs,ys=inv.transform([x*1000 for x,y in pts],[-y*1000 for x,y in pts]); polys.append(Polygon(zip(xs,ys)).buffer(0))
pdo=shapely.union_all(polys)
utm=lambda g: shapely.transform(g,lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
def clean(n): return n.split(' / ')[0].split('-Oion')[0].replace(' de Álava','') if n not in ('Villabuena de Álava / Eskuernaga',) else 'Villabuena de Álava'
M=[]
for r in pq.read_table(OV+'/division_area.parquet').to_pylist():
    if r['subtype']!='locality' or r['region'] not in ('ES-RI','ES-PV','ES-NC'): continue
    n=r['names']['primary']
    if n in ('Arabako Errioxa',): continue      # the comarca, not a municipality
    g=shapely.from_wkb(r['geometry']).buffer(0)
    if g.intersection(pdo).area/g.area<0.3: continue
    c=g.centroid
    # subzones: Álava = Rioja Alavesa; Navarra = Rioja Oriental; La Rioja east of the Iregua (centroid
    # east of 2.44°W, which leaves Logroño in Rioja Alta) = Rioja Oriental, the rest Rioja Alta
    z='alavesa' if r['region']=='ES-PV' else 'oriental' if r['region']=='ES-NC' or c.x>-2.44 else 'alta'
    M.append(dict(n=clean(n),full=n,prov=r['region'],z=z,g=utm(g)))
print(len(M),{z:sum(1 for m in M if m['z']==z) for z in ('alta','alavesa','oriental')})
V=[]
for r in pq.read_table(OV+'/land_use.parquet',columns=['class','geometry']).to_pylist():
    if r['class']=='vineyard':
        g=shapely.from_wkb(r['geometry'])
        if g.geom_type in ('Polygon','MultiPolygon'): V.append(utm(g.buffer(0)))
W=[]
for r in pq.read_table(OV+'/place.parquet').to_pylist():
    if r['basic_category']!='winery': continue
    g=shapely.from_wkb(r['geometry']); a=(r['addresses'] or [{}])[0]
    W.append(dict(n=r['names']['primary'],loc=a.get('locality') or '',conf=r['confidence'],web=(r['websites'] or [''])[0],ll=(g.x,g.y),g=utm(g)))
print('vineyard polygons',len(V),'wineries',len(W))
pickle.dump(dict(M=M,V=V,W=W),open(H+'raw/stage.pkl','wb'))
