# Rioja atlas (v38) step 2: raw/stage.pkl + Copernicus DEM -> rj_data.js (const RJX=...)
# Usage: python3 data.py <dem dir with Copernicus_DSM_COG_10_N4x_00_W00x_00_DEM.tif>
# Map units: 100 m; x=(X-450000)/100, y=(4760000-Y)/100 in ETRS89 / UTM 30N (EPSG:25830).
import json, sys, os, re, math, pickle, collections, unicodedata, warnings
warnings.filterwarnings('ignore')
import numpy as np, shapely, tifffile
from shapely.geometry import Point
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; DEM=sys.argv[1]
sys.path.insert(0,H); from bodegas import C; from wineinfo import P as PRICE, YIELD
st=pickle.load(open(H+'raw/stage.pkl','rb')); M=st['M']; V=st['V']; W=st['W']
X0,Y1=450000,4760000
TU=lambda g: shapely.affinity.affine_transform(g,[0.01,0,0,-0.01,-X0/100,Y1/100])
inv=Transformer.from_crs(25830,4326,always_xy=True)
F=lambda s: re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()).strip()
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
# ---------- DEM (Copernicus GLO-30)
tiles={}
def tile(k):
    if k not in tiles:
        n='Copernicus_DSM_COG_10_N%02d_00_W%03d_00_DEM'%(k[0],-k[1])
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
        tt=t[run]; zz=zat(lx[run],ly[run]); n=min(28,len(tt)); sel=np.linspace(0,len(tt)-1,n).round().astype(int)
        d=tt[sel]-tt[sel][0]
        prof=dict(len=round(float(tt[-1]-tt[0])),pts=','.join('%d:%.1f'%(round(float(a)),float(b)) for a,b in zip(d,zz[sel])))
    return dict(zmin=round(float(np.percentile(z,2)),1),zmax=round(float(np.percentile(z,98)),1),zmean=round(float(z.mean()),1),grade=round(100*gr,1),asp=None if gr<0.003 else round(asp),prof=prof,ha=round(g.area/1e4,1))
# ---------- subzones and villages (municipalities)
REGIONS=[("alta","Rioja Alta"),("alavesa","Rioja Alavesa"),("oriental","Rioja Oriental")]
ZO={k:i for i,(k,_) in enumerate(REGIONS)}
M.sort(key=lambda m:(ZO[m['z']],F(m['n'])))
vt=shapely.STRtree(V)
AP=[]; UNK={}; UNKHA={}; VIN={}
for i,m in enumerate(M):
    k=F(m['n']).replace(' ','-'); m['k']=k
    idx=vt.query(m['g'],predicate='intersects')
    v=shapely.union_all([V[j] for j in idx]).intersection(m['g']) if len(idx) else shapely.Polygon()
    v=v.buffer(-2).buffer(2); VIN[k]=v
    UNKHA[k]=round(v.area/1e4,1)
    if not v.is_empty: UNK[k]=enc(TU(v),0.02,0.03)
    blocks=sorted(getattr(v,'geoms',[v]),key=lambda q:-q.area) if not v.is_empty else []
    ter=terrain(blocks[0]) if blocks and blocks[0].area>2e4 else None
    g=TU(m['g'])
    AP.append(dict(k=k,n=m['n'],r=m['z'],ha=round(m['g'].area/1e4),mha=round(v.area/1e4),bot=int(round(v.area/1e4*YIELD*133,-4)) if v.area>1e4 else None,
                   bb=[round(x,1) for x in g.bounds],g=enc(g,0.08,0.05),ter=ter,prov={'ES-RI':'La Rioja','ES-PV':'Álava','ES-NC':'Navarra'}[m['prov']],
                   xy=[round(c,1) for c in (TU(v.representative_point()) if blocks else g.representative_point()).coords[0]]))
    print('%-32s %-8s %7.0f ha vines'%(m['n'],m['z'],v.area/1e4),(ter or {}).get('grade'))
APPK={a['k']:i for i,a in enumerate(AP)}; AN={F(a['n']):i for i,a in enumerate(AP)}
RG=[]
for rk,rn in REGIONS:
    U=shapely.union_all([m['g'] for m in M if m['z']==rk]).buffer(50).buffer(-50)
    vv=shapely.union_all([VIN[m['k']] for m in M if m['z']==rk])
    g=TU(U); lp=TU(U.representative_point())
    RG.append(dict(k=rk,n=rn,ha=round(U.area/1e4),mha=round(vv.area/1e4),bb=[round(x,1) for x in g.bounds],xy=[round(lp.x,1),round(lp.y,1)],g=enc(g,0.1,0.5)))
# ---------- Viñedos Singulares (Consejo Regulador list, Aug 2022): placed in their village, not drawn
VS=[]
for ln in open(H+'raw/vs_2022.tsv'):
    if ln.startswith('#') or not ln.strip(): continue
    no,vn,pr,nm,zn,mu=ln.rstrip('\n').split('\t')
    ai=AN.get(F(mu)); assert ai is not None, mu
    VS.append(dict(no=int(no),vn=vn,p=pr,n=nm,a=ai))
byv=collections.defaultdict(list)
for i,v in enumerate(VS): byv[v['a']].append(i)
for ai,ids in byv.items():   # a small ring round the village's vineyard centre, one marker each
    cx,cy=AP[ai]['xy']; n=len(ids); R=0 if n==1 else 6+1.2*n
    for j,i in enumerate(ids):
        t=2*math.pi*j/n; VS[i]['xy']=[round(cx+R*math.cos(t),2),round(cy+R*math.sin(t),2)]
# ---------- bodegas: winery location (Overture places), vineyards near it, wine facts
CH=[]; miss=[]
for c in C:
    pat=re.compile(c['pl'],re.I); tw=F(c['town'])
    cand=[w for w in W if pat.search(F(w['n']))]
    ai=AN.get(tw); assert ai is not None, c['town']
    cand=[w for w in cand if M[ai]['g'].buffer(3000).contains(w['g'])]   # a place of that name in or next to its municipality
    cand.sort(key=lambda w:(0 if M[ai]['g'].contains(w['g']) else 1,-w['conf']))
    rec=dict(n=c['name'],a=ai,c=c['kind'],note=c['note'],aka=c['aka'],lab=c['lab'] or '',np=1,   # np: map features drawn (its winery marker; no plots in Spain)
             reg=[],soil=[],units=[],ha=c['pha'] or 0,
             apps=[[ai,c['pha'] or 0]],town=c['town'])
    if cand:
        w=cand[0]; pt=w['g']; rec['wn']=w['n']; rec['wloc']=w['loc']
    else:
        miss.append(c['name']); pt=None
    if pt is None:
        q=TU(M[ai]['g'].representative_point()); rec['xy']=[round(q.x,2),round(q.y,2)]; rec['approx']=1
    else:
        q=TU(pt); rec['xy']=[round(q.x,2),round(q.y,2)]
    # the vineyard round the winery: mapped vineyard within 1.5 km, largest block (not necessarily its own)
    P0=pt if pt is not None else M[ai]['g'].representative_point()
    zone=P0.buffer(1500); idx=vt.query(zone,predicate='intersects')
    if len(idx):
        v=shapely.union_all([V[j] for j in idx]).intersection(zone).buffer(-2).buffer(2)
        bl=sorted(getattr(v,'geoms',[v]),key=lambda q:-q.area)
        if bl and bl[0].area>1e4: rec['ter']=terrain(bl[0]); rec['blk']=round(bl[0].area/1e4,1); rec['bb']=[round(x,2) for x in TU(zone).bounds]
    if 'bb' not in rec: rec['bb']=[rec['xy'][0]-8,rec['xy'][1]-8,rec['xy'][0]+8,rec['xy'][1]+8]
    rec['vs']=[i for i,v in enumerate(VS) if c['vs'] and re.search(c['vs'],F(v['p'])+' '+F(v['n']))]
    ha=c['pha'] or 0
    rec['w']=dict(t=c['kind'],gv=c['top'],p=PRICE[c['name']],gb=None,tb=int(round(ha*YIELD*133,-3)) if ha else None,tbs='pub' if ha else None)
    CH.append(rec); print('%-36s %-28s %s vs=%d'%(c['name'],rec.get('wn','(no place found)'),c['town'],len(rec['vs'])))
for i,v in enumerate(VS):
    v['b']=[ci for ci,c in enumerate(CH) if i in c['vs']]
print('no winery place:',miss)
SC=json.load(open(H+'raw/we_scores.json')) if os.path.exists(H+'raw/we_scores.json') else {}
for c in CH:
    if SC.get(c['n']): c['w']['sc']=SC[c['n']]
frame=TU(shapely.union_all([m['g'] for m in M])).bounds
OUT=dict(regions=REGIONS,rg=RG,apps=AP,ch=CH,vs=VS,plots=[],soil=[],units=[],other={},unk=UNK,othha={},unkha=UNKHA,geol=[],frame=[round(v,2) for v in frame])
js='const RJX='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'rj_data.js','w').write(js)
json.dump({'frame':OUT['frame']},open(H+'raw/frame.json','w'))
print({k:len(json.dumps(v,ensure_ascii=False)) for k,v in OUT.items()},'total',len(js))
