# Rhône atlas data (v30; v36 adds the southern Côtes du Rhône): register + cadastre + INAO + BRGM -> raw/stage.pkl
# Usage: python3 process.py <overture dir>   (the folder with division_area.parquet, for the Vacqueyras communes)
# Map units: 100 m; x=(X-800000)/100, y=(6500000-Y)/100, Lambert-93 (EPSG:2154).
import json, collections, sys, os, warnings, re, pickle
warnings.filterwarnings('ignore')
import numpy as np, shapely
from shapely.geometry import Polygon
from shapely.validation import make_valid
from shapely.strtree import STRtree
H=os.path.dirname(os.path.abspath(__file__))+'/'; R=H+'raw/'
OV=sys.argv[1] if len(sys.argv)>1 else None
sys.path.insert(0,H); from domaines import C, APPS, REGIONS, ORDER
def dec(s):
    v=list(map(int,s.split(','))); pts=[]; x=y=0
    for i in range(0,len(v)-1,2): x+=v[i]; y+=v[i+1]; pts.append((x,y))
    return pts
def poly(rs):
    rings=[dec(r) for r in rs.split(' ') if r]; rings=[r for r in rings if len(r)>=3]
    if not rings: return None
    p=Polygon(rings[0],rings[1:])
    if not p.is_valid: p=make_valid(p).buffer(0)
    return p
def mpoly(s):
    ps=[poly(x) for x in s.split(';')]; ps=[p for p in ps if p is not None and not p.is_empty]
    return shapely.union_all(ps) if ps else None
# ---- register (rows: insee;prefix;section;plan;suf;VI;suf m2;parcel m2;right;owner)
# v36: pm_south.json adds every company vine row of départements 07/26/30/84 (for the Côtes du Rhône);
# the two files have their own name lists, so owners are re-indexed into one list N
N=[]; NI={}
vine=collections.defaultdict(lambda:collections.defaultdict(float)); seen={}
for fn in ('pm.json','pm_south.json'):
    if not os.path.exists(R+fn): continue
    PM=json.load(open(R+fn)); loc=[]
    for nm in PM['N']:
        if nm not in NI: NI[nm]=len(N); N.append(nm)
        loc.append(NI[nm])
    for ln in PM['rows'].split('\n'):
        f=ln.split(';')
        if len(f)<10 or f[5]!='VI': continue
        idu=f[0]+(f[1] or '000').zfill(3)+f[2].zfill(2)+f[3]; ow=loc[int(f[9])]
        k=(idu,f[4],ow)      # the same sub-plot is listed once per right (owner, usufruct...): count it once
        if k in seen: continue
        seen[k]=1; vine[idu][ow]+=float(f[6] or 0)
    del PM
print('vine parcels in register',len(vine))
CAD=json.load(open(R+'cad.json'))
if os.path.exists(R+'cad_south.json'): CAD.update(json.load(open(R+'cad_south.json')))
G={}
for idu,e in CAD.items():
    cont,geo=e.split('|',1); g=mpoly(geo)
    if g is not None: G[idu]=(int(cont) if cont.isdigit() else round(g.area),g)
print('geometries',len(G),'missing',sum(1 for k in vine if k not in G))
own2ch={}
for ci,c in enumerate(C):
    for nm,how in c['reg']:
        hits=[i for i,k in enumerate(N) if '|'.join(k.split('|')[:2])==nm]
        if not hits: print('!! no register name',nm)
        for i in hits: own2ch.setdefault(i,[]).append((ci,how,c.get('com')))
# ---- AOC (exact denominations)
AO=collections.defaultdict(list)
for ln in open(R+'aoc.txt',encoding='utf8'):
    dn,g=ln.rstrip('\n').split('|',1); dn=dn.split(','); geom=mpoly(g)
    if geom is None: continue
    for a in APPS:
        if a[3] and a[3] in dn: AO[a[0]].append(geom)
# v36: the Côtes du Rhône, southern part only (features south of Y=6,400,000, Montélimar's latitude),
# from raw/cdr.txt (every IGN feature whose denominations include it, coordinates rounded to 5 m)
if os.path.exists(R+'cdr.txt'):
    for ln in open(R+'cdr.txt',encoding='utf8'):
        dn,g=ln.rstrip('\n').split('|',1)
        if 'Côtes du Rhône' not in dn.split(','): continue
        v=g.split(',',2)
        if int(v[1])>=6400000: continue
        geom=mpoly(g)
        if geom is not None: AO['cdr'].append(geom)
AOC={k:shapely.union_all(v).buffer(0) for k,v in AO.items()}
if 'cdr' in AOC:   # a feature can be a multipolygon reaching into the north: keep only the part south of the line
    AOC['cdr']=AOC['cdr'].intersection(shapely.box(700000,6000000,1000000,6400000)).buffer(0)
# Vacqueyras is missing from the IGN layer: its land is the vines of Vacqueyras and Sarrians communes
# outside Gigondas and Beaumes-de-Venise (an approximation, said so on the page)
VCOM={}
if OV:
    import pyarrow.parquet as pq
    from pyproj import Transformer
    T=Transformer.from_crs(4326,2154,always_xy=True)
    t=pq.read_table(OV+'/division_area.parquet',columns=['subtype','names','geometry'])
    for s,nm,g in zip(t.column('subtype').to_pylist(),t.column('names').to_pylist(),t.column('geometry').to_pylist()):
        p=(nm or {}).get('primary')
        if s=='locality' and p in ('Vacqueyras','Sarrians'):
            gg=shapely.from_wkb(g); VCOM[p]=shapely.transform(gg,lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
    pickle.dump(VCOM,open(R+'vcom.pkl','wb'))
elif os.path.exists(R+'vcom.pkl'): VCOM=pickle.load(open(R+'vcom.pkl','rb'))
# Courthezon's part of Chateauneuf-du-Pape is also missing from the IGN layer: approximate it as
# the commune west of the A7 motorway (an approximation, said so on the page)
CDPX=None
if OV:
    t=pq.read_table(OV+'/segment.parquet',columns=['class','geometry'])
    cos=[g for s,nm,g in zip(*[pq.read_table(OV+'/division_area.parquet',columns=['subtype','names','geometry']).column(c).to_pylist() for c in ('subtype','names','geometry')]) if s=='locality' and (nm or {}).get('primary')=='Courthézon']
    if cos:
        CO=shapely.transform(shapely.from_wkb(cos[0]),lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
        mw=[shapely.transform(shapely.from_wkb(g),lambda a: np.column_stack(T.transform(a[:,0],a[:,1]))) for c,g in zip(t.column('class').to_pylist(),t.column('geometry').to_pylist()) if c=='motorway']
        mw=[m for m in mw if m.distance(CO)<3000]
        cut=CO.difference(shapely.union_all(mw).buffer(15))
        parts=sorted(getattr(cut,'geoms',[cut]),key=lambda p:-p.area)
        CDPX=min(parts[:2],key=lambda p:p.centroid.x)   # the western of the two big pieces
    pickle.dump(CDPX,open(R+'cdpx.pkl','wb'))
elif os.path.exists(R+'cdpx.pkl'): CDPX=pickle.load(open(R+'cdpx.pkl','rb'))
if CDPX is not None and 'chateauneuf' in AOC: AOC['chateauneuf']=AOC['chateauneuf'].union(CDPX).buffer(0)
for k,v in AOC.items(): print('AOC',k,round(v.area/1e4),'ha')
# ---- geology (BRGM BD Charm-50: notation|description|c|m|j|n|sheet|rings, shapefile ring orientation)
GE=[]
for ln in open(R+'geol.txt',encoding='utf8'):
    p=ln.rstrip('\n').split('|')
    outs=[];holes=[]
    for r in p[7].split(' '):
        if not r: continue
        pts=dec(r)
        if len(pts)<3: continue
        pr=Polygon(pts)
        if not pr.is_valid: pr=pr.buffer(0)
        if pr.is_empty: continue
        x=[q[0] for q in pts]; y=[q[1] for q in pts]
        s2=sum(x[i]*y[(i+1)%len(pts)]-x[(i+1)%len(pts)]*y[i] for i in range(len(pts)))
        (outs if s2<0 else holes).append(pr)
    if not outs: outs,holes=holes,[]
    if not outs: continue
    g=shapely.union_all(outs)
    if holes: g=g.difference(shapely.union_all(holes))
    g=g.buffer(0)
    if g.is_empty: continue
    GE.append(dict(nt=p[0],ds=p[1],g=g))
print('geology polys',len(GE))
gtree=STRtree([e['g'] for e in GE])
# ---- plots (each appellation split into parts in a tree: the Côtes du Rhône is too big to intersect whole)
AT={}
for k,v in AOC.items():
    parts=[q for q in getattr(v,'geoms',[v])]; AT[k]=(parts,STRtree(parts))
def inside(g,k):
    parts,t=AT[k]; a=0.0
    for j in t.query(g):
        a+=parts[j].intersection(g).area
        if a>0.5*g.area: return True
    return False
def app_of(idu,g):
    for k in ORDER:
        if k=='vacqueyras':
            if idu[:5] in ('84136','84122') and not any(inside(g,x) for x in ('gigondas','beaumes') if x in AOC):
                if not VCOM or any(g.intersects(v) for v in VCOM.values()): return k
            continue
        if k in AOC and inside(g,k): return k
    return None
plots=[]; other=collections.defaultdict(list); cnt=collections.Counter()
for idu,owners in vine.items():
    if idu not in G: cnt['nogeom']+=1; continue
    cont,g=G[idu]
    chs=[]
    for o,a in owners.items():
        cands=[c for c in own2ch.get(o,[]) if not c[2] or idu[:5] in c[2]]
        if cands: chs.append(((cands[0][0],cands[0][1]),a))
    app=app_of(idu,g)
    if not chs:
        if app: other[app].append(g)
        cnt['other' if app else 'outside']+=1; continue
    (ci,how),a=max(chs,key=lambda t:t[1])
    soil=collections.Counter()
    for j in gtree.query(g):
        ia=GE[j]['g'].intersection(g).area
        if ia>0: soil[j]+=ia
    plots.append(dict(ch=ci,how=how,idu=idu,g=g,vine=min(a,cont),cont=cont,app=app,soil=soil))
    cnt['domaine']+=1
print(cnt)
pickle.dump(dict(plots=plots,other=dict(other),AOC=AOC,GE=GE,VCOM=VCOM,CDPX=CDPX),open(R+'stage.pkl','wb'))
S=collections.defaultdict(lambda:[0,0,collections.Counter()])
for p in plots:
    s=S[p['ch']]; s[0]+=1; s[1]+=p['vine']; s[2][p['app']]+=p['vine']
for ci,c in enumerate(C):
    s=S.get(ci)
    if not s: print('%-44s  -- no plots'%c['name']); continue
    print('%-44s %4d plots %6.1f ha  %s'%(c['name'],s[0],s[1]/1e4,dict((k,round(v/1e4,1)) for k,v in s[2].most_common(4))))
