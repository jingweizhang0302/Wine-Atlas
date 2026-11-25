import json, pickle, re, unicodedata, collections, warnings
warnings.filterwarnings('ignore')
import shapely
from pyproj import Transformer
S='/tmp/claude-0/-home-user/d703d9d6-5d3c-51cb-86b9-f968ea35b486/scratchpad/'
N=json.load(open(S+'reg/namesg.json')); out=pickle.load(open(S+'reg/clip.pkl','rb'))
FT=json.load(open(S+'feat_burgundy.json')); FR,KX,SC,oX,oY=FT['FR'],FT['KX'],FT['SC'],FT['oX'],FT['oY']
bw=Transformer.from_crs(2154,4326,always_xy=True)
def ll2xy(lo,la): return ((lo-FR['lo0'])*KX*SC+oX,(FR['la1']-la)*SC+oY)
STOP=set('SARL SAS SASU SA SCEV SCEA SCE SC SCI SCA SCP SNC EARL GFA GFV GAEC SOC SOCIETE STE CIVILE CIV CIVIL CIVILS AGRICOLE VITICOLE GROUPEMENT FONCIER FONCIERE RURAL EXPLOITATION EXPLOIT EXPL D L DU DE DES LA LE LES ET AND THE DOMAINE DOMAINES DOM VIGNOBLE VIGNOBLES PERE PERES FILS FRERE FRERES SOEUR SOEURS HERITIERS MAISON VINS CIE COMPAGNIE PARTICULIERE FAMILLE ASSOCIES HOLDING PARTNERS ENFANTS SES FILLES GROUPE GRPT PARTICIPATION INVESTISSEMENT S A C P E F T G V M B R N U'.split())
def toks(s):
    s=unicodedata.normalize('NFD',s); s=''.join(c for c in s if unicodedata.category(c)!='Mn').upper()
    s=re.sub(r"[^A-Z0-9]+",' ',s.replace('&',' '))
    return [t for t in s.split() if t not in STOP and len(t)>1]
def match(reg, gl):
    R=set(toks(reg)); best=[]; 
    for g in gl:
        A=set(toks(g[0]))
        if not A or not A<=R: continue
        if len(A)==1 and len(next(iter(A)))<4: continue
        f=len(A)/len(R)
        if not (f>0.5 or (f==0.5 and len(A)>=2)): continue
        best.append((len(A),g[0]))
    if not best: return None
    best.sort(reverse=True)
    if len(best)>1 and best[0][0]==best[1][0]: return None
    return best[0][1]
ALIAS={'VIGNOBLE DES CABOTTES':'Bouchard Père & Fils'}  # set by the user, 2026-11-24
SMALL=set('de du des la le les et en sur sous aux au'.split())
UP=set('SARL SAS SASU SA SCEV SCEA SCE SC SCI SCA SCP SNC EARL GFA GFV GAEC SCPI'.split())
def pretty(s):
    w=s.split(); o=[]
    for i,x in enumerate(w):
        if x in UP or (len(x)==1 and x.isalpha()): o.append(x); continue
        y=x.lower()
        if i and y in SMALL: o.append(y); continue
        if y.startswith("d'") or y.startswith("l'"): o.append(y[:2]+y[2:].capitalize()); continue
        o.append('-'.join(p.capitalize() for p in y.split('-')))
    return ' '.join(o)
ROLE={'':'', 'N':'bare owner','U':'usufruct','B':'lessor','R':'lease','E':'emphyteutic lessee','G':'manager','S':'trustee','V':'seller','W':'other right'}
def keyparts(k):
    r=[]
    for e in k.split('.'):
        d=''.join(ch for ch in e if ch.isdigit()); c=e[len(d):]
        r.append((int(d),c))
    return r
def label(k):
    ps=keyparts(k)
    return ' with '.join(pretty(N[i])+(' ('+ROLE.get(c,'other right')+')' if c else '') for i,c in ps)
def enc_geom(g):
    g=g.simplify(0.8,preserve_topology=True)
    polys=[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>=20]
    out=[]
    for p in polys:
        rs=[]
        for ring in [p.exterior]+list(p.interiors):
            cs=list(ring.coords)[:-1]
            if len(cs)<3: continue
            X,Y=bw.transform([c[0] for c in cs],[c[1] for c in cs])
            pts=[ll2xy(a,b) for a,b in zip(X,Y)]
            q=[(round(x*1000),round(y*1000)) for x,y in pts]
            s=[q[0][0],q[0][1]]
            for j in range(1,len(q)): s+= [q[j][0]-q[j-1][0], q[j][1]-q[j-1][1]]
            rs.append(','.join(map(str,s)))
        if rs: out.append(';'.join(rs))
    return '|'.join(out)
PF={}
def fixring(g):
    q=max(getattr(g,'geoms',[g]),key=lambda x:x.area)
    cs=list(q.exterior.coords)[:-1]; X,Y=bw.transform([c[0] for c in cs],[c[1] for c in cs])
    PF["beaune|Les Grèves|Vigne de l'Enfant Jésus"]={'ring':[[round(a,3),round(b,3)] for a,b in (ll2xy(x,y) for x,y in zip(X,Y))],'ha':round(q.area/1e4,2)}
for tab in ['burgundy','chablis']:
    owners={}; olist=[]; C={}; stats=[]
    seen=collections.Counter()
    for key,v in sorted(((k,v) for k,v in out.items() if k.startswith(tab+'|')),key=lambda t:int(t[0].split('|')[1])):
        ck=v['vk']+'|'+v['nm']; seen[ck]+=1
        if seen[ck]>1: ck+='#%d'%seen[ck]
        if not v['pieces']: continue
        items=[]
        tot=0
        for k,g in v['pieces']:
            lab=label(k)
            if lab not in owners: owners[lab]=len(olist); olist.append(lab)
            regnames=[N[i] for i,c in keyparts(k)]
            m=None; man=0
            for rn in regnames:
                if rn in ALIAS: m=ALIAS[rn]; man=1; break
            for rn in ([] if man else regnames):
                m=match(rn,v['gl'])
                if m: break
            ge=enc_geom(g)
            if not ge: continue
            items.append([owners[lab],round(g.area/100),m or 0,ge]+([1] if man else [])); tot+=g.area
            if man and m=='Bouchard Père & Fils' and v['vk']=='beaune' and v['nm']=='Les Grèves': fixring(g)
        C[ck]=[round(v['area']/100),items]
        stats.append((v['vk'],v['nm'],round(100*tot/v['area']),sum(1 for it in items if it[2])))
    js='const REGP='+json.dumps({'o':olist,'c':C,'pf':PF if tab=='burgundy' else {}},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
    open(S+'reg_%s.js'%tab,'w').write(js)
    print(tab,'climats',len(C),'owners',len(olist),'bytes',len(js),'matched pieces',sum(s[3] for s in stats))
    json.dump(stats,open(S+'reg/stats_%s.json'%tab,'w'),ensure_ascii=False)
