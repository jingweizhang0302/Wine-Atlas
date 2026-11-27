import json, math, sys, numpy as np, tifffile
S='/tmp/claude-0/-home-user/d703d9d6-5d3c-51cb-86b9-f968ea35b486/scratchpad/'
tiles={}
def tile(la,lo):
    k=(math.floor(la),math.floor(lo))
    if k not in tiles:
        n='Copernicus_DSM_COG_10_N%02d_00_E%03d_00_DEM'%k
        a=tifffile.imread(S+'dem/'+n+'.tif',key=0).astype('f4')
        gy,gx=np.gradient(a)  # per pixel
        tiles[k]=(a,gy,gx)
    return k,tiles[k]
def bil(arr,r,c):
    r0=np.clip(np.floor(r).astype(int),0,arr.shape[0]-2); c0=np.clip(np.floor(c).astype(int),0,arr.shape[1]-2)
    fr=r-r0; fc=c-c0
    return (arr[r0,c0]*(1-fr)*(1-fc)+arr[r0+1,c0]*fr*(1-fc)+arr[r0,c0+1]*(1-fr)*fc+arr[r0+1,c0+1]*fr*fc)
def rc(la,lo,k):
    # pixel-is-area, 3600x3600, top-left at (k0+1, k1); centers at +0.5
    n=3600
    return ((k[0]+1-la)*n-0.5, (lo-k[1])*n-0.5)
def inpoly(x,y,rings):
    ins=np.zeros(x.shape,bool)
    for rg in rings:
        p=np.array(rg); px,py=p[:,1],p[:,0]
        j=len(p)-1
        for i in range(len(p)):
            c=((py[i]>y)!=(py[j]>y)) & (x < (px[j]-px[i])*(y-py[i])/(py[j]-py[i]+1e-15)+px[i])
            ins^=c; j=i
    return ins
def sample(la,lo):
    k,(a,gy,gx)=tile(float(la.mean()),float(lo.mean()))
    r,c=rc(la,lo,k)
    return bil(a,r,c),bil(gy,r,c),bil(gx,r,c)
M_LAT=111320.0
def analyse(rings):
    allp=np.array([p for rg in rings for p in rg])
    la0,lo0=allp[:,0].mean(),allp[:,1].mean()
    mx=M_LAT*math.cos(math.radians(la0))
    # area (shoelace in metres), rings xor -> sum signed is wrong for holes; use abs per ring with mask later
    step=8.0
    lamin,lamax=allp[:,0].min(),allp[:,0].max(); lomin,lomax=allp[:,1].min(),allp[:,1].max()
    ys=np.arange(lamin,lamax,step/M_LAT); xs=np.arange(lomin,lomax,step/mx)
    if len(ys)<2 or len(xs)<2: return None
    X,Y=np.meshgrid(xs,ys); m=inpoly(X,Y,rings)
    if m.sum()<4:
        step=3.0; ys=np.arange(lamin,lamax,step/M_LAT); xs=np.arange(lomin,lomax,step/mx)
        X,Y=np.meshgrid(xs,ys); m=inpoly(X,Y,rings)
        if m.sum()<3: return None
    la,lo=Y[m],X[m]
    z,gy,gx=sample(la,lo)
    area=m.sum()*step*step/1e4
    pxy=M_LAT/3600; pxx=mx/3600
    dzdn=-gy/pxy  # row increases southward: dz/dnorth = -gy/pxy
    dzde=gx/pxx
    sl=np.degrees(np.arctan(np.hypot(dzdn,dzde)))
    # downslope direction vector (east,north) = -grad
    de,dn=-dzde,-dzdn
    mean_e,mean_n=de.mean(),dn.mean()
    asp=(math.degrees(math.atan2(mean_e,mean_n))+360)%360
    flat=math.hypot(mean_e,mean_n)<0.02
    # profile: line through centroid, along downslope, uphill end first
    cla,clo=la.mean(),lo.mean()
    ue,un=(-mean_e,-mean_n)
    L=math.hypot(ue,un) or 1; ue/=L; un/=L
    t=np.arange(-3000,3000,4.0)
    pla=cla+t*un/M_LAT; plo=clo+t*ue/mx
    ins=inpoly(plo,pla,rings)
    prof=None
    if ins.sum()>=3:
        idx=np.where(ins)[0]
        # longest contiguous run containing centroid area
        runs=np.split(idx,np.where(np.diff(idx)>1)[0]+1); run=max(runs,key=len)
        tt=t[run]; zz,_,_=sample(pla[run],plo[run])
        n=min(24,len(tt)); sel=np.linspace(0,len(tt)-1,n).round().astype(int)
        d=(tt[sel][::-1]-tt[sel][-1])*-1 if False else (tt[sel].max()-tt[sel])  # distance from uphill end
        order=np.argsort(d)
        prof={'len':round(float(tt.max()-tt.min())),'d':[round(float(x)) for x in d[order]],'z':[round(float(x),1) for x in zz[sel][order]]}
    return {'ha':round(float(area),2),'zmin':round(float(np.percentile(z,2))),'zmax':round(float(np.percentile(z,98))),'zmean':round(float(z.mean())),
            'slope':round(float(sl.mean()),1),'smax':round(float(np.percentile(sl,95)),1),'asp':None if flat else round(asp),'n':int(m.sum()),'prof':prof}
for pg in sys.argv[1:]:
    F=json.load(open(S+'feat_%s.json'%pg)); out={'rf':{},'kp':{}}
    for f in F['rf']:
        r=analyse(f['rings']); 
        if r: out['rf'][f"{f['v']}|{f['r']}|{f['nm']}|{f['i']}"]=r
    for i,f in enumerate(F['kp']):
        r=analyse(f['rings'])
        if r: r.pop('prof',None); out['kp'][f"{f['v']}|{f['nm']}|{i}"]=r
    json.dump(out,open(S+'terrain_%s.json'%pg,'w'))
    print(pg,len(out['rf']),'/',len(F['rf']),len(out['kp']),'/',len(F['kp']))
