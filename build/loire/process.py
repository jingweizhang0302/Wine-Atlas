# Loire atlas: company land register + cadastre + INAO -> raw/stage.pkl (plots of the atlas domaines, other companies' vines)
# Inputs (fetched through the built-in browser, see the CHANGELOG):
#   raw/pm_<dep>.csv.gz  DGFiP "parcelles des personnes morales" 2026, vine rows only (nature VI), dep 180/370/440/490/580
#   raw/cad_<dep>.txt    Etalab cadastre (IGN Parcellaire Express WFS) for those parcels: idu|contenance|polys (';') of rings (' '),
#                        each ring delta-encoded integer Lambert-93 metres
#   raw/aoc.pkl          from aoc.py
# Usage: python3 process.py           (writes raw/stage.pkl and prints each domaine's plots)
#        python3 process.py --find    (lists register company names that match each domaine's pattern)
import csv, gzip, io, json, collections, sys, os, re, pickle, unicodedata, warnings
warnings.filterwarnings('ignore')
import shapely
from shapely.geometry import Polygon
from shapely.validation import make_valid
H=os.path.dirname(os.path.abspath(__file__))+'/'; R=H+'raw/'
sys.path.insert(0,H); from domaines import C, APPS, REGIONS
DEPS=['180','370','440','490','580']
A=lambda s: unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().upper()
def dec(s):
    v=list(map(int,s.split(','))); pts=[]; x=y=0
    for i in range(0,len(v)-1,2): x+=v[i]; y+=v[i+1]; pts.append((x,y))
    return pts
def mpoly(s):
    ps=[]
    for P in s.split(';'):
        rings=[dec(r) for r in P.split(' ') if r]; rings=[r for r in rings if len(r)>=3]
        if not rings: continue
        p=Polygon(rings[0],rings[1:])
        if not p.is_valid: p=make_valid(p).buffer(0)
        if not p.is_empty: ps.append(p)
    return shapely.union_all(ps) if ps else None
# ---- register: vine sub-plots, owner name -> m2
vine=collections.defaultdict(lambda:collections.defaultdict(float)); seen=set(); names={}
for d in DEPS:
    for r in csv.reader(io.TextIOWrapper(gzip.open(R+'pm_%s.csv.gz'%d),encoding='utf8',errors='replace'),delimiter=';'):
        if len(r)<24 or not r[15].startswith('VI'): continue
        idu=r[0]+r[2]+(r[4] or '000').zfill(3)+r[5].replace(' ','0').zfill(2)+r[6]
        nm=A(r[23]).strip()+'|'+r[22].strip()
        k=(idu,r[14],nm)      # a sub-plot is listed once per right (owner, usufruct...): count it once per owner
        if k in seen: continue
        seen.add(k); vine[idu][nm]+=float(r[16] or 0); names[nm]=1
print('vine parcels in register',len(vine),'owners',len(names))
if '--find' in sys.argv:
    tot=collections.Counter()
    for idu,o in vine.items():
        for n,a in o.items(): tot[n]+=a
    for c in C:
        rx=re.compile(c['pat']); hits=sorted([n for n in tot if rx.search(n.split('|')[0])],key=lambda n:-tot[n])
        print('##',c['name'],'|',c['app']); [print('   %-62s %6.1f ha'%(n,tot[n]/1e4)) for n in hits[:8]]
    sys.exit()
# ---- cadastre
G={}
for d in DEPS:
    for ln in open(R+'cad_%s.txt'%d,encoding='utf8'):
        idu,cont,geo=ln.rstrip('\n').split('|',2); g=mpoly(geo)
        if g is not None: G[idu]=(int(cont) if cont.isdigit() else round(g.area),g)
print('geometries',len(G),'missing',sum(1 for k in vine if k not in G))
AOC=pickle.load(open(R+'aoc.pkl','rb'))
ORDER=['coulee-de-serrant','roche-aux-moines','savennieres','quarts-de-chaume','bonnezeaux','layon','saumur-champigny','saumur','chinon','st-nicolas','bourgueil','vouvray','montlouis','sancerre','pouilly-fume','menetou-salon','muscadet']
from shapely.prepared import prep
AOCP={k:prep(AOC[k]) for k in AOC}
REGAPP={rk:shapely.union_all([AOC[a[0]].simplify(20) for a in APPS if a[2]==rk]).buffer(2000) for rk,_ in REGIONS}
APPREG={a[0]:a[2] for a in APPS}
own2ch={}
for ci,c in enumerate(C):
    for nm,how in c['reg']:
        if nm not in names: print('!! no register name',nm)
        own2ch.setdefault(nm,[]).append((ci,how))
plots=[]; other=collections.defaultdict(list); cnt=collections.Counter()
for idu,owners in vine.items():
    if idu not in G: cnt['nogeom']+=1; continue
    cont,g=G[idu]
    app=None
    for k in ORDER:
        if AOCP[k].intersects(g) and g.intersection(AOC[k]).area>0.5*g.area: app=k; break
    chs=[(own2ch[o][0],a) for o,a in owners.items() if o in own2ch]
    if not chs:
        if app: other[app].append(g)
        cnt['other']+=1; continue
    (ci,how),a=max(chs,key=lambda t:t[1])
    rk=APPREG[C[ci]['app']]
    if not REGAPP[rk].intersects(g): cnt['far']+=1; continue     # a family company's vines in another region: not this domaine's
    plots.append(dict(ch=ci,how=how,idu=idu,g=g,vine=min(a,cont),cont=cont,app=app,soil={}))
    cnt['domaine']+=1
print(cnt)
pickle.dump(dict(plots=plots,other=dict(other)),open(R+'stage.pkl','wb'))
S=collections.defaultdict(lambda:[0,0,collections.Counter()])
for p in plots:
    s=S[p['ch']]; s[0]+=1; s[1]+=p['vine']; s[2][p['app']]+=p['vine']
for ci,c in enumerate(C):
    s=S.get(ci)
    if not s: print('%-52s  -- no plots%s'%(c['name'],'' if not c['reg'] else ' (has register names)')); continue
    print('%-52s %4d plots %6.1f ha  %s'%(c['name'],s[0],s[1]/1e4,dict((k,round(v/1e4,1)) for k,v in s[2].most_common(3))))
