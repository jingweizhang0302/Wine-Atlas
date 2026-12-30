# Base map for the Savoie page from Overture (OSM) parquet, in the page's map units (x=(X-900000)/100, y=(6600000-Y)/100, Lambert-93)
# Usage: python3 bmap.py <overture dir with land, land_use, water, segment, division, division_area parquet>
# Detail follows the mapped vineyards (OpenStreetMap) of the communes of the appellations (communes.py) and of
# Aiton, Albertville and Cevins, so it does not need stage.pkl. The layers are worked out in parallel (about 4 minutes).
# The Overture fetch box is lon 5.60-6.80, lat 45.30-46.50; build/basemap/farmap.py widens it afterwards.
import json, sys, collections, warnings, time, os, numpy as np
warnings.filterwarnings('ignore')
import pyarrow.parquet as pq, shapely
from concurrent.futures import ProcessPoolExecutor
from shapely import wkb
from shapely.geometry import box, Polygon
from shapely.geometry.polygon import orient
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; OV=sys.argv[1]
sys.path.insert(0,H); from communes import ALL
OX,OY=900000,6600000
T=Transformer.from_crs(4326,2154,always_xy=True)
def toxy(g):
    def f(a):
        X,Y=T.transform(a[:,0],a[:,1]); return np.column_stack([(X-OX)/100,(OY-Y)/100])
    return shapely.transform(g,f)
def vines():
    """OSM vineyards (map units) in the communes of the appellations, and the mountain ones of the upper Isere and Arc"""
    d=pq.read_table(OV+'/division_area.parquet',columns=['subtype','country','names','geometry']).to_pylist()
    cs=[toxy(shapely.from_wkb(r['geometry'])) for r in d if r['country']=='FR' and r['subtype']=='locality' and r['names']['primary'] in ALL and not(r['names']['primary']=='Apremont' and shapely.from_wkb(r['geometry']).centroid.y>46)]
    t=pq.read_table(OV+'/land_use.parquet',columns=['class','geometry'],filters=[('class','=','vineyard')])
    v=toxy(shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False)))
    U=shapely.union_all(cs).buffer(3); up=box(535,830,700,1000)   # Aiton, Albertville and Cevins (Vin des Allobroges)
    return U,[g for g in v if g.geom_type in('Polygon','MultiPolygon') and (g.centroid.within(U) or g.centroid.within(up))]
HA=1/100.0   # 1 ha in units^2 (1 unit = 100 m)
def woods(s,c,g):
    if s=='forest' and g.geom_type in('Polygon','MultiPolygon'): return ('W','p',[('a',0.06,4*HA),('o',0.35,200*HA)])
def landuse(s,c,g):
    if g.geom_type not in('Polygon','MultiPolygon'): return None
    if c=='vineyard': return ('V','p',[('a',0.04,0.3*HA),('o',0.2,20*HA)])
    if s=='residential' or c in('industrial','retail','commercial'): return ('U','p',[('a',0.04,0.8*HA),('o',0.2,25*HA)])
def water(s,c,g):
    if g.geom_type in('Polygon','MultiPolygon'):
        if c in('swimming_pool','wastewater','sewage','fish_pass'): return None
        return ('A','p',[('a',0.03,0.3*HA),('o',0.12,8*HA)])
    if g.geom_type in('LineString','MultiLineString'):
        if s=='river' or c=='canal': return ('S1','l',[('a',0.02,0),('o',0.08,0)])
        if s=='stream': return ('S2','l',[('n',0.04,1.5)])
def seg(s,c,g):
    if s=='rail':
        if c in ('standard_gauge','high_speed','narrow_gauge'): return ('T','l',[('a',0.02,0),('o',0.08,0)])
        return None
    if s!='road': return None
    if c in('motorway','trunk'): return ('R1','l',[('a',0.02,0),('o',0.1,0)])
    if c in('primary','secondary'): return ('R2','l',[('a',0.025,0),('o',0.1,0)])
    if c=='tertiary': return ('R3','l',[('a',0.025,0)])
    if c in('residential','unclassified','living_street'): return ('R4','l',[('n',0.025,0.5)])
FN={'land':woods,'land_use':landuse,'water':water,'segment':seg}
def enc_line(cs):
    q=[(round(x*100),round(y*100)) for x,y in cs]
    o=[q[0][0],q[0][1]]; px,py=q[0]
    for x,y in q[1:]:
        if x==px and y==py: continue
        o+=[x-px,y-py]; px,py=x,y
    return ','.join(map(str,o)) if len(o)>=4 else None
def work(a):
    n,Z=a; f=FN[n]; L=collections.defaultdict(list); RAW=collections.defaultdict(list)
    t=pq.read_table(OV+'/%s.parquet'%n,columns=['subtype','class','geometry'])
    gs=toxy(shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False)))
    for g,s,c in zip(gs,t.column('subtype').to_pylist(),t.column('class').to_pylist()):
        r=f(s,c,g)
        if r:
            for zone,tol,mn in r[2]: RAW[(r[0],r[1],zone,tol,mn)].append(g)
    for (layer,kind,zone,tol,mn),gs in RAW.items():
        zg=Z[zone]; tr=shapely.STRtree(gs); idx=tr.query(zg,predicate='intersects'); gs=np.array([gs[i] for i in idx],dtype=object)
        if not len(gs): continue
        if kind=='p':
            gs=shapely.simplify(shapely.buffer(gs,0),tol/3); u=shapely.intersection(shapely.union_all(gs),zg).simplify(tol,preserve_topology=True)
            for p in getattr(u,'geoms',[u]):
                if p.geom_type!='Polygon' or p.area<mn: continue
                p=orient(p,1.0)
                rs=[enc_line(list(p.exterior.coords)[:-1])]+[enc_line(list(h.coords)[:-1]) for h in p.interiors if Polygon(h).area>=mn*0.5]
                rs=[r for r in rs if r]
                if rs: L[layer].append(';'.join(rs))
        else:
            shapely.prepare(zg)
            for u in shapely.intersection(gs,zg):
                if u is None or u.is_empty: continue
                u=u.simplify(tol)
                for p in getattr(u,'geoms',[u]):
                    if p.geom_type!='LineString' or p.length<mn: continue
                    e=enc_line(list(p.coords))
                    if e: L[layer].append(e)
        print(layer,zone,len(L[layer]),flush=True)
    return dict(L)
if __name__=='__main__':
    t0=time.time(); U,V=vines(); core=shapely.union_all([v.buffer(0.5,quad_segs=2) for v in V]); x0,y0,x1,y1=core.bounds
    print('vineyards',len(V),round(sum(v.area for v in V)),'ha; frame',[round(v) for v in (x0,y0,x1,y1)],flush=True)
    lim=toxy(shapely.points([5.62,6.78],[46.48,45.32])); WIDE=box(max(x0-60,lim[0].x+2),max(y0-60,lim[0].y+2),min(x1+60,lim[1].x-2),min(y1+60,lim[1].y-2))
    AOI=core.buffer(30,quad_segs=4).simplify(2).intersection(WIDE); NEAR=core.buffer(12,quad_segs=4).simplify(2).intersection(WIDE)
    Z={'a':AOI,'o':WIDE.difference(AOI),'n':NEAR}
    L={}
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(work,[(n,Z) for n in ('land','segment','land_use','water')]): L.update(r)
    P=[]
    for r in pq.read_table(OV+'/division.parquet').to_pylist():
        if r['subtype']!='locality' or r['class'] not in('city','town','village','hamlet'): continue
        g=toxy(wkb.loads(r['geometry']))
        if g.geom_type!='Point': g=g.representative_point()
        inA=AOI.contains(g)
        if not WIDE.contains(g) or (r['class']=='hamlet' and not inA) or (r['class']=='village' and not inA and (r['population'] or 0)<800): continue
        nm=(r['names'] or {}).get('primary')
        if nm: P.append([nm,{'city':0,'town':1,'village':2,'hamlet':3}[r['class']],round(g.x,2),round(g.y,2)])
    js='const OSMB='+json.dumps({'L':{k:' '.join(v) for k,v in L.items()},'P':P},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
    open(H+'osm_savoie.js','w').write(js)
    json.dump({'frame':[x0,y0,x1,y1],'wide':list(WIDE.bounds)},open(H+'raw/frame.json','w'))
    print({k:len(' '.join(v)) for k,v in L.items()},'places',len(P),'total',len(js),round(time.time()-t0),'s')
