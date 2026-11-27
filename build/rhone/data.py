# Rhône atlas (v30): stage.pkl + DEM + Overture vineyards -> rh_data.js (const RHX=...)
# Usage: python3 data.py <dem dir> <overture dir> <north|south>
# v36: one run per region, for the two pages (nrhone.html, srhone.html) -> rh_<region>.js and raw/frame_<region>.json.
# A domaine is on its home appellation's page; its vines in the other region are summed in "xa" (not drawn).
# Same output shape as build/bordeaux/data.py, so page.js reads it the same way.
import json, sys, math, re, pickle, collections, warnings, os
warnings.filterwarnings('ignore')
import numpy as np, shapely, tifffile
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; DEM=sys.argv[1]; OV=sys.argv[2]; RK=sys.argv[3]
sys.path.insert(0,H); from domaines import C as CALL, APPS as APPALL, REGIONS as REGALL, MISSING as MISSALL
st=pickle.load(open(H+'raw/stage.pkl','rb')); AOC=st['AOC']; GE=st['GE']; VCOM=st['VCOM']
APPS=[a for a in APPALL if a[2]==RK]; RKEYS={a[0] for a in APPS}; REGIONS=[r for r in REGALL if r[0]==RK]
AOC={k:v for k,v in AOC.items() if k in RKEYS}
ARG={a[0]:a[2] for a in APPALL}
def in_reg(p):   # a plot outside every appellation goes by latitude (the north/south line used for the Côtes du Rhône)
    if p['app']: return ARG[p['app']]==RK
    return (p['g'].centroid.y<6400000)==(RK=='south')
# v36: a domaine from the other region with vines here (at least 0.3 ha in this page's appellations) is listed
# here too, under its largest appellation on this page; "ho" on its record names its home appellation
_vis=collections.defaultdict(collections.Counter)
for p in st['plots']:
    if p['app'] in RKEYS and ARG[CALL[p['ch']]['app']]!=RK: _vis[p['ch']][p['app']]+=p['vine']
CI=[ci for ci,c in enumerate(CALL) if ARG[c['app']]==RK or sum(_vis[ci].values())>=3000]; CMAP={ci:i for i,ci in enumerate(CI)}
C=[CALL[ci] if ARG[CALL[ci]['app']]==RK else dict(CALL[ci],app=_vis[ci].most_common(1)[0][0],home=CALL[ci]['app']) for ci in CI]
allplots=st['plots']; plots=[dict(p,ch=CMAP[p['ch']]) for p in allplots if p['ch'] in CMAP and in_reg(p)]
xplots=[dict(p,ch=CMAP[p['ch']]) for p in allplots if p['ch'] in CMAP and not in_reg(p)]
other={k:list(v) for k,v in st['other'].items() if k in RKEYS}
MISSING=[m for m in MISSALL if any(a[1].startswith(re.match(r'^(.*) \((.*)\)$',m).group(2)) for a in APPS)]
# vines of the other page's domaines on this page's land are shown as other companies' vines
for p in allplots:
    if p['ch'] not in CMAP and p['app'] in RKEYS: other.setdefault(p['app'],[]).append(p['g'])
print(RK,len(C),'domaines',len(plots),'plots',len(xplots),'plots in the other region',flush=True)
TU=lambda g: shapely.affinity.affine_transform(g,[0.01,0,0,-0.01,-8000,65000])   # L93 m -> map units
inv=Transformer.from_crs(2154,4326,always_xy=True); T=Transformer.from_crs(4326,2154,always_xy=True)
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
# ---------- Overture vineyards (for Vacqueyras's area and the "owner not public" vines)
import pyarrow.parquet as pq
t=pq.read_table(OV+'/land_use.parquet',columns=['class','geometry'])
cl=np.array(t.column('class').to_pylist(),dtype=object)=='vineyard'
vg=shapely.from_wkb(t.column('geometry').filter(cl).to_numpy(zero_copy_only=False)); del t
vg=shapely.transform(vg,lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
_bx=shapely.box(*shapely.union_all([shapely.box(*v.bounds) for v in AOC.values()]).buffer(5000).bounds)
vg=vg[shapely.intersects(vg,_bx)]
vg=np.array([g.buffer(0) for g in vg],dtype=object); tree=shapely.STRtree(vg)
# Vacqueyras is not in the IGN layer: its area here is the vineyard of Vacqueyras and Sarrians communes
# (OpenStreetMap, plus the register's plots there) outside Gigondas and Beaumes-de-Venise. Approximate.
if 'vacqueyras' in RKEYS and 'vacqueyras' not in AOC and VCOM:
    com=shapely.union_all(list(VCOM.values()))
    idx=tree.query(com,predicate='intersects')
    v=shapely.union_all([vg[i] for i in idx]+[p['g'] for p in plots if p['app']=='vacqueyras']+other.get('vacqueyras',[])).intersection(com)
    for k in ('gigondas','beaumes'): v=v.difference(AOC[k])
    AOC['vacqueyras']=v.buffer(0)
    print('vacqueyras area (approx.)',round(v.area/1e4),'ha')
# Châteauneuf: the Courthézon stand-in (process.py) is the whole commune west of the A7; for the drawn area
# and its hectares keep only its vineyard (OpenStreetMap plus the register's plots there)
CDPX=st.get('CDPX')
if CDPX is not None and 'chateauneuf' in AOC:
    idx=tree.query(CDPX,predicate='intersects')
    cv=shapely.union_all([vg[i] for i in idx]+[p['g'] for p in plots if p['app']=='chateauneuf']+other.get('chateauneuf',[])).intersection(CDPX)
    AOC['chateauneuf']=AOC['chateauneuf'].difference(CDPX).union(cv.buffer(20).buffer(-20)).buffer(0)
    print('chateauneuf with Courthezon vineyard',round(AOC['chateauneuf'].area/1e4),'ha')
APPROX={'cdr':"Only the southern part of the Côtes du Rhône is drawn (the regional appellation also reaches into the north). Its delimited area takes in much more land than is planted; the vines inside it that sit in a cru are counted in that cru.",
        'vacqueyras':'This appellation is missing from the official map layer, so its area here is the vineyard of Vacqueyras and Sarrians communes outside Gigondas and Beaumes-de-Venise, an approximation.',
        'chateauneuf':"The official map layer leaves out Courthézon's share of the appellation, so that part is drawn as the vineyard of the commune west of the A7 motorway, an approximation. Sorgues's small share is left out."}
# ---------- soil classes
SOIL=[
 ('gr','Granite and granite sand'),
 ('sc','Schist and gneiss'),
 ('pe','Rolled pebbles and old terraces'),
 ('lo','Loess'),
 ('li','Limestone'),
 ('sa','Sand and sandstone (safres)'),
 ('cl','Marl and clay'),
 ('al','Recent alluvium'),
 ('co','Colluvium and scree'),
]
SK={k:i for i,(k,_) in enumerate(SOIL)}
def soil_of(nt,ds):
    n=nt.replace(' ',''); d=ds.lower()
    if 'loess' in d or n.startswith('OE'): return 'lo'
    if re.match(r'^(C|E[bz])',n) or 'colluvion' in d or 'éboulis' in d: return 'co'
    if re.match(r'^F(y|z)',n): return 'al'
    if re.match(r'^(F[uvwx]|RQ)',n) or re.search(r'cailloutis|galets|conglom',d): return 'pe'
    if re.search(r'granit|monzogran|granodior',d) or 'ã' in n: return 'gr'
    if re.search(r'schiste|gneiss|leptyn|anatex|migmat|micaschist',d): return 'sc'
    i,j=d.find('calcaire'),d.find('marne')
    if i>=0 and (j<0 or i<j): return 'li'
    if re.search(r'sable|grès|safre|molasse',d) and (j<0 or re.search(r'sable|grès|safre',d).start()<j): return 'sa'
    return 'cl'
UNITS=[]; UI={}
for e in GE:
    e['sk']=soil_of(e['nt'],e['ds'])
    k=(e['nt'],e['ds'])
    if k not in UI: UI[k]=len(UNITS); UNITS.append([e['nt'],e['ds'],SK[e['sk']]])
    e['ui']=UI[k]
# ---------- DEM (Copernicus GLO-30 tiles, east of Greenwich)
tiles={}
def tile(k):
    if k not in tiles:
        n='Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM'%(k[0],k[1])
        tiles[k]=tifffile.imread(DEM+'/'+n+'.tif',key=0).astype('f4')
    return tiles[k]
def zat(X,Y):
    lo,la=inv.transform(np.asarray(X),np.asarray(Y)); lo=np.asarray(lo); la=np.asarray(la); z=np.zeros(lo.shape,'f4')
    for k in set(zip(np.floor(la).astype(int),np.floor(lo).astype(int))):
        a=tile(k); m=(np.floor(la)==k[0])&(np.floor(lo)==k[1]); nr,nc=a.shape
        r=(k[0]+1-la[m])*nr-0.5; c=(lo[m]-k[1])*nc-0.5
        r0=np.clip(np.floor(r).astype(int),0,nr-2); c0=np.clip(np.floor(c).astype(int),0,nc-2); fr=r-r0; fc=c-c0
        z[m]=a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
    return z
def terrain(g):
    x0,y0,x1,y1=g.bounds; step=10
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
# ---------- domaines
byc=collections.defaultdict(list)
for p in plots: byc[p['ch']].append(p)
APPK={a[0]:i for i,a in enumerate(APPS)}
CH=[]; PL=[]
xbyc=collections.defaultdict(list)
for p in xplots: xbyc[p['ch']].append(p)
ANAME={a[0]:a[1] for a in APPALL}
for ci,c in enumerate(C):
    ps=byc.get(ci,[])
    soil=collections.Counter(); units=collections.Counter(); appha=collections.Counter(); ha=0
    xa=collections.Counter()
    for p in xbyc.get(ci,[]): xa[p['app']]+=p['vine']
    for p in ps:
        ha+=p['vine']; appha[p['app']]+=p['vine']
        tot=sum(p['soil'].values()) or 1
        for j,a in p['soil'].items():
            soil[GE[j]['sk']]+=p['vine']*a/tot; units[GE[j]['ui']]+=p['vine']*a/tot
        dom=max(p['soil'].items(),key=lambda t:t[1])[0] if p['soil'] else None
        e=enc(TU(p['g']),0.004)
        if e: PL.append([ci,round(p['vine']/1e4,3),GE[dom]['ui'] if dom is not None else -1,p['idu'][2:],e,p['how']=='o' and 1 or 0,APPK.get(p['app'],-1)])
    rec=dict(ho=ANAME[c['home']] if c.get('home') else '',n=c['name'],a=APPK[c['app']],c=c['cls'],note=c['note'],split=0,zp=[],zha=0,aka=c.get('aka',[]),lab=c.get('lab') or '',reg=[[r[0].split('|')[0],r[1]] for r in c['reg']],ha=round(ha/1e4,2),np=len(ps),
             soil=[[SK[k],round(v/1e4,2)] for k,v in soil.most_common()],units=[[u,round(v/1e4,2)] for u,v in units.most_common(6)],
             apps=[[APPK[k] if k in APPK else -1,round(v/1e4,2)] for k,v in appha.most_common()],
             xa=[[ANAME.get(k,'land outside the appellations'),round(v/1e4,2)] for k,v in xa.most_common() if v>=100])
    if ps:
        # the label and the "largest block" are taken in the domaine's home appellation where it has vines there
        home=[p for p in ps if p['app']==c['app']] or ps
        U=shapely.union_all([p['g'].buffer(6) for p in ps]).buffer(-6)
        UH=shapely.union_all([p['g'].buffer(6) for p in home]).buffer(-6)
        blocks=sorted(getattr(UH,'geoms',[UH]),key=lambda q:-q.area)
        big=blocks[0]; pt=TU(big.representative_point())
        rec['xy']=[round(pt.x,2),round(pt.y,2)]
        rec['bb']=[round(v,2) for v in TU(UH).bounds]; rec['bba']=[round(v,2) for v in TU(U).bounds]
        rec['ter']=terrain(big); rec['blk']=round(sum(p['vine'] for p in ps if p['g'].representative_point().within(big.buffer(1)))/1e4,1)
    CH.append(rec)
    print('%-44s %6.1f ha %s'%(c['name'],ha/1e4,(rec.get('ter') or {}).get('grade')))
print('--','# ---------- appellations',flush=True)
# ---------- appellations
AP=[]
for i,(k,nm,rg,den) in enumerate(APPS):
    g=TU(AOC[k]); b=g.bounds
    E=AOC[k].simplify(10).buffer(350,quad_segs=3).buffer(-300,quad_segs=3)   # simplified first: the Côtes du Rhône is too big to buffer at full detail
    E=shapely.Polygon(E.exterior) if E.geom_type=='Polygon' else shapely.MultiPolygon([shapely.Polygon(q.exterior) for q in E.geoms if q.area>2e5])
    AP.append(dict(k=k,n=nm,r=rg,ha=round(AOC[k].area/1e4),bb=[round(v,1) for v in b],g=enc(TU(E),0.08,0.05),ax=APPROX.get(k,'')))
RG=[]
for rk,rn in REGIONS:
    ks=[k for (k,nm,rg,den) in APPS if rg==rk]
    U=shapely.union_all([AOC[k].simplify(20).buffer(1500,quad_segs=3) for k in ks]).buffer(-1200,quad_segs=3)
    U=shapely.union_all([q for q in getattr(U,'geoms',[U])])
    lp=TU(U.centroid); g=TU(U)
    RG.append(dict(k=rk,n=rn,ha=round(U.area/1e4),bb=[round(v,1) for v in g.bounds],xy=[round(lp.x,1),round(lp.y,1)],g=enc(g,0.1,0.3)))
print('--','# other companies',flush=True)
# other companies' vines (grey) per appellation
OTH={}; OTHHA={}
for k,gs in other.items():
    if k is None: continue
    OTHHA[k]=round(sum(g.area for g in gs)/1e4,1)
    OTH[k]=enc(TU(shapely.union_all([g.buffer(0.5) for g in gs]).buffer(-0.5)),0.01,0.002)
print('--','# vines with no public',flush=True)
# vines with no public owner: OSM vineyards inside the appellations, minus every company plot (hatched)
allco=shapely.union_all([p['g'] for p in plots]+[g for gs in other.values() for g in gs]).buffer(4)
UNK={}; UNKHA={}
for k in AOC:
    zone=AOC[k]
    if k=='st-joseph':   # its delimited area is mostly unplanted hillside: only near the planted plots
        zone=shapely.union_all([p['g'] for p in plots if p['app']==k]+other.get(k,[])).buffer(1200).intersection(zone)
    idx=tree.query(zone,predicate='intersects'); v=shapely.union_all([vg[i] for i in idx]).intersection(zone).difference(allco)
    v=v.buffer(-3).buffer(3)
    UNKHA[k]=round(v.area/1e4,1); UNK[k]=enc(TU(v),0.02,0.03); print('unknown vines',k,round(v.area/1e4),'ha')
print('--','# ---------- geology',flush=True)
# ---------- geology layer (clipped near the appellations)
zone=shapely.union_all([AOC[k].simplify(20) for k in AOC]+[p['g'] for p in plots]).buffer(800,quad_segs=3)
GL=[]
for e in GE:
    g=e['g'].intersection(zone)
    if g.is_empty: continue
    s=enc(TU(g),0.05,0.02)
    if s: GL.append([e['ui'],s])
V=json.load(open(H+'vint_rh.json')); V.setdefault('notes',{})
# ---------- wine facts (our estimates, see wineinfo.py) and production estimates
from wineinfo import T as WT, YIELD, YDEF
SC=json.load(open(H+'raw/we_scores.json')) if os.path.exists(H+'raw/we_scores.json') else {}
for c,rec in zip(C,CH):
    t=WT.get(c['name']); assert t is not None, 'no wine facts for '+c['name']
    rec['w']=dict(t=c['cls'],gv=t[0],p=t[1],gb=t[2])
    if SC.get(c['name']): rec['w']['sc']=SC[c['name']]   # Wine Enthusiast scores by vintage, keyed by domaine
    tb=0
    for ai,h in rec['apps']: tb+=h*YIELD.get(APPS[ai][0] if ai>=0 else '',YDEF)*133
    rec['w']['tb']=int(round(tb,-3)) if rec['np'] and tb>=1000 else None
chha=collections.Counter()
for rec in CH:
    for ai,ha in rec['apps']:
        if ai>=0: chha[ai]+=ha
for i,(k,nm,rg,den) in enumerate(APPS):
    m=chha[i]+OTHHA.get(k,0)+UNKHA.get(k,0)
    AP[i]['mha']=round(m); AP[i]['bot']=int(round(m*YIELD.get(k,YDEF)*133,-4)) if m else None
MS=[]
for s in MISSING:
    m=re.match(r'^(.*) \((.*)\)$',s); nm,ap=m.group(1),m.group(2)
    ai=next((i for i,a in enumerate(APPS) if a[1].startswith(ap)),-1); MS.append([nm,ai])
# frame: the region's appellations
fr=TU(shapely.union_all([AOC[k] for k in AOC])).bounds
json.dump({'frame':list(fr)},open(H+'raw/frame_%s.json'%RK,'w'))
OUT=dict(regions=REGIONS,rg=RG,apps=AP,ch=CH,plots=PL,soil=SOIL,units=UNITS,other=OTH,unk=UNK,othha=OTHHA,unkha=UNKHA,geol=GL,vint=V,missing=MS,frame=list(fr))
js='const RHX='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'rh_%s.js'%RK,'w').write(js)
sk=collections.Counter()
for rec in CH:
    for k,v in rec['soil']: sk[SOIL[k][0]]+=v
print('soil',dict(sk.most_common()))
print({k:len(json.dumps(v,ensure_ascii=False)) for k,v in OUT.items()},'total',len(js))
