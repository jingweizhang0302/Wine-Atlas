# Loire atlas data: raw/aoc.pkl + raw/stage.pkl (plots, from process.py) + DEM + OSM vineyards -> loire_data.js (const LOI=...)
# Map units: 100 m; x=(X-340000)/100, y=(6730000-Y)/100, Lambert-93. Adapted from build/bordeaux/data.py.
# Usage: python3 data.py <demdir> <ovdir>
import json, sys, os, math, pickle, collections, warnings
warnings.filterwarnings('ignore')
import numpy as np, shapely, tifffile
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; DEM=sys.argv[1]; OV=sys.argv[2]
sys.path.insert(0,H); from domaines import C, APPS, REGIONS, STYLE
AOC=pickle.load(open(H+'raw/aoc.pkl','rb'))
st=pickle.load(open(H+'raw/stage.pkl','rb')) if os.path.exists(H+'raw/stage.pkl') else dict(plots=[],other={})
plots=st['plots']; other=st['other']
TU=lambda g: shapely.affinity.affine_transform(g,[0.01,0,0,-0.01,-3400,67300])   # L93 m -> map units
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
# ---------- DEM (Copernicus GLO-30, tiles N47 W002..E002)
tiles={}
def tile(k):
    if k not in tiles:
        n='Copernicus_DSM_COG_10_N%02d_00_%s%03d_00_DEM'%(k[0],'W' if k[1]<0 else 'E',abs(k[1]))
        tiles[k]=tifffile.imread(DEM+'/'+n+'.tif',key=0).astype('f4')
    return tiles[k]
def zat(X,Y):
    lo,la=inv.transform(np.asarray(X),np.asarray(Y)); lo=np.asarray(lo); la=np.asarray(la); z=np.zeros(lo.shape,'f4')
    for k in set(zip(np.floor(la).astype(int),np.floor(lo).astype(int))):
        a=tile(k); m=(np.floor(la)==k[0])&(np.floor(lo)==k[1]); nc=a.shape[1]
        r=(k[0]+1-la[m])*3600-0.5; c=(lo[m]-k[1])*nc-0.5
        r0=np.clip(np.floor(r).astype(int),0,3598); c0=np.clip(np.floor(c).astype(int),0,nc-2); fr=r-r0; fc=c-c0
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
# ---------- vintage groups (by style), from the critics' scores
VG={"MB":"muscadet","CB":"chenin","CV":"chenin","CS":"sweet","CC":"chenin","CF":"cabfranc","SB":"sauv","SP":"sauv"}
VGROUPS=[["muscadet","Muscadet (Melon de Bourgogne)"],["chenin","Chenin Blanc, dry and off-dry"],["sweet","Sweet Chenin (Layon, Bonnezeaux, Quarts de Chaume)"],["cabfranc","Cabernet Franc reds"],["sauv","Sauvignon Blanc (Sancerre, Pouilly-Fumé, Menetou-Salon)"]]
SC=json.load(open(H+'raw/we_scores.json')) if os.path.exists(H+'raw/we_scores.json') else {}
SWEET=json.load(open(H+'raw/we_sweet.json')) if os.path.exists(H+'raw/we_sweet.json') else {}
# ---------- domaines
byc=collections.defaultdict(list)
for p in plots: byc[p['ch']].append(p)
APPK={a[0]:i for i,a in enumerate(APPS)}
from wineinfo import YIELD, YDEF, SOILN, RGNOTE, APNOTE, BIG
CH=[]; PL=[]
for ci,c in enumerate(C):
    ps=byc.get(ci,[]); appha=collections.Counter(); ha=0
    for p in ps:
        ha+=p['vine']; appha[p['app']]+=p['vine']
        e=enc(TU(p['g']),0.004)
        if e: PL.append([ci,round(p['vine']/1e4,3),-1,p['idu'][2:],e,p['how']=='o' and 1 or 0,APPK.get(p['app'],-1)])
    rec=dict(n=c['name'],a=APPK[c['app']],c=c['cls'],note=c['note'],split=1 if c.get('com') else 0,zp=[],zha=0,aka=c.get('aka',[]),lab=c.get('lab') or '',
             reg=[[r[0].split('|')[0],r[1]] for r in c['reg']],ha=round(ha/1e4,2),np=len(ps),soil=[],units=[],
             apps=[[APPK[k] if k in APPK else -1,round(v/1e4,2)] for k,v in appha.most_common()],vg=VG[c['cls']],sn=SOILN.get(c['name'],''))
    if ps:
        U=shapely.union_all([p['g'].buffer(6) for p in ps]).buffer(-6)
        blocks=sorted(getattr(U,'geoms',[U]),key=lambda q:-q.area)
        big=blocks[0]; pt=TU(big.representative_point())
        rec['xy']=[round(pt.x,2),round(pt.y,2)]; rec['bb']=[round(v,2) for v in TU(U).bounds]
        rec['ter']=terrain(big); rec['blk']=round(sum(p['vine'] for p in ps if p['g'].representative_point().within(big.buffer(1)))/1e4,1)
    w=dict(t=c['tier'],gv=c['gv'],p=c['price'],gb=c.get('gb'))
    s=SC.get(c['name'])
    if s: w['sc']=s
    y=YIELD.get(c['app'],YDEF); w['tb']=int(round(rec['ha']*y*133,-2)) if rec['np'] else None
    rec['w']=w; CH.append(rec)
    print('%-52s %6.1f ha %3d plots  scores %d'%(c['name'],ha/1e4,len(ps),len(s or {})))
# ---------- appellations
AP=[]
for i,(k,nm,rg,src,flt) in enumerate(APPS):
    g=AOC[k]; E=g.simplify(10).buffer(300).buffer(-260)
    E=shapely.Polygon(E.exterior) if E.geom_type=='Polygon' else shapely.MultiPolygon([shapely.Polygon(q.exterior) for q in E.geoms if q.area>5e4])
    AP.append(dict(k=k,n=nm,r=rg,ha=round(g.area/1e4),bb=[round(v,1) for v in TU(E).bounds],g=enc(TU(E),0.08,0.02),nt=APNOTE.get(k,'')))
RG=[]
for rk,rn in REGIONS:
    ks=[a[0] for a in APPS if a[2]==rk]
    U=shapely.union_all([AOC[k].simplify(30).buffer(1500) for k in ks]).buffer(-1200)
    lp=TU(shapely.union_all([AOC[k].simplify(50) for k in ks]).centroid)
    g=TU(U); RG.append(dict(k=rk,n=rn,ha=round(U.area/1e4),bb=[round(v,1) for v in g.bounds],xy=[round(lp.x,1),round(lp.y-25,1)],g=enc(g,0.15,0.3)))
# other company vines (grey) per appellation
OTH={}; OTHHA={}
for k,gs in other.items():
    if k is None or not gs: continue
    OTHHA[k]=round(sum(g.area for g in gs)/1e4,1)
    OTH[k]=enc(TU(shapely.union_all([g.buffer(0.5) for g in gs]).buffer(-0.5)),0.01,0.002)
# vines with no public owner: OSM vineyards inside the appellations, minus every company plot (hatched)
import pyarrow.parquet as pq
t=pq.read_table(OV+'/land_use.parquet',columns=['class','geometry']); T=Transformer.from_crs(4326,2154,always_xy=True)
vg=[g for g,c in zip(shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False)),t.column('class').to_pylist()) if c=='vineyard']
vg=shapely.transform(np.array(vg,dtype=object),lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
tree=shapely.STRtree(vg)
allco=shapely.union_all([p['g'] for p in plots]+[g for gs in other.values() for g in gs]).buffer(4) if (plots or other) else shapely.Polygon()
UNK={}; UNKHA={}
for k in AOC:
    if k in BIG:
        near=[p['g'] for p in plots if p['app']==k]
        zone=shapely.union_all(near).buffer(1500).intersection(AOC[k]) if near else None
    else: zone=AOC[k]
    if zone is None or zone.is_empty: continue
    idx=tree.query(zone,predicate='intersects'); v=shapely.union_all([vg[i].buffer(0) for i in idx]).intersection(zone).difference(allco)
    v=v.buffer(-3).buffer(3)
    UNKHA[k]=round(v.area/1e4,1); UNK[k]=enc(TU(v),0.02,0.03); print('unknown vines',k,round(v.area/1e4),'ha')
# ---------- vintage table: average of the domaines' top-wine scores, by style group
acc=collections.defaultdict(lambda:collections.defaultdict(list))
for c,rec in zip(C,CH):
    for y,v in (rec['w'].get('sc') or {}).items():
        n=(v[0]+v[1])/2 if isinstance(v,list) else v; acc[rec['vg']][int(y)].append(n)
V={k:[] for k,_ in VGROUPS}; V['notes']={}
for k,_ in VGROUPS:
    for y in sorted(acc[k],reverse=True):
        xs=acc[k][y]
        if len(xs)>=2: V[k].append([y,str(round(sum(xs)/len(xs))),'%d wines'%len(xs)])
fr=json.load(open(H+'raw/frame.json'))
OUT=dict(regions=REGIONS,rg=RG,apps=AP,ch=CH,plots=PL,soil=[],units=[],other=OTH,unk=UNK,othha=OTHHA,unkha=UNKHA,geol=[],vint=V,vgroups=VGROUPS,
         styles=STYLE,bigapps=sorted(BIG),rgnote=RGNOTE,frame=fr['frame'],cover=[round(v) for v in fr['cover']],
         vlast=max([r[0] for k,_ in VGROUPS for r in V[k]] or [2022]))
js='const LOI='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'loire_data.js','w').write(js)
print({k:len(json.dumps(v,ensure_ascii=False)) for k,v in OUT.items()},'total',len(js))
