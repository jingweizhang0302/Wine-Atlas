# stage.pkl + DEM + OSM vineyards -> bdx_data.js (const BDX=...)
import json, sys, math, re, pickle, collections, warnings
warnings.filterwarnings('ignore')
import numpy as np, shapely, tifffile
from shapely.geometry import Polygon, MultiPolygon, Point, LineString, box
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=sys.path[0]+'/'; DEM=sys.argv[1]; OV=sys.argv[2]
sys.path.insert(0,H); from chateaux import C, APPS, REGIONS
st=pickle.load(open(H+'raw/stage.pkl','rb')); plots=st['plots']; AOC=st['AOC']; GE=st['GE']; other=st['other']
TU=lambda g: shapely.affinity.affine_transform(g,[0.01,0,0,-0.01,-3850,64800])   # L93 m -> map units
inv=Transformer.from_crs(2154,4326,always_xy=True)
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
# ---------- soil classes
SOIL=[ # key, label, short label for gravel type
 ('g4','Günz gravel (high and very high terraces)'),
 ('g3','Mindel gravel (middle terraces)'),
 ('g2','Riss gravel (low terraces)'),
 ('gs','Sandy gravel and kaolin sands'),
 ('li','Limestone'),
 ('cl','Clay, marl and molasse'),
 ('co','Colluvium (slope wash)'),
 ('al','Recent alluvium and palus'),
 ('sa','Sand'),
]
SK={k:i for i,(k,_) in enumerate(SOIL)}
def soil_of(nt,ds):
    n=nt.replace(' ','')
    if re.match(r'^Fv',n) or re.match(r'^Fu',n): return 'g4'
    if re.match(r'^Fw',n): return 'g3'
    if re.match(r'^Fx',n): return 'g2'
    if re.match(r'^Ft',n) or n in('g1a','e7'): return 'gs'
    if re.match(r'^(FM|Fy|Fz)',n): return 'al'
    if re.match(r'^(CF|C\b|SC)',n): return 'co'
    if re.match(r'^(SL|NF|D)',n): return 'sa'
    if re.match(r'^(g1-As|g1-Ar|g1-Cc|g1-Cmo|g1-C|e7a-Ce|e7a-P|e7b-C|e7b-G|e5|m1|m2|g2-C)',n): return 'li'
    return 'cl'
UNITS=[]; UI={}
for e in GE:
    e['sk']=soil_of(e['nt'],e['ds'])
    k=(e['nt'],e['ds'])
    if k not in UI: UI[k]=len(UNITS); UNITS.append([e['nt'],e['ds'],SK[e['sk']]])
    e['ui']=UI[k]
# ---------- DEM
tiles={}
def tile(k):
    if k not in tiles:
        n='Copernicus_DSM_COG_10_N%02d_00_W%03d_00_DEM'%(k[0],-k[1])
        tiles[k]=tifffile.imread(DEM+'/'+n+'.tif',key=0).astype('f4')
    return tiles[k]
def zat(X,Y):
    lo,la=inv.transform(np.asarray(X),np.asarray(Y)); lo=np.asarray(lo); la=np.asarray(la); z=np.zeros(lo.shape,'f4')
    for k in set(zip(np.floor(la).astype(int),np.floor(lo).astype(int))):
        a=tile(k); m=(np.floor(la)==k[0])&(np.floor(lo)==k[1])
        r=(k[0]+1-la[m])*3600-0.5; c=(lo[m]-k[1])*3600-0.5
        r0=np.clip(np.floor(r).astype(int),0,3598); c0=np.clip(np.floor(c).astype(int),0,3598); fr=r-r0; fc=c-c0
        z[m]=a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
    return z
def terrain(g):
    """g: the château's largest block (L93). Returns stats and a top-to-bottom profile through its middle."""
    x0,y0,x1,y1=g.bounds; step=10
    xs=np.arange(x0,x1,step); ys=np.arange(y0,y1,step)
    if len(xs)<2 or len(ys)<2: return None
    Xg,Yg=np.meshgrid(xs,ys); pts=shapely.points(Xg.ravel(),Yg.ravel()); m=shapely.contains(g,pts)
    if m.sum()<6: return None
    X=Xg.ravel()[m]; Y=Yg.ravel()[m]; z=zat(X,Y)
    # plane fit: downslope direction
    A=np.column_stack([X-X.mean(),Y-Y.mean(),np.ones(len(X))]); (a,b,c),*_=np.linalg.lstsq(A,z,rcond=None)
    gr=math.hypot(a,b); asp=(math.degrees(math.atan2(-a,-b))+360)%360   # direction the ground falls toward (0=N)
    ux,uy=(-a/gr,-b/gr) if gr>1e-6 else (0,-1)       # downhill unit vector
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
# ---------- châteaux
byc=collections.defaultdict(list)
for p in plots: byc[p['ch']].append(p)
APPK={a[0]:i for i,a in enumerate(APPS)}
CH=[]; PL=[]
for ci,c in enumerate(C):
    ps=byc.get(ci,[])
    soil=collections.Counter(); units=collections.Counter(); appha=collections.Counter(); ha=0
    for p in ps:
        ha+=p['vine']; appha[p['app']]+=p['vine']
        tot=sum(p['soil'].values()) or 1
        for j,a in p['soil'].items():
            # the plot's vine area shared out by the geology under the whole plot
            soil[GE[j]['sk']]+=p['vine']*a/tot; units[GE[j]['ui']]+=p['vine']*a/tot
        dom=max(p['soil'].items(),key=lambda t:t[1])[0] if p['soil'] else None
        g=TU(p['g'])
        e=enc(g,0.004)
        if e: PL.append([ci,round(p['vine']/1e4,3),GE[dom]['ui'] if dom is not None else -1,p['idu'][2:],e,p['how']=='o' and 1 or 0,APPK.get(p['app'],-1)])
    rec=dict(n=c['name'],a=APPK[c['app']],c=str(c['cls']),note=c['note'],split=2 if c.get('zone') else 1 if c.get('com') else 0,zp=[z[2] for z in c['zone'][1]] if c.get('zone') else [],zha=c['zone'][2] if c.get('zone') else 0,aka=c.get('aka',[]),lab=c.get('lab') or '',reg=[[r[0].split('|')[0],r[1]] for r in c['reg']],ha=round(ha/1e4,2),np=len(ps),
             soil=[[SK[k],round(v/1e4,2)] for k,v in soil.most_common()],units=[[u,round(v/1e4,2)] for u,v in units.most_common(6)],
             apps=[[APPK[k] if k in APPK else -1,round(v/1e4,2)] for k,v in appha.most_common()])
    if ps:
        U=shapely.union_all([p['g'].buffer(6) for p in ps]).buffer(-6)
        blocks=sorted(getattr(U,'geoms',[U]),key=lambda q:-q.area)
        big=blocks[0]; pt=TU(big.representative_point())
        rec['xy']=[round(pt.x,2),round(pt.y,2)]
        b=TU(U).bounds; rec['bb']=[round(v,2) for v in b]
        t=terrain(big); rec['ter']=t; rec['blk']=round(sum(p['vine'] for p in ps if p['g'].representative_point().within(big.buffer(1)))/1e4,1)   # vines in the largest block
    CH.append(rec)
    print('%-44s %6.1f ha %s'%(c['name'],ha/1e4,(rec.get('ter') or {}).get('grade')))
# ---------- appellations
AP=[]
for i,(k,nm,rg,den) in enumerate(APPS):
    g=TU(AOC[k]); b=g.bounds
    E=shapely.union_all([AOC[k]]).buffer(350).buffer(-300)   # v19: an all-embracing area, gaps between parcels closed
    E=shapely.Polygon(E.exterior) if E.geom_type=='Polygon' else shapely.MultiPolygon([shapely.Polygon(q.exterior) for q in E.geoms if q.area>2e5])
    AP.append(dict(k=k,n=nm,r=rg,ha=round(AOC[k].area/1e4),bb=[round(v,1) for v in b],g=enc(TU(E),0.08,0.05)))
# regions: one all-embracing area each (v19), the union of its appellations
RG=[]
for rk,rn in sorted(REGIONS,key=lambda r:r[0] not in ("pessac","pomerol")):   # small regions first, so the big ones can give way
    ks=[k for (k,nm,rg,den) in APPS if rg==rk]
    U=shapely.union_all([AOC[k].buffer(900) for k in ks]).buffer(-800)   # one closed area round the region's vineyards
    core=[AOC[k] for k in ks if k not in ('haut-medoc','graves')] or [AOC[k] for k in ks]
    lp=TU(shapely.union_all(core).centroid) if rk!='graves' else TU(AOC['sauternes'].centroid)
    RGU=globals().setdefault('RGU',{}); RGU[rk]=U
    # v20: overlapping regions (Graves round Pessac-Léognan, Saint-Émilion round Pomerol) give way, so a greyed neighbour never covers the chosen one
    for big,small in (('graves','pessac'),('stem','pomerol')):
        if rk==big and small in RGU: U=U.difference(RGU[small].buffer(50))
    g=TU(U); RG.append(dict(k=rk,n=rn,ha=round(U.area/1e4),bb=[round(v,1) for v in g.bounds],xy=[round(lp.x,1),round(lp.y,1)],g=enc(g,0.08,0.3)))
# other company vines (grey) per appellation
OTH={}; OTHHA={}
for k,gs in other.items():
    if k is None: continue
    OTHHA[k]=round(sum(g.area for g in gs)/1e4,1)
    OTH[k]=enc(TU(shapely.union_all([g.buffer(0.5) for g in gs]).buffer(-0.5)),0.01,0.002)
# vines with no public owner: OSM vineyards inside the appellations, minus every company plot (hatched)
import pyarrow.parquet as pq
t=pq.read_table(OV+'/land_use.parquet',columns=['class','geometry']); T=Transformer.from_crs(4326,2154,always_xy=True)
vg=[g for g,c in zip(shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False)),t.column('class').to_pylist()) if c=='vineyard']
vg=shapely.transform(np.array(vg,dtype=object),lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
tree=shapely.STRtree(vg)
allco=shapely.union_all([p['g'] for p in plots]+[g for gs in other.values() for g in gs]).buffer(4)
UNK={}; UNKHA={}
for k in AOC:
    if k in ('graves','haut-medoc'):
        # only near the châteaux: these two appellations are huge
        zone=shapely.union_all([p['g'] for p in plots if p['app']==k]).buffer(1500).intersection(AOC[k]) if any(p['app']==k for p in plots) else None
    else: zone=AOC[k]
    if zone is None or zone.is_empty: continue
    idx=tree.query(zone,predicate='intersects'); v=shapely.union_all([vg[i].buffer(0) for i in idx]).intersection(zone).difference(allco)
    v=v.buffer(-3).buffer(3)
    UNKHA[k]=round(v.area/1e4,1); UNK[k]=enc(TU(v),0.02,0.03); print('unknown vines',k,round(v.area/1e4),'ha')
# ---------- geology layer (clipped near the appellations)
zone=shapely.union_all([AOC[k] for k in AOC if k not in('graves','haut-medoc')]+[p['g'] for p in plots]).buffer(800)
GL=[]
for e in GE:
    g=e['g'].intersection(zone)
    if g.is_empty: continue
    s=enc(TU(g),0.05,0.02)
    if s: GL.append([e['ui'],s])
V=json.load(open(H+'vint_bdx.json'))
# v22: wine facts (our estimates, see wineinfo.py) and production estimates
from wineinfo import T as WT, YIELD, YDEF
for c,rec in zip(C,CH):
    t=WT.get(c['name']); assert t is not None, 'no wine facts for '+c['name']
    rec['w']=dict(t=t[0],gv=t[1],p=t[2],gb=t[3])
    try: _SC=SC
    except NameError: import os as _os; SC=_SC=json.load(open(H+'raw/we_scores.json')) if _os.path.exists(H+'raw/we_scores.json') else {}
    if t[1] and SC.get(t[1]): rec['w']['sc']=SC[t[1]]   # v28: Wine Enthusiast scores by vintage
    y=YIELD.get(c['app'],YDEF); rec['w']['tb']=int(round(rec['ha']*y*133,-3)) if rec['np'] else None
chha=collections.Counter()
for rec in CH:
    for ai,ha in rec['apps']:
        if ai>=0: chha[ai]+=ha
for i,(k,nm,rg,den) in enumerate(APPS):
    m=chha[i]+OTHHA.get(k,0)+UNKHA.get(k,0)
    AP[i]['mha']=round(m); AP[i]['bot']=int(round(m*YIELD.get(k,YDEF)*133,-4)) if m else None
OUT=dict(regions=REGIONS,rg=RG,apps=AP,ch=CH,plots=PL,soil=SOIL,units=UNITS,other=OTH,unk=UNK,othha=OTHHA,unkha=UNKHA,geol=GL,vint=V,frame=json.load(open(H+'raw/frame.json'))['frame'])
js='const BDX='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'bdx_data.js','w').write(js)
print({k:len(json.dumps(v,ensure_ascii=False)) for k,v in OUT.items()},'total',len(js))
