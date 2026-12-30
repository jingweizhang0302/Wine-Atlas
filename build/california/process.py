# California atlas step 1: AVA outlines, mapped vineyard and wineries -> raw/stage.pkl
# Usage: python3 process.py <CA_avas.geojson> <us_ca_scm.parquet> <overture dir with place.parquet>
#   CA_avas.geojson      UC Davis AVA Digitizing Project (github.com/UCDavisLibrary/ava, avas_by_state), CC0
#   us_ca_scm.parquet    California Department of Water Resources, Statewide Crop Mapping 2022 (provisional), CC0, as
#                        re-published by fiboa on Source Cooperative (fiboa/us-ca-scm). Class "V" is vineyard: wine
#                        grapes, and in the Central Valley table and raisin grapes too.
#   place.parquet        Overture Maps places (release 2026-11-18), from fetch.py
import json, sys, os, pickle, numpy as np, shapely, pyarrow.parquet as pq, pyarrow.compute as pc
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,H); from avas import AVAS
AV,SCM,OV=sys.argv[1:4]
T=Transformer.from_crs(4326,3310,always_xy=True)
alb=lambda g: shapely.transform(g,lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
fx=lambda g: g if g.geom_type in('Polygon','MultiPolygon') else shapely.union_all([p for p in getattr(g,'geoms',[]) if p.geom_type in('Polygon','MultiPolygon')])
F={f['properties']['name'].strip():f for f in json.load(open(AV))['features']}
M=[]
for a in AVAS:
    f=F[a['ds']]; p=f['properties']; g=fx(alb(shapely.make_valid(shapely.from_geojson(json.dumps(f['geometry']))))).buffer(0)
    M.append(dict(a,g=g,created=p.get('created'),county=p.get('county')))
t=pq.read_table(SCM,columns=['crop:code','geometry']); v=t.filter(pc.equal(t.column('crop:code'),'V')).column('geometry').to_pylist()
V=[fx(g) for g in alb(shapely.make_valid(shapely.from_wkb(v)))]; V=[g for g in V if not g.is_empty]
W=[]
for r in pq.read_table(OV+'/place.parquet').to_pylist():
    g=shapely.from_wkb(r['geometry']); a=(r['addresses'] or [{}])[0]
    W.append(dict(n=r['names']['primary'],cat=r['basic_category'],loc=a.get('locality') or '',adr=a.get('freeform') or '',conf=r['confidence'],ll=(g.x,g.y)))
print(len(M),'AVAs',len(V),'vineyard fields',round(sum(g.area for g in V)/1e4),'ha',len(W),'places')
pickle.dump(dict(M=M,V=V,W=W),open(H+'raw/stage.pkl','wb'))
