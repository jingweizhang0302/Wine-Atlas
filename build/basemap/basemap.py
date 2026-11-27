import json, sys, collections, warnings, time
warnings.filterwarnings('ignore')
import pyarrow.parquet as pq, shapely
from shapely import wkb
from shapely.geometry import Point, box, Polygon, LineString, MultiPolygon
from shapely.geometry.polygon import orient
S='/tmp/claude-0/-home-user/d703d9d6-5d3c-51cb-86b9-f968ea35b486/scratchpad/'
FT=json.load(open(S+'feat_burgundy.json')); FR,KX,SC,oX,oY=FT['FR'],FT['KX'],FT['SC'],FT['oX'],FT['oY']
G=json.load(open(S+'ov/geo.json')); D=json.load(open(S+'reg/rfdump.json'))
def xy2ll(x,y): return ((x-oX)/(KX*SC)+FR['lo0'], FR['la1']-(y-oY)/SC)
def toxy(g): return shapely.transform(g, lambda a: __import__('numpy').column_stack([(a[:,0]-FR['lo0'])*KX*SC+oX,(FR['la1']-a[:,1])*SC+oY]))
# AOI and WIDE in map XY units
parts=[]
for tab in D:
    for c in D[tab]['rf']:
        for r in c['rings']:
            if len(r)>=3: parts.append(Polygon(r).buffer(0))
for tab in G:
    for s,cl,g in G[tab]['geo']:
        if g: parts.append(Point(toxy(Point(g[1],g[0])).coords[0]).buffer(14))
    for ex in G[tab]['ext']:
        for r in ex:
            if len(r)>=3: parts.append(Polygon(r).buffer(0))
core=shapely.union_all([p for p in parts if not p.is_empty])
PAGE=sys.argv[1]
h=G[PAGE]['home']
WIDE=box(h[0]-0.7*h[2],h[1]-0.2*h[3],h[0]+1.7*h[2],h[1]+1.2*h[3])
AOI=core.buffer(16).simplify(1).intersection(WIDE)   # ~3.3 km around every vineyard and village
NEAR=core.buffer(7).simplify(1).intersection(WIDE)   # ~1.5 km: minor streets
OUT=WIDE.difference(AOI)
print('AOI area units2',round(AOI.area),'WIDE',round(WIDE.area))
def load(n,cols=['subtype','class','geometry']):
    t=pq.read_table(S+'ov/%s.parquet'%n,columns=cols)
    return t
def geoms(t):
    return shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
L=collections.defaultdict(list)   # layer -> list of encoded strings
RAW=collections.defaultdict(list)
Z={'a':None,'o':None,'n':None}
STAT=collections.Counter()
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
def run(name,rules):
    t=load(name); gs=toxy(geoms(t)); st=t.column('subtype').to_pylist(); cl=t.column('class').to_pylist()
    tree=None
    for g,s,c in zip(gs,st,cl):
        r=rules(s,c,g)
        if not r: continue
        layer,kind,zones=r
        for zone,geom,tol,mn in zones:
            RAW[(layer,kind,zone,tol,mn)].append(g)
HA=1/(208.2*208.2/1e4)   # 1 ha in units^2
def woods(s,c,g):
    if s=='forest' and g.geom_type in('Polygon','MultiPolygon'):
        return ('W','p',[('a',AOI,0.05,3*HA),('o',OUT,0.25,120*HA)])
def landuse(s,c,g):
    if g.geom_type not in('Polygon','MultiPolygon'): return None
    if c=='vineyard': return ('V','p',[('a',AOI,0.04,1*HA)])
    if s=='residential' or c in('industrial','retail','commercial'):
        return ('U','p',[('a',AOI,0.035,0.8*HA),('o',OUT,0.15,25*HA)])
def water(s,c,g):
    if g.geom_type in('Polygon','MultiPolygon'):
        if c in('swimming_pool','wastewater','sewage','fish_pass'): return None
        return ('A','p',[('a',AOI,0.03,0.3*HA),('o',OUT,0.12,8*HA)])
    if g.geom_type in('LineString','MultiLineString'):
        if s=='river' or c=='canal': return ('S1','l',[('a',AOI,0.02,0),('o',OUT,0.08,0)])
        if s=='stream': return ('S2','l',[('n',NEAR,0.04,1.5)])
def seg(s,c,g):
    if s=='rail':
        if c in ('standard_gauge','high_speed','narrow_gauge'): return ('T','l',[('a',AOI,0.02,0),('o',OUT,0.08,0)])
        return None
    if s!='road': return None
    if c in('motorway','trunk'): return ('R1','l',[('a',AOI,0.02,0),('o',OUT,0.1,0)])
    if c in('primary','secondary'): return ('R2','l',[('a',AOI,0.025,0),('o',OUT,0.1,0)])
    if c=='tertiary': return ('R3','l',[('a',AOI,0.025,0)])
    if c in('residential','unclassified','living_street'): return ('R4','l',[('n',NEAR,0.025,0.5)])
Z={'a':AOI,'o':OUT,'n':NEAR}
for n,f in [('land',woods),('land_use',landuse),('water',water),('segment',seg)]:
    t0=time.time(); run(n,f); print(n,round(time.time()-t0),'s',flush=True)
from shapely.ops import linemerge
for (layer,kind,zone,tol,mn),gs in RAW.items():
    zg=Z[zone]; tr=shapely.STRtree(gs); idx=tr.query(zg,predicate='intersects'); gs=[gs[i] for i in idx]
    if not gs: continue
    if kind=='p':
        u=shapely.union_all([g.buffer(0) for g in gs]).intersection(zg)
        add_poly(layer,u,tol,mn)
    else:
        import numpy as np
        shapely.prepare(zg); arr=shapely.intersection(np.array(gs,dtype=object),zg)
        for u in arr:
            if u is not None and not u.is_empty: add_line(layer,u,tol,mn)
    print(layer,zone,len(gs),STAT[layer],flush=True)
# places
t=pq.read_table(S+'ov/division.parquet').to_pylist(); P=[]
for r in t:
    if r['subtype']!='locality' or r['class'] not in('city','town','village','hamlet'): continue
    g=toxy(wkb.loads(r['geometry'])); 
    if g.geom_type!='Point': g=g.representative_point()
    inA=AOI.contains(g); inW=WIDE.contains(g)
    if not inW: continue
    if r['class']=='hamlet' and not inA: continue
    if r['class']=='village' and not inA and (r['population'] or 0)<400: continue
    nm=(r['names'] or {}).get('primary')
    if nm: P.append([nm,{'city':0,'town':1,'village':2,'hamlet':3}[r['class']],round(g.x,2),round(g.y,2)])
js='const OSMB='+json.dumps({'L':{k:' '.join(v) for k,v in L.items()},'P':P},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(S+'osm_%s.js'%PAGE,'w').write(js)
print({k:len(' '.join(v)) for k,v in L.items()},'places',len(P),'total',len(js))
