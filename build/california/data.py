# California atlas step 2: raw/stage.pkl + Copernicus DEM -> ca_data.js (const CAX=...)
# Usage: python3 data.py <dem dir with Copernicus_DSM_COG_10_N3x_00_W12x_00_DEM.tif>
# Map units: 100 m; x=X/100, y=-Y/100 in NAD83 / California Albers (EPSG:3310).
import json, sys, os, re, math, pickle, collections, unicodedata, warnings
warnings.filterwarnings('ignore')
import numpy as np, shapely, shapely.ops, shapely.affinity, tifffile
from shapely.geometry import Point
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; DEM=sys.argv[1]
sys.path.insert(0,H); from avas import REGIONS, TONS; from producers import C; from avawines import AW; from vineyards import V as NV
st=pickle.load(open(H+'raw/stage.pkl','rb')); M=st['M']; V=np.array(st['V'],dtype=object); W=st['W']
TU=lambda g: shapely.affinity.affine_transform(g,[0.01,0,0,-0.01,0,0])
T=Transformer.from_crs(4326,3310,always_xy=True); inv=Transformer.from_crs(3310,4326,always_xy=True)
pt_ll=lambda la,lo: Point(*T.transform(lo,la))
# apostrophes go away, so "Stag's Leap" reads "stags leap" here and in the place patterns
F=lambda s: re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s.replace("'","").replace("’","")).encode('ascii','ignore').decode().lower()).strip()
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
        p=orient(p,1.0); rs=[enc_ring(list(p.exterior.coords)[:-1])]+[enc_ring(list(h.coords)[:-1]) for h in p.interiors if shapely.Polygon(h).area>=minA]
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
    x0,y0,x1,y1=g.bounds; step=10 if g.area<4e6 else 25
    xs=np.arange(x0,x1,step); ys=np.arange(y0,y1,step)
    if len(xs)<2 or len(ys)<2: return None
    Xg,Yg=np.meshgrid(xs,ys); shapely.prepare(g); m=shapely.contains_xy(g,Xg.ravel(),Yg.ravel())
    if m.sum()<6: return None
    X=Xg.ravel()[m]; Y=Yg.ravel()[m]; z=zat(X,Y)
    A=np.column_stack([X-X.mean(),Y-Y.mean(),np.ones(len(X))]); (a,b,c),*_=np.linalg.lstsq(A,z,rcond=None)
    gr=math.hypot(a,b); asp=(math.degrees(math.atan2(-a,-b))+360)%360
    ux,uy=(-a/gr,-b/gr) if gr>1e-6 else (0,-1)
    cx,cy=X.mean(),Y.mean(); t=np.arange(-8000,8000,5.0)
    lx=cx+t*ux; ly=cy+t*uy; ins=shapely.contains_xy(g,lx,ly)
    prof=None
    if ins.sum()>=4:
        idx=np.where(ins)[0]; runs=np.split(idx,np.where(np.diff(idx)>1)[0]+1); run=max(runs,key=len)
        tt=t[run]; zz=zat(lx[run],ly[run]); n=min(28,len(tt)); sel=np.linspace(0,len(tt)-1,n).round().astype(int)
        d=tt[sel]-tt[sel][0]
        if tt[-1]-tt[0]>=60: prof=dict(len=round(float(tt[-1]-tt[0])),pts=','.join('%d:%.1f'%(round(float(a)),float(b)) for a,b in zip(d,zz[sel])))
    return dict(zmin=round(float(np.percentile(z,2)),1),zmax=round(float(np.percentile(z,98)),1),zmean=round(float(z.mean()),1),grade=round(100*gr,1),asp=None if gr<0.003 else round(asp),prof=prof,ha=round(g.area/1e4,1))
def biggest(idx,clip):
    # fields closer than 24 m (a farm track between them) count as one block
    if not len(idx): return None
    u=shapely.union_all(shapely.buffer(V[idx],12,quad_segs=1)).buffer(-12,quad_segs=1).intersection(clip)
    bl=sorted([p for p in getattr(u,'geoms',[u]) if p.geom_type=='Polygon'],key=lambda q:-q.area)
    return bl[0] if bl else None
# ---------- regions and AVAs. Every mapped field is put in each AVA that holds its middle; the page draws one
# path per set of AVAs (key = their positions in `apps` joined with "."), so a field in Oakville lights up for
# Oakville and for Napa Valley. Fields in none of the page's AVAs are drawn by the base map (bmap.py).
vt=shapely.STRtree(V); cen=shapely.point_on_surface(V); ct=shapely.STRtree(cen); va=shapely.area(V)
inA=[ct.query(m['g'],predicate='contains') for m in M]
sets=collections.defaultdict(list)
for i,ix in enumerate(inA):
    for j in ix: sets[j].append(i)
np.save(H+'raw/used.npy',np.array(sorted(sets)))
AK={m['k']:i for i,m in enumerate(M)}
YR={'coombsville':2011,'high-valley':2005}   # the dataset dates these two by a later change of outline
AP=[]
for i,m in enumerate(M):
    ha=va[inA[i]].sum()/1e4; b=biggest(inA[i],m['g']) if ha>=2 else None; g=TU(m['g'])
    big=TU(b).centroid if b is not None else None
    tol=0.12 if m['g'].area<1e8 else 0.25 if m['g'].area<1e9 else 0.5
    if len(inA[i]):   # label and "zoom to" point: middle of the vineyard, inside the outline
        w=va[inA[i]]; q=Point(np.average(shapely.get_x(cen[inA[i]]),weights=w),np.average(shapely.get_y(cen[inA[i]]),weights=w))
        if not m['g'].contains(q): q=cen[inA[i]][np.argmin(shapely.distance(cen[inA[i]],q))]
    else: q=m['g'].representative_point()
    q=TU(q)
    AP.append(dict(k=m['k'],n=m['n'],r=m['r'],pa=AK[m['pa']] if m['pa'] else None,ha=round(m['g'].area/1e4),mha=round(ha),
        bot=int(round(ha*TONS[m['r']]*2.471*720,-4)) if ha>=5 else None,bb=[round(x,1) for x in g.bounds],xy=[round(q.x,1),round(q.y,1)],
        yr=YR.get(m['k']) or (int(m['created'][:4]) if m['created'] else None),ter=terrain(b) if b is not None and b.area>2e4 else None,g=enc(g,tol,1.0)))
    print('%-34s %-9s %8.0f ha vines  since %s  %s'%(m['n'],m['r'],ha,AP[-1]['yr'],(AP[-1]['ter'] or {}).get('grade')))
UNK={}; grp=collections.defaultdict(list)
for j,s in sets.items(): grp['.'.join(map(str,sorted(s)))].append(j)
for k,js in grp.items():
    u=TU(shapely.union_all(V[js],grid_size=0.5)); e=enc(u,0.07,0.08)
    if e: UNK[k]=e
# the whole vineyard as one coarse shape for the zoomed-out page: 300 m cells at least an eighth under vine
cell=300; dens=collections.Counter()
for j in sets:
    b=V[j].bounds; nx=int(b[2]//cell)-int(b[0]//cell)+1; ny=int(b[3]//cell)-int(b[1]//cell)+1
    for x in range(int(b[0]//cell),int(b[2]//cell)+1):
        for y in range(int(b[1]//cell),int(b[3]//cell)+1): dens[(x,y)]+=va[j]/(nx*ny)
wd=shapely.union_all([shapely.box(x*cell,y*cell,(x+1)*cell,(y+1)*cell) for (x,y),s in dens.items() if s>cell*cell/8])
WIDE=enc(TU(wd.buffer(170,quad_segs=2).buffer(-150,quad_segs=2)),0.9,15); print('wide',len(WIDE))
RG=[]
for rk,rn in REGIONS:
    ms=[(i,m) for i,m in enumerate(M) if m['r']==rk]
    U=shapely.union_all([m['g'] for _,m in ms]).buffer(150,quad_segs=2).buffer(-150,quad_segs=2)
    js=sorted({j for i,_ in ms for j in inA[i]}); w=va[js]
    q=Point(np.average(shapely.get_x(cen[js]),weights=w),np.average(shapely.get_y(cen[js]),weights=w))
    if not U.contains(q): q=cen[js][np.argmin(shapely.distance(cen[js],q))]
    g=TU(U); q=TU(q)
    RG.append(dict(k=rk,n=rn,ha=round(U.area/1e4),mha=round(w.sum()/1e4),bb=[round(x,1) for x in g.bounds],xy=[round(q.x,1),round(q.y,1)],g=enc(g,0.6,20)))
# ---------- wineries
CH=[]; miss=[]
WF=[F(w['n']) for w in W]; WP=[Point(*T.transform(*w['ll'])) for w in W]
for c in C:
    a=[AK[c['avas'][0]]]; near=pt_ll(*c['near']); pat=re.compile(c['pl'])
    cand=sorted((WP[i].distance(near),i) for i in range(len(W)) if pat.search(WF[i]) and WP[i].distance(near)<4000)
    rec=dict(n=c['name'],a=a[0],c=c['kind'],note=c['note'],aka=c['aka'],lab=c['lab'] or '',np=1,reg=[],soil=[],units=[],ha=0,town=c['town'])
    aw=AW.get(c['name']) or {}; ks=[c['avas'][0]]+[k for k in aw if k!=c['avas'][0]]
    if aw: assert c['avas'][0] in aw,c['name']
    rec['apps']=[[AK[k],len(aw[k].split('; ')) if k in aw else 1] for k in ks]
    if len(ks)>1: rec['aw']={AK[k]:([] if aw[k]=='@' else aw[k].split('; ')) for k in ks}
    if c['at']: P=pt_ll(*c['at']); rec['approx']=1
    elif cand: P=WP[cand[0][1]]; rec['wn']=W[cand[0][1]]['n']
    else: miss.append(c['name']); P=near; rec['approx']=1
    q=TU(P); rec['xy']=[round(q.x,2),round(q.y,2)]
    if not M[a[0]]['g'].contains(P): print('   outside its AVA by %4.1f km: %s (%s)'%(M[a[0]]['g'].distance(P)/1000,c['name'],M[a[0]]['n']))
    zone=P.buffer(1500); b=biggest(vt.query(zone,predicate='intersects'),zone)
    if b is not None and b.area>1e4: rec['ter']=terrain(b); rec['blk']=round(b.area/1e4,1)
    rec['bb']=[round(x,2) for x in TU(P.buffer(1800)).bounds]
    rec['vs']=[i for i,v in enumerate(NV) if c['name'] in v['own']]
    rec['w']=dict(t=c['kind'],gv=c['top'],p=c['price'],gb=None,tb=c['kb']*1000,tbs='est')
    CH.append(rec)
print('no place found:',miss)
CI={c['n']:i for i,c in enumerate(CH)}
# ---------- named vineyards
VS=[]; inava=collections.Counter()
for v in NV:
    a=AK[v['ava']]; g=M[a]['g']
    if v['how']=='ava':
        n=inava[a]; inava[a]+=1; c=shapely.affinity.affine_transform(Point(*AP[a]['xy']),[100,0,0,-100,0,0])
        r=min(1500,math.sqrt(g.area)/12); P=Point(c.x+r*math.cos(2.4+2.1*n),c.y+r*math.sin(2.4+2.1*n))
    else:
        P=pt_ll(*v['at'])
        if v['how']=='near':
            # nearest mapped field inside the vineyard's own AVA (its middle, unless the point is beside the field)
            if len(inA[a]): ds=shapely.distance(V[inA[a]],P); i=inA[a][int(np.argmin(ds))]; d=float(ds.min())
            else: i=vt.nearest(P); d=V[i].distance(P)
            if d>0: P=cen[i] if d>150 else shapely.ops.nearest_points(V[i],P)[0]
            print('   %-24s moved %5.0f m to mapped vines'%(v['n'],d))
    if not g.contains(P): print('   vineyard outside its AVA by %.1f km: %s'%(g.distance(P)/1000,v['n']))
    q=TU(P); VS.append(dict(n=v['n'],a=a,how=v['how'],xy=[round(q.x,2),round(q.y,2)],gr=v['gr'],note=v['note'],b=[CI[o] for o in v['own']]))
SC=json.load(open(H+'raw/we_scores.json')) if os.path.exists(H+'raw/we_scores.json') else {}
for c in CH:
    if SC.get(c['n']): c['w']['sc']=SC[c['n']]
fr=TU(shapely.union_all([shapely.box(*m['g'].bounds) for m in M])).bounds
OUT=dict(regions=REGIONS,rg=RG,apps=AP,ch=CH,vs=VS,plots=[],soil=[],units=[],other={},unk=UNK,wide=WIDE,othha={},unkha={},geol=[],frame=[round(v,1) for v in fr])
js='const CAX='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'ca_data.js','w').write(js); json.dump({'frame':OUT['frame']},open(H+'raw/frame.json','w'))
print('frame',OUT['frame'],{k:len(json.dumps(v,ensure_ascii=False)) for k,v in OUT.items()},'total',len(js),'field sets',len(UNK))
