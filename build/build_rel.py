import json,re,shutil
# Rebuilds the four published pages from the imported originals plus the add-ons.
# Run from anywhere:  python3 build/build_rel.py [output_dir]   (default: the wine-atlas folder itself)
import os,sys
B=os.path.dirname(os.path.abspath(__file__))+'/'        # wine-atlas/build/
R=os.path.dirname(B.rstrip('/'))+'/'                     # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
os.makedirs(OUT,exist_ok=True)
css=open(B+'addon.css').read(); js=open(B+'addon.js').read(); vint=open(B+'vint.js').read()
for pg,other in [('burgundy','chablis'),('chablis','burgundy')]:
    s=open(B+'original/%s.html'%pg).read()
    ter=open(B+'ter_%s.js'%pg).read()
    ter+=open(B+'reg_%s.js'%pg).read()+open(B+'basemap/osm_%s.js'%pg).read()
    x=json.load(open(B+'idx_%s.json'%other))
    xs='const XIDX='+json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'
    block='<style>\n'+css+'</style>\n<script>\n'+ter+vint+xs+js+open(B+'basemap/osm_addon.js').read()+'</script>\n'
    # speed (v11): kfold() re-folded every wine name for every plot on each render; memoise it
    kf='const kfold=s=>s.normalize("NFD")'
    assert s.count(kf)==1, 'kfold'
    s=s.replace(kf,'const KFM=new Map(), kfold=s=>{ let r=KFM.get(s); if(r===undefined){ r=kfold0(s); KFM.set(s,r); } return r; }, kfold0=s=>s.normalize("NFD")')
    # smoothness (v11): a region click re-drew the cards, chart and legend below the map before
    # the map could start moving. Move the map first; re-draw the rest once the move is over.
    rc='''  stay(()=>{ render(); renderMap(); markSel(); buildRail(); buildScale(); buildVillageRank();
    /* a village of a region just removed cannot stay in view */
    if(mapView!==null&&!regOn(mapSites[mapView].c)) mapView=null;
    if(mapView===null){ pinned=null; vilPin=false; $("#mapBack").hidden=true; setVB(regionHome(),true); infoDefault(); } }, true);'''
    assert s.count(rc)==1, 'region click'
    s=s.replace(rc,'''  renderMap(); markSel();
  /* a village of a region just removed cannot stay in view */
  if(mapView!==null&&!regOn(mapSites[mapView].c)) mapView=null;
  if(mapView===null){ pinned=null; vilPin=false; $("#mapBack").hidden=true; setVB(regionHome(),true); infoDefault(); }
  /* the cards, chart and rails below follow once the map has moved (the move takes 420 ms) */
  clearTimeout(window.__regT); window.__regT=setTimeout(()=>stay(()=>{ render(); buildRail(); buildScale(); buildVillageRank(); }, true), 470);''')
    i=s.rfind('</body>'); assert i>0
    s=s[:i]+block+s[i:]
    open(OUT+'%s.html'%pg,'w').write(s); print(pg,len(s))
# shell
s=open(B+'original/index.html').read()
old_show='''    try{ history.replaceState(null,"","#tab="+tab); }catch(e){}'''
assert old_show in s
s=s.replace(old_show,'''    try{ history.replaceState(null,"","#tab="+tab+(place&&place.tab===tab?"&place="+place.raw:"")); }catch(e){}''')
old_api='''  /* called by the pages in the frames */'''
assert old_api in s
s=s.replace(old_api,'''  /* a link straight to a vineyard: #tab=burgundy&place=c~gevrey-chambertin~Clos%20St-Jacques */
  let place=null;
  const parsePlace=h=>{ const m=(h||"").match(/[#&]place=([^&]+)/), t=(h||"").match(/tab=(\\w+)/); if(!m) return null;
    const p=m[1].split("~"); if(p.length<3) return null;
    try{ return {tab:t?t[1]:"burgundy",raw:m[1],kind:decodeURIComponent(p[0]),slug:decodeURIComponent(p[1]),name:decodeURIComponent(p.slice(2).join("~"))}; }catch(e){ return null; } };
  function openIn(f,fn){ const go=()=>{ try{ if(f.contentWindow.__openPlace&&f.contentWindow.document.readyState==="complete"){ fn(f.contentWindow); return true; } }catch(e){} return false; };
    if(!go()){ let n=0; const t=setInterval(()=>{ if(go()||++n>100) clearInterval(t); },150); } }
  window.__setPlace=(tab,p)=>{ if(tab!==cur) return;
    place=p?{tab,raw:p.map(encodeURIComponent).join("~"),kind:p[0],slug:p[1],name:p[2]}:null;
    try{ history.replaceState(null,"","#tab="+tab+(place?"&place="+place.raw:"")); }catch(e){} };
  window.__goPlace=(tab,kind,slug,name)=>{ const f=show(tab); openIn(f,w=>w.__openPlace(kind,slug,name)); };
  /* called by the pages in the frames */''')
old_start='''  let start=(location.hash.match(/tab=(\\w+)/)||[])[1];'''
assert old_start in s, 'start'
s=s.replace(old_start,'''  place=parsePlace(location.hash);
  let start=(location.hash.match(/tab=(\\w+)/)||[])[1];''')
old_end='''  show(start||"burgundy");'''
assert old_end in s
s=s.replace(old_end,'''  { const f=show(start||"burgundy"); if(place&&place.tab===cur){ const p=place; openIn(f,w=>w.__openPlace(p.kind,p.slug,p.name)); } }''')
old_hc='''  window.addEventListener("hashchange",()=>{ const t=(location.hash.match(/tab=(\\w+)/)||[])[1]; if(t&&t!==cur) show(t); });'''
assert old_hc in s,'hc'
s=s.replace(old_hc,'''  window.addEventListener("hashchange",()=>{ const t=(location.hash.match(/tab=(\\w+)/)||[])[1], p=parsePlace(location.hash);
    if(p&&(!place||p.raw!==place.raw)){ place=p; const f=show(p.tab); openIn(f,w=>w.__openPlace(p.kind,p.slug,p.name)); return; }
    if(t&&t!==cur) show(t); });''')
open(OUT+'index.html','w').write(s); print('index',len(s))

import shutil
shutil.copy(B+'original/wines.html',OUT+'wines.html')   # wines.html is published unchanged
