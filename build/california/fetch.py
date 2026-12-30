# California atlas step 0: Overture Maps (release 2026-11-18.0, OpenStreetMap) extracts for the page's box.
# Usage: python3 fetch.py <out dir> pre        vineyards and built-up land, places (wineries), towns
#        python3 fetch.py <out dir> base       roads, rail, water, woods (needs `pre` first: side roads and
#                                              streams are only read near mapped vineyards)
#        python3 fetch.py <out dir>/east far   main roads, rail, water, woods and towns of Nevada, so that a wide
#                                              screen can show the whole page without running off the map
# Reads parquet row groups over HTTP ranges from the public S3 bucket; only rows inside the box are kept.
import sys, re, time, io, os, requests, numpy as np, pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc, concurrent.futures as cf
B='https://overturemaps-us-west-2.s3.amazonaws.com/'; REL='release/2026-11-18.0/'
OUT=sys.argv[1].rstrip('/')+'/'; WHAT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
BB=(-125.6,33.0,-116.6,41.4) if WHAT!='far' else (-116.7,33.0,-113.4,41.4)   # lon0,lat0,lon1,lat1
S=requests.Session(); S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=32,max_retries=4))
class RF(io.RawIOBase):
    def __init__(s,url,size): s.url=url; s.size=size; s.pos=0
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.pos
    def seek(s,o,w=0): s.pos=o if w==0 else (s.pos+o if w==1 else s.size+o); return s.pos
    def readinto(s,b):
        n=min(len(b),s.size-s.pos)
        if n<=0: return 0
        for a in range(6):
            try:
                r=S.get(s.url,headers={'Range':'bytes=%d-%d'%(s.pos,s.pos+n-1)},timeout=120); r.raise_for_status(); d=r.content; break
            except Exception:
                if a==5: raise
                time.sleep(1+a*2)
        b[:len(d)]=d; s.pos+=len(d); return len(d)
def files(t):
    x=S.get(B+'?list-type=2&prefix='+REL+t+'/').text
    return [(k,int(z)) for k,z in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>',x)]
def scan(t,cols,flt):
    def one(kz):
        k,z=kz; f=pq.ParquetFile(io.BufferedReader(RF(B+k,z),buffer_size=1<<20)); md=f.metadata
        idx={md.schema.column(i).path:i for i in range(md.num_columns)}; cs=[idx['bbox.'+c] for c in ('xmin','xmax','ymin','ymax')]; out=[]
        for g in range(md.num_row_groups):
            st=[md.row_group(g).column(c).statistics for c in cs]
            if all(st) and (st[1].max<BB[0] or st[0].min>BB[2] or st[3].max<BB[1] or st[2].min>BB[3]): continue
            tb=f.read_row_group(g,columns=cols+['bbox']); b=pc.struct_field
            bx=tb.column('bbox').combine_chunks(); x0,x1,y0,y1=[pc.struct_field(bx,c).to_numpy(zero_copy_only=False) for c in ('xmin','xmax','ymin','ymax')]
            m=(x1>=BB[0])&(x0<=BB[2])&(y1>=BB[1])&(y0<=BB[3])
            if flt is not None and m.any(): m&=flt(tb,(x0+x1)/2,(y0+y1)/2)
            if m.any(): out.append(tb.filter(pa.array(m)).drop(['bbox']))
        return out
    res=[]
    with cf.ThreadPoolExecutor(16) as ex:
        for r in ex.map(one,files(t)): res+=r
    return pa.concat_tables(res,promote_options='default')
col=lambda tb,c: np.array(tb.column(c).to_pylist(),dtype=object)
isin=lambda a,v: np.isin(a.astype(str),list(v))
def near():
    # 0.01° cells within about 2 km of a mapped vineyard
    import shapely
    t=pq.read_table(OUT+'land_use.parquet',columns=['class','geometry']); v=t.filter(pc.equal(t.column('class'),'vineyard')).column('geometry').to_pylist()
    c=shapely.get_coordinates(shapely.centroid(shapely.from_wkb(v))); nx=int((BB[2]-BB[0])*100)+1; ny=int((BB[3]-BB[1])*100)+1; G=np.zeros((ny,nx),bool)
    for x,y in c:
        i,j=int((y-BB[1])*100),int((x-BB[0])*100); G[max(0,i-2):i+3,max(0,j-2):j+3]=True
    print('cells near vineyards',int(G.sum()))
    return lambda x,y: G[np.clip(((y-BB[1])*100).astype(int),0,ny-1),np.clip(((x-BB[0])*100).astype(int),0,nx-1)]
def lu(tb,x,y): s,c=col(tb,'subtype'),col(tb,'class'); return (c=='vineyard')|(s=='residential')|isin(c,('industrial','retail','commercial'))
def dv(tb,x,y): return isin(col(tb,'subtype'),('locality','neighborhood','macrohood'))
def run(n,t,cols,f):
    t0=time.time(); tb=scan(t,cols,f); pq.write_table(tb,OUT+n+'.parquet'); print(n,tb.num_rows,'rows',round(time.time()-t0),'s',flush=True)
if WHAT=='pre':
    J=[('land_use','theme=base/type=land_use',['subtype','class','names','geometry'],lu),
       ('division','theme=divisions/type=division',['subtype','class','names','population','geometry'],dv),
       ('place','theme=places/type=place',['names','basic_category','confidence','addresses','websites','geometry'],None)]
    # places: keep only wineries and the like, by category or by name
    KW=re.compile(r'winer|vineyard|wine|cellar|estate|chateau|château|domaine',re.I)
    def pl(tb,x,y):
        c=col(tb,'basic_category').astype(str); n=np.array([ (r or {}).get('primary') or '' for r in tb.column('names').to_pylist()],dtype=object)
        return np.array([a=='winery' or bool(KW.search(b)) for a,b in zip(c,n)])
    J[2]=J[2][:3]+(pl,)
else:
    N=near() if WHAT=='base' else (lambda x,y: np.zeros(len(x),bool))
    def sg(tb,x,y):
        s,c=col(tb,'subtype'),col(tb,'class'); far=((s=='rail')&isin(c,('standard_gauge','high_speed','narrow_gauge')))|((s=='road')&isin(c,('motorway','trunk','primary')))
        return far|((s=='road')&(isin(c,('secondary','tertiary','residential','unclassified','living_street')))&N(x,y))
    def wt(tb,x,y):
        s,c=col(tb,'subtype'),col(tb,'class'); bad=isin(c,('swimming_pool','wastewater','sewage','fish_pass','ditch','drain','fountain')); st=(s=='stream')|(c=='stream')
        return ~bad&(~st|N(x,y))
    J=[('segment','theme=transportation/type=segment',['subtype','class','subclass','geometry'],sg),
       ('water','theme=base/type=water',['subtype','class','names','geometry'],wt),
       ('land','theme=base/type=land',['subtype','class','geometry'],lambda tb,x,y: col(tb,'subtype')=='forest')]
    if WHAT=='far': J+=[('land_use','theme=base/type=land_use',['subtype','class','names','geometry'],lu),
        ('division','theme=divisions/type=division',['subtype','class','names','population','geometry'],dv)]
if len(sys.argv)>3: J=[j for j in J if j[0] in sys.argv[3].split(',')]     # only these files
with cf.ThreadPoolExecutor(3) as ex: [f.result() for f in [ex.submit(run,*j) for j in J]]
