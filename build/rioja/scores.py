# CC-004: puts Wine Enthusiast's scores (raw/we_scores.json: producer -> {vintage: points}) into rj_data.js
# without rerunning data.py (which needs the DEM and raw/stage.pkl). data.py reads the same file, so a rerun keeps them.
# Run: python3 build/rioja/scores.py   (then build.py / build_rel.py)
import json,os
H=os.path.dirname(os.path.abspath(__file__))+'/'
SC=json.load(open(H+'raw/we_scores.json'))
s=open(H+'rj_data.js').read(); pre='const RJX='; assert s.startswith(pre)
J=json.loads(s[len(pre):].strip().rstrip(';'))
n=0
for c in J['ch']:
    c['w'].pop('sc',None)
    if SC.get(c['n']): c['w']['sc']=SC[c['n']]; n+=1
open(H+'rj_data.js','w').write(pre+json.dumps(J,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n')
print('scores for',n,'of',len(J['ch']),'bodegas')
