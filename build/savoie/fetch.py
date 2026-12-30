# Savoie atlas (CC-042) step 0: the official French open data -> raw/{aoc.txt,pm.json,cad.json,communes.json}
# Usage: python3 -I build/savoie/fetch.py <work dir>
# <work dir> holds the DGFiP "parcelles des personnes morales" files, situation 2026, unzipped: PM_26_NB_{010,380,730,740}.csv
# (https://www.data.gouv.fr/datasets/fichiers-des-locaux-et-des-parcelles-des-personnes-morales/). The rest comes from
# IGN's Géoplateforme WFS (data.geopf.fr): INAO's plot-by-plot delimitation of each cru, and the land register's parcels.
# Only companies are in the DGFiP file. The names kept in pm.json are those of the companies domaines.py ties to a
# producer; every other owner is stored as -1.
import csv, sys, json, os, pickle, urllib.request, urllib.parse, concurrent.futures as cf, time
import shapely, numpy as np
from shapely.geometry import shape
from pyproj import Transformer
H=os.path.dirname(os.path.abspath(__file__))+'/'; W=sys.argv[1]; R=H+'raw/'
sys.path.insert(0,H); from domaines import REG; from geo import rings
WFS='https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&OUTPUTFORMAT=application/json&'
def wfs(**k):
    for i in range(4):
        try:
            with urllib.request.urlopen(WFS+urllib.parse.urlencode(k),timeout=90) as f: return json.load(f)['features']
        except Exception as e:
            err=e; time.sleep(2*(i+1))
    raise err
# ---- download (kept in <work dir>/cache.pkl, so a change of REG only repeats the last step)
if not os.path.exists(W+'/cache.pkl'):
    T=Transformer.from_crs(4326,2154,always_xy=True); L=lambda g: shapely.transform(g,lambda a: np.column_stack(T.transform(a[:,0],a[:,1])))
    A=wfs(TYPENAMES='AOC-VITICOLES:aire_parcellaire',CQL_FILTER="denom LIKE '%Savoie%' OR denom LIKE '%Seyssel%'")
    aoc=[(f['properties']['denom'],shape(f['geometry']).buffer(0)) for f in A]; aoc=[a for a in aoc if a[1].area>20]
    zone=shapely.union_all([g for d,g in aoc]); COM={}
    for dep in('01','38','73','74'):
        for f in wfs(TYPENAMES='CADASTRALPARCELS.PARCELLAIRE_EXPRESS:commune',CQL_FILTER=f"code_dep='{dep}'"):
            q=f['properties']; g=L(shape(f['geometry'])).buffer(0)
            if g.intersection(zone).area>500 or q['nom_com'] in('Cevins','Aiton','Albertville'): COM[q['code_insee']]=(q['nom_com'],g)
    rows=[]                                                    # register: the vine rows of companies in those communes
    for d in('010','380','730','740'):
        with open(f'{W}/PM_26_NB_{d}.csv',encoding='utf-8') as f:
            r=csv.reader(f,delimiter=';'); next(r)
            for x in r:
                i=x[0].zfill(2)+x[2].zfill(3)
                if x[15].startswith('VI') and i in COM: rows.append((i+(x[4].strip() or '000').zfill(3)+x[5].strip().zfill(2)+x[6].strip().zfill(4),x[14].strip(),round(float(x[16] or 0)),x[17][:1],x[23].strip()))
    ids=sorted({r[0] for r in rows}); G={}
    def get(b): return wfs(TYPENAMES='CADASTRALPARCELS.PARCELLAIRE_EXPRESS:parcelle',CQL_FILTER='idu IN (%s)'%','.join("'%s'"%i for i in b))
    with cf.ThreadPoolExecutor(6) as ex:
        for fs in ex.map(get,[ids[i:i+80] for i in range(0,len(ids),80)]):
            for f in fs: G[f['properties']['idu']]=(f['properties']['contenance'] or 0,L(shape(f['geometry'])).buffer(0))
    print('parcels',len(G),'of',len(ids)); pickle.dump((aoc,COM,rows,G),open(W+'/cache.pkl','wb'))
aoc,COM,rows,G=pickle.load(open(W+'/cache.pkl','rb'))
# ---- pack for the repository
zone=shapely.union_all([g for d,g in aoc]); out=[]
for d,g in aoc:                                                # INAO's polygons never overlap: each lists every name its land may carry
    pt=g.representative_point(); co=next((k for k,(n,c) in COM.items() if c.contains(pt)),None) or min(COM,key=lambda k:COM[k][1].distance(pt))
    out.append(f'{d}|{co}|{rings(g)}\n')
open(R+'aoc.txt','w',encoding='utf8').write(''.join(sorted(out)))
json.dump({k:n for k,(n,g) in sorted(COM.items())},open(R+'communes.json','w'),ensure_ascii=False,indent=0)
want={n for v in REG.values() for n,h in v}; names=sorted({r[4] for r in rows}&want); assert not want-set(names),want-set(names)
own={n:i for i,n in enumerate(names)}; nr=[]; keep={}
for idu,suf,a,dr,n in rows:
    if idu not in G: continue
    c,g=G[idu]; inz=g.intersection(zone).area>.3*g.area
    if not inz and n not in own: continue                      # outside the appellation: only the atlas's own producers
    nr.append(f'{idu};{suf};{a};{own.get(n,-1)}'); keep[idu]=[c,rings(g,.5)]
json.dump(dict(N=names,rows=sorted(set(nr))),open(R+'pm.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(dict(Q=.5,parcels=dict(sorted(keep.items()))),open(R+'cad.json','w'),separators=(',',':'))
print(len(aoc),'INAO polygons',round(zone.area/1e4),'ha;',len(nr),'vine rows,',len(keep),'parcels,',len(names),'named companies')
for f in('aoc.txt','pm.json','cad.json'): print(f,os.path.getsize(R+f))
