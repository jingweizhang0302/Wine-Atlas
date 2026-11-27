import json,re,sys
T='/root/.claude/projects/-home-user/d703d9d6-5d3c-51cb-86b9-f968ea35b486.jsonl'
keys=['NAMES','NN']+['Q%02d'%i for i in range(1,11)]
got={}
for line in open(T):
    try: o=json.loads(line)
    except: continue
    m=o.get('message') or {}
    c=m.get('content')
    if not isinstance(c,list): continue
    for b in c:
        if b.get('type')!='tool_result': continue
        cc=b.get('content')
        texts=[cc] if isinstance(cc,str) else [x.get('text','') for x in (cc or []) if isinstance(x,dict)]
        for t in texts:
            for k in keys:
                if t.startswith('"'+k+'>>'):
                    end=t.find('<<'+k+'"')
                    if end<0: print('noend',k); continue
                    s=json.loads(t[:end+len(k)+3])
                    got[k]=s[len(k)+2:-(len(k)+2)]
print({k:len(v) for k,v in got.items()})
P3=''.join(got['Q%02d'%i] for i in range(1,11))
print('P3',len(P3))
names=json.loads(got['NAMES']); nn=json.loads(got['NN'])
print(len(names),len(nn))
json.dump(names+nn,open('reg/namesg.json','w'),ensure_ascii=False)
open('reg/p3.txt','w').write(P3)
