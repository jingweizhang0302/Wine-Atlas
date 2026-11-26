# Bordeaux atlas data: register + cadastre + INAO + BRGM -> bdx_data.json (map units: 100 m; x=(X-385000)/100, y=(6480000-Y)/100, Lambert-93)
import json, collections, sys, os, warnings, re
warnings.filterwarnings('ignore')
import shapely
from shapely.geometry import Polygon, MultiPolygon, box
from shapely.validation import make_valid
from shapely.strtree import STRtree
H=os.path.dirname(os.path.abspath(__file__))+'/'
R=H+'raw/'
sys.path.insert(0,H); from chateaux import C, APPS, REGIONS
X0,Y1,U=385000,6480000,100.0
def dec(s):
    v=list(map(int,s.split(','))); pts=[]; x=y=0
    for i in range(0,len(v)-1,2): x+=v[i]; y+=v[i+1]; pts.append((x,y))
    return pts
def poly(rs):
    rings=[dec(r) for r in rs.split(' ') if r]
    rings=[r for r in rings if len(r)>=3]
    if not rings: return None
    p=Polygon(rings[0],rings[1:])
    if not p.is_valid: p=make_valid(p).buffer(0)
    return p
def mpoly(s): 
    ps=[poly(x) for x in s.split(';')]; ps=[p for p in ps if p is not None and not p.is_empty]
    return shapely.union_all(ps) if ps else None
# ---- register
PM=json.load(open(R+'pm.json')); N=PM['N']
vine=collections.defaultdict(lambda:collections.defaultdict(float))   # idu -> owner idx -> vine m2
seen={}
for ln in PM['rows'].split('\n'):
    f=ln.split(';')
    if len(f)<10 or f[5]!='VI': continue
    idu='33'+f[0]+(f[1] or '000').zfill(3)+f[2].zfill(2)+f[3]
    k=(idu,f[4],int(f[9]))          # the same sub-plot is listed once per right (owner, usufruct...): count it once
    if k in seen: continue
    seen[k]=1; vine[idu][int(f[9])]+=float(f[6] or 0)
print('vine parcels in register',len(vine))
# ---- cadastre
CAD=json.load(open(R+'cad.json')); G={}
for c,lst in CAD.items():
    for e in lst:
        idu,cont,geo=e.split('|',2); g=mpoly(geo)
        if g is not None: G['33'+idu]=(int(cont) if cont.isdigit() else round(g.area),g)
print('geometries',len(G),'missing',sum(1 for k in vine if k not in G))
# ---- owner name -> château
name_of=lambda i:N[i].split('|')[0]
own2ch={}
for ci,c in enumerate(C):
    for nm,how in c['reg']:
        base=nm.split('|')[0]
        hits=[i for i,k in enumerate(N) if k.split('|')[0]==base]
        if not hits: print('!! no register name',nm)
        for i in hits: own2ch.setdefault(i,[]).append((ci,how,c.get('com')))
# ---- AOC
AO=collections.defaultdict(list)
for ln in open(R+'aoc.txt',encoding='utf8'):
    d,g=ln.rstrip('\n').split('|',1); d=d.split(','); geom=mpoly(g)
    if geom is None: continue
    for a in APPS:
        if a[3] in d: AO[a[0]].append(geom)
AOC={k:shapely.union_all(v).buffer(0) for k,v in AO.items()}
for k,v in AOC.items(): print('AOC',k,round(v.area/1e4),'ha')
ORDER=['pauillac','st-julien','st-estephe','margaux','listrac','moulis','pessac-leognan','barsac','sauternes','st-emilion','pomerol','haut-medoc','graves']
# barsac parcels are also sauternes: barsac listed first wins
# ---- geology
GE=[]
for ln in open(R+'geol.txt',encoding='utf8'):
    p=ln.rstrip('\n').split('|')
    g=mpoly(p[7].replace(' ',' ')) if False else None
    rings=p[7].split(' ')
    ps=[]
    for r in rings:
        pts=dec(r)
        if len(pts)>=3: ps.append(pts)
    if not ps: continue
    # shapefile: rings are outer (cw) / holes (ccw); build via polygonize-like: largest first
    from shapely.geometry.polygon import orient
    outs=[];holes=[]
    for r in ps:
        pr=Polygon(r)
        if not pr.is_valid: pr=pr.buffer(0)
        if pr.is_empty: continue
        # signed area: shapefile outer rings are clockwise -> negative in shapely's convention
        sa=shapely.area(Polygon(r)) ; 
        x=[q[0] for q in r]; y=[q[1] for q in r]
        s2=sum(x[i]*y[(i+1)%len(r)]-x[(i+1)%len(r)]*y[i] for i in range(len(r)))
        (outs if s2<0 else holes).append(pr)
    if not outs: outs,holes=holes,[]
    g=shapely.union_all(outs)
    if holes: g=g.difference(shapely.union_all(holes))
    g=g.buffer(0)
    if g.is_empty: continue
    GE.append(dict(nt=p[0],ds=p[1],cmyk=[int(float(x or 0)) for x in p[2:6]],g=g))
print('geology polys',len(GE))
gtree=STRtree([e['g'] for e in GE])
# soil families
def fam(nt,ds):
    n=nt.replace(' ','')
    if re.match(r'^(Fu|Fv|Fw|Fx)',n): 
        age='Günz' if ('Gunz' in ds or 'Günz' in ds) else ('Mindel' if 'Mindel' in ds else ('Riss' if 'Riss' in ds else ('Donau' if 'Donau' in ds else '')))
        return 'gravel','Garonne gravel terrace'+(' ('+age+')' if age else '')
    if n.startswith('Fy') or n.startswith('Fz') or n.startswith('FM') or n.startswith('Fy3'): return 'alluv','Recent alluvium / palus'
    if n.startswith('Ft') or n.startswith('Fq'): return 'gravel','Old gravel and sand (Sadirac type)'
    if re.match(r'^(CF|C|SC|NF|Œ|OE)',n): return 'colluv','Colluvium (slope wash)'
    if 'Astéries' in ds: return 'lime','Asteriated limestone (Calcaire à Astéries)'
    if re.match(r'^(g1-C|g1-As|g1-Ar|e7a-Ce|e7b-C|m1|m2|g2-C|g1-Cmo|e7a-P)',n) or ds.lower().startswith('calcaire') or 'calcaire' in ds.split(':')[0].lower(): return 'lime','Limestone'
    if 'Molasse' in ds or 'molasse' in ds or n.startswith('e7-g1') or n.startswith('g1-A') or n.startswith('g2-A') or n.startswith('e6'): return 'clay','Clay and sand molasse'
    if 'Marne' in ds or 'marne' in ds.split(':')[0].lower(): return 'clay','Marl'
    if 'able' in ds.split(':')[0]: return 'sand','Sand'
    return 'other','Other'
for e in GE: e['fk'],e['fl']=fam(e['nt'],e['ds'])
# ---- plots
plots=[]   # dict(ch, idu, g, vine_m2, app, soil:[(nt, share)])
other=collections.defaultdict(list)   # app -> geometries of other company vines
cnt=collections.Counter()
for idu,owners in vine.items():
    if idu not in G: cnt['nogeom']+=1; continue
    cont,g=G[idu]
    tot=sum(owners.values())
    # château owner(s)
    # a company shared by two châteaux (com set) goes to the one whose commune holds the plot
    chs=[]
    for o,a in owners.items():
        cands=own2ch.get(o,[])
        # v19: a château limited to some communes only takes its company's plots there; the rest are the company's other estates
        cands=[x for x in cands if not x[2] or idu[2:5] in x[2]]
        if cands: chs.append(((cands[0][0],cands[0][1]),a))
    # appellation
    app=None
    for k in ORDER:
        if k in AOC and g.intersection(AOC[k]).area>0.5*g.area: app=k; break
    if not chs:
        if app: other[app].append(g)
        cnt['other']+=1; continue
    (ci,how),a=max(chs,key=lambda t:t[1])
    soil=collections.Counter()
    for j in gtree.query(g):
        ia=GE[j]['g'].intersection(g).area
        if ia>0: soil[j]+=ia
    plots.append(dict(ch=ci,how=how,idu=idu,g=g,vine=min(a,cont),cont=cont,app=app,soil=soil))
    cnt['chateau']+=1
# v21: a château made from one parcel of a sister estate (same company) takes the company's plots next to a neighbour
for ci,c in enumerate(C):
    if not c.get('near'): continue
    nb,dist=c['near']; nbi=[i for i,x in enumerate(C) if x['name']==nb][0]
    NB=shapely.union_all([q['g'] for q in plots if q['ch']==nbi]).buffer(dist)
    sib={i for i,x in enumerate(C) if i!=ci and set(r[0] for r in x['reg'])&set(r[0] for r in c['reg'])}
    for q in plots:
        if q['ch'] in sib and q['g'].intersects(NB): q['ch']=ci; q['how']='o'
    print('near',c['name'],sum(q['vine'] for q in plots if q['ch']==ci)/1e4,'ha')
# v25: estates of one company that the register cannot tell apart (zone=): weighted nearest-place split
from pyproj import Transformer as _T
_tr=_T.from_crs(4326,2154,always_xy=True)
groups=collections.defaultdict(list)
for ci,c in enumerate(C):
    if c.get('zone'): groups[c['zone'][0]].append(ci)
for gname,cis in groups.items():
    pl=[q for q in plots if q['ch'] in cis]
    tot=sum(q['vine'] for q in pl); tgt={ci:C[ci]['zone'][2] for ci in cis}; ts=sum(tgt.values())
    seeds={ci:[_tr.transform(lo,la) for lo,la,_ in C[ci]['zone'][1]] for ci in cis}
    D2={}
    for q in pl:
        c=q['g'].centroid
        D2[id(q)]={ci:min(((c.x-x)**2+(c.y-y)**2)**.5 for x,y in seeds[ci]) for ci in cis}
    w={ci:0.0 for ci in cis}
    for it in range(400):
        got=collections.Counter()
        for q in pl:
            d=D2[id(q)]; k=min(cis,key=lambda ci:d[ci]-w[ci]); got[k]+=q['vine']
        err={ci:tgt[ci]/ts-got[ci]/tot for ci in cis}
        if max(abs(e) for e in err.values())<0.01: break
        for ci in cis: w[ci]+=err[ci]*400
    for q in pl:
        d=D2[id(q)]; q['ch']=min(cis,key=lambda ci:d[ci]-w[ci]); q['how']='o'
    print('zone',gname,round(tot/1e4,1),'ha:',{C[ci]['name']:round(sum(q['vine'] for q in pl if q['ch']==ci)/1e4,1) for ci in cis},'published',tgt)
print(cnt)
import pickle
pickle.dump(dict(plots=plots,other=dict(other),AOC=AOC,GE=GE),open(H+'raw/stage.pkl','wb'))
# summary
S=collections.defaultdict(lambda:[0,0,collections.Counter(),collections.Counter()])
for p in plots:
    s=S[p['ch']]; s[0]+=1; s[1]+=p['vine']; s[2][p['app']]+=p['vine']
    for j,a in p['soil'].items(): s[3][GE[j]['fl']]+=a
for ci,c in enumerate(C):
    s=S.get(ci)
    if not s: print('%-45s  -- no plots'%c['name']); continue
    tot=sum(s[3].values()) or 1
    print('%-45s %4d plots %6.1f ha  app=%s  soil=%s'%(c['name'],s[0],s[1]/1e4,dict((k,round(v/1e4,1)) for k,v in s[2].most_common(3)),', '.join('%s %d%%'%(k,100*v/tot) for k,v in s[3].most_common(3))))
