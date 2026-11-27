# Petit Chablis has no climats to trace: its disc at the commune would sit on top of
# Chablis itself, so it is drawn as that disc with the Chablis outline cut out of it.
import json, sys
from shapely.geometry import Polygon
from shapely.ops import unary_union
a=json.load(open(sys.argv[1]))
disc=Polygon(a["disc"]); cut=unary_union([Polygon(r) for r in a["cut"]]).buffer(0.6)
g=disc.difference(cut)
parts=[p for p in getattr(g,'geoms',[g]) if p.area>1]
out=[]
for p in parts:
    out.append([[round(x,2),round(y,2)] for x,y in p.exterior.coords])
    for hole in p.interiors: pass   # holes are not drawn; the Chablis outline sits on top of the shape
json.dump({"parts":out,"area_before":round(disc.area,1),"area_after":round(sum(Polygon(r).area for r in out),1)},open(sys.argv[2],"w"))
