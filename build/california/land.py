# California atlas: each winery's land and buildings (CC-043) -> land_data.js (const CAL={winery: ...})
# Usage: python3 land.py fetch    downloads into raw/land/ (not in the repo), about 15 minutes; finished files are kept
#        python3 land.py          raw/land/ + raw/stage.pkl + ca_data.js -> land_data.js
# California publishes property lines but not who owns them. So this draws the property a winery stands on, never "all it
# owns", and says how it was matched:
#   c  Napa County's public winery list (2018) has the winery on this parcel      a  the parcel has the winery's street address
#   r  Monterey County's ranch map (2017) names the winery (or its family) as the farmer of this ranch
#   o  OpenStreetMap has this vineyard under the winery's name                    p  the winery only stands on it: likely, drawn dashed
# Sources: DWR's statewide parcels (LightBox; no owner names), Napa County, Monterey County, Overture buildings, the state crop map.
# The parcel server is slow and hangs on POST and on searches by address: small GET envelopes only.
import json, sys, os, re, time, pickle, unicodedata, concurrent.futures as cf
import numpy as np, shapely
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; RAW=H+'raw/land/'; sys.path.insert(0,H)
from estates import TOWN,NAPA,RANCH,ADDR,NOT,NONE
PAR='https://gis.water.ca.gov/arcgis/rest/services/planning/i15_Parcels_Assessor_Lightbox/MapServer/0/query'
NAP='https://services1.arcgis.com/XBhYkoXKJCRHbe7M/ArcGIS/rest/services/WINERY_PUBLIC_11_29/FeatureServer/0/query'
MON='https://maps.co.monterey.ca.us/server/rest/services/Farmlands/Ranch_Map_Atlas_Data_2017/FeatureServer/0/query'
T=Transformer.from_crs(4326,3310,always_xy=True); INV=Transformer.from_crs(3310,4326,always_xy=True)
J=json.loads(re.sub(r'^const CAX=|;\s*$','',open(H+'ca_data.js').read())); CH=J['ch']; APPS=J['apps']
st=pickle.load(open(H+'raw/stage.pkl','rb')); W=st['W']; V=np.array(st['V'],dtype=object); vt=shapely.STRtree(V)
slug=lambda s: re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFD',s.replace("'",'')).encode('ascii','ignore').decode().lower()).strip('-')
door=lambda c: shapely.Point(c['xy'][0]*100,-c['xy'][1]*100)

# ---------- downloads
def get(url,**k):
    import requests
    p=dict(where='1=1',outFields='*',returnGeometry='true',outSR=4326,geometryPrecision=6,f='json'); p.update(k); out=[]; off=0
    while True:
        for a in range(4):
            try:
                d=requests.get(url,params=dict(p,resultOffset=off,resultRecordCount=1000),timeout=60).json(); assert 'features' in d,d; break
            except Exception:
                if a==3: raise
                time.sleep(2+3*a)
        out+=d['features']; off+=len(d['features'])
        if not d.get('exceededTransferLimit') or not d['features']: return out
def around(x,y,r):
    lo,la=INV.transform(x,y); dx,dy=r/88000,r/111000
    return get(PAR,geometry='%f,%f,%f,%f'%(lo-dx,la-dy,lo+dx,la+dy),geometryType='esriGeometryEnvelope',inSR=4326,spatialRel='esriSpatialRelIntersects',outFields='OBJECTID,COUNTYNAME,SITE_ADDR')
def spots(c):
    """points whose parcels we need: the door, the county's points, a corrected address"""
    P=door(c); o=[(P.x,P.y,600)]
    for n in NAPA.get(c['n'],[]):
        f=NL[n]; o.append((*T.transform(f['geometry']['x'],f['geometry']['y']),20))
    a=ADDR.get(c['n'])
    if a and a[1]: o.append((*T.transform(a[2],a[1]),300))
    return o
def load(name): return json.load(open(RAW+name))
def fetch():
    os.makedirs(RAW,exist_ok=True); global NL
    for n,u,k in (('napa.json',NAP,{}),('monterey.json',MON,dict(where="UPPER(CROPLIST) LIKE '%GRAPE%'",outFields='PERMITTEE,RANCHNAME'))):
        if not os.path.exists(RAW+n): json.dump(get(u,**k),open(RAW+n,'w')); print(n,len(load(n)),flush=True)
    NL={f['attributes']['Name']:f for f in load('napa.json')}
    def one(c):
        fn=RAW+'p-'+slug(c['n'])+'.json'
        if os.path.exists(fn): return
        try: d={f['attributes']['OBJECTID']:f for x,y,r in spots(c) for f in around(x,y,r)}; json.dump(list(d.values()),open(fn,'w'))
        except Exception as e: print('not read, run again:',c['n'],str(e)[:90],flush=True)
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(one,CH))
    if not os.path.exists(RAW+'buildings.parquet'): buildings()
    if not os.path.exists(RAW+'osm.parquet'): named()
def buildings():
    """Overture building footprints within about 700 m of every point above, and inside the Monterey ranches"""
    import io, pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc
    sys.argv=['x',RAW,'none']; exec(open(H+'fetch.py').read().split('col=lambda tb,c')[0],globals())   # its parquet-over-HTTP reader
    pts=[INV.transform(x,y) for c in CH for x,y,_ in spots(c)]; B0=np.array([(x-.008,y-.0063,x+.008,y+.0063) for x,y in pts]+[INV.transform(*g.bounds[:2])+INV.transform(*g.bounds[2:]) for _,_,g in ranches()])
    def meta(kz):
        f=pq.ParquetFile(io.BufferedReader(RF(B+kz[0],kz[1]),buffer_size=1<<18)); md=f.metadata; ix={md.schema.column(i).path:i for i in range(md.num_columns)}; o=[]
        for g in range(md.num_row_groups):
            x0,x1,y0,y1=[md.row_group(g).column(ix['bbox.'+k]).statistics for k in ('xmin','xmax','ymin','ymax')]
            if ((B0[:,0]<=x1.max)&(B0[:,2]>=x0.min)&(B0[:,1]<=y1.max)&(B0[:,3]>=y0.min)).any(): o.append((kz,g))
        return o
    def rows(j):
        f=pq.ParquetFile(io.BufferedReader(RF(B+j[0][0],j[0][1]),buffer_size=1<<20)); b=f.read_row_group(j[1],columns=['bbox']).column('bbox').combine_chunks()
        x0,x1,y0,y1=[pc.struct_field(b,k).to_numpy(zero_copy_only=False) for k in ('xmin','xmax','ymin','ymax')]; m=np.zeros(len(x0),bool)
        for q in B0: m|=(x1>=q[0])&(x0<=q[2])&(y1>=q[1])&(y0<=q[3])
        return f.read_row_group(j[1],columns=['id','geometry']).filter(pa.array(m)) if m.any() else None
    with cf.ThreadPoolExecutor(24) as ex: js=[x for r in ex.map(meta,files('theme=buildings/type=building')) for x in r]
    with cf.ThreadPoolExecutor(8) as ex: t=pa.concat_tables([x for x in ex.map(rows,js) if x is not None],promote_options='default')
    pq.write_table(t,RAW+'buildings.parquet'); print('buildings',t.num_rows)
def named():
    """the vineyards that have a name on OpenStreetMap (through Overture)"""
    import pyarrow as pa, pyarrow.compute as pc, pyarrow.parquet as pq
    sys.argv=['x',RAW,'none']; exec(open(H+'fetch.py').read().split('def near()')[0],globals())
    t=scan('theme=base/type=land_use',['class','names','geometry'],lambda tb,x,y: (col(tb,'class')=='vineyard')&np.array([bool(v and v['primary']) for v in tb.column('names').to_pylist()]))
    t=pa.table(dict(name=pc.struct_field(t.column('names'),'primary'),geometry=t.column('geometry'))); pq.write_table(t,RAW+'osm.parquet'); print('named vineyards',t.num_rows)

# ---------- reading them back
def poly(rs):
    """Esri rings -> polygon in EPSG:3310; a ring inside a bigger one is a hole"""
    g=None
    for p in sorted((shapely.Polygon(np.column_stack(T.transform(*np.array(r,float).T))).buffer(0) for r in rs if len(r)>3),key=lambda p:-p.area):
        g=p if g is None else g.difference(p) if g.buffer(1).contains(p) else g.union(p)
    return g
def ranches(): return [(f['attributes']['PERMITTEE'],f['attributes']['RANCHNAME'],poly(f['geometry']['rings'])) for f in load('monterey.json') if f.get('geometry')]
SKIP=re.compile(r'\b(road|rd|avenue|ave|street|st|drive|dr|lane|ln|trail|trl|north|n|south|s|east|e|west|w|boulevard|blvd|suite|ste|unit|court|ct|way|place|pl|saint|circle|cir|valley|mt|mount)\b')
def words(s):
    s=re.sub(r'gravenstein hwy','hwy 116',(s or '').lower()); s=re.sub(r'\b(ca-|highway|hwy|state route)\s*(?=\d)','hwy',s)
    return SKIP.sub(' ',re.sub('[^a-z0-9]',' ',s)).split()
def same(a,b,near=True):
    """same street number and the same first word of the street (some counties shorten "St Helena Hwy N" to "N ST": fine next door)"""
    a,b=words(a),words(b); n=next((i for i,x in enumerate(a) if x.isdigit()),None)
    if n is None or not b or a[n]!=b[0]: return False
    a=[re.sub('^hwy$','',x) for x in a[n+1:]]; b=[re.sub('^hwy$','',x) for x in b[1:]]; a,b=[x for x in a if x],[x for x in b if x]
    return a[0][:4]==b[0][:4] if a and b else near
def address(c):
    if c['n'] in ADDR: return ADDR[c['n']][0]
    P=door(c); w=[x for x in W if x['n']==c.get('wn') and shapely.Point(*T.transform(*x['ll'])).distance(P)<30]; return w[0]['adr'] if w else ''

# ---------- output, in the page's map units (100 m, y down)
def enc_ring(cs):
    p=[(round(x),round(-y)) for x,y in cs]; o=[*p[0]]; px,py=p[0]
    for x,y in p[1:]:
        if (x,y)!=(px,py): o+=[x-px,y-py]; px,py=x,y
    return ','.join(map(str,o)) if len(o)>=6 else None
def enc(g,tol,minA):
    out=[]
    for p in getattr(g.simplify(tol),'geoms',[g.simplify(tol)]):
        if p.geom_type!='Polygon' or p.area<minA: continue
        rs=[enc_ring(list(r.coords)[:-1]) for r in [p.exterior,*[h for h in p.interiors if shapely.Polygon(h).area>=minA]]]
        if rs[0]: out.append(';'.join(r for r in rs if r))
    return ' '.join(out)
def dec(s):
    out=[]
    for p in s.split(' '):
        rs=[]
        for r in p.split(';'):
            a=np.array([int(x) for x in r.split(',')],float).reshape(-1,2).cumsum(0); a[:,1]*=-1; rs.append(a)
        out.append(shapely.Polygon(rs[0],rs[1:]).buffer(0))
    return out
uni=lambda gs: shapely.union_all(gs).buffer(1.5,join_style='mitre').buffer(-1.5,join_style='mitre') if len(gs) else shapely.Polygon()

def build():
    global NL; import pyarrow.parquet as pq
    NL={f['attributes']['Name']:f for f in load('napa.json')}; R=ranches()
    t=pq.read_table(RAW+'buildings.parquet').to_pydict(); BG=np.array([shapely.transform(g,lambda q:np.column_stack(T.transform(q[:,0],q[:,1]))) for g in shapely.from_wkb(t['geometry'])],dtype=object); bt=shapely.STRtree(BG)
    # the vineyard exactly as the page draws it, so that a winery's vines line up with the fields under them
    F=np.array([p for s in J['unk'].values() for p in dec(s)],dtype=object); ft=shapely.STRtree(F)
    OS=pq.read_table(RAW+'osm.parquet').to_pydict(); OG=[shapely.transform(g,lambda q:np.column_stack(T.transform(q[:,0],q[:,1]))) for g in shapely.from_wkb(OS['geometry'])]
    key=lambda s: set(re.sub('[^a-z ]','',s.lower()).split())-{'winery','vineyard','vineyards','wine','wines','estate','cellars','the','family','de','of','and'}
    OUT={}; n=dict(town=0,none=0,sure=0,likely=0)
    for c in CH:
        nm=c['n']; P=door(c); rec={}
        near=lambda g,r: [k for k in bt.query(g,predicate='intersects') if BG[k].distance(P)<r]
        if nm in NONE: OUT[nm]=dict(none=NONE[nm]); n['none']+=1; print('none   ',nm); continue
        sure=[]; how=set(); like=[]; names=[]
        if nm not in TOWN:
            par=[(f['attributes']['SITE_ADDR'],poly(f['geometry']['rings'])) for f in load('p-'+slug(nm)+'.json') if f.get('geometry') and f['geometry'].get('rings')]
            par=[(a,g) for a,g in par if g is not None and g.area>300]; adr=address(c)
            for x in NAPA.get(nm,[]):
                q=shapely.Point(*T.transform(NL[x]['geometry']['x'],NL[x]['geometry']['y'])); hit=[g for _,g in par if g.contains(q)]
                if not hit: print('   county point of',x,'is on no parcel')
                sure+=hit; how|={'c'} if hit else set()
            hit=[g for a,g in par if adr and same(adr,a,g.distance(P)<150)]; sure+=hit; how|={'a'} if hit else set()
        for who,what in RANCH.get(nm,[]):
            hit=[(r,g) for p,r,g in R if p==who and what in (None,r)]; assert hit,(nm,who,what); sure+=[g for _,g in hit]; names+=[r for r,_ in hit]; how.add('r')
        a=key(nm); hit=[g for x,g in zip(OS['name'],OG) if a and a==key(x) and g.distance(P)<1000] if nm not in TOWN else []; sure+=hit; how|={'o'} if hit else set()
        if nm not in TOWN and nm not in NOT: like=[g for _,g in par if g.contains(P) and not any(g.intersection(s).area>(.5 if s.contains(P) else .9)*g.area for s in sure) and (g.area>3000 or not sure)]
        G=uni(sure); L=uni([g.difference(G) for g in like]); L=shapely.union_all([p for p in getattr(L,'geoms',[L]) if p.area>300]) if not L.is_empty else L
        if not L.is_empty: how.add('p')
        A=shapely.union_all([G,L]); home=P
        # its building: the largest close to the door; else the largest on the land it stands on
        if nm in TOWN: ks=sorted(near(P.buffer(60),60),key=lambda k:(BG[k].distance(P)>1,BG[k].distance(P))); main=ks[:1]; rest=[]
        else:
            q=[shapely.Point(*T.transform(NL[x]['geometry']['x'],NL[x]['geometry']['y'])) for x in NAPA.get(nm,[])[:1]]
            if q and not near(P.buffer(60),60) and A.distance(q[0])<5: home=q[0]   # the county knows better where on the property it is
            elif not A.is_empty and A.distance(P)>5: home=max(getattr(A,'geoms',[A]),key=lambda p:p.area).representative_point()
            on=[k for k in bt.query(A,predicate='intersects') if BG[k].intersection(A).area>.5*BG[k].area and BG[k].area>40]
            d=lambda r: [k for k in on if BG[k].distance(home)<r]
            cand=d(60) or d(250) or on; main=[max(cand,key=lambda k:BG[k].area)] if cand else []
            if main and like and not G.is_empty and G.distance(P)>5:   # listed on the likely part, but the real works are on the certain part
                big=[k for k in on if BG[k].intersection(G).area>.5*BG[k].area and BG[k].area>3*BG[main[0]].area]; main=[max(big,key=lambda k:BG[k].area)] if big else main
            rest=[k for k in on if k not in main and (BG[k].area>=80 or BG[k].distance(home)<250)]
        M=BG[main[0]] if main else None; at=M.representative_point() if M is not None else home
        # property lines and the crop map are up to about 20 m out against each other: a field almost wholly on the land counts whole
        def on_land(g):
            x=g.intersection(A); s=x.area/g.area; return g if s>.85 else None if s<.1 and x.area<4000 else x
        fields=lambda tr,X: [x for x in (on_land(X[k]) for k in tr.query(A,predicate='intersects')) if x is not None] if not A.is_empty else []
        vines=shapely.union_all(fields(ft,F)); vha=sum(x.area for x in fields(vt,V))/1e4
        rec=dict(h=''.join(sorted(how)),p=[round(at.x/100,2),round(-at.y/100,2)])
        if not A.is_empty:
            rec.update(ha=round(A.area/1e4,1),vh=round(vha,1))
            if not G.is_empty: rec['s']=enc(G,2.5,300)
            if not L.is_empty: rec['l']=enc(L,2.5,300); rec['lh']=round(L.area/1e4,1)
            e=enc(vines,.6,300); 
            if e: rec['v']=e
            close=[p for p in getattr(A,'geoms',[A]) if p.distance(at)<2500]; b=shapely.union_all([*close,at.buffer(150)]).bounds; rec['bb']=[round(b[0]/100,1),round(-b[3]/100,1),round(b[2]/100,1),round(-b[1]/100,1)]
        else: b=at.buffer(250).bounds; rec['bb']=[round(b[0]/100,1),round(-b[3]/100,1),round(b[2]/100,1),round(-b[1]/100,1)]; rec['town']=1; n['town']+=1
        # t: the top of the building, where its name goes. z: how big its land (or, in town, the building) is, in map units. The page shows the dot until this is a few pixels across
        if M is not None: rec['m']=enc(M,.7,20); rec['t']=round(-M.bounds[3]/100,2); rec['z']=round((sum(p.area for p in getattr(A,'geoms',[A]) if p.distance(at)<5) or M.area)**.5/100,2)
        o=' '.join(x for x in (enc(BG[k],.7,20) for k in rest) if x)
        if o: rec['b']=o
        if not A.is_empty and A.distance(at)<1e5 and any(p.distance(at)>2500 for p in getattr(A,'geoms',[A])): b=A.bounds; rec['lb']=[round(b[0]/100,1),round(-b[3]/100,1),round(b[2]/100,1),round(-b[1]/100,1)]
        if names: rec['r']=sorted({re.sub(r' \d+$','',x).title().replace("'S","'s") for x in names})
        if not A.is_empty: n['sure' if not G.is_empty else 'likely']+=1
        OUT[nm]=rec
        print('%-32s %-5s %6s ha, vines %5s, likely %5s, %2d buildings, moved %4d m%s%s'%(nm,rec['h'],rec.get('ha','-'),rec.get('vh','-'),rec.get('lh','-'),len(rest)+len(main),at.distance(P),'' if main else '  NO BUILDING',' TOWN' if nm in TOWN else ''))
    js='const CAL='+json.dumps(OUT,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'; open(H+'land_data.js','w').write(js)
    print(n,'total',len(js),{k:sum(len(r.get(k,'')) for r in OUT.values()) for k in 'slvmb'})
if __name__=='__main__': fetch() if sys.argv[1:]==['fetch'] else build()
