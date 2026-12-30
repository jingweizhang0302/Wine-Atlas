# Savoie atlas (CC-042) step 0b: BRGM's 1:50,000 geology under the appellation -> raw/geol.json
# Usage: python3 -I build/savoie/geol.py <work dir with geo001/ geo038/ geo073/ geo074/, unzipped from
#        https://data.cquest.org/brgm/bd_charm_50/2019/GEO050K_HARM_0{01,38,73,74}.zip (Licence Ouverte 2.0)> <overture dir>
import struct, glob, json, os, sys, collections
import numpy as np, shapely
from shapely.geometry import Polygon
H=os.path.dirname(os.path.abspath(__file__))+'/'; R=H+'raw/'; W=sys.argv[1]
sys.path.insert(0,H); from geo import read_aoc, rings
A=read_aoc(R+'aoc.txt')
# the vineyards of Aiton, Albertville and Cevins are outside the appellation: OpenStreetMap's, in a box of Lambert-93 metres
import pyarrow.parquet as pq; from pyproj import Transformer
T_=Transformer.from_crs(4326,2154,always_xy=True); L3=lambda g: shapely.transform(g,lambda a: np.column_stack(T_.transform(a[:,0],a[:,1])))
t=pq.read_table(sys.argv[2]+'/land_use.parquet',columns=['class','geometry'],filters=[('class','=','vineyard')]); bx=shapely.box(954700,6501100,969400,6514000)
A+=[(None,None,g) for g in (L3(g).buffer(0) for g in shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))) if g.within(bx)]
zone=shapely.union_all([g for *_,g in A]).buffer(60).simplify(5); shapely.prepare(zone); zb=zone.bounds
def dbf(f):
    b=open(f,'rb').read(); n,hl,rl=struct.unpack('<IHH',b[4:12]); fl=[]; p=32
    while b[p]!=13: fl.append((b[p:p+11].split(b'\0')[0].decode(),b[p+16])); p+=32
    for i in range(n):
        r=b[hl+i*rl:hl+(i+1)*rl]; o=1; d={}
        for nm,l in fl: d[nm]=r[o:o+l].decode('latin-1').strip(); o+=l
        yield d
def shp(f):                                                  # polygons whose box meets the zone, else None
    b=open(f,'rb').read(); p=100
    while p<len(b):
        ln=struct.unpack('>i',b[p+4:p+8])[0]*2; c=b[p+8:p+8+ln]; p+=8+ln
        if struct.unpack('<i',c[:4])[0]!=5: yield None; continue
        x0,y0,x1,y1=struct.unpack('<4d',c[4:36])
        if x0>zb[2] or x1<zb[0] or y0>zb[3] or y1<zb[1] or not zone.intersects(shapely.box(x0,y0,x1,y1)): yield None; continue
        np_,nt=struct.unpack('<2i',c[36:44]); pa=list(struct.unpack('<%di'%np_,c[44:44+4*np_]))+[nt]
        P=np.frombuffer(c[44+4*np_:44+4*np_+16*nt],'<f8').reshape(-1,2); out=[]; hol=[]
        for i in range(np_):
            q=P[pa[i]:pa[i+1]]
            if len(q)<4: continue
            a=((q[:-1,0]*q[1:,1])-(q[1:,0]*q[:-1,1])).sum(); (out if a<0 else hol).append(Polygon(q).buffer(0))
        g=shapely.union_all(out)
        yield g.difference(shapely.union_all(hol)) if hol else g
E=[]; done=None
for d in('073','074','001','038'):
    f=glob.glob(f'{W}/geo{d}/*S_FGEOL_2154.shp')[0]; got=[]
    for a,g in zip(dbf(f[:-3]+'dbf'),shp(f)):
        if g is None: continue
        g=g.intersection(zone)
        if done is not None: g=g.difference(done)              # the sheets of neighbouring départements overlap a little
        if g.area>50: got.append((a['CARTE'],a['NOTATION'],a['DESCR'],g))
    E+=got; u=shapely.union_all([g for *_,g in got]); done=u if done is None else done.union(u)
U=[]; UI={}; rows=[]
for ca,no,de,g in E:
    k=(ca,no,de)
    if k not in UI: UI[k]=len(U); U.append(k)
    rows.append([UI[k],rings(g.simplify(4),2)])
json.dump(dict(Q=2,units=U,rows=rows),open(R+'geol.json','w'),ensure_ascii=False,separators=(',',':'))
T=shapely.union_all([g for *_,g in A]); TA=T.intersection(bx); ar=collections.Counter()
for ca,no,de,g in E: ar[ca,no,de]+=g.intersection(T).area/1e4
for ca,no,de,g in E:
    if g.intersects(TA): print('upper Isere:',round(g.intersection(TA).area/1e4,1),ca,no,de[:150])
print(len(E),'polygons',len(U),'units',round(sum(ar.values())),'ha of',round(T.area/1e4),os.path.getsize(R+'geol.json'))
for k,v in ar.most_common(95): print(round(v,1),'|',' | '.join(k)[:200])
