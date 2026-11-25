import json, collections
from shapely.geometry import Polygon, MultiPolygon, mapping
from shapely.ops import unary_union, transform
from shapely.strtree import STRtree
from shapely.validation import make_valid
from pyproj import Transformer
S='/tmp/claude-0/-home-user/d703d9d6-5d3c-51cb-86b9-f968ea35b486/scratchpad/'
N=json.load(open(S+'reg/namesg.json'))
P3=open(S+'reg/p3.txt').read()
fw=Transformer.from_crs(4326,2154,always_xy=True).transform
bw=Transformer.from_crs(2154,4326,always_xy=True).transform
recs=[]  # (insee,key,polygon L93)
for line in P3.split('\n'):
    if not line: continue
    insee,rest=line.split('#',1)
    if not rest: continue
    px,py=0,0
    for rec in rest.split(' '):
        key,rs=rec.split('/',1)
        rings=[]
        for ri,r in enumerate(rs.split(';')):
            v=list(map(int,r.split(',')))
            if ri==0: x,y=px+v[0],py+v[1]; px,py=x,y
            else: x,y=v[0],v[1]
            pts=[(x,y)]
            for i in range(2,len(v),2): x+=v[i]; y+=v[i+1]; pts.append((x,y))
            rings.append([(a/1e5,b/1e5) for a,b in pts])
        if len(rings[0])<3: continue
        pg=Polygon(rings[0],[h for h in rings[1:] if len(h)>=3])
        pg=transform(fw,pg)
        if not pg.is_valid: pg=make_valid(pg).buffer(0)
        recs.append((insee,key,pg))
print('records',len(recs),'area ha',round(sum(r[2].area for r in recs)/1e4,1))
json.dump([[r[0],r[1],round(r[2].area)] for r in recs],open(S+'reg/recs_summary.json','w'))
import pickle; pickle.dump(recs,open(S+'reg/recs.pkl','wb'))
