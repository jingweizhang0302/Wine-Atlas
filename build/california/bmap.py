# Base map for the California page from Overture (OpenStreetMap) parquet, in the page's map units
# (x=X/100, y=-Y/100, NAD83 / California Albers, EPSG:3310). Adapted from build/rioja/bmap.py.
# Usage: python3 bmap.py <overture dir from fetch.py, with its east/ folder>     (run data.py first)
# The page draws the vineyard fields of its own AVAs itself (ca_data.js `unk`); the V layer here holds only the others.
import json, sys, collections, warnings, time, pickle, os, multiprocessing as mp, numpy as np
warnings.filterwarnings('ignore')
import pyarrow.parquet as pq, shapely, shapely.affinity
from shapely import wkb
from shapely.geometry import box, Polygon
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; OV=sys.argv[1].rstrip('/')
T=Transformer.from_crs(4326,3310,always_xy=True)
def toxy(g):
    def f(a):
        X,Y=T.transform(a[:,0],a[:,1]); return np.column_stack([X/100,-Y/100])
    return shapely.transform(g,f)
st=pickle.load(open(H+'raw/stage.pkl','rb')); used=np.load(H+'raw/used.npy')
V=shapely.transform(np.array(st['V'],dtype=object),lambda a:a*[0.01,-0.01]); own=np.zeros(len(V),bool); own[used]=True
x0,y0,x1,y1=json.load(open(H+'raw/frame.json'))['frame']; SX=1475
WIDE=box(x0-120,y0-120,x1+120,y1+120)
# full detail within 2 km of the page's vineyard blocks of some size, side roads and streams within 800 m
def round_(r,cell,minha):
    # square cells holding at least `minha` hectares of vines, grown by r: quicker and smoother than buffering 60,000 fields
    c=shapely.get_coordinates(shapely.centroid(V[own])); a=shapely.area(V[own]); G=collections.Counter()
    for (x,y),s in zip(c,a): G[(int(x//cell),int(y//cell))]+=s
    return shapely.union_all([box(i*cell,j*cell,(i+1)*cell,(j+1)*cell) for (i,j),s in G.items() if s>=minha]).buffer(r,quad_segs=3).simplify(1.5)
AOI=round_(18,12,2).intersection(WIDE); NEAR=round_(5,8,6).intersection(WIDE)
OUT=WIDE.difference(AOI)
FARB=box(-1475-5600,1137-3950,-1475+5600,1137+3950); FAR=FARB.difference(WIDE)
HA=1/100.0   # 1 ha in units^2 (1 unit = 100 m)
def enc_line(cs):
    q=[(round(x*100),round(y*100)) for x,y in cs]
    o=[q[0][0],q[0][1]]; px,py=q[0]
    for x,y in q[1:]:
        if x==px and y==py: continue
        o+=[x-px,y-py]; px,py=x,y
    return ','.join(map(str,o)) if len(o)>=4 else None
def add_poly(L,layer,g,tol,minA):
    g=g.simplify(tol,preserve_topology=True)
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon' or p.area<minA: continue
        p=orient(p,1.0)
        rs=[enc_line(list(p.exterior.coords)[:-1])]+[enc_line(list(h.coords)[:-1]) for h in p.interiors if Polygon(h).area>=minA*0.5]
        rs=[r for r in rs if r]
        if rs: L[layer].append(';'.join(rs))
def add_line(L,layer,g,tol,minL=0):
    g=g.simplify(tol)
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='LineString' or p.length<minL: continue
        e=enc_line(list(p.coords))
        if e: L[layer].append(e)
POLY=('Polygon','MultiPolygon')
def woods(s,c,g):
    if s=='forest' and (g is None or g.geom_type in POLY): return ('W','p',[('a',0.14,8*HA),('o',0.9,400*HA),('f',1.8,2500*HA)])
def landuse(s,c,g):
    if g is not None and g.geom_type not in POLY: return None
    if s=='residential' or c in('industrial','retail','commercial'): return ('U','p',[('a',0.12,2.5*HA),('o',1.0,120*HA),('f',2.0,600*HA)])
def water(s,c,g):
    if g is None: return ('?','?',[]) if not (c in('swimming_pool','wastewater','sewage','fish_pass')) else None
    if g.geom_type in POLY:
        if c in('swimming_pool','wastewater','sewage','fish_pass'): return None
        return ('A','p',[('a',0.08,1*HA),('o',0.5,60*HA),('f',1.0,300*HA)])
    if g.geom_type in('LineString','MultiLineString'):
        if s=='river': return ('S1','l',[('a',0.06,0),('o',0.3,4),('f',0.8,15)])
        if s=='canal' or c=='canal': return ('S1','l',[('a',0.08,3)])
        if s=='stream': return ('S2','l',[('n',0.1,4)])
def seg(s,c,g):
    if s=='rail':
        if c in ('standard_gauge','high_speed','narrow_gauge'): return ('T','l',[('a',0.06,2),('o',0.25,6),('f',0.8,20)])
        return None
    if s!='road': return None
    if c in('motorway_link','trunk_link','primary_link'): return ('R3','l',[('a',0.06,0)])   # slip roads: close views only
    if c in('motorway','trunk'): return ('R1','l',[('a',0.05,0),('o',0.25,0),('f',0.6,0)])
    if c in('primary','secondary'): return ('R2','l',[('a',0.06,0),('o',0.3,2)]+([('f',0.8,4)] if c=='primary' else []))
    if c=='tertiary': return ('R3','l',[('a',0.06,0)])
    if c in('residential','unclassified','living_street'): return ('R4','l',[('n',0.08,1.0)])
Z={'a':AOI,'o':OUT,'n':NEAR,'f':FAR}
def one(job):
    n,fname=job; f=globals()[fname]; RAW=collections.defaultdict(list); L=collections.defaultdict(list); t0=time.time()
    for v in Z.values(): shapely.prepare(v)
    for p in ('%s/%s.parquet'%(OV,n),'%s/east/%s.parquet'%(OV,n)):
        for bt in pq.ParquetFile(p).iter_batches(batch_size=60000,columns=['subtype','class','geometry']+(['subclass'] if n=='segment' else [])):
            sts=bt.column('subtype').to_pylist(); cls=bt.column('class').to_pylist()
            if n=='segment': cls=[c+'_link' if s=='link' and c else c for c,s in zip(cls,bt.column('subclass').to_pylist())]
            wk=bt.column('geometry').to_pylist()
            keep=[i for i,(s,c) in enumerate(zip(sts,cls)) if f(s,c,None)]
            if not keep: continue
            gs=toxy(shapely.from_wkb([wk[i] for i in keep]))
            by=collections.defaultdict(list)
            for g,i in zip(gs,keep):
                r=f(sts[i],cls[i],g)
                if r:
                    for zone,tol,mn in r[2]: by[(r[0],r[1],zone,tol,mn)].append(g)
            for k,a in by.items():
                a=np.array(a,dtype=object); RAW[k]+=list(a[shapely.intersects(Z[k[2]],a)])
    for (layer,kind,zone,tol,mn),gs in RAW.items():
        zg=Z[zone]
        if kind=='p':
            if layer=='U' and zone!='a':
                # away from the vines a town is drawn from 400 m cells that are at least a third built up
                a=np.array(gs,dtype=object); s=shapely.area(a); c=shapely.get_coordinates(shapely.centroid(a)); G=collections.Counter(); sm=s<16
                for (x,y),q in zip(c[sm],s[sm]): G[(int(x//4),int(y//4))]+=q
                gs=list(a[~sm])+[box(i*4,j*4,i*4+4,j*4+4) for (i,j),q in G.items() if q>5]
            # thin and drop crumbs before joining: the forest outlines are very detailed
            a=np.array(gs,dtype=object); a=a[shapely.area(a)>mn/6]; a=shapely.buffer(shapely.simplify(a,tol*0.4),0)
            ins=shapely.contains_properly(zg,a); a[~ins]=shapely.intersection(a[~ins],zg)      # cut only those on the zone's edge
            add_poly(L,layer,shapely.union_all(a),tol,mn)
        else:
            u=shapely.line_merge(shapely.union_all(gs)) if zone!='n' else shapely.multilinestrings([p for g in gs for p in getattr(g,'geoms',[g])])
            for w in shapely.intersection(shapely.get_parts(u),zg):
                if w is not None and not w.is_empty: add_line(L,layer,w,tol,mn)
        print('  ',layer,zone,len(gs),sum(map(len,L[layer])),round(time.time()-t0),'s',flush=True)
    print(n,round(time.time()-t0),'s',flush=True)
    return dict(L)
if __name__=='__main__':
    print('frame',[round(v) for v in (x0,y0,x1,y1)],'cover',[round(v) for v in FARB.bounds],'detail',round(AOI.area/100),'km2, side roads',round(NEAR.area/100),'km2',flush=True)
    L=collections.defaultdict(list)
    with mp.get_context('fork').Pool(4) as P_:
        for r in P_.imap_unordered(one,[('water','water'),('segment','seg'),('land','woods'),('land_use','landuse')],chunksize=1):
            for k,v in r.items(): L[k]+=v
    # the sea beyond the fetched box (lon 125.6 W), so the far view stays blue
    a=[T.transform(-125.5,la) for la in np.arange(31,44.1,0.5)]; w=[(X/100,-Y/100) for X,Y in a]
    add_poly(L,'A',Polygon(w+[(-9000,w[-1][1]),(-9000,w[0][1])]).intersection(FARB),0.5,1)
    u=shapely.union_all(shapely.buffer(V[~own],0.15,quad_segs=1)).buffer(-0.15,quad_segs=1); add_poly(L,'V',u.intersection(WIDE),0.25,3*HA)
    P=[]; seen=set(); CORE=AOI
    for p in ('division','east/division'):
        for r in pq.read_table('%s/%s.parquet'%(OV,p)).to_pylist():
            if r['subtype']!='locality' or r['class'] not in('city','town','village','hamlet'): continue
            g=toxy(wkb.loads(r['geometry'])); g=g if g.geom_type=='Point' else g.representative_point(); nm=(r['names'] or {}).get('primary'); pop=r['population'] or 0
            k=(nm,round(g.x/20),round(g.y/20))
            if not nm or k in seen or not FARB.contains(g): continue
            seen.add(k); inA=AOI.contains(g); inW=WIDE.contains(g)
            if not inW and (r['class']!='city' and pop<60000): continue
            if not inA and r['class'] in('village','hamlet') and pop<4000: continue
            P.append([nm,{'city':0,'town':1,'village':2,'hamlet':3}[r['class']],round(g.x,2),round(g.y,2)])
    js='const OSMB='+json.dumps({'L':{k:' '.join(v) for k,v in L.items()},'P':P,'C':[round(v,1) for v in FARB.bounds]},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
    open(H+'osm_california.js','w').write(js)
    print({k:len(' '.join(v)) for k,v in L.items()},'places',len(P),'total',len(js))
