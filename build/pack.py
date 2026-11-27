import json,sys
S='/tmp/claude-0/-home-user/d703d9d6-5d3c-51cb-86b9-f968ea35b486/scratchpad/'
for pg in ['burgundy','chablis']:
    F=json.load(open(S+'feat_%s.json'%pg)); T=json.load(open(S+'terrain_%s.json'%pg))
    rf=[None]*len(F['rf']); kp=[None]*len(F['kp'])
    for k,v in T['rf'].items():
        i=int(k.rsplit('|',1)[1]); rf[i]=v
    for k,v in T['kp'].items():
        i=int(k.rsplit('|',1)[1]); kp[i]=v
    # village of each
    vil={}
    for i,f in enumerate(F['rf']):
        if rf[i]: vil.setdefault(f['v'],[]).append(rf[i]['zmean'])
    for i,f in enumerate(F['kp']):
        if kp[i]: vil.setdefault(f['v'],[]).append(kp[i]['zmean'])
    def pos(v,z):
        a=sorted(vil[v]); 
        if len(a)<5: return -1
        return round(100*sum(1 for x in a if x<z)/(len(a)-1)) if len(a)>1 else -1
    def enc(f,t,withprof):
        if not t: return 0
        r=[f['nm'],t['ha'],t['zmin'],t['zmax'],t['zmean'],t['slope'],t['smax'],-1 if t['asp'] is None else t['asp'],pos(f['v'],t['zmean'])]
        p=t.get('prof')
        if withprof and p:
            n=len(p['d']); idx=sorted(set(round(i*(n-1)/15) for i in range(16)))
            r.append(p['len']); r.append(','.join('%d:%d'%(p['d'][i],round(p['z'][i])) for i in idx))
        return r
    out={'rf':[enc(f,rf[i],True) for i,f in enumerate(F['rf'])],'kp':[enc(f,kp[i],False) for i,f in enumerate(F['kp'])]}
    s=json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    open(S+'ter_%s.js'%pg,'w').write('const TER='+s+';\n')
    print(pg,len(s))
