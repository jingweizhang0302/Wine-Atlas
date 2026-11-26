# Base map for the Rioja page (v38) from Overture (OSM) parquet, in the page's map units
# (x=(X-450000)/100, y=(4760000-Y)/100, ETRS89 / UTM 30N). Adapted from build/rhone/bmap.py.
# Usage: python3 bmap.py <overture dir with land, land_use, water, segment, division parquet>  (run data.py first)
# The Overture fetch box is lon 3.85°W-1.0°W, lat 41.75°N-42.95°N.
import json, sys, collections, warnings, time, pickle, os, numpy as np
warnings.filterwarnings('ignore')
import pyarrow.parquet as pq, shapely
from shapely import wkb
from shapely.geometry import box, Polygon
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; OV=sys.argv[1]; RK='rioja'
T=Transformer.from_crs(4326,25830,always_xy=True)
def toxy(g):
    def f(a):
        X,Y=T.transform(a[:,0],a[:,1]); return np.column_stack([(X-450000)/100,(4760000-Y)/100])
    return shapely.transform(g,f)
st=pickle.load(open(H+'raw/stage.pkl','rb'))
TU=lambda g: shapely.affinity.affine_transform(g,[0.01,0,0,-0.01,-4500,47600])
# detail follows the mapped vineyard of the DOCa (3 km round it), thinner across the rest of the frame
vin=shapely.union_all([TU(v).buffer(0.5,quad_segs=2).simplify(0.5) for v in st['V']])
doca=shapely.union_all([TU(m['g']) for m in st['M']]).simplify(1)
core=vin.intersection(doca.buffer(20))
x0,y0,x1,y1=doca.bounds
WIDE=box(x0-60,y0-60,x1+60,y1+60)
AOI=core.buffer(30,quad_segs=4).simplify(2).intersection(WIDE)
NEAR=core.buffer(12,quad_segs=4).simplify(2).intersection(WIDE)
OUT=WIDE.difference(AOI)
FB=[(-3.85,41.75),(-1.0,42.95)]; (fx0,fy1),(fx1,fy0)=[((X-450000)/100,(4760000-Y)/100) for X,Y in [T.transform(*p) for p in FB]]
FARB=box(max(x0-500,fx0+5),max(y0-250,fy0+5),min(x1+500,fx1-5),min(y1+250,fy1-5)); FAR=FARB.difference(WIDE)
print('frame',[round(v) for v in (x0,y0,x1,y1)],'FARB',[round(v) for v in FARB.bounds],flush=True)
L=collections.defaultdict(list); RAW=collections.defaultdict(list); STAT=collections.Counter()
def enc_line(cs):
    q=[(round(x*100),round(y*100)) for x,y in cs]
    o=[q[0][0],q[0][1]]; px,py=q[0]
    for x,y in q[1:]:
        if x==px and y==py: continue
        o+=[x-px,y-py]; px,py=x,y
    return ','.join(map(str,o)) if len(o)>=4 else None
def add_poly(layer,g,tol,minA):
    g=g.simplify(tol,preserve_topology=True)
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon' or p.area<minA: continue
        p=orient(p,1.0)
        rs=[enc_line(list(p.exterior.coords)[:-1])]+[enc_line(list(h.coords)[:-1]) for h in p.interiors if Polygon(h).area>=minA*0.5]
        rs=[r for r in rs if r]
        if rs: L[layer].append(';'.join(rs)); STAT[layer]+=1
def add_line(layer,g,tol,minL=0):
    g=g.simplify(tol)
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='LineString' or p.length<minL: continue
        e=enc_line(list(p.coords))
        if e: L[layer].append(e); STAT[layer]+=1
HA=1/100.0   # 1 ha in units^2 (1 unit = 100 m)
def woods(s,c,g):
    if s=='forest' and (g is None or g.geom_type in('Polygon','MultiPolygon')): return ('W','p',[('a',0.05,3*HA),('o',0.3,150*HA),('f',0.6,600*HA)])
def landuse(s,c,g):
    if g is not None and g.geom_type not in('Polygon','MultiPolygon'): return None
    if c=='vineyard': return ('V','p',[('a',0.04,0.5*HA),('o',0.2,20*HA)])
    if s=='residential' or c in('industrial','retail','commercial'): return ('U','p',[('a',0.04,0.8*HA),('o',0.2,25*HA),('f',0.5,80*HA)])
def water(s,c,g):
    if g is None: return ('?','?',[]) if not (c in('swimming_pool','wastewater','sewage','fish_pass')) else None
    if g.geom_type in('Polygon','MultiPolygon'):
        if c in('swimming_pool','wastewater','sewage','fish_pass'): return None
        return ('A','p',[('a',0.03,0.3*HA),('o',0.12,8*HA),('f',0.3,40*HA)])
    if g.geom_type in('LineString','MultiLineString'):
        if s=='river' or c=='canal': return ('S1','l',[('a',0.02,0),('o',0.08,0),('f',0.2,3)])
        if s=='stream': return ('S2','l',[('n',0.04,1.5)])
def seg(s,c,g):
    if s=='rail':
        if c in ('standard_gauge','high_speed','narrow_gauge'): return ('T','l',[('a',0.02,0),('o',0.08,0),('f',0.2,0)])
        return None
    if s!='road': return None
    if c in('motorway','trunk'): return ('R1','l',[('a',0.02,0),('o',0.1,0),('f',0.2,0)])
    if c in('primary','secondary'): return ('R2','l',[('a',0.025,0),('o',0.1,0)]+([('f',0.25,2)] if c=='primary' else []))
    if c=='tertiary': return ('R3','l',[('a',0.025,0)])
    if c in('residential','unclassified','living_street'): return ('R4','l',[('n',0.025,0.5)])
Z={'a':AOI,'o':OUT,'n':NEAR,'f':FAR}
ZP={}
for k,v in Z.items(): ZP[k]=v; shapely.prepare(v)
for n,f in [('land',woods),('land_use',landuse),('water',water),('segment',seg)]:
    # read in batches and keep a feature only where it touches its zone (the Rhône road file is too big to hold whole)
    t0=time.time(); pf=pq.ParquetFile(OV+'/%s.parquet'%n)
    for bt in pf.iter_batches(batch_size=100000,columns=['subtype','class','geometry']):
        sts=bt.column('subtype').to_pylist(); cls=bt.column('class').to_pylist(); wk=bt.column('geometry').to_pylist()
        keep=[(i,f(s,c,None)) for i,(s,c) in enumerate(zip(sts,cls))]
        keep=[(i,r) for i,r in keep if r]
        if not keep: continue
        gs=toxy(shapely.from_wkb([wk[i] for i,_ in keep]))
        for g,(i,r) in zip(gs,keep):
            layer,kind,zones=f(sts[i],cls[i],g) or (None,None,[])
            for zone,tol,mn in zones:
                if ZP[zone].intersects(g): RAW[(layer,kind,zone,tol,mn)].append(g)
    print(n,round(time.time()-t0),'s',flush=True)
for (layer,kind,zone,tol,mn),gs in RAW.items():
    zg=Z[zone]; tr=shapely.STRtree(gs); idx=tr.query(zg,predicate='intersects'); gs=[gs[i] for i in idx]
    if not gs: continue
    if kind=='p':
        u=shapely.union_all([g.buffer(0) for g in gs]).intersection(zg); add_poly(layer,u,tol,mn)
    else:
        shapely.prepare(zg); arr=shapely.intersection(np.array(gs,dtype=object),zg)
        for u in arr:
            if u is not None and not u.is_empty: add_line(layer,u,tol,mn)
    print(layer,zone,len(gs),STAT[layer],flush=True)
SKIPN=set()
t=pq.read_table(OV+'/division.parquet').to_pylist(); P=[]
for r in t:
    if r['subtype']!='locality' or r['class'] not in('city','town','village','hamlet'): continue
    g=toxy(wkb.loads(r['geometry']))
    if g.geom_type!='Point': g=g.representative_point()
    inA=AOI.contains(g); inW=WIDE.contains(g)
    if not FARB.contains(g): continue
    if not inW and r['class'] not in('city','town'): continue
    if (r['names'] or {}).get('primary') in SKIPN: continue   # v24: the appellation label already says it (Pauillac, Margaux, ...)
    if r['class']=='hamlet' and not inA: continue
    if r['class']=='village' and not inA and (r['population'] or 0)<800: continue
    nm=(r['names'] or {}).get('primary')
    if nm: P.append([nm,{'city':0,'town':1,'village':2,'hamlet':3}[r['class']],round(g.x,2),round(g.y,2)])
js='const OSMB='+json.dumps({'L':{k:' '.join(v) for k,v in L.items()},'P':P,'C':[round(v,1) for v in FARB.bounds]},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'osm_rioja.js','w').write(js)
print('COVER',[round(v) for v in FARB.bounds])
print({k:len(' '.join(v)) for k,v in L.items()},'places',len(P),'total',len(js))
