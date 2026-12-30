# Shared helpers for the Savoie data steps: delta-coded rings in Lambert-93 metres.
import shapely
from shapely.geometry import Polygon
def rings(g,q=1):
    out=[]
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon' or p.is_empty: continue
        rs=[]
        for r in [p.exterior]+list(p.interiors):
            v=[(round(x/q),round(y/q)) for x,y in r.coords][:-1]; v=[a for i,a in enumerate(v) if i==0 or a!=v[i-1]]
            if len(v)<3: continue
            o=[*v[0]]
            for a,b in zip(v,v[1:]): o+=[b[0]-a[0],b[1]-a[1]]
            rs.append(','.join(map(str,o)))
        if rs: out.append(' '.join(rs))
    return ';'.join(out)
def unring(s,q=1):
    ps=[]
    for p in s.split(';'):
        rs=[]
        for t in p.split(' '):
            v=list(map(int,t.split(','))) if t else []; x=y=0; o=[]
            for i in range(0,len(v),2): x+=v[i]; y+=v[i+1]; o.append((x*q,y*q))
            if len(o)>2: rs.append(o)
        if rs: ps.append(Polygon(rs[0],rs[1:]).buffer(0))
    return shapely.union_all(ps)
def read_aoc(f):                       # (denominations, commune code, polygon)
    out=[]
    for ln in open(f,encoding='utf8'):
        d,c,g=ln.rstrip('\n').split('|'); out.append((d.split(','),c,unring(g)))
    return out
