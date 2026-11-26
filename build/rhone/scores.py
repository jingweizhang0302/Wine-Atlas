# Rhône (v30): critics' scores by vintage for each domaine's flagship -> raw/we_scores.json (read by data.py),
# keyed by domaine name (two domaines can share a flagship name such as "Tavel").
#
# Source: Wine Enthusiast's public ratings search (wineenthusiast.com/?s=<query>&search_type=ratings),
# read on 2026-11-26 through the built-in browser on the owner's Mac (the site is not reachable from the
# build container); the result titles and scores are in raw/we_raw.json ({query: {tot, rows: [[title,
# score, price]]}}, first result pages only). No review text is stored.
#
# A review counts for the flagship when, in its title "Producer Vintage Wine (Appellation)":
#  - the producer matches the domaine's producer pattern (wineinfo.py), accents and case ignored;
#  - the appellation in brackets matches its appellation pattern;
#  - the wine part matches the wine pattern once grape and style words are taken out ("^$": nothing else
#    is left, so the estate's main wine);
#  - for a red flagship, white and rosé wines drop out (and the reverse for Condrieu, Château-Grillet and
#    Tavel's rosés).
# Two different scores for one vintage within 2 points: the higher is kept; further apart, the year is left out.
# Usage: python3 scores.py
import json, os, re, sys, unicodedata, collections
H=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,H)
from wineinfo import T
def F(s): return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower().replace("'",' ')).strip()
GRAPE=r'\b(syrah|shiraz|grenache|mourvedre|cinsault|carignan|counoise|viognier|marsanne|roussanne|clairette|bourboulenc|picpoul|grenache blanc|noir|red|white|blanc|rouge|rose|blend|rhone style|style|g s m|gsm|other|red blend|white blend|rhone)\b'
WHITE=r'\b(white|blanc|viognier|marsanne|roussanne|clairette|bourboulenc)\b'
ROSE=r'\brose\b(?! pourpre)'
raw=json.load(open(H+'raw/we_raw.json'))
OUT={}; LOG=[]
for name,t in T.items():
    gv,price,gb,q,pp,wp,ap=t
    rows=raw.get(q,{}).get('rows',[])
    want='white' if re.search(r'condrieu|grillet|peray',ap) else 'rose' if gv=='Tavel' else 'red'
    by=collections.defaultdict(set)
    for title,score,_ in rows:
        m=re.match(r'^(.*?) ((?:19|20)\d\d) (.*?)\s*\(([^)]*)\)\s*$',title)
        if not m: continue
        pr,yr,wine,app=F(m.group(1)),m.group(2),F(m.group(3)),F(m.group(4))
        if not re.search(pp,pr) or not re.search(ap,app): continue
        kind='white' if re.search(WHITE,wine) else 'rose' if re.search(ROSE,wine) else 'red'
        if kind!=want: continue
        rest=re.sub(GRAPE,' ',wine)
        for w in F(gv).split():   # the flagship's own appellation words are not a cuvée name
            if w in F(app).split() or w in ('cote','rotie','hermitage','ermitage','saint','joseph','chateauneuf','du','pape','crozes','cornas','condrieu'): rest=re.sub(r'\b%s\b'%w,' ',rest)
        for w in F(app).split(): rest=re.sub(r'\b%s\b'%w,' ',rest)
        rest=' '.join(rest.split())
        if wp=='^$':
            if rest: continue
        elif not re.search(wp,rest): continue
        n=[int(x) for x in re.findall(r'\d+',score)]
        if not n: continue
        by[yr].add(tuple(n[:2]) if len(n)>1 and n[1]!=n[0] else n[0])
    sc={}
    for y,v in by.items():
        v=list(v)
        if all(isinstance(x,int) for x in v):
            if max(v)-min(v)<=2: sc[y]=max(v)
        elif len(v)==1: sc[y]=list(v[0])
    if sc: OUT[name]=dict(sorted(sc.items(),reverse=True))
    LOG.append((len(sc),name,len(rows)))
json.dump(OUT,open(H+'raw/we_scores.json','w'),ensure_ascii=False,indent=0)
for n,k,r in sorted(LOG): print(n,k,'(%d results)'%r)
print(len(OUT),'wines with scores,',sum(len(v) for v in OUT.values()),'scores')
