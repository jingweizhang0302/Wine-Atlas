# INAO appellation areas for the Loire atlas: raw/aoc.json (IGN Géoplateforme WFS AOC-VITICOLES:aire_parcellaire,
# EPSG:2154, fetched through the built-in browser) -> raw/aoc.pkl {app key: shapely geometry, Lambert-93 metres}
import json, pickle, os, sys, shapely
from shapely.geometry import shape
H=os.path.dirname(os.path.abspath(__file__))+'/'
sys.path.insert(0,H); from domaines import APPS
raw=json.load(open(H+'raw/aoc.json'))
AOC={}
for k,nm,rg,src,flt in APPS:
    fs=raw[src]
    if flt and flt[0]=='+': fs=[f for f in fs if flt[1:] in f['d']]
    if flt and flt[0]=='-': fs=[f for f in fs if flt[1:] not in f['d']]
    AOC[k]=shapely.union_all([shape(f['g']).buffer(0) for f in fs]).buffer(0)
# nested appellations: the smaller one is cut out of the larger
for big,smalls in (('savennieres',('roche-aux-moines','coulee-de-serrant')),('layon',('quarts-de-chaume','bonnezeaux')),('saumur',('saumur-champigny',)),('bourgueil',('st-nicolas',))):
    for s in smalls: AOC[big]=AOC[big].difference(AOC[s].buffer(1)).buffer(0)
for k,g in AOC.items(): print('%-20s %6d ha'%(k,round(g.area/1e4)))
pickle.dump(AOC,open(H+'raw/aoc.pkl','wb'))
