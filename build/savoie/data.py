# Savoie atlas (CC-042) step 2: domaines.py + scores.py + OpenStreetMap vineyards + Copernicus DEM -> sav_data.js (const SAV=...)
# Usage: python3 -I build/savoie/data.py <dem dir with Copernicus_DSM_COG_10_N4x_00_E00x_00_DEM.tif> <overture dir>
# Map units: 100 m; x=(X-900000)/100, y=(6600000-Y)/100 in Lambert-93 (EPSG:2154), the same as bmap.py.
# Each cru is drawn round the vineyard OpenStreetMap maps in its official communes (an approximation: INAO's own
# parcel outlines were out of reach), and each producer is a dot at its winery.
import json, sys, os, math, collections, warnings
warnings.filterwarnings('ignore')
import numpy as np, shapely, tifffile
import pyarrow.parquet as pq
from shapely.geometry import Point
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; DEM=sys.argv[1]; OV=sys.argv[2]
sys.path.insert(0,H); from domaines import C, APPS, REGIONS; from scores import SC, SN
YIELD=50     # hl/ha, a typical figure (the rules allow 60 to 71 for whites and 62 to 67 for reds)
X0,Y1=900000,6600000
T=Transformer.from_crs(4326,2154,always_xy=True); inv=Transformer.from_crs(2154,4326,always_xy=True)
pr=lambda g: shapely.transform(g,lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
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
# ---------- communes and vineyards
want={c.split('<')[0].split('>')[0] for a in APPS for c in a[3]}
COM=collections.defaultdict(list)
for r in pq.read_table(OV+'/division_area.parquet',columns=['subtype','country','names','geometry']).to_pylist():
    n=(r['names'] or {}).get('primary')
    if r['country']!='FR' or r['subtype']!='locality' or n not in want: continue
    g=shapely.from_wkb(r['geometry'])
    if n=='Apremont' and g.centroid.y>46: continue       # another Apremont, in Ain
    COM[n].append(pr(g).buffer(0))
assert not want-set(COM),want-set(COM)
t=pq.read_table(OV+'/land_use.parquet',columns=['class','geometry'],filters=[('class','=','vineyard')])
V=[pr(g).buffer(0) for g in shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False)) if g.geom_type in('Polygon','MultiPolygon')]
V=[g for g in V if g.area>0]; vt=shapely.STRtree(V)
def half(g,lon,east):      # the part of a commune east or west of a longitude
    x=T.transform(lon,45.5)[0]; b=g.bounds
    return g.intersection(shapely.box(x if east else b[0]-1,b[1]-1,b[2]+1 if east else x,b[3]+1))
def area_of(cs):
    out=[]
    for c in cs:
        n,s=(c.split('<')+['w'])[:2] if '<' in c else ((c.split('>')+['e'])[:2] if '>' in c else (c,None))
        u=shapely.union_all(COM[n])
        out.append(half(u,float(s),'>' in c) if s else u)
    return shapely.union_all(out)
def vines(zone):
    idx=vt.query(zone,predicate='intersects')
    return shapely.union_all([V[j] for j in idx]).intersection(zone).buffer(0) if len(idx) else shapely.Polygon()
# ---------- DEM (Copernicus GLO-30)
tiles={}
def tile(k):
    if k not in tiles: tiles[k]=tifffile.imread(DEM+'/Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM.tif'%k,key=0).astype('f4')
    return tiles[k]
def zat(X,Y):
    lo,la=inv.transform(np.asarray(X),np.asarray(Y)); lo=np.asarray(lo); la=np.asarray(la); z=np.zeros(lo.shape,'f4')
    for k in set(zip(np.floor(la).astype(int).tolist(),np.floor(lo).astype(int).tolist())):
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
    cx,cy=X.mean(),Y.mean(); t=np.arange(-4000,4000,5.0); lx=cx+t*ux; ly=cy+t*uy; ins=shapely.contains(g,shapely.points(lx,ly)); prof=None
    if ins.sum()>=4:
        idx=np.where(ins)[0]; runs=np.split(idx,np.where(np.diff(idx)>1)[0]+1); run=max(runs,key=len)
        tt=t[run]; zz=zat(lx[run],ly[run]); n=min(28,len(tt)); sel=np.linspace(0,len(tt)-1,n).round().astype(int); d=tt[sel]-tt[sel][0]
        prof=dict(len=round(float(tt[-1]-tt[0])),pts=','.join('%d:%.1f'%(round(float(a)),float(b)) for a,b in zip(d,zz[sel])))
    return dict(zmin=round(float(np.percentile(z,2)),1),zmax=round(float(np.percentile(z,98)),1),zmean=round(float(z.mean()),1),grade=round(100*gr,1),asp=None if gr<0.003 else round(asp),prof=prof)
def spread(g):             # the whole cru: heights, mean local slope, and which way most of it faces
    x0,y0,x1,y1=g.bounds; st=25
    Xg,Yg=np.meshgrid(np.arange(x0,x1,st),np.arange(y0,y1,st)); m=shapely.contains(g,shapely.points(Xg.ravel(),Yg.ravel()))
    X=Xg.ravel()[m]; Y=Yg.ravel()[m]
    if len(X)<8: return None
    z=zat(X,Y); dx=(zat(X+30,Y)-zat(X-30,Y))/60; dy=(zat(X,Y+30)-zat(X,Y-30))/60; s=np.hypot(dx,dy)
    asp=(np.degrees(np.arctan2(-dx.mean(),-dy.mean()))+360)%360
    return dict(z0=int(round(float(np.percentile(z,3)),-1)),z1=int(round(float(np.percentile(z,97)),-1)),sl=int(round(100*float(s.mean()))),asp=int(round(float(asp))))
# ---------- crus
AP=[]; VI={}; ZN={}; UNK={}; UNKHA={}; APPK={a[0]:i for i,a in enumerate(APPS)}
for k,nm,rg,cs,al,sub,txt in APPS:
    zone=area_of(cs); v=vines(zone); assert v.area>5e3,(nm,v.area); VI[k]=v
    E=v.buffer(170).buffer(-110)                                    # an all-embracing outline, gaps closed
    E=shapely.union_all([shapely.Polygon(q.exterior) for q in getattr(E,'geoms',[E])])
    ZN[k]=E
taken=None
for a in sorted(APPS,key=lambda a:VI[a[0]].area):                   # neighbours never overlap: the smaller cru keeps its shape
    k=a[0]
    if taken is not None: ZN[k]=ZN[k].difference(taken.buffer(15)).union(VI[k].buffer(8))
    taken=ZN[k] if taken is None else taken.union(ZN[k])
for k,nm,rg,cs,al,sub,txt in APPS:
    v=VI[k]; E=ZN[k]; ha=v.area/1e4
    bl=sorted(getattr(v.buffer(6).buffer(-6),'geoms',[v]),key=lambda q:-q.area)
    ter=terrain(bl[0]) or {}; ter['ha']=round(bl[0].area/1e4,1)
    big=max(getattr(E,'geoms',[E]),key=lambda q:q.area); lp=TU(big.representative_point())
    a=dict(k=k,n=nm,r=rg,ha=round(ha),mha=round(ha,1),bb=[round(x,1) for x in TU(E).bounds],lxy=[round(lp.x,1),round(lp.y,1)],g=enc(TU(E),0.05,0.02),
           al=al,crus=sub,tx=txt,sp=spread(v),ter=ter if ter.get('prof') else None,com=sorted({c.split('<')[0].split('>')[0].replace('Ayse','Ayze') for c in cs}),bot=int(round(ha*YIELD*133,-4)) or None)
    AP.append(a); UNK[k]=enc(TU(v),0.02,0.02); UNKHA[k]=round(ha,1)
    print('%-34s %6.1f ha  %s'%(nm,ha,a['sp']))
RG=[]
for rk,rn,rt in REGIONS:
    U=shapely.union_all([ZN[a[0]].buffer(700) for a in APPS if a[2]==rk]).buffer(-560)
    U=shapely.union_all([shapely.Polygon(q.exterior) for q in getattr(U,'geoms',[U])]); RG.append(dict(k=rk,n=rn,tx=rt,U=U))
for i,r in enumerate(RG):
    for q in RG[:i]: r['U']=r['U'].difference(q['U'].buffer(30))
for r in RG:
    U=r.pop('U'); big=max(getattr(U,'geoms',[U]),key=lambda q:q.area); g=TU(U); lp=TU(big.representative_point())
    r.update(mha=round(sum(a['mha'] for a in AP if a['r']==r['k']),1),bb=[round(x,1) for x in g.bounds],xy=[round(lp.x,1),round(lp.y,1)],g=enc(g,0.06,0.2))
# ---------- producers
DV={}
for r in pq.read_table(OV+'/division.parquet',columns=['subtype','names','geometry']).to_pylist():
    n=(r['names'] or {}).get('primary')
    if r['subtype']=='locality' and n and not(n=='Apremont' and shapely.from_wkb(r['geometry']).y>46): DV.setdefault(n,pr(shapely.from_wkb(r['geometry'])))
CH=[]; seen=set(); vil=collections.Counter()
for c in C:
    assert c['name'] not in seen; seen.add(c['name'])
    ap=isinstance(c['at'],str); pt=DV[c['at']] if ap else Point(*T.transform(*c['at']))
    if ap:                                                           # several producers at one village: a short row, not one dot
        k=vil[c['at']]; vil[c['at']]+=1; pt=Point(pt.x+160*k,pt.y)
    q=TU(pt); ai=APPK[c['app']]; also=[APPK[x] for x in c['also']]; ha=c['pha'] or 0
    rec=dict(n=c['name'],a=ai,c=c['kind'],note=c['note'],aka=c['aka'],lab=c['lab'] or '',np=1,     # np: map features drawn (its dot; no plots here)
             reg=[],soil=[],units=[],ha=ha,apps=[[ai,ha]]+[[x,0] for x in also],town=c['town'],xy=[round(q.x,2),round(q.y,2)])
    if ap: rec['approx']=1
    if also: rec['mk']=1                                              # makes wine in more than one cru (which vines are whose is not public)
    zone=pt.buffer(1500); idx=vt.query(zone,predicate='intersects')
    if len(idx):
        v=shapely.union_all([V[j] for j in idx]).intersection(zone).buffer(-2).buffer(2); bl=sorted(getattr(v,'geoms',[v]),key=lambda q:-q.area)
        if bl and bl[0].area>1e4: rec['ter']=terrain(bl[0]); rec['blk']=round(bl[0].area/1e4,1)
    rec['bb']=[rec['xy'][0]-12,rec['xy'][1]-12,rec['xy'][0]+12,rec['xy'][1]+12]
    w=dict(t=c['tier'],gv=c['top'],p=c['p'],gb=None,tb=int(round(ha*YIELD*133,-3)) if ha else None,tbs='pub' if ha else None)
    if SC.get(c['name']): w['sc']=SC[c['name']]
    if SN.get(c['name']): w['sn']=SN[c['name']]
    if c['tops']: w['tops']=c['tops']
    rec['w']=w; CH.append(rec)
for d in (SC,SN):
    for n in d: assert n in seen,n
fr=TU(shapely.union_all([VI[a[0]] for a in APPS])).bounds; fr=(fr[0],fr[1],fr[2],fr[3]+45)   # room for the source line under the southern sector's name
ALLV=sum(a['mha'] for a in AP)
OUT=dict(regions=[[r[0],r[1]] for r in REGIONS],rg=RG,apps=AP,ch=CH,plots=[],soil=[],units=[],other={},unk=UNK,othha={},unkha=UNKHA,geol=[],frame=[round(v,2) for v in fr])
js='const SAV='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'sav_data.js','w').write(js)
print(round(ALLV),'ha mapped;',len(CH),'producers,',sum(1 for c in CH if c['w'].get('sc')),'with scores; frame',OUT['frame'],'bytes',len(js))
