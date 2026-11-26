# Far-zone Overture extract: only the classes the thin far base map draws. usage: farfetch.py outdir lon0 lat0 lon1 lat1
import sys, re, time, requests, io, pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc, concurrent.futures as cf
B='https://overturemaps-us-west-2.s3.amazonaws.com/'; REL='release/2026-11-18.0/'
OUT=sys.argv[1]; BB=tuple(map(float,sys.argv[2:6]))
S=requests.Session()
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
            try: d=S.get(s.url,headers={'Range':'bytes=%d-%d'%(s.pos,s.pos+n-1)},timeout=120).content; break
            except Exception: time.sleep(2+a*2)
        b[:len(d)]=d; s.pos+=len(d); return len(d)
def files(t):
    x=S.get(B+'?list-type=2&prefix='+REL+t+'/').text
    return [(k,int(z)) for k,z in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>',x)]
KEEP={
 'land':lambda s,c: s=='forest',
 'land_use':lambda s,c: s=='residential' or c in('industrial','retail','commercial'),
 'water':lambda s,c: c not in('swimming_pool','wastewater','sewage','fish_pass') and s!='stream' and c not in('stream','ditch','drain'),
 'segment':lambda s,c: (s=='rail' and c in('standard_gauge','high_speed','narrow_gauge')) or (s=='road' and c in('motorway','trunk','primary')),
 'division':lambda s,c: s=='locality' and c in('city','town'),
}
def scan(t,cols,keep):
    fs=files(t); res=[]
    def one(kz):
        k,z=kz; f=pq.ParquetFile(io.BufferedReader(RF(B+k,z),buffer_size=1<<20)); md=f.metadata
        idx={md.schema.column(i).path:i for i in range(md.num_columns)}
        cs=[idx['bbox.xmin'],idx['bbox.xmax'],idx['bbox.ymin'],idx['bbox.ymax']]; tabs=[]
        for g in range(md.num_row_groups):
            rg=md.row_group(g)
            try:
                st=[rg.column(c).statistics for c in cs]
                if st[1].max<BB[0] or st[0].min>BB[2] or st[3].max<BB[1] or st[2].min>BB[3]: continue
            except Exception: pass
            tb=f.read_row_group(g,columns=cols+['bbox'])
            bx=tb.column('bbox').to_pylist(); s=tb.column('subtype').to_pylist(); c=tb.column('class').to_pylist()
            kk=[i for i,b in enumerate(bx) if not(b['xmax']<BB[0] or b['xmin']>BB[2] or b['ymax']<BB[1] or b['ymin']>BB[3]) and keep(s[i],c[i])]
            if kk: tabs.append(tb.take(kk).drop(['bbox']))
        return tabs
    with cf.ThreadPoolExecutor(16) as ex:
        for tabs in ex.map(one,fs): res+=tabs
    return pa.concat_tables(res) if res else None
for t,n,cols in [('theme=divisions/type=division','division',['subtype','class','names','population','geometry']),
                 ('theme=base/type=water','water',['subtype','class','geometry']),
                 ('theme=base/type=land','land',['subtype','class','geometry']),
                 ('theme=base/type=land_use','land_use',['subtype','class','geometry']),
                 ('theme=transportation/type=segment','segment',['subtype','class','geometry'])]:
    t0=time.time(); tb=scan(t,cols,KEEP[n])
    if tb is not None: pq.write_table(tb,OUT+'/%s.parquet'%n)
    print(n,tb.num_rows if tb is not None else 0,'rows',round(time.time()-t0),'s',flush=True)
