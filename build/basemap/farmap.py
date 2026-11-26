# v36: widen a page's base map (osm_*.js) with a thin far ring, the same layers and thinning as the
# Bordeaux v24 FAR zone. Old data is clipped to OLD, new far data fills TARGET minus OLD, OSMB.C = TARGET.
# usage: farmap.py <osm js> <ovdir> <proj> <old x0,y0,x1,y1> <target x0,y0,x1,y1> [skipnames]
#  proj: "l93:<ox>,<oy>"  (x=(X-ox)/100, y=(oy-Y)/100)  or "aff:<a>,<b>,<c>,<d>" (x=a*lon+b, y=c*lat+d)
import sys, json, numpy as np, shapely, warnings, time
warnings.filterwarnings('ignore')
import pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import box, Polygon, LineString
from shapely.geometry.polygon import orient
JS,OV,PJ=sys.argv[1],sys.argv[2],sys.argv[3]
OLD=list(map(float,sys.argv[4].split(','))); TGT=list(map(float,sys.argv[5].split(',')))
SKIP=set(sys.argv[6].split('|')) if len(sys.argv)>6 and sys.argv[6] else set()
kind,par=PJ.split(':'); par=list(map(float,par.split(',')))
if kind=='l93':
    from pyproj import Transformer
    T=Transformer.from_crs(4326,2154,always_xy=True); ox,oy=par
    def f(a): X,Y=T.transform(a[:,0],a[:,1]); return np.column_stack([(X-ox)/100,(oy-Y)/100])
else:
    A,Bb,C,D=par
    def f(a): return np.column_stack([a[:,0]*A+Bb,a[:,1]*C+D])
toxy=lambda g: shapely.transform(g,f)
s=open(JS).read(); pre='const OSMB='; assert s.startswith(pre)
O=json.loads(s[len(pre):s.rindex(';')])
CL={'W','V','U','A'}
OB=box(*OLD); TB=box(*TGT); RING=TB.difference(OB)
def dec(k,ftxt):
    rings=[]
    for r in ftxt.split(';'):
        v=list(map(int,r.split(','))); x,y=v[0],v[1]; pts=[(x/100,y/100)]
        for i in range(2,len(v),2): x+=v[i]; y+=v[i+1]; pts.append((x/100,y/100))
        rings.append(pts)
    return rings
def enc_line(cs):
    if len(cs)<2: return None
    q=[(round(x*100),round(y*100)) for x,y in cs]
    o=[q[0][0],q[0][1]]; px,py=q[0]
    for x,y in q[1:]:
        if x==px and y==py: continue
        o+=[x-px,y-py]; px,py=x,y
    return ','.join(map(str,o)) if len(o)>=4 else None
def enc_poly(g,minA,out):
    for p in getattr(g,'geoms',[g]):
        if p.is_empty or p.geom_type!='Polygon' or p.area<minA: continue
        p=orient(p,1.0)
        rs=[enc_line(list(p.exterior.coords)[:-1])]+[enc_line(list(h.coords)[:-1]) for h in p.interiors if Polygon(h).area>=minA*0.5]
        rs=[r for r in rs if r]
        if rs: out.append(';'.join(rs))
def enc_lines(g,minL,out):
    for p in getattr(g,'geoms',[g]):
        if p.is_empty or p.geom_type!='LineString' or p.length<minL: continue
        e=enc_line(list(p.coords))
        if e: out.append(e)
# 1. old data clipped to OLD
L={}; cut=0
for k,txt in O['L'].items():
    out=[]
    for ft in txt.split(' '):
        if not ft: continue
        rings=dec(k,ft); xs=[x for r in rings for x,_ in r]; ys=[y for r in rings for _,y in r]
        if min(xs)>=OLD[0] and max(xs)<=OLD[2] and min(ys)>=OLD[1] and max(ys)<=OLD[3]: out.append(ft); continue
        cut+=1
        if k in CL:
            try: g=Polygon(rings[0],[r for r in rings[1:] if len(r)>=3]).buffer(0).intersection(OB)
            except Exception: continue
            enc_poly(g,0,out)
        else:
            if len(rings[0])<2: continue
            enc_lines(LineString(rings[0]).intersection(OB),0,out)
    L[k]=out
print('old features clipped',cut,flush=True)
# 2. far ring
HA=1/100.0
def rd(n,cols=['subtype','class','geometry']):
    t=pq.read_table(OV+'/%s.parquet'%n,columns=cols)
    return toxy(shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))),t.column('subtype').to_pylist(),t.column('class').to_pylist(),t
def polys(layer,gs,tol,minA):
    gs=[g for g in gs if g is not None and g.geom_type in('Polygon','MultiPolygon')]
    if not gs: return
    tr=shapely.STRtree(gs); gs=[gs[i] for i in tr.query(RING,predicate='intersects')]
    gs=[g.buffer(0).simplify(tol*0.5) for g in gs]
    u=shapely.union_all(gs).intersection(RING).simplify(tol,preserve_topology=True)
    n0=len(L.setdefault(layer,[])); enc_poly(u,minA,L[layer]); print(layer,'+',len(L[layer])-n0,flush=True)
def lines(layer,gs,tol,minL):
    gs=[g for g in gs if g is not None and g.geom_type in('LineString','MultiLineString')]
    if not gs: return
    tr=shapely.STRtree(gs); gs=[gs[i] for i in tr.query(RING,predicate='intersects')]
    shapely.prepare(RING); arr=shapely.intersection(np.array(gs,dtype=object),RING)
    n0=len(L.setdefault(layer,[]))
    for u in arr:
        if u is not None and not u.is_empty: enc_lines(u.simplify(tol),minL,L[layer])
    print(layer,'+',len(L[layer])-n0,flush=True)
t0=time.time()
g,s_,c_,_=rd('land'); polys('W',[x for x,s in zip(g,s_) if s=='forest'],0.6,6); del g
g,s_,c_,_=rd('land_use'); polys('U',list(g),0.5,0.8); del g
g,s_,c_,_=rd('water')
polys('A',[x for x,c in zip(g,c_) if c not in('swimming_pool','wastewater','sewage','fish_pass')],0.3,0.4)
lines('S1',[x for x,s,c in zip(g,s_,c_) if s=='river' or c=='canal'],0.2,3); del g
g,s_,c_,_=rd('segment')
lines('T',[x for x,s in zip(g,s_) if s=='rail'],0.2,0)
lines('R1',[x for x,s,c in zip(g,s_,c_) if s=='road' and c in('motorway','trunk')],0.2,0)
lines('R2',[x for x,s,c in zip(g,s_,c_) if s=='road' and c=='primary'],0.25,2); del g
# 3. places: cities and towns in the ring
t=pq.read_table(OV+'/division.parquet').to_pylist(); have={p[0] for p in O['P']}; np_=0
for r in t:
    if r['subtype']!='locality' or r['class'] not in('city','town'): continue
    gg=toxy(wkb.loads(r['geometry']))
    if gg.geom_type!='Point': gg=gg.representative_point()
    nm=(r['names'] or {}).get('primary')
    if not nm or nm in SKIP or nm in have or not RING.contains(gg): continue
    O['P'].append([nm,{'city':0,'town':1}[r['class']],round(gg.x,2),round(gg.y,2)]); have.add(nm); np_+=1
print('places +',np_,'secs',round(time.time()-t0))
O['L']={k:' '.join(v) for k,v in L.items()}; O['C']=[round(v,1) for v in TGT]
js=pre+json.dumps(O,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(JS,'w').write(js); print('wrote',JS,len(js))
