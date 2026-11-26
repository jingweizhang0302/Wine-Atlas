# raw/stage.pkl + DEM + OSM vineyards -> jur_data.js (const JUR=...)
# Usage: python3 data.py <demdir> <overture dir>
# Map units: 100 m; x=(X-870000)/100, y=(6670000-Y)/100 (Lambert-93).
import json, sys, math, re, pickle, collections, warnings, os
warnings.filterwarnings('ignore')
import numpy as np, shapely, tifffile
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; DEM=sys.argv[1]; OV=sys.argv[2]
sys.path.insert(0,H); from domaines import C, APPS, REGIONS
st=pickle.load(open(H+'raw/stage.pkl','rb')); plots=st['plots']; AOC=st['AOC']; GE=st['GE']; other=st['other']
X0,Y1=870000,6670000
TU=lambda g: shapely.affinity.affine_transform(g,[0.01,0,0,-0.01,-X0/100,Y1/100])
inv=Transformer.from_crs(2154,4326,always_xy=True)
COM=json.load(open(H+'raw/communes.json'))
def enc_ring(cs,q=100):
    p=[(round(x*q),round(y*q)) for x,y in cs]; o=[p[0][0],p[0][1]]; px,py=p[0]
    for x,y in p[1:]:
        if x==px and y==py: continue
        o+=[x-px,y-py]; px,py=x,y
    return ','.join(map(str,o)) if len(o)>=6 else None
def enc(g,tol=0.0,minA=0.0):
    if tol: g=g.simplify(tol,preserve_topology=True)
    out=[]
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon' or p.is_empty or p.area<minA: continue
        p=orient(p,1.0); rs=[enc_ring(list(p.exterior.coords)[:-1])]+[enc_ring(list(h.coords)[:-1]) for h in p.interiors]
        rs=[r for r in rs if r]
        if rs: out.append(';'.join(rs))
    return ' '.join(out)
# ---------- soil classes (BRGM 1:50,000, Jura sheets)
SOIL=[
 ('lm','Grey and blue Lias marls'),
 ('lg','Lias limestone and marl (Gryphaea beds)'),
 ('tr','Triassic red and variegated marls (Keuper)'),
 ('jm','Jurassic marls (Callovian–Oxfordian)'),
 ('li','Jurassic limestone'),
 ('co','Scree, colluvium and slope clays'),
 ('br','Bresse sands, clays and gravels'),
 ('al','Alluvium and glacial deposits'),
]
SK={k:i for i,(k,_) in enumerate(SOIL)}
def soil_of(nt):
    n=nt.replace(' ','')
    if re.match(r'^(l1-2)$',n): return 'lg'
    if re.match(r'^(l|lt|l3|l4|l4ab|l4c|l4-j1)$',n): return 'lm'
    if n.startswith('t'): return 'tr'
    if re.match(r'^(j4|j4a|j4c|j4-5|j5a|j5bA)$',n): return 'jm'
    if re.match(r'^(j|n|c)',n): return 'li'
    if re.match(r'^(F|G)',n): return 'al'
    if re.match(r'^(p|m|g|lign)',n): return 'br'
    return 'co'
UNITS=[]; UI={}
for e in GE:
    e['sk']=soil_of(e['nt']); k=(e['nt'],e['ds'])
    if k not in UI: UI[k]=len(UNITS); UNITS.append([e['nt'],e['ds'],SK[e['sk']]])
    e['ui']=UI[k]
# ---------- DEM (Copernicus GLO-30, tiles N46/N47 E005/E006)
tiles={}
def tile(k):
    if k not in tiles:
        n='Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM'%(k[0],k[1])
        tiles[k]=tifffile.imread(DEM+'/'+n+'.tif',key=0).astype('f4')
    return tiles[k]
def zat(X,Y):
    lo,la=inv.transform(np.asarray(X),np.asarray(Y)); lo=np.asarray(lo); la=np.asarray(la); z=np.zeros(lo.shape,'f4')
    for k in set(zip(np.floor(la).astype(int),np.floor(lo).astype(int))):
        a=tile(k); m=(np.floor(la)==k[0])&(np.floor(lo)==k[1]); w=a.shape[1]
        r=(k[0]+1-la[m])*3600-0.5; c=(lo[m]-k[1])*w-0.5
        r0=np.clip(np.floor(r).astype(int),0,3598); c0=np.clip(np.floor(c).astype(int),0,w-2); fr=r-r0; fc=c-c0
        z[m]=a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
    return z
def terrain(g):
    x0,y0,x1,y1=g.bounds; step=8
    xs=np.arange(x0,x1,step); ys=np.arange(y0,y1,step)
    if len(xs)<2 or len(ys)<2: return None
    Xg,Yg=np.meshgrid(xs,ys); pts=shapely.points(Xg.ravel(),Yg.ravel()); m=shapely.contains(g,pts)
    if m.sum()<6: return None
    X=Xg.ravel()[m]; Y=Yg.ravel()[m]; z=zat(X,Y)
    A=np.column_stack([X-X.mean(),Y-Y.mean(),np.ones(len(X))]); (a,b,c),*_=np.linalg.lstsq(A,z,rcond=None)
    gr=math.hypot(a,b); asp=(math.degrees(math.atan2(-a,-b))+360)%360
    ux,uy=(-a/gr,-b/gr) if gr>1e-6 else (0,-1)
    cx,cy=X.mean(),Y.mean(); t=np.arange(-4000,4000,5.0)
    lx=cx+t*ux; ly=cy+t*uy; ins=shapely.contains(g,shapely.points(lx,ly))
    prof=None
    if ins.sum()>=4:
        idx=np.where(ins)[0]; runs=np.split(idx,np.where(np.diff(idx)>1)[0]+1); run=max(runs,key=len)
        tt=t[run]; zz=zat(lx[run],ly[run])
        n=min(28,len(tt)); sel=np.linspace(0,len(tt)-1,n).round().astype(int)
        d=tt[sel]-tt[sel][0]
        prof=dict(len=round(float(tt[-1]-tt[0])),pts=','.join('%d:%.1f'%(round(float(a)),float(b)) for a,b in zip(d,zz[sel])))
    return dict(zmin=round(float(np.percentile(z,2)),1),zmax=round(float(np.percentile(z,98)),1),zmean=round(float(z.mean()),1),grade=round(100*gr,1),asp=None if gr<0.003 else round(asp),prof=prof)
def town(g):
    lo,la=inv.transform(g.centroid.x,g.centroid.y)
    return min(COM.values(),key=lambda c:(c[1]-lo)**2+((c[2]-la)*1.45)**2)[0]
# ---------- producers
byc=collections.defaultdict(list)
for p in plots: byc[p['ch']].append(p)
APPK={a[0]:i for i,a in enumerate(APPS)}
CH=[]; PL=[]
for ci,c in enumerate(C):
    ps=byc.get(ci,[])
    soil=collections.Counter(); units=collections.Counter(); appha=collections.Counter(); towns=collections.Counter(); ha=0
    for p in ps:
        ha+=p['vine']; appha[p['app']]+=p['vine']; towns[town(p['g'])]+=p['vine']
        tot=sum(p['soil'].values()) or 1
        for j,a in p['soil'].items():
            soil[GE[j]['sk']]+=p['vine']*a/tot; units[GE[j]['ui']]+=p['vine']*a/tot
        dom=max(p['soil'].items(),key=lambda t:t[1])[0] if p['soil'] else None
        e=enc(TU(p['g']),0.004)
        if e: PL.append([ci,round(p['vine']/1e4,3),GE[dom]['ui'] if dom is not None else -1,p['idu'],e,p['how']=='o' and 1 or 0,APPK.get(p['app'],-1)])
    rec=dict(n=c['name'],a=APPK[c['app']],c=c['kind'],note=c['note'],aka=c.get('aka',[]),lab=c.get('lab') or '',town=c.get('town',''),pha=c.get('pha'),
             reg=[[r[0],r[1]] for r in c['reg']],ha=round(ha/1e4,2),np=len(ps),
             soil=[[SK[k],round(v/1e4,2)] for k,v in soil.most_common()],units=[[u,round(v/1e4,2)] for u,v in units.most_common(6)],
             apps=[[APPK[k] if k in APPK else -1,round(v/1e4,2)] for k,v in appha.most_common()],
             towns=[[k,round(v/1e4,1)] for k,v in towns.most_common(5)])
    if ps:
        U=shapely.union_all([p['g'].buffer(6) for p in ps]).buffer(-6)
        blocks=sorted(getattr(U,'geoms',[U]),key=lambda q:-q.area)
        big=blocks[0]; pt=TU(big.representative_point())
        rec['xy']=[round(pt.x,2),round(pt.y,2)]
        rec['bb']=[round(v,2) for v in TU(U).bounds]
        rec['ter']=terrain(big); rec['blk']=round(sum(p['vine'] for p in ps if p['g'].representative_point().within(big.buffer(1)))/1e4,1)
    CH.append(rec)
    print('%-40s %6.1f ha %s'%(c['name'],ha/1e4,(rec.get('ter') or {}).get('grade')))
# ---------- appellations: an all-embracing area each, gaps closed
AP=[]
for i,(k,nm,rg,den) in enumerate(APPS):
    E=AOC[k].buffer(150).buffer(-120)
    E=shapely.Polygon(E.exterior) if E.geom_type=='Polygon' else shapely.MultiPolygon([shapely.Polygon(q.exterior) for q in E.geoms if q.area>3e4])
    AOC[k+'_E']=E
    AP.append(dict(k=k,n=nm,r=rg,ha=round(AOC[k].area/1e4),bb=[round(v,1) for v in TU(AOC[k]).bounds],g=enc(TU(E),0.05,0.02)))
# the small appellations sit inside Côtes du Jura's sector areas: cut them out so a sector area never covers them
for i,(k,nm,rg,den) in enumerate(APPS):
    if not k.startswith('cdj'): continue
    E=AOC[k+'_E']
    for k2 in ('arbois','pupillin','chalon','etoile'):
        if k2+'_E' in AOC: E=E.difference(AOC[k2+'_E'].buffer(20))
    AP[i]['g']=enc(TU(E),0.05,0.02)
# sectors: one closed area each (the union of its appellations)
RG=[]
for rk,rn in REGIONS:
    ks=[k for (k,nm,rg,den) in APPS if rg==rk]
    U=shapely.union_all([AOC[k].buffer(500) for k in ks]).buffer(-420)
    RG.append(dict(k=rk,n=rn,U=U))
for i,r in enumerate(RG):   # sectors give way to the ones before them, so they never overlap
    for q in RG[:i]: r['U']=r['U'].difference(q['U'].buffer(30))
for r in RG:
    U=r['U']; core=[AOC[k] for (k,nm,rg,den) in APPS if rg==r['k'] and not k.startswith('cdj')] or [U]
    lp=TU(shapely.union_all(core).representative_point() if r['k']!='sud' else U.representative_point())
    g=TU(U); r.update(ha=round(U.area/1e4),bb=[round(v,1) for v in g.bounds],xy=[round(lp.x,1),round(lp.y,1)],g=enc(g,0.06,0.2)); del r['U']
# ---------- other companies' vines (grey) per appellation
OTH={}; OTHHA={}
for k,gs in other.items():
    if k is None: continue
    OTHHA[k]=round(sum(g.area for g,o in gs)/1e4,1)
    OTH[k]=enc(TU(shapely.union_all([g.buffer(0.5) for g,o in gs]).buffer(-0.5)),0.01,0.002)
# ---------- vines with no public owner: OSM vineyards inside the appellations, minus every company plot
import pyarrow.parquet as pq
t=pq.read_table(OV+'/land_use.parquet',columns=['class','geometry']); T=Transformer.from_crs(4326,2154,always_xy=True)
vg=[g for g,c in zip(shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False)),t.column('class').to_pylist()) if c=='vineyard']
vg=shapely.transform(np.array(vg,dtype=object),lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
tree=shapely.STRtree(vg)
allco=shapely.union_all([p['g'] for p in plots]+[g for gs in other.values() for g,o in gs]).buffer(4)
UNK={}; UNKHA={}; used=None
for k in ORDER if False else [a[0] for a in APPS]:
    zone=AOC[k] if used is None else AOC[k].difference(used)
    used=AOC[k] if used is None else used.union(AOC[k])
    idx=tree.query(zone,predicate='intersects')
    if not len(idx): continue
    v=shapely.union_all([vg[i].buffer(0) for i in idx]).intersection(zone).difference(allco)
    v=v.buffer(-3).buffer(3)
    UNKHA[k]=round(v.area/1e4,1); UNK[k]=enc(TU(v),0.02,0.03); print('owner not public',k,round(v.area/1e4),'ha')
# ---------- geology layer (clipped near the appellations)
zone=shapely.union_all([AOC[k] for (k,nm,rg,den) in APPS]).buffer(600)
GL=[]
for e in GE:
    g=e['g'].intersection(zone)
    if g.is_empty: continue
    s=enc(TU(g),0.05,0.02)
    if s: GL.append([e['ui'],s])
# ---------- wine facts (our estimates, wineinfo.py) and production
from wineinfo import T as WT, YIELD
SC=json.load(open(H+'raw/we_scores.json')) if os.path.exists(H+'raw/we_scores.json') else {}
for c,rec in zip(C,CH):
    t=WT.get(c['name']); assert t is not None, 'no wine facts for '+c['name']
    rec['w']=dict(t=t[0],gv=t[1],p=t[2],gb=t[3])
    if SC.get(c['name']): rec['w']['sc']=SC[c['name']]
    ha=rec['ha'] if rec['np'] else (c.get('pha') or 0)
    rec['w']['tb']=int(round(ha*YIELD*133,-3)) if ha else None
    rec['w']['tbs']='reg' if rec['np'] else ('pub' if ha else None)
chha=collections.Counter()
for rec in CH:
    for ai,ha in rec['apps']:
        if ai>=0: chha[ai]+=ha
for i,(k,nm,rg,den) in enumerate(APPS):
    m=chha[i]+OTHHA.get(k,0)+UNKHA.get(k,0)
    AP[i]['mha']=round(m); AP[i]['bot']=int(round(m*YIELD*133,-4)) if m else None
frame=TU(shapely.union_all([AOC[a[0]] for a in APPS])).bounds
OUT=dict(regions=REGIONS,rg=RG,apps=AP,ch=CH,plots=PL,soil=SOIL,units=UNITS,other=OTH,unk=UNK,othha=OTHHA,unkha=UNKHA,geol=GL,frame=[round(v,2) for v in frame])
js='const JUR='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'jur_data.js','w').write(js)
json.dump({'frame':OUT['frame']},open(H+'raw/frame.json','w'))
print({k:len(json.dumps(v,ensure_ascii=False)) for k,v in OUT.items()},'total',len(js))
