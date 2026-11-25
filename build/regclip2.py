import json, pickle, collections, warnings
warnings.filterwarnings('ignore')
import shapely
from shapely.geometry import Polygon, MultiPolygon
from shapely.strtree import STRtree
from shapely.validation import make_valid
from pyproj import Transformer
S='/tmp/claude-0/-home-user/d703d9d6-5d3c-51cb-86b9-f968ea35b486/scratchpad/'
N=json.load(open(S+'reg/namesg.json')); recs=pickle.load(open(S+'reg/recs.pkl','rb'))
FT=json.load(open(S+'feat_burgundy.json')); FR,KX,SC,oX,oY=FT['FR'],FT['KX'],FT['SC'],FT['oX'],FT['oY']
fw=Transformer.from_crs(4326,2154,always_xy=True)
bw=Transformer.from_crs(2154,4326,always_xy=True)
def xy2ll(x,y): return ((x-oX)/(KX*SC)+FR['lo0'], FR['la1']-(y-oY)/SC)
def poly_xy(rings):
    ps=[]
    for r in rings:
        ll=[xy2ll(x,y) for x,y in r]; X,Y=fw.transform([a for a,b in ll],[b for a,b in ll])
        p=Polygon(list(zip(X,Y)))
        if not p.is_valid: p=make_valid(p).buffer(0)
        ps.append(p)
    return shapely.union_all(ps)
D=json.load(open(S+'reg/rfdump.json'))
geoms=[r[2] for r in recs]; tree=STRtree(geoms)
OPEN=3.0
out={}
for tab in ['burgundy','chablis']:
  for c in D[tab]['rf']:
    C=poly_xy(c['rings'])
    if C.is_empty: continue
    by=collections.defaultdict(list)
    for i in tree.query(C):
        g=geoms[i]; I=g.intersection(C)
        if I.area<40: continue
        I2=I.buffer(-OPEN,join_style='mitre').buffer(OPEN,join_style='mitre').intersection(C)
        I2=shapely.union_all([p for p in getattr(I2,'geoms',[I2]) if p.geom_type=='Polygon' and p.area>=60]) if not I2.is_empty else I2
        if I2.is_empty or I2.area<60: continue
        by[recs[i][1]].append(I2)
    pieces=[]
    for k,gs in by.items():
        u=shapely.union_all(gs)
        pieces.append((k,u))
    pieces.sort(key=lambda t:-t[1].area)
    out[tab+'|'+str(c['k'])]=dict(vk=c['vk'],nm=c['nm'],cn=c['cn'],r=c['r'],area=C.area,pieces=pieces,gl=c['gl'],ar=c['area'])
pickle.dump(out,open(S+'reg/clip.pkl','wb'))
def nm(k): return ' + '.join(N[int(''.join(ch for ch in e if ch.isdigit()))]+('' if e[-1].isdigit() else ' ['+e[-1]+']') for e in k.split('.'))
tot=sum(len(v['pieces']) for v in out.values()); print('climats with pieces',sum(1 for v in out.values() if v['pieces']),'of',len(out),'pieces',tot)
for want in [('beaune','Les Grèves'),('vosne-romanee','Romanée-Conti'),('vosne-romanee','La Romanée'),('vougeot','Clos de Vougeot'),('gevrey-chambertin','Chambertin'),('puligny-montrachet','Le Montrachet'),('chablis','Les Clos')]:
    for v in out.values():
        if v['vk']==want[0] and v['nm']==want[1]:
            cov=sum(p.area for k,p in v['pieces'])/v['area']
            print('\n##',want,'outline',round(v['area']/1e4,2),'ha  registry cover',round(100*cov),'%')
            for k,p in v['pieces'][:12]: print('   ',round(p.area/1e4,3),nm(k))
            print('   atlas:',[(g[0],g[1]) for g in v['gl'] if g[2]=='rec'][:10])
