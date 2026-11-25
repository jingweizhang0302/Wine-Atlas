import sys, re, json, time, requests, io, pyarrow.parquet as pq, pyarrow as pa, concurrent.futures as cf
B='https://overturemaps-us-west-2.s3.amazonaws.com/'
REL='release/2026-11-18.0/'
BB=(3.0,46.05,5.75,48.05)  # lon0,lat0,lon1,lat1
S=requests.Session()
class RF(io.RawIOBase):
    def __init__(s,url,size): s.url=url; s.size=size; s.pos=0; s.cache={}
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.pos
    def seek(s,o,w=0):
        s.pos=o if w==0 else (s.pos+o if w==1 else s.size+o); return s.pos
    def readinto(s,b):
        n=min(len(b),s.size-s.pos)
        if n<=0: return 0
        for a in range(5):
            try:
                r=S.get(s.url,headers={'Range':'bytes=%d-%d'%(s.pos,s.pos+n-1)},timeout=120); d=r.content; break
            except Exception as e: time.sleep(2)
        b[:len(d)]=d; s.pos+=len(d); return len(d)
def files(t):
    x=S.get(B+'?list-type=2&prefix='+REL+t+'/').text
    return [(k,int(z)) for k,z in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>',x)]
def bbox_rgs(md,names):
    sch=md.schema; idx={sch.column(i).path:i for i in range(md.num_columns)}
    cols=[idx.get('bbox.xmin'),idx.get('bbox.xmax'),idx.get('bbox.ymin'),idx.get('bbox.ymax')]
    out=[]
    for g in range(md.num_row_groups):
        rg=md.row_group(g)
        try:
            st=[rg.column(c).statistics for c in cols]
            xmin,xmax,ymin,ymax=st[0].min,st[1].max,st[2].min,st[3].max
        except Exception: out.append(g); continue
        if xmax<BB[0] or xmin>BB[2] or ymax<BB[1] or ymin>BB[3]: continue
        out.append(g)
    return out
def scan(t,cols,flt=None):
    fs=files(t); res=[]
    def one(kz):
        k,z=kz; f=pq.ParquetFile(io.BufferedReader(RF(B+k,z),buffer_size=1<<20))
        rgs=bbox_rgs(f.metadata,cols)
        tabs=[]
        for g in rgs:
            tb=f.read_row_group(g,columns=cols+['bbox'])
            bx=tb.column('bbox').to_pylist()
            keep=[i for i,b in enumerate(bx) if not(b['xmax']<BB[0] or b['xmin']>BB[2] or b['ymax']<BB[1] or b['ymin']>BB[3])]
            if keep: tabs.append(tb.take(keep))
        return k,len(rgs),tabs
    with cf.ThreadPoolExecutor(16) as ex:
        for k,n,tabs in ex.map(one,fs):
            if n: print(k.split('/')[-1][:12],n,'rgs',sum(t.num_rows for t in tabs),flush=True)
            res+=tabs
    return pa.concat_tables(res) if res else None
if __name__=='__main__':
    t=sys.argv[1]; cols=sys.argv[2].split(','); t0=time.time()
    tb=scan(t,cols)
    pq.write_table(tb,'/tmp/claude-0/-home-user/d703d9d6-5d3c-51cb-86b9-f968ea35b486/scratchpad/ov/%s.parquet'%t.split('=')[-1])
    print('rows',tb.num_rows,'secs',round(time.time()-t0))
