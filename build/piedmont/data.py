# Piedmont atlas data: commune outlines + OpenStreetMap vineyards (both via Overture Maps 2026-11-18.0) +
# Copernicus GLO-30 DEM -> pie_data.js (const PIE=...)
# Usage: python3 data.py <dem dir> <overture dir>
#   <overture dir> holds division_area.parquet, division.parquet and land_use.parquet for the Langhe box
#   (lon 7.45-8.55, lat 44.35-45.0), fetched with build/basemap/ovt.py.
# Map units: 100 m; x=(E-380000)/100, y=(5000000-N)/100 in UTM zone 32N (EPSG:32632).
#
# What is estimated:
#  - The appellation areas are whole communes (comuni). That is exact for the villages wholly inside
#    Barolo or Barbaresco (Barolo, Castiglione Falletto, Serralunga d'Alba, Barbaresco, Neive, Treiso) and
#    close for La Morra, Monforte and Verduno, which are nearly all inside. For the villages only partly
#    inside (Novello, Grinzane Cavour, Diano d'Alba, Roddi, and the San Rocco Seno d'Elvio part of
#    Alba) the commune is cut to its vineyards (OSM, gaps closed) within PART_M metres of the fully
#    included villages, or round San Rocco, so the edge is approximate. Cherasco's small share (Mantoetto)
#    has no mapped vineyard and is left out. Roero, Dogliani and Nizza are their communes.
#  - The vineyards are OpenStreetMap's (landuse=vineyard); they are good in the Langhe but not complete.
import json, sys, math, collections, warnings, os
warnings.filterwarnings('ignore')
import numpy as np, shapely, tifffile, pyarrow.parquet as pq
from shapely.geometry import Point
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; DEM=sys.argv[1]; OV=sys.argv[2].rstrip('/')+'/'
sys.path.insert(0,H)
from producers import C, APPS, REGIONS, CRUS
from wineinfo import T as WT, YIELD
from appinfo import ST, GR, NOTE
X0,Y1=380000,5000000
T=Transformer.from_crs(4326,32632,always_xy=True); inv=Transformer.from_crs(32632,4326,always_xy=True)
def utm(g): return shapely.transform(g,lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
TU=lambda g: shapely.affinity.affine_transform(g,[0.01,0,0,-0.01,-X0/100,Y1/100])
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
# ---------- communes
t=pq.read_table(OV+'division_area.parquet',columns=['subtype','names','geometry']).to_pylist()
COM={}
for r in t:
    if r['subtype']!='locality': continue
    n=(r['names'] or {}).get('primary')
    if n: g=utm(shapely.from_wkb(r['geometry'])).buffer(0); COM[n]=COM[n].union(g) if n in COM else g
t=pq.read_table(OV+'division.parquet',columns=['subtype','class','names','geometry']).to_pylist()
PT={}
for r in t:
    if r['subtype']!='locality': continue
    n=(r['names'] or {}).get('primary')
    if n and (n not in PT or r['class'] in('town','village','city')): PT[n]=utm(shapely.from_wkb(r['geometry']))
# ---------- vineyards (OpenStreetMap)
t=pq.read_table(OV+'land_use.parquet',columns=['class','geometry'])
vg=[g for g,c in zip(shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False)),t.column('class').to_pylist()) if c=='vineyard']
vg=[utm(g).buffer(0) for g in vg]; tree=shapely.STRtree(vg)
PART_M=1500
FULLB=shapely.union_all([COM[c] for k,n,rg,cs,how in APPS if rg=='barolo' and how=='w' for c in cs])
AOC={}
for k,n,rg,cs,how in APPS:
    g=shapely.union_all([COM[c] for c in cs])
    if how=='p':
        if rg=='barolo': g=g.intersection(FULLB.buffer(PART_M)).difference(FULLB)
        else: g=g.intersection(PT["San Rocco di Seno d'Elvio"].buffer(2200)).difference(shapely.union_all([AOC[x] for x in AOC]))
        # v1: only the vineyard-covered part of the clipped commune (OSM vineyards, gaps closed)
        idx=tree.query(g,predicate='intersects'); v=shapely.union_all([vg[i] for i in idx]).intersection(g) if len(idx) else shapely.Polygon()
        g=g.intersection(v.buffer(180).buffer(-120)) if not v.is_empty else g
    # keep the main piece(s) only
    ps=sorted(getattr(g,'geoms',[g]),key=lambda q:-q.area); g=shapely.union_all([q for q in ps if q.geom_type=='Polygon' and q.area>=0.05*ps[0].area])
    AOC[k]=g; print('%-16s %6.0f ha'%(k,g.area/1e4))
VINE={}
for k in AOC:
    idx=tree.query(AOC[k],predicate='intersects')
    v=shapely.union_all([vg[i] for i in idx]).intersection(AOC[k]) if len(idx) else shapely.Polygon()
    VINE[k]=v.buffer(-2).buffer(2); print('vines %-16s %6.0f ha'%(k,VINE[k].area/1e4))
# ---------- terrain (Copernicus GLO-30, tiles N44 E007/E008)
tiles={}
def tile(k):
    if k not in tiles:
        n='Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM'%(k[0],k[1]); tiles[k]=tifffile.imread(DEM+'/'+n+'.tif',key=0).astype('f4')
    return tiles[k]
def zat(X,Y):
    lo,la=inv.transform(np.asarray(X),np.asarray(Y)); lo=np.asarray(lo); la=np.asarray(la); z=np.zeros(lo.shape,'f4')
    for k in set(zip(np.floor(la).astype(int),np.floor(lo).astype(int))):
        a=tile(k); m=(np.floor(la)==k[0])&(np.floor(lo)==k[1]); w=a.shape[1]
        r=(k[0]+1-la[m])*3600-0.5; c=(lo[m]-k[1])*w-0.5
        r0=np.clip(np.floor(r).astype(int),0,3598); c0=np.clip(np.floor(c).astype(int),0,w-2); fr=r-r0; fc=c-c0
        z[m]=a[r0,c0]*(1-fr)*(1-fc)+a[r0+1,c0]*fr*(1-fc)+a[r0,c0+1]*(1-fr)*fc+a[r0+1,c0+1]*fr*fc
    return z
def terrain(g,step=10):
    x0,y0,x1,y1=g.bounds; xs=np.arange(x0,x1,step); ys=np.arange(y0,y1,step)
    if len(xs)<2 or len(ys)<2: return None
    Xg,Yg=np.meshgrid(xs,ys); pts=shapely.points(Xg.ravel(),Yg.ravel()); m=shapely.contains(g,pts)
    if m.sum()<6: return None
    X=Xg.ravel()[m]; Y=Yg.ravel()[m]; z=zat(X,Y)
    A=np.column_stack([X-X.mean(),Y-Y.mean(),np.ones(len(X))]); (a,b,c),*_=np.linalg.lstsq(A,z,rcond=None)
    gr=math.hypot(a,b); asp=(math.degrees(math.atan2(a,b))+180)%360   # UTM: y is north, aspect = downhill direction
    ux,uy=(-a/gr,-b/gr) if gr>1e-6 else (0,1)
    cx,cy=X.mean(),Y.mean(); tt=np.arange(-4000,4000,5.0); lx=cx+tt*ux; ly=cy+tt*uy; ins=shapely.contains(g,shapely.points(lx,ly))
    prof=None
    if ins.sum()>=4:
        idx=np.where(ins)[0]; runs=np.split(idx,np.where(np.diff(idx)>1)[0]+1); run=max(runs,key=len)
        tr=tt[run]; zz=zat(lx[run],ly[run]); n=min(28,len(tr)); sel=np.linspace(0,len(tr)-1,n).round().astype(int); d=tr[sel]-tr[sel][0]
        prof=dict(len=round(float(tr[-1]-tr[0])),pts=','.join('%d:%.1f'%(round(float(a)),float(b)) for a,b in zip(d,zz[sel])))
    return dict(zmin=round(float(np.percentile(z,2)),1),zmax=round(float(np.percentile(z,98)),1),zmean=round(float(z.mean()),1),grade=round(100*gr,1),asp=None if gr<0.003 else round(asp),prof=prof)
# ---------- appellation areas, regions
APPK={a[0]:i for i,a in enumerate(APPS)}
AP=[]
for k,nm,rg,cs,how in APPS:
    g=AOC[k]; v=VINE[k]
    blocks=sorted(getattr(v,'geoms',[v]),key=lambda q:-q.area) if not v.is_empty else []
    ter=terrain(blocks[0]) if blocks else None
    ter_all=None
    if not v.is_empty:
        x0,y0,x1,y1=v.bounds; st=max(15,math.sqrt(v.area/4000))
        xs=np.arange(x0,x1,st); ys=np.arange(y0,y1,st); Xg,Yg=np.meshgrid(xs,ys); m=shapely.contains(v,shapely.points(Xg.ravel(),Yg.ravel()))
        if m.sum()>5: z=zat(Xg.ravel()[m],Yg.ravel()[m]); ter_all=[round(float(np.percentile(z,5))),round(float(np.percentile(z,95)))]
    lp=TU(g.representative_point() if k!='roero' else g.centroid)
    mha=round(v.area/1e4)
    AP.append(dict(k=k,n=nm,r=rg,ha=round(g.area/1e4),how=how,bb=[round(x,1) for x in TU(g).bounds],xy=[round(lp.x,1),round(lp.y,1)],
                   g=enc(TU(g),0.05,0.02),mha=mha,bot=int(round(mha*YIELD*133,-4)) if mha else None,
                   ter=ter,blk=round(blocks[0].area/1e4,1) if blocks else None,zr=ter_all,
                   crus=CRUS.get(k,[]),st=ST.get(k,''),gr=GR.get(k,[]),note=NOTE.get(k,'')))
RG=[]
for rk,rn in REGIONS:
    ks=[a[0] for a in APPS if a[2]==rk]; U=shapely.union_all([AOC[k].buffer(60) for k in ks]).buffer(-50)
    g=TU(U); lp=TU(U.representative_point())
    RG.append(dict(k=rk,n=rn,ha=round(U.area/1e4),bb=[round(v,1) for v in g.bounds],xy=[round(lp.x,1),round(lp.y,1)],g=enc(g,0.08,0.2),
                   mha=round(sum(VINE[k].area for k in ks)/1e4)))
UNK={k:enc(TU(VINE[k]),0.02,0.03) for k in VINE if not VINE[k].is_empty}
UNKHA={k:round(VINE[k].area/1e4,1) for k in VINE}
# ---------- producers: winery markers and crus
bytown=collections.defaultdict(list)
CH=[]
for ci,c in enumerate(C):
    assert c['app'] in APPK, c['name']; tw=c['town']; assert tw in PT, 'no town point: '+tw
    bytown[tw].append(ci)
    apps=collections.Counter(APPK[v] for cru,v in c['crus'])
    w=WT.get(c['name']); assert w, 'no wine facts for '+c['name']
    rec=dict(n=c['name'],a=APPK[c['app']],c=c['kind'],note=c['note'],aka=c['aka'],lab=c['lab'] or '',town=tw,pha=c['pha'],
             crus=[[cru,APPK[v]] for cru,v in c['crus']],apps=[[ai,n] for ai,n in apps.most_common()],
             w=dict(t=w[0],gv=w[1],p=w[2],gb=w[3]))
    rec['w']['tb']=int(round(c['pha']*YIELD*133,-3)) if c['pha'] else None; rec['w']['tbs']='pub' if c['pha'] else None
    CH.append(rec)
SC=json.load(open(H+'raw/we_scores.json')) if os.path.exists(H+'raw/we_scores.json') else {}
for rec in CH:
    if SC.get(rec['n']): rec['w']['sc']=SC[rec['n']]
# several wineries in one town: set their markers on a small ring round the town point (positions schematic)
for tw,cis in bytown.items():
    p=PT[tw]; n=len(cis); R=0 if n==1 else 90+25*n
    for j,ci in enumerate(sorted(cis,key=lambda i:C[i]['name'])):
        a=2*math.pi*j/max(n,1)-math.pi/2; q=TU(Point(p.x+R*math.cos(a),p.y+R*math.sin(a)))
        CH[ci]['xy']=[round(q.x,2),round(q.y,2)]; CH[ci]['twxy']=[round(TU(p).x,2),round(TU(p).y,2)]
import pickle; pickle.dump(dict(AOC=AOC,VINE=VINE),open(H+'raw/stage.pkl','wb'))   # for bmap.py
VT=json.load(open(H+'vint_pie.json')) if os.path.exists(H+'vint_pie.json') else None
frame=TU(shapely.union_all(list(AOC.values()))).bounds
OUT=dict(regions=REGIONS,rg=RG,apps=AP,ch=CH,plots=[],soil=[],units=[],other={},unk=UNK,othha={},unkha=UNKHA,geol=[],vint=VT,frame=[round(v,2) for v in frame])
js='const PIE='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'pie_data.js','w').write(js)
json.dump({'frame':OUT['frame']},open(H+'raw/frame.json','w'))
print({k:len(json.dumps(v,ensure_ascii=False)) for k,v in OUT.items()},'total',len(js))
