# Savoie atlas (CC-042) step 2: domaines.py + scores.py + raw/ (fetch.py, geol.py) + OpenStreetMap vineyards + Copernicus
# DEM -> sav_data.js (const SAV=...)
# Usage: python3 -I build/savoie/data.py <dem dir with Copernicus_DSM_COG_10_N4x_00_E00x_00_DEM.tif> <overture dir>
# Map units: 100 m; x=(X-900000)/100, y=(6600000-Y)/100 in Lambert-93 (EPSG:2154), the same as bmap.py.
# INAO's file cuts the land plot by plot, and one piece may carry several names (Chignin and Chignin-Bergeron, say).
# Each set of names is a "cell". On the sector maps a cell is shown under its first cru (domaines.ORDER), so areas never
# overlap; a cru that is picked gets its whole official outline (gx). Company vines are the land register's plots.
import json, sys, os, math, collections, warnings
warnings.filterwarnings('ignore')
import numpy as np, shapely, tifffile
import pyarrow.parquet as pq
from shapely.geometry import Point
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; DEM=sys.argv[1]; OV=sys.argv[2]
sys.path.insert(0,H); from domaines import C, APPS, REGIONS, INAO, ORDER, REG; from scores import SC, SN; from geo import read_aoc, unring; import re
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
    shapely.prepare(g)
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
    shapely.prepare(g)
    x0,y0,x1,y1=g.bounds; st=25
    Xg,Yg=np.meshgrid(np.arange(x0,x1,st),np.arange(y0,y1,st)); m=shapely.contains(g,shapely.points(Xg.ravel(),Yg.ravel()))
    X=Xg.ravel()[m]; Y=Yg.ravel()[m]
    if len(X)<8: return None
    z=zat(X,Y); dx=(zat(X+30,Y)-zat(X-30,Y))/60; dy=(zat(X,Y+30)-zat(X,Y-30))/60; s=np.hypot(dx,dy)
    asp=(np.degrees(np.arctan2(-dx.mean(),-dy.mean()))+360)%360
    return dict(z0=int(round(float(np.percentile(z,3)),-1)),z1=int(round(float(np.percentile(z,97)),-1)),sl=int(round(100*float(s.mean()))),asp=int(round(float(asp))))
# ---------- crus: INAO's plot-by-plot delimitation
CO=json.load(open(H+'raw/communes.json')); APPK={a[0]:i for i,a in enumerate(APPS)}; AT={a[0]:a for a in APPS}
RANK={k:i for i,k in enumerate(ORDER)}; CELL=collections.defaultdict(list)
for den,co,g in read_aoc(H+'raw/aoc.txt'):
    if 'Vin de Savoie Ripaille' in den: den=[x for x in den if 'Frangy' not in x]      # a slip in INAO's file: Ripaille is on Lake Geneva
    ks=[k for k,(t,cs) in INAO.items() if t in den]
    if not ks or (CO[co]=='Saint-Jean-de-Chevelu' and 'monthoux' not in ks): ks+=[k for k,(t,cs) in INAO.items() if CO[co].replace('Ayze','Ayse') in cs and k not in ks]
    if not ks: assert g.area<4000,(den,CO[co]); continue               # two slivers with no name of their own
    CELL['+'.join(sorted(ks,key=lambda k:RANK.get(k,99)))].append(g)
CELL={k:shapely.union_all(v).buffer(0) for k,v in CELL.items()}
FULL={a[0]:shapely.union_all([g for k,g in CELL.items() if a[0] in k.split('+')]) for a in APPS}      # all the land that may carry the name
MAIN={a[0]:shapely.union_all([g for k,g in CELL.items() if a[0]==k.split('+')[0]]) for a in APPS}     # what the sector map shows under it
FULL['allobroges']=MAIN['allobroges']=vines(area_of(AT['allobroges'][3])).buffer(60).buffer(-40)      # not an appellation: round OpenStreetMap's vineyard
CELL['allobroges']=FULL['allobroges']; INZ=shapely.union_all([g for k,g in CELL.items() if k!='allobroges'])
print('INAO',round(INZ.area/1e4),'ha in',len(CELL),'cells')
# ---------- geology (BRGM 1:50,000)
SOIL=[('ls','Landslide and rockfall rubble'),('sc','Limestone scree'),('fa','Torrent fans'),('gl','Glacial moraine'),('al','River and lake terraces'),('mo','Molasse (soft sandstone and marl)'),('ma','Marl and clay-limestone'),('li','Hard limestone'),('sh','Schist')]
SK={k:i for i,(k,_) in enumerate(SOIL)}
def soil_of(nt,ds):
    if re.match(r'(micaschiste|gneiss)',ds.lower()): return 'sh'
    if nt=='Ezb': return 'ls'
    if re.match(r'(FJ|EJ|Jz)',nt): return 'fa'
    if re.match(r'(E|SM|Cc)',nt): return 'sc'
    if re.match(r'(G|FG|m-apl)',nt): return 'gl'
    if re.match(r'(F|hydro)',nt): return 'al'
    if re.match(r'(m|g|e-g)',nt): return 'mo'
    if re.match(r'(marne|terres noires|schiste|calcaires?[ ,]*(argileux|marneux|, schistes|et marnes)|néocomien|marno)',ds.lower()) or 'Marnes noires' in ds: return 'ma'
    return 'li'
GJ=json.load(open(H+'raw/geol.json')); UNITS=[[nt if nt.isascii() else '',ds.strip(),SK[soil_of(nt,ds)]] for ca,nt,ds in GJ['units']]; GE=[(u,unring(r,GJ['Q'])) for u,r in GJ['rows']]
gt=shapely.STRtree([g for u,g in GE])
def soils(g):                                                       # m2 of each BRGM unit under a shape
    c=collections.Counter()
    for j in gt.query(g,predicate='intersects'): c[GE[j][0]]+=GE[j][1].intersection(g).area
    return c
def bysoil(c,q=1e4):
    o=collections.Counter()
    for u,a in c.items(): o[UNITS[u][2]]+=a/q
    t=sum(o.values()); return [[k,round(v,2)] for k,v in o.most_common() if v>=.005 and v>=.005*t]     # under half a percent is noise at 1:50,000
# ---------- company plots
PM=json.load(open(H+'raw/pm.json')); CAD=json.load(open(H+'raw/cad.json')); PG={k:(c,unring(r,CAD['Q'])) for k,(c,r) in CAD['parcels'].items()}
HOW={}; NM={n:i for i,n in enumerate(PM['N'])}
for ci,c in enumerate(C):
    for n,h in REG.get(c['name'],[]): assert NM[n] not in HOW,n; HOW[NM[n]]=(ci,h)
par=collections.defaultdict(lambda:collections.defaultdict(float)); ow=collections.defaultdict(set)
for r in PM['rows']:
    idu,suf,a,o=r.split(';'); par[idu][suf]=max(par[idu][suf],float(a)); ow[idu].add(int(o))
ck=list(CELL); ct=shapely.STRtree([CELL[k] for k in ck]); PLOT=[]; OTH=collections.defaultdict(list); townof=lambda idu: CO.get(idu[:5],'')
for idu,sf in par.items():
    c0,g=PG[idu]; a=min(sum(sf.values()),c0 or 1e9); hit=max(((CELL[ck[j]].intersection(g).area,ck[j]) for j in ct.query(g)),default=(0,None))
    cell=hit[1] if hit[0]>.3*g.area else None; L=[HOW[o] for o in ow[idu] if o in HOW]
    if CO.get(idu[:5])=='Cevins' and not cell: continue                # the village's other land: not the terraces
    if L: ci,h=min(L,key=lambda t:'nrol'.index(t[1])); PLOT.append(dict(ci=ci,h=h,idu=idu,g=g,a=a,cell=cell,u=soils(g)))
    elif cell: OTH[cell].append((g,a))
print(len(PLOT),'plots of the atlas\'s producers',round(sum(p['a'] for p in PLOT)/1e4,1),'ha;',sum(map(len,OTH.values())),'of other companies',round(sum(a for v in OTH.values() for g,a in v)/1e4,1),'ha')
COMP=shapely.union_all([p['g'] for p in PLOT]+[g for v in OTH.values() for g,a in v])
# ---------- each area: outline, vineyard mapped, soils
VI={}; UNK={}; OTHER={}; AP=[]; ZN={}; CB=COMP.buffer(3,quad_segs=2); CA={k:g.area for k,g in CELL.items()}
for k,g in CELL.items():
    v=vines(g); VI[k]=v.union(COMP.intersection(g)); u=v.difference(CB).buffer(-3,quad_segs=2).buffer(3,quad_segs=2); s0=enc(TU(u),0.03,0.03)
    if s0: UNK[k]=s0
    if OTH.get(k): OTHER[k]=enc(TU(shapely.union_all([q.buffer(.5) for q,a in OTH[k]]).buffer(-.5)),0.01,0.002)
incell=lambda k: [x for x in CELL if k in x.split('+')]
for a in sorted(APPS,key=lambda a:MAIN[a[0]].area):                 # the shaded area of each cru: gaps closed, neighbours never overlap
    k=a[0]; E=MAIN[k].buffer(55,quad_segs=3).buffer(-40,quad_segs=3); E=shapely.union_all([shapely.Polygon(q.exterior,[h for h in q.interiors if shapely.Polygon(h).area>4e4]) for q in getattr(E,'geoms',[E])])
    for b in APPS:
        if b[0]!=k and MAIN[b[0]].intersects(E): E=E.difference(MAIN[b[0]].buffer(1,quad_segs=1))
    for o in ZN.values():
        if o.intersects(E): E=E.difference(o.buffer(1,quad_segs=1))
    ZN[k]=E.union(MAIN[k]) if k!='allobroges' else E
for k,nm,rg,cs,al,sub,txt in APPS:
    v=shapely.union_all([VI[x] for x in incell(k)]); ha=v.area/1e4; E=ZN[k]; Z=FULL[k]
    big=max(getattr(E.buffer(80).buffer(-80),'geoms',[E]),key=lambda q:q.area); lp=TU(big.representative_point())
    bl=sorted(getattr(v.buffer(6,quad_segs=2).buffer(-6,quad_segs=2),'geoms',[v]),key=lambda q:-q.area); ter=(terrain(bl[0]) if bl and bl[0].area>2e3 else None) or {}
    sh=sorted({x for c in incell(k) for x in c.split('+')}-{k},key=lambda x:-sum(CA[c] for c in incell(k) if x in c.split('+')))
    a=dict(k=k,n=nm,r=rg,ha=round(Z.area/1e4) if k!='allobroges' else 0,mha=round(ha,1),bb=[round(x,1) for x in TU(Z).bounds],lxy=[round(lp.x,1),round(lp.y,1)],g=enc(TU(E),0.12,0.05),
           al=al,crus=sub,tx=txt,sp=spread(v),ter=ter if ter.get('prof') else None,com=sorted({c.replace('Ayse','Ayze') for c in cs}),bot=int(round(ha*YIELD*133,-4 if ha>30 else -3)) or None,
           soil=bysoil(soils(Z)),sh=[[APPK[x],round(sum(CA[c] for c in incell(k) if x in c.split('+'))/1e4)] for x in sh if sum(CA[c] for c in incell(k) if x in c.split('+'))>5e3])
    a['units']=[[u,round(x/1e4,1)] for u,x in soils(Z).most_common(2)]
    if k!='allobroges': a['gx']=enc(TU(Z.buffer(5,quad_segs=2,join_style='mitre').buffer(-5,quad_segs=2,join_style='mitre')),0.03,0.005)     # tracks and lanes under 10 m closed, for a clean line
    AP.append(a); print('%-36s INAO %6.0f ha, vines %6.1f ha, shares with %s'%(nm,Z.area/1e4,ha,a['sh']))
RG=[]
for rk,rn,rt in REGIONS:
    U=shapely.union_all([ZN[a[0]].simplify(15).buffer(700,quad_segs=5) for a in APPS if a[2]==rk]).buffer(-560,quad_segs=5).simplify(20)
    U=shapely.union_all([shapely.Polygon(q.exterior) for q in getattr(U,'geoms',[U])]); RG.append(dict(k=rk,n=rn,tx=rt,U=U))
for i,r in enumerate(RG):
    for q in RG[:i]: r['U']=r['U'].difference(q['U'].buffer(30))
for r in RG:
    U=r.pop('U'); big=max(getattr(U,'geoms',[U]),key=lambda q:q.area); g=TU(U); lp=TU(big.representative_point())
    r.update(soil=bysoil(soils(shapely.union_all([CELL[k] for k in CELL if AT[k.split('+')[0]][2]==r['k']]))),ha=round(sum(CA[k] for k in CELL if AT[k.split('+')[0]][2]==r['k'] and k!='allobroges')/1e4),mha=round(shapely.union_all([VI[k] for k in CELL if AT[k.split('+')[0]][2]==r['k']]).area/1e4,1),bb=[round(x,1) for x in g.bounds],xy=[round(lp.x,1),round(lp.y,1)],g=enc(g,0.06,0.2))
# ---------- producers
DV={}
for r in pq.read_table(OV+'/division.parquet',columns=['subtype','names','geometry']).to_pylist():
    n=(r['names'] or {}).get('primary')
    if r['subtype']=='locality' and n and not(n=='Apremont' and shapely.from_wkb(r['geometry']).y>46): DV.setdefault(n,pr(shapely.from_wkb(r['geometry'])))
CH=[]; PL=[]; seen=set(); vil=collections.Counter(); BYC=collections.defaultdict(list)
for p in PLOT: BYC[p['ci']].append(p)
for ci,c in enumerate(C):
    assert c['name'] not in seen; seen.add(c['name'])
    ap=isinstance(c['at'],str); pt=DV[c['at']] if ap else Point(*T.transform(*c['at']))
    if ap:                                                           # several producers at one village: a short row, not one dot
        k=vil[c['at']]; vil[c['at']]+=1; pt=Point(pt.x+160*k,pt.y)
    q=TU(pt); ai=APPK[c['app']]; also=[APPK[x] for x in c['also']]; ha=c['pha'] or 0
    rec=dict(n=c['name'],a=ai,c=c['kind'],note=c['note'],aka=c['aka'],lab=c['lab'] or '',np=1,     # np: map features drawn (its dot at least)
             reg=[[n,h] for n,h in REG.get(c['name'],[])],soil=[],units=[],ha=ha,apps=[[ai,ha]]+[[x,0] for x in also],town=c['town'],xy=[round(q.x,2),round(q.y,2)])
    if ap: rec['approx']=1
    if also: rec['mk']=1                                              # makes wine in more than one cru (which vines are whose is not public)
    zone=pt.buffer(1500); idx=vt.query(zone,predicate='intersects')
    if len(idx) and not BYC[ci]:
        v=shapely.union_all([V[j] for j in idx]).intersection(zone).buffer(-2).buffer(2); bl=sorted(getattr(v,'geoms',[v]),key=lambda q:-q.area)
        if bl and bl[0].area>1e4: rec['ter']=terrain(bl[0]); rec['blk']=round(bl[0].area/1e4,1)
    rec['bb']=[rec['xy'][0]-12,rec['xy'][1]-12,rec['xy'][0]+12,rec['xy'][1]+12]
    ps=BYC[ci]
    if ps:                                                           # its company's plots: how much, where, on what, and the lie of the land
        su=collections.Counter(); vin=collections.defaultdict(list); tw=collections.Counter()
        for p in ps:
            t0=sum(p['u'].values()) or 1
            for u,x in p['u'].items(): su[u]+=p['a']*x/t0
            ks=[APPK[k] for k in (p['cell'] or '').split('+') if k]; tw[townof(p['idu'])]+=p['a']
            for k in (ks or [-1]): vin[k].append(p)
            PL.append([ci,round(p['a']/1e4,3),max(p['u'],key=p['u'].get) if p['u'] else -1,p['idu'],enc(TU(p['g']),0.004),'nrol'.index(p['h']),ks[0] if ks else -1,ks])
        rec['rha']=round(sum(p['a'] for p in ps)/1e4,2); rec['nplot']=len(ps); rec['soil']=bysoil(su); rec['units']=[[u,round(x/1e4,2)] for u,x in su.most_common(3)]
        rec['vin']=[[k,round(sum(p['a'] for p in v)/1e4,2),[round(x,1) for x in TU(shapely.union_all([p['g'] for p in v])).bounds]] for k,v in sorted(vin.items(),key=lambda t:-sum(p['a'] for p in t[1]))]
        rec['towns']=[[t,round(x/1e4,1)] for t,x in tw.most_common(4) if x>=500]
        bl=sorted(getattr(shapely.union_all([p['g'].buffer(6) for p in ps]).buffer(-6),'geoms',[ps[0]['g']]),key=lambda q:-q.area)
        rec['ter']=terrain(bl[0]); rec['blk']=round(bl[0].area/1e4,1); rec['own']=1
    w=dict(t=c['tier'],gv=c['top'],p=c['p'],gb=None,tb=int(round(ha*YIELD*133,-3)) if ha else None,tbs='pub' if ha else None)
    if SC.get(c['name']): w['sc']=SC[c['name']]
    if SN.get(c['name']): w['sn']=SN[c['name']]
    if c['tops']: w['tops']=c['tops']
    rec['w']=w; CH.append(rec)
for d in (SC,SN):
    for n in d: assert n in seen,n
fr=TU(shapely.union_all(list(VI.values()))).bounds; fr=(fr[0],fr[1],fr[2],fr[3]+45)   # room for the source line under the southern sector's name
ALLV=shapely.union_all(list(VI.values())).area/1e4
GL=[]; ZG=INZ.union(CELL['allobroges']).buffer(25).simplify(4)
for u,g in GE:
    e=enc(TU(g.intersection(ZG).simplify(6)),0.0,0.02)
    if e: GL.append([u,e])
othha={k:round(sum(a for x in incell(k) for g,a in OTH.get(x,[]))/1e4,1) for k in APPK}; ownha={k:round(sum(p['a'] for p in PLOT if p['cell'] and k in p['cell'].split('+'))/1e4,1) for k in APPK}
unkha={k:round(max(0,AP[i]['mha']-othha[k]-ownha[k]),1) for k,i in APPK.items()}
OUT=dict(regions=[[r[0],r[1]] for r in REGIONS],rg=RG,apps=AP,ch=CH,plots=PL,soil=SOIL,units=UNITS,other=OTHER,unk=UNK,othha=othha,unkha=unkha,geol=GL,inao=round(INZ.area/1e4),vha=round(ALLV),frame=[round(v,2) for v in fr])
js='const SAV='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
open(H+'sav_data.js','w').write(js)
for c in CH:
    if c.get('own'): print('%-42s %5.1f ha registered, %s published  %s'%(c['n'],c['rha'],c['ha'] or '-',[[AP[k]['n'] if k>=0 else 'outside',h] for k,h,b in c['vin']]))
print(round(ALLV),'ha mapped;',len(CH),'producers,',sum(1 for c in CH if c['w'].get('sc') or c['w'].get('sn')),'with scores,',sum(1 for c in CH if c.get('own')),'with plots; frame',OUT['frame'],'bytes',len(js),{k:len(json.dumps(v,ensure_ascii=False)) for k,v in OUT.items()})
