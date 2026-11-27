# Jura atlas data: register + cadastre + INAO + BRGM -> raw/stage.pkl
# Lambert-93 metres throughout; map units (100 m) are made in data.py.
import json, collections, sys, os, warnings, re, pickle
warnings.filterwarnings('ignore')
import numpy as np, shapely
from shapely.geometry import Polygon
from shapely.validation import make_valid
from shapely.strtree import STRtree
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'
R=H+'raw/'
sys.path.insert(0,H); from domaines import C, APPS, REGIONS, BANDS
T=Transformer.from_crs(4326,2154,always_xy=True); INV=Transformer.from_crs(2154,4326,always_xy=True)
def dec(s,q=1):
    v=list(map(int,s.split(','))); pts=[]; x=y=0
    for i in range(0,len(v)-1,2): x+=v[i]; y+=v[i+1]; pts.append((x*q,y*q))
    return pts
def mkpoly(rings):
    rings=[r for r in rings if len(r)>=3]
    if not rings: return None
    p=Polygon(rings[0],rings[1:])
    if not p.is_valid: p=make_valid(p).buffer(0)
    return p
# ---- register (one row per right on a sub-plot; count each sub-plot once per owner)
PM=json.load(open(R+'pm.json')); N=PM['N']
vine=collections.defaultdict(lambda:collections.defaultdict(float)); seen=set()
for ln in PM['rows'].split('\n'):
    f=ln.split(';')
    if len(f)<10 or f[5]!='VI': continue
    idu=f[0]+(f[1] or '000').zfill(3)+f[2].replace(' ','0').zfill(2)+f[3]
    k=(idu,f[4],int(f[9]))
    if k in seen: continue
    seen.add(k); vine[idu][int(f[9])]+=float(f[6] or 0)
print('vine parcels in register',len(vine))
# ---- cadastre (lon/lat x1e6, delta coded) -> L93
CAD=json.load(open(R+'cad_ll.json')); G={}
for c,lst in CAD.items():
    for e in lst:
        idu,cont,geo=e.split('|',2); ps=[]
        for poly in geo.split(';'):
            rings=[]
            for r in poly.split(' '):
                pts=np.array(dec(r),dtype=float)/1e6
                X,Y=T.transform(pts[:,0],pts[:,1]); rings.append(list(zip(X,Y)))
            p=mkpoly(rings)
            if p is not None and not p.is_empty: ps.append(p)
        if ps: G[c+idu]=(int(cont) if cont.isdigit() else 0, shapely.union_all(ps))
print('geometries',len(G),'missing',sum(1 for k in vine if k not in G))
# ---- owner name -> domaine
own2d={}
for di,dm in enumerate(C):
    for nm,how in dm['reg']:
        hits=[i for i,k in enumerate(N) if k.split('|')[0]==nm]
        if not hits: print('!! no register name',nm)
        for i in hits: own2d.setdefault(i,[]).append((di,how))
# ---- AOC: each INAO polygon, with its denominations; Côtes du Jura polygons go to a sector by latitude
AOCP=collections.defaultdict(list)
def sector(g):
    lat=INV.transform(g.centroid.x,g.centroid.y)[1]
    for i,(k,top) in enumerate(BANDS):
        nxt=BANDS[i+1][1] if i+1<len(BANDS) else -99
        if lat<top and lat>=nxt: return k
    return BANDS[-1][0]
for ln in open(R+'aoc.txt',encoding='utf8'):
    dd,g=ln.rstrip('\n').split('|',1); dd=dd.split(',')
    ps=[mkpoly([dec(r) for r in poly.split(' ')]) for poly in g.split(';')]; ps=[p for p in ps if p is not None and not p.is_empty]
    if not ps: continue
    geom=shapely.union_all(ps)
    if 'Arbois Pupillin' in dd: AOCP['pupillin'].append(geom)
    elif 'Arbois' in dd: AOCP['arbois'].append(geom)
    if 'Château-Chalon' in dd: AOCP['chalon'].append(geom)
    if "L'Etoile" in dd: AOCP['etoile'].append(geom)
    if 'Côtes du Jura' in dd and 'Arbois' not in dd and 'Château-Chalon' not in dd and "L'Etoile" not in dd: AOCP[sector(geom)].append(geom)
AOC={k:shapely.union_all(v).buffer(0) for k,v in AOCP.items()}
for k,v in AOC.items(): print('AOC',k,len(AOCP[k]),'polygons',round(v.area/1e4),'ha')
ORDER=['chalon','etoile','pupillin','arbois','cdj-nord','cdj-seille','cdj-lons','cdj-sud']
# ---- geology (8 m grid, delta coded, L93)
GJ=json.load(open(R+'geol.json')); Q=GJ['Q']; GE=[]
for row in GJ['rows']:
    u,idx,rings=row.split('|',2)
    outs=[];holes=[]
    for r in rings.split(' '):
        pts=dec(r,Q)
        if len(pts)<3: continue
        pr=Polygon(pts)
        if not pr.is_valid: pr=pr.buffer(0)
        if pr.is_empty: continue
        x=[q[0] for q in pts]; y=[q[1] for q in pts]
        s2=sum(x[i]*y[(i+1)%len(pts)]-x[(i+1)%len(pts)]*y[i] for i in range(len(pts)))
        (outs if s2<0 else holes).append(pr)   # shapefile: outer rings clockwise
    if not outs: outs,holes=holes,[]
    g=shapely.union_all(outs)
    if holes: g=g.difference(shapely.union_all(holes))
    g=g.buffer(0)
    if g.is_empty: continue
    f=GJ['units'][int(u)].split('|')
    if f[0]=='hydro': continue
    GE.append(dict(nt=f[0],ds=f[1],g=g))
print('geology polys',len(GE))
gtree=STRtree([e['g'] for e in GE])
# ---- plots
plots=[]; other=collections.defaultdict(list); cnt=collections.Counter()
for idu,owners in vine.items():
    if idu not in G: cnt['nogeom']+=1; continue
    cont,g=G[idu]
    ds=[]
    for o,a in owners.items():
        cands=own2d.get(o,[])
        if cands: ds.append((cands[0],a))
    app=None
    for k in ORDER:
        if k in AOC and g.intersection(AOC[k]).area>0.5*g.area: app=k; break
    if not ds:
        if app: other[app].append((g,max(owners.items(),key=lambda t:t[1])[0]))
        cnt['other']+=1; continue
    (di,how),a=max(ds,key=lambda t:t[1])
    soil=collections.Counter()
    for j in gtree.query(g):
        ia=GE[j]['g'].intersection(g).area
        if ia>0: soil[j]+=ia
    plots.append(dict(ch=di,how=how,idu=idu,g=g,vine=min(a,cont or a),cont=cont,app=app,soil=soil))
    cnt['domaine']+=1
print(cnt)
pickle.dump(dict(plots=plots,other=dict(other),AOC=AOC,GE=GE,N=N),open(R+'stage.pkl','wb'))
S=collections.defaultdict(lambda:[0,0,collections.Counter()])
for p in plots:
    s=S[p['ch']]; s[0]+=1; s[1]+=p['vine']; s[2][p['app']]+=p['vine']
for di,dm in enumerate(C):
    s=S.get(di)
    if not s: print('%-40s  -- no plots'%dm['name']); continue
    print('%-40s %4d plots %6.1f ha  %s'%(dm['name'],s[0],s[1]/1e4,dict((k,round(v/1e4,1)) for k,v in s[2].most_common(4))))
oth=collections.Counter()
for k,v in other.items():
    for g,o in v: oth[k]+=g.area
print('other company vines by app',{k:round(v/1e4) for k,v in oth.items()})
