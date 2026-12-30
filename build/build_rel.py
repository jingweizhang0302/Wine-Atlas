import json,re,shutil
# Rebuilds the four published pages from the imported originals plus the add-ons.
# Run from anywhere:  python3 build/build_rel.py [output_dir]   (default: the wine-atlas folder itself)
import os,sys
B=os.path.dirname(os.path.abspath(__file__))+'/'        # wine-atlas/build/
R=os.path.dirname(B.rstrip('/'))+'/'                     # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
os.makedirs(OUT,exist_ok=True)
sys.path.insert(0,B); import xidx, latedata
css=open(B+'addon.css').read(); js=open(B+'addon.js').read(); vint=open(B+'vint.js').read()
PW_OLD='''function plotWines(p){
  const d=DATA.find(x=>x.s===p.app)||mapSites[p.v];
  const VPW={"meursault|Le Tesson":"Les Tessons","meursault|Les Narvaux-Dessous":"Les Narvaux","meursault|Les Narvaux Dessus":"Les Narvaux","meursault|Les Vireuils Dessus":"Les Vireuils","meursault|Les Vireuils Dessous":"Les Vireuils"}, alias=VPW[mapSites[p.v].s+"|"+p.nm];
  const key=kfold(alias||p.nm), ap=kfold(d.n.replace(" & Flagey-Échezeaux",""));
  const out=[], seen={};
  Object.keys(W).forEach(n=>W[n].forEach(w=>{
    if(w[1]!=="v") return;
    const f=kfold(w[0]); if(f.indexOf(ap)!==0) return;
    const rest=f.slice(ap.length); if(rest.length<5) return;
    if((key.indexOf(rest)===0||rest.indexOf(key)===0) && !seen[n]){ seen[n]=1; out.push({n, w:w[0]}); }
  }));
  return out.sort((a,b)=>a.n.localeCompare(b.n));
}'''
PW_NEW='''let PW_V=null; const PW_MEMO=new Map(), VPW_MAP={"meursault|Le Tesson":"Les Tessons","meursault|Les Narvaux-Dessous":"Les Narvaux","meursault|Les Narvaux Dessus":"Les Narvaux","meursault|Les Vireuils Dessus":"Les Vireuils","meursault|Les Vireuils Dessous":"Les Vireuils"};
function plotWines(p){
  if(!p) return [];
  let r=PW_MEMO.get(p); if(r) return r;
  if(!PW_V){ PW_V=[]; Object.keys(W).forEach(n=>W[n].forEach(w=>{ if(w[1]==="v") PW_V.push([n,w[0],kfold(w[0])]); })); }
  const d=DATA.find(x=>x.s===p.app)||mapSites[p.v];
  const alias=VPW_MAP[mapSites[p.v].s+"|"+p.nm];
  const key=kfold(alias||p.nm), ap=kfold(d.n.replace(" & Flagey-Échezeaux",""));
  const out=[], seen={};
  for(let i=0;i<PW_V.length;i++){
    const [n,w0,f]=PW_V[i];
    if(f.indexOf(ap)!==0) continue;
    const rest=f.slice(ap.length); if(rest.length<5) continue;
    if((key.indexOf(rest)===0||rest.indexOf(key)===0) && !seen[n]){ seen[n]=1; out.push({n, w:w0}); }
  }
  r=out.sort((a,b)=>a.n.localeCompare(b.n)); PW_MEMO.set(p,r); return r;
}
plotWines.__memo=1;'''
for pg,other in [('burgundy','chablis'),('chablis','burgundy')]:
    s=open(B+'original/%s.html'%pg).read()
    ter=open(B+'ter_%s.js'%pg).read()+'\n'+open(B+'reg_%s.js'%pg).read()
    osm=open(B+'basemap/osm_%s.js'%pg).read()
    x=json.load(open(B+'idx_%s.json'%other))
    xs='const XIDX='+json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'+xidx.js_for(pg,order_first=(other,))
    assert '</script' not in ter.lower() and '</script' not in osm.lower()
    block='<style>\n'+css+'</style>\n<script data-wa-bundle="1">\n'+ter+'\n'+osm+'\n</script>\n<script>\n'+vint+xs+js+open(B+'multiapp.js').read()+'\n'+open(B+'backnav.js').read()+'\n;'+open(B+'labels.js').read()+'\n'+open(B+'basemap/osm_addon.js').read()+'\n'+open(B+'mapnav.js').read()+'\n'+open(B+'burgundy_nav.js').read()+'</script>\n'
    # speed (v11): kfold() re-folded every wine name for every plot on each render; memoise it
    kf='const kfold=s=>s.normalize("NFD")'
    assert s.count(kf)==1, 'kfold'
    s=s.replace(kf,'const KFM=new Map(), kfold=s=>{ let r=KFM.get(s); if(r===undefined){ r=kfold0(s); KFM.set(s,r); } return r; }, kfold0=s=>s.normalize("NFD")')
    # startup speed (CC-024): pre-index & memoise plotWines before any renderMap() runs, skip redundant
    # early renderMap()/buildScale() calls (osm_addon.js runs DRAW=null; renderMap() synchronously at the end
    # of the page), and defer below-the-fold village cards/charts to the next task with synchronous flush hooks.
    assert s.count(PW_OLD)==1, 'plotWines '+pg
    s=s.replace(PW_OLD,PW_NEW,1)
    for a_,b_ in [
      ('buildRail();\nrenderMap();\nsetVB(HOME,false);\ninfoDefault();\nrender();',
       'buildRail();\nsetVB(HOME,false);\ninfoDefault();\nlet __initDone=false;\nfunction __flushInit(){ if(__initDone) return; __initDone=true; render(); buildVillageRank(); }'),
      ('if(location.hash){\n  const el=document.getElementById(location.hash.slice(1));',
       'if(location.hash){\n  __flushInit();\n  const el=document.getElementById(location.hash.slice(1));'),
      ('function openResults(origin){','function openResults(origin){\n  __flushInit();'),
      ('function jumpVillage(slug){','function jumpVillage(slug){\n  __flushInit();'),
      ('function pinOnMap(kind,slug,name){','function pinOnMap(kind,slug,name){\n  __flushInit();'),
      ('\nbuildScale(); buildVillageRank();\n/* Map, chart',
       '\nwindow.__afterReady=()=>setTimeout(__flushInit,30); addEventListener("load",__flushInit);   /* once the map is up: latedata.py calls it with the ready signal (CC-044) */\n/* Map, chart'),
      # startup speed (CC-044): which domaines bottle which climat was worked out by trying every premier cru wine
      # against every climat. A wine can only match in the village its name starts with, so sort them by village first.
      ('  function hits(rank,vk,nm,sib){','  const OFV={}, ofV=vk=>OFV[vk]||(OFV[vk]=byRank["1"].filter(e=>e.keys.some(k=>k.indexOf(vk)===0)));\n  function hits(rank,vk,nm,sib){'),
      ('    byRank[rank].forEach(e=>{\n      const hit=','    (rank==="g"?byRank.g:ofV(vk)).forEach(e=>{\n      const hit='),
      ('  function sibs(s,rank){\n','  const SIB={}; function sibs(s,rank){ const k=rank+"|"+s; return SIB[k]||(SIB[k]=sibs0(s,rank)); }\n  function sibs0(s,rank){\n'),
    ]:
        assert s.count(a_)==1, ('startup',pg,a_[:30]); s=s.replace(a_,b_,1)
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
    # map navigation (CC-036): the original's own hover, wheel, drag, pinch and click listeners come out;
    # build/burgundy_nav.js, on the gestures every map shares (build/mapnav.js), takes their place.
    # drag and pinch stay as the flags the base map reads to wait for a gesture to end.
    for a_,z_,n_ in [
      ('svgMap.addEventListener("mouseover",mapHover);\n','/* free zoom: wheel',''),
      ('function zoomAt(px,py,f){','svgMap.addEventListener("keydown"','let drag=null, pinch=null, NAV=null;\n'),
    ]:
        assert s.count(a_)==1 and s.count(z_)==1, ('map gestures',pg,a_[:40])
        i0=s.index(a_); i1=s.index(z_); assert 0<i1-i0<9000, ('map gestures span',pg,a_[:40],i1-i0)
        s=s[:i0]+n_+s[i1:]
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
  function openIn(f,fn){ const go=()=>{ try{ if(f.contentWindow.__openPlace&&(f.contentWindow.__waReady||f.contentWindow.document.readyState==="complete")){ fn(f.contentWindow); return true; } }catch(e){} return false; };
    if(!go()){ let n=0; const t=setInterval(()=>{ if(go()||++n>100) clearInterval(t); },150); } }
  window.__setPlace=(tab,p)=>{ if(tab!==cur) return;
    place=p?{tab,raw:p.map(encodeURIComponent).join("~"),kind:p[0],slug:p[1],name:p[2]}:null;
    try{ history.replaceState(null,"","#tab="+tab+(place?"&place="+place.raw:"")); }catch(e){} };
  window.__goPlace=(tab,kind,slug,name)=>{ const f=show(tab); openIn(f,w=>w.__openPlace(kind,slug,name)); };
  /* called by the pages in the frames */''')
# a producer opened from another tab waits for the page's add-ons too, or it opens without its Back button and bottles (CC-037)
old_goa='if(f.contentWindow.__openProducer){'
assert s.count(old_goa)==1, 'goAtlas'
s=s.replace(old_goa,'if(f.contentWindow.__openProducer&&(f.contentWindow.__waReady||f.contentWindow.document.readyState==="complete")){')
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
# v16: the Bordeaux page (built by build/bordeaux/build.py) gets its own tab
nb='''  <button role="tab" id="t-chablis" aria-controls="f-chablis" data-tab="chablis" aria-selected="false">Chablis</button>
'''
assert s.count(nb)==1,'nav'
s=s.replace(nb,nb+'''  <button role="tab" id="t-bordeaux" aria-controls="f-bordeaux" data-tab="bordeaux" aria-selected="false">Bordeaux</button>
''')
for a,b in [('chablis:"chablis.html",','chablis:"chablis.html",bordeaux:"bordeaux.html",'),('chablis:"Chablis Atlas"','chablis:"Chablis Atlas",bordeaux:"Bordeaux Atlas"')]:
    assert s.count(a)==1,a; s=s.replace(a,b)
# v29/v31: the Old World map (France, Spain, Italy; built by build/oldworld/build.py) is the first tab
nf='''  <button role="tab" id="t-burgundy" aria-controls="f-burgundy" data-tab="burgundy" aria-selected="false">Burgundy</button>
'''
assert s.count(nf)==1,'nav france'
s=s.replace(nf,'''  <button role="tab" id="t-oldworld" aria-controls="f-oldworld" data-tab="oldworld" aria-selected="false">Old World</button>
'''+nf)
a_='    if(!PAGES[tab]) tab="burgundy"; cur=tab;'   # links and saved tabs from v29-v30 said "france"
assert s.count(a_)==1,'alias'; s=s.replace(a_,'    if(tab==="france") tab="oldworld"; if(!PAGES[tab]) tab="burgundy"; cur=tab;')
for a_,b_ in [('const PAGES={','const PAGES={oldworld:"oldworld.html",'),('const TITLE={','const TITLE={oldworld:"Old World Wine Map",')]:
    assert s.count(a_)==1,a_; s=s.replace(a_,b_)
# v30: the Jura page (built by build/jura/build.py) gets its own tab, just before Wines to Try
nj='''  <button role="tab" id="t-wines" aria-controls="f-wines" data-tab="wines" aria-selected="false">Wines to Try</button>
'''
assert s.count(nj)==1,'nav jura'
s=s.replace(nj,'''  <button role="tab" id="t-jura" aria-controls="f-jura" data-tab="jura" aria-selected="false">Jura</button>
'''+nj)
for a_,b_ in [('wines:"wines.html"}','jura:"jura.html",wines:"wines.html"}'),('const TITLE={','const TITLE={jura:"Jura Atlas",')]:
    assert s.count(a_)==1,a_; s=s.replace(a_,b_)
# v33: the Rhône page (built by build/rhone/build.py) gets its own tab, after Bordeaux
# v36: split in two, Northern Rhône (nrhone.html) and Southern Rhône (srhone.html); old #tab=rhone links
# open the south when their place names a southern appellation, else the north
nr='''  <button role="tab" id="t-bordeaux" aria-controls="f-bordeaux" data-tab="bordeaux" aria-selected="false">Bordeaux</button>
'''
assert s.count(nr)==1,'nav rhone'
s=s.replace(nr,nr+'''  <button role="tab" id="t-nrhone" aria-controls="f-nrhone" data-tab="nrhone" aria-selected="false">Northern Rhône</button>
  <button role="tab" id="t-srhone" aria-controls="f-srhone" data-tab="srhone" aria-selected="false">Southern Rhône</button>
''')
for a_,b_ in [('bordeaux:"bordeaux.html",','bordeaux:"bordeaux.html",nrhone:"nrhone.html",srhone:"srhone.html",'),('bordeaux:"Bordeaux Atlas"','bordeaux:"Bordeaux Atlas",nrhone:"Northern Rhône Atlas",srhone:"Southern Rhône Atlas"')]:
    assert s.count(a_)==1,a_; s=s.replace(a_,b_)
RHS='/south|chateauneuf|gigondas|vacqueyras|beaumes|rasteau|cairanne|vinsobres|tavel|lirac|cdr/'
a_='    if(tab==="france") tab="oldworld";'
assert s.count(a_)==1,'alias rhone'; s=s.replace(a_,'    if(tab==="france") tab="oldworld"; if(tab==="rhone") tab=(place&&'+RHS+'.test(place.raw))?"srhone":"nrhone";')
a_='return {tab:t?t[1]:"burgundy",raw:m[1],'
assert s.count(a_)==1,'place rhone'; s=s.replace(a_,'const tb=t?t[1]:"burgundy"; return {tab:tb!=="rhone"?tb:'+RHS+'.test(m[1])?"srhone":"nrhone",raw:m[1],')
# v33: the Loire page (built by build/loire/build.py) gets its own tab, after the Rhône
nl='''  <button role="tab" id="t-srhone" aria-controls="f-srhone" data-tab="srhone" aria-selected="false">Southern Rhône</button>
'''
assert s.count(nl)==1,'nav loire'
s=s.replace(nl,nl+'''  <button role="tab" id="t-loire" aria-controls="f-loire" data-tab="loire" aria-selected="false">Loire</button>
''')
for a_,b_ in [('srhone:"srhone.html",','srhone:"srhone.html",loire:"loire.html",'),('srhone:"Southern Rhône Atlas"','srhone:"Southern Rhône Atlas",loire:"Loire Atlas"')]:
    assert s.count(a_)==1,a_; s=s.replace(a_,b_)
# Piedmont block (v39): the Piedmont page (built by build/piedmont/build.py) gets its own tab, just before Wines to Try
npd='''  <button role="tab" id="t-wines" aria-controls="f-wines" data-tab="wines" aria-selected="false">Wines to Try</button>
'''
assert s.count(npd)==1,'nav piedmont'
s=s.replace(npd,'''  <button role="tab" id="t-piedmont" aria-controls="f-piedmont" data-tab="piedmont" aria-selected="false">Piedmont</button>
'''+npd)
for a_,b_ in [('wines:"wines.html"}','piedmont:"piedmont.html",wines:"wines.html"}'),('const TITLE={','const TITLE={piedmont:"Piedmont Atlas",')]:
    assert s.count(a_)==1,a_; s=s.replace(a_,b_)
# end Piedmont block
# Rioja block (v38): the Rioja page (built by build/rioja/build.py) gets its own tab, just before Wines to Try (so after Piedmont)
nrj='''  <button role="tab" id="t-wines" aria-controls="f-wines" data-tab="wines" aria-selected="false">Wines to Try</button>
'''
assert s.count(nrj)==1,'nav rioja'
s=s.replace(nrj,'''  <button role="tab" id="t-rioja" aria-controls="f-rioja" data-tab="rioja" aria-selected="false">Rioja</button>
'''+nrj)
for a_,b_ in [('wines:"wines.html"}','rioja:"rioja.html",wines:"wines.html"}'),('const TITLE={','const TITLE={rioja:"Rioja Atlas",')]:
    assert s.count(a_)==1,a_; s=s.replace(a_,b_)
# end Rioja block
# Savoie block (CC-042): the Savoie page (built by build/savoie/build.py) gets its own tab, just before Wines to Try (so after Rioja)
nsv='''  <button role="tab" id="t-wines" aria-controls="f-wines" data-tab="wines" aria-selected="false">Wines to Try</button>
'''
assert s.count(nsv)==1,'nav savoie'
s=s.replace(nsv,'''  <button role="tab" id="t-savoie" aria-controls="f-savoie" data-tab="savoie" aria-selected="false">Savoie</button>
'''+nsv)
for a_,b_ in [('wines:"wines.html"}','savoie:"savoie.html",wines:"wines.html"}'),('const TITLE={','const TITLE={savoie:"Savoie Atlas",')]:
    assert s.count(a_)==1,a_; s=s.replace(a_,b_)
# end Savoie block
# California block (CC-041): the California page (built by build/california/build.py). The owner (30 Dec) wanted it
# "as its own tab outside of the old world", so it also has a fixed button in the top bar (TOP, below).
nca='''  <button role="tab" id="t-wines" aria-controls="f-wines" data-tab="wines" aria-selected="false">Wines to Try</button>
'''
assert s.count(nca)==1,'nav california'
s=s.replace(nca,'''  <button role="tab" id="t-california" aria-controls="f-california" data-tab="california" aria-selected="false">California</button>
'''+nca)
for a_,b_ in [('wines:"wines.html"}','california:"california.html",wines:"wines.html"}'),('const TITLE={','const TITLE={california:"California Atlas",')]:
    assert s.count(a_)==1,a_; s=s.replace(a_,b_)
# end California block
# My Cellar block (CW-005): the owner's CellarTracker collection (artifact db collections cellar, cellarMeta,
# cellarLog, cellarRequests) gets its own tab, just before Wines to Try (so after Rioja). The page is
# tabs/cellar.src.html, wrapped by tabs/build.js and copied into build/original/ by full-build.sh.
ncl='''  <button role="tab" id="t-wines" aria-controls="f-wines" data-tab="wines" aria-selected="false">Wines to Try</button>
'''
assert s.count(ncl)==1,'nav cellar'
s=s.replace(ncl,'''  <button role="tab" id="t-cellar" aria-controls="f-cellar" data-tab="cellar" aria-selected="false">My Cellar</button>
'''+ncl)
for a_,b_ in [('wines:"wines.html"}','cellar:"cellar.html",wines:"wines.html"}'),('const TITLE={','const TITLE={cellar:"My Cellar",')]:
    assert s.count(a_)==1,a_; s=s.replace(a_,b_)
# end My Cellar block
# Top-bar block (CC-014, CC-018, CC-041): the owner asked (28 Nov) for only three top tabs, Old World, My Cellar and
# Wines to Try, and on 30 Dec for California as a fourth, outside the Old World. The European region tabs stay in PAGES, so links and the Old World region pane still open them, but they
# have no fixed top-bar button. Opening one (TAB ↗ in the Old World pane, a link) adds it to the top bar, between
# California and My Cellar, as a closable tab with a × (the four base tabs cannot be closed); closing it returns to Old World. A fresh load always starts with only the four
# (a saved region tab is not restored; an explicit #tab= link to a region still opens it).
TOP=['oldworld','california','cellar','wines']   # the fixed top bar, in this order; add a key here to give a future tab a fixed button
for k in re.findall(r'<button role="tab" id="t-(\w+)"',s):
    if k in TOP: continue
    s,n=re.subn(r'  <button role="tab" id="t-%s" [^\n]*</button>\n'%k,'',s); assert n==1,'top '+k
order=re.findall(r'<button role="tab" id="t-(\w+)"',s); assert order==TOP,('top order',order)
for a_,b_ in [
  ('nav button:focus-visible{',
   '/* opened region tabs (CC-018): the tab plus its close button */\n'
   'nav .dtab{flex:none;display:flex;align-items:stretch;border-radius:9px 9px 0 0}\n'
   'nav .dtab button[role="tab"]{padding-right:4px}\n'
   'nav .dtab .tx{flex:none;border:0;background:none;color:var(--ink-3);font:600 15px/1 Inter,system-ui,sans-serif;padding:0 10px 2px 6px;cursor:pointer;border-radius:0 9px 0 0;border-bottom:2px solid transparent}\n'
   'nav .dtab .tx:hover{color:var(--ink)}\n'
   'nav .dtab:has([aria-selected="true"]){background:var(--accent-soft)}\n'
   'nav .dtab:has([aria-selected="true"]) .tx{color:var(--accent);border-bottom-color:var(--accent)}\n'
   'nav .dtab button[aria-selected="true"]{background:none}\n'
   'nav button:focus-visible{'),
  ('  const main=document.getElementById("main"), frames={}; let cur=null;',
   '  const TOP='+json.dumps(TOP)+', NAV=document.querySelector("nav");\n'
   '  /* every tab with a page counts as a tab, top-bar button or not (the Old World pane asks here) */\n'
   '  window.__hasTab=t=>!!PAGES[t];\n'
   '  const tname=t=>(TITLE[t]||t).replace(/ Atlas$/,"");\n'
   '  /* CC-018: a region tab gets a top-bar tab with a close button while it is open */\n'
   '  function addTab(t){ if(TOP.includes(t)||document.getElementById("t-"+t)) return;\n'
   '    const w=document.createElement("span"); w.className="dtab"; w.id="d-"+t; w.setAttribute("role","presentation");\n'
   '    const b=document.createElement("button"); b.setAttribute("role","tab"); b.id="t-"+t; b.dataset.tab=t; b.setAttribute("aria-controls","f-"+t); b.textContent=tname(t);\n'
   '    const x=document.createElement("button"); x.className="tx"; x.tabIndex=-1; x.dataset.close=t; x.textContent="×"; x.title="Close the "+tname(t)+" tab"; x.setAttribute("aria-label",x.title);\n'
   '    w.append(b,x); NAV.insertBefore(w,document.getElementById("t-cellar")); }   /* opened tabs sit just before My Cellar, newest last */\n'
   '  function closeTab(t){ const w=document.getElementById("d-"+t); if(!w) return; w.remove();\n'
   '    if(frames[t]){ clearTimeout(frames[t].__slow); clearInterval(frames[t].__ready); try{ frames[t].contentWindow.__osmSuspend&&frames[t].contentWindow.__osmSuspend(); }catch(e){} frames[t].remove(); delete frames[t]; }\n'
   '    if(cur===t){ if(place&&place.tab===t) place=null; show("oldworld"); } }\n'
   '  window.__closeTab=closeTab;\n'
   '  const main=document.getElementById("main"), frames={}; let cur=null;'),
  ('    const f=frame(tab);\n    Object.keys(frames).forEach(k=>frames[k].hidden=k!==tab);',
   '    addTab(tab); const f=frame(tab);\n'
   '    Object.keys(frames).forEach(k=>{ const fr=frames[k], hide=k!==tab, was=fr.hidden; fr.hidden=hide;\n'
   '      if(hide&&!was){ try{ fr.contentWindow.__osmSuspend&&fr.contentWindow.__osmSuspend(); }catch(e){} }\n'
   '      if(!hide&&was){ try{ fr.contentWindow.__osmResume&&fr.contentWindow.__osmResume(); }catch(e){} } });'),
  ('    if(focus) document.getElementById("t-"+tab).focus();','    if(focus){ const fb=document.getElementById("t-"+tab); if(fb) fb.focus(); }'),
  ('  document.querySelector("nav").addEventListener("click",e=>{ const b=e.target.closest("[data-tab]"); if(b) show(b.dataset.tab); });',
   '  document.querySelector("nav").addEventListener("click",e=>{ const x=e.target.closest("[data-close]"); if(x){ closeTab(x.dataset.close); return; } const b=e.target.closest("[data-tab]"); if(b) show(b.dataset.tab); });'),
  ('const ks=Object.keys(PAGES), i=ks.indexOf(cur);','const ks=[...NAV.querySelectorAll("button[data-tab]")].map(b=>b.dataset.tab), i=Math.max(0,ks.indexOf(cur));'),
  ('if(!PAGES[tab]) tab="burgundy"; cur=tab;','if(!PAGES[tab]) tab="oldworld"; cur=tab;'),
  ('  if(!start){ try{ start=localStorage.getItem("wine-atlas-tab"); }catch(e){} }',
   '  /* CC-044: a fresh load always starts on Old World (owner, 30 Dec). It used to reopen the last fixed tab, which since California can be an 11 MB page. A #tab= link, or reloading the page, still opens its tab */'),
  ('    try{ localStorage.setItem("wine-atlas-tab",tab); }catch(e){}\n',''),   # nothing reads it any more (CC-044)
  ('  { const f=show(start||"burgundy");','  { const f=show(start||"oldworld");')]:
    assert s.count(a_)==1,('top',a_); s=s.replace(a_,b_)
# end Top-bar block
# Tab load guard block (CC-032): the owner (17 Dec) found that the Burgundy tab, opened from the Old World map
# on claude.ai, now and then stayed blank or went back to the Old World map. Three weak spots in the shell:
# 1. "Loading…" was removed for good once the first tab had loaded, so a big tab opened later (Burgundy is
#    9 MB) showed an empty pane until it arrived. Now each tab shows "Loading <tab>…" until its own frame has
#    loaded, with a "Try again" button if that takes more than 15 s.
# 2. A frame that came back with the wrong page (this tab bar page itself, so the Old World map inside the
#    Burgundy tab; an empty or unreadable error page) counted as loaded. Now each frame is checked when it
#    loads and is loaded once more if it is wrong; a second failure says so, with "Try again". A tab bar page
#    that finds itself inside one of its own tab frames hides itself and loads nothing.
# 3. The viewer keeps the artifact's address in step with the page's #hash. A hashchange back to a hash this
#    page wrote earlier (e.g. #tab=oldworld&place=rg~burgundy~Burgundy, written when Burgundy was picked on the
#    Old World map) is an echo, not a new link, but it switched back to that tab. Now it is ignored and the
#    current hash is written again.
for a_,b_ in [
  ('.loading{position:absolute;inset:0;display:grid;place-items:center;color:var(--ink-3);font-size:14px}',
   '.loading{position:absolute;inset:0;z-index:2;display:grid;place-items:center;align-content:center;gap:12px;background:var(--bg);color:var(--ink-3);font-size:14px;text-align:center;padding:16px}\n'
   '.loading[hidden]{display:none}\n'
   '.loading button{font:inherit;font-weight:600;color:var(--accent);background:var(--bar);border:1px solid var(--line);border-radius:999px;padding:8px 18px;min-height:40px;cursor:pointer}\n'
   '.loading button:hover{border-color:var(--accent)}\n'
   '.loading button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}'),
  ('(function(){\n  const PAGES={',
   '(function(){\n'
   '  /* CC-032: this tab bar page was loaded inside one of its own tab frames (a tab\'s file came back as this\n'
   '     page): load nothing here; the tab bar around it sees the wrong page and loads that tab again */\n'
   '  try{ if(window.parent!==window&&window.frameElement&&typeof window.parent.__showTab==="function"){ document.body.style.visibility="hidden"; window.__nestedShell=1; return; } }catch(e){}\n'
   '  const PAGES={'),
  ('  function clearLoading(){ const l=document.getElementById("loading"); if(l&&frames[cur]&&frames[cur].dataset.loaded) l.remove(); }\n',
   '  /* CC-032: one "Loading <tab>…" panel, shown for the tab in front until its own frame has loaded */\n'
   '  const LOAD=document.getElementById("loading");\n'
   '  function clearLoading(){ if(!LOAD) return; const f=frames[cur];\n'
   '    const st=!f||f.dataset.loaded?"":f.dataset.failed?"failed":f.dataset.slow?"slow":"loading";\n'
   '    LOAD.hidden=!st; if(LOAD.dataset.state===st&&LOAD.dataset.tab===cur) return; LOAD.dataset.state=st; LOAD.dataset.tab=cur||"";\n'
   '    LOAD.textContent=""; if(!st) return;\n'
   '    const p=document.createElement("div"); p.textContent=st==="failed"?"The "+tname(cur)+" tab did not load.":(st==="slow"?"Still loading ":"Loading ")+tname(cur)+"…"; LOAD.appendChild(p);\n'
   '    if(st!=="loading"){ const b=document.createElement("button"); b.type="button"; b.dataset.retry=cur; b.textContent="Try again"; LOAD.appendChild(b); } }\n'
   '  /* a frame holds its tab\'s page when it is readable (same site), not empty, and not this tab bar page */\n'
   '  function pageOk(f,tab){ try{ const w=f.contentWindow, d=w.document; if(!d||w.location.href==="about:blank"||!d.body||!d.body.childElementCount) return false;\n'
   '      const fn=(w.location.pathname||"").split("/").pop(); if(fn&&fn!==PAGES[tab]&&Object.values(PAGES).includes(fn)) return false;   /* another tab\'s page */\n'
   '      return !(w.__nestedShell||typeof w.__showTab==="function"||d.querySelector("nav #t-oldworld")); }catch(e){ return false; } }\n'
   '  /* a fresh frame in place of the old one (a new frame adds no browser history, unlike a new src) */\n'
   '  function reload(tab){ const f=frames[tab]; if(!f) return; const tries=+(f.dataset.tries||0); clearTimeout(f.__slow); clearInterval(f.__ready); try{ f.contentWindow.__osmSuspend&&f.contentWindow.__osmSuspend(); }catch(e){} f.remove(); delete frames[tab];\n'
   '    const g=frame(tab,tries+1); g.hidden=cur!==tab; clearLoading(); }\n'),
  ('  function frame(tab){\n    if(frames[tab]) return frames[tab];\n    const f=document.createElement("iframe"); f.id="f-"+tab; f.title=TITLE[tab]; f.src=PAGES[tab];\n',
   '  function frame(tab,tries){\n    if(frames[tab]) return frames[tab];\n'
   '    /* CC-033: a name of its own for each frame. Safari (and Firefox) put back the pages a reloaded or restored tab\n'
   '       had in its frames by the frames\' order when they have no name, so the Burgundy frame could come up with the\n'
   '       Old World page (owner\'s iPhone, 17 Dec) */\n'
   '    const f=document.createElement("iframe"); f.id="f-"+tab; f.name="wa-"+tab+(tries?"-"+tries:""); if(tries) f.dataset.tries=String(tries); f.title=TITLE[tab]; f.src=PAGES[tab];\n'),
  ('    f.addEventListener("load",()=>{ f.dataset.loaded="1"; clearLoading(); },{once:true});\n',
   '    f.addEventListener("load",()=>{ clearTimeout(f.__slow); clearInterval(f.__ready); if(frames[tab]!==f||f.dataset.loaded) return;\n'
   '      if(pageOk(f,tab)){ delete f.dataset.slow; f.dataset.loaded="1"; clearLoading(); return; }\n'
   '      if(+(f.dataset.tries||0)<1){ reload(tab); return; }   /* the wrong page: load it once more */\n'
   '      f.dataset.failed="1"; clearLoading(); },{once:true});\n'
   '    f.__slow=setTimeout(()=>{ if(frames[tab]===f&&!f.dataset.loaded){ f.dataset.slow="1"; clearLoading(); } },15000);\n'
   '    /* CC-033: the page is usable once it has been read in (DOMContentLoaded), well before "load", which also\n'
   '       waits for every font, image and frame it asks for (on claude.ai that can take long, or not come at all) */\n'
   '    const ready=()=>{ if(frames[tab]!==f||f.dataset.loaded){ clearInterval(f.__ready); return; }\n'
   '      try{ if(f.contentDocument.readyState!=="loading"&&pageOk(f,tab)){ clearInterval(f.__ready); clearTimeout(f.__slow); delete f.dataset.slow; f.dataset.loaded="1"; clearLoading(); } }catch(e){} };\n'
   '    f.__ready=setInterval(ready,250);\n'
   '    /* CC-044: a page says so itself (window.__tabReady) as soon as its scripts have run, while its heaviest layers are still arriving */\n'
   '    f.__now=()=>{ if(frames[tab]!==f||f.dataset.loaded||!pageOk(f,tab)) return; clearInterval(f.__ready); clearTimeout(f.__slow); delete f.dataset.slow; f.dataset.loaded="1"; clearLoading(); };\n'),
  ('  window.__closeTab=closeTab;\n',
   '  window.__closeTab=closeTab;\n'
   '  window.__tabReady=w=>{ Object.values(frames).forEach(f=>{ if(f.contentWindow===w&&f.__now) f.__now(); }); };\n'
   '  document.getElementById("main").addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-retry]"); if(!b) return;\n'
   '    const t=b.dataset.retry; if(frames[t]){ frames[t].dataset.tries="0"; reload(t); } });\n'),
  ('    try{ history.replaceState(null,"","#tab="+tab+(place&&place.tab===tab?"&place="+place.raw:"")); }catch(e){}\n',
   '    setHash("#tab="+tab+(place&&place.tab===tab?"&place="+place.raw:""));\n'),
  ('    try{ history.replaceState(null,"","#tab="+tab+(place?"&place="+place.raw:"")); }catch(e){} };\n',
   '    setHash("#tab="+tab+(place?"&place="+place.raw:"")); };\n'),
  ('  let place=null;\n',
   '  let place=null;\n'
   '  /* CC-032: every hash this page writes, so that an echo of an old one (the viewer handing back a hash it\n'
   '     was given earlier) is not taken for a new link and does not switch tabs */\n'
   '  let myHash=null; const wrote=new Set();\n'
   '  function setHash(h){ myHash=h; wrote.add(h); try{ history.replaceState(null,"",h); }catch(e){} }\n'
   '  function echo(){ const h=location.hash; if(myHash===null||h===myHash||!wrote.has(h)) return false; setHash(myHash); return true; }\n'),
  ('  window.addEventListener("hashchange",()=>{ const t=',
   '  window.addEventListener("hashchange",()=>{ if(echo()) return; const t='),
]:
    assert s.count(a_)==1,('load guard',a_[:50]); s=s.replace(a_,b_)
# end Tab load guard block
# Private Gist DB fallback (CC-021): outside claude.ai (e.g. GitHub Pages), provides a window.claude
# db shim backed by a private GitHub Gist and preloaded with the 15 wines in tabs/seed.json.
seed_json=json.dumps(json.load(open(R+'tabs/seed.json')),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
gist_js=open(B+'gist_db.js').read()
# CW-017: the shared My Cellar change log goes first, so both gist_db.js and gist_sync.js can use it
changes_js=open(B+'cellar_changes.js').read()
assert '</script' not in changes_js.lower() and 'window.__cellarChanges=' in changes_js, 'cellar_changes'
assert '/*@WINES_SEED@*/{}' in gist_js, 'gist seed marker'
gist_js=gist_js.replace('/*@WINES_SEED@*/{}',seed_json,1)
assert '</script' not in gist_js.lower(), 'gist_db script tag'
assert s.count('<script>')==1, 'index script tag'
s=s.replace('<script>','<script>\n'+changes_js+'\n'+gist_js+'\n</script>\n<script>',1)
# end Private Gist DB block
# Gist sync inside claude.ai (CW-008): the shell keeps the artifact's `wines` collection and the same
# private Gist the same, for the owner, through the "GitHub Gists" connector (capability mcp).
gist_sync_js=open(B+'gist_sync.js').read()
assert '</script' not in gist_sync_js.lower(), 'gist_sync script tag'
assert s.count('</script>\n<script>')==1, 'gist_sync anchor'
s=s.replace('</script>\n<script>','</script>\n<script>\n'+gist_sync_js+'\n</script>\n<script>',1)
# end Gist sync block
# My Cellar on the maps (CC-037): the shell matches every cellar bottle to a place on a map; the map pages
# (cellar_map.js, added below) and My Cellar ask it through window.parent.__cellarPlaces.
cp_js=open(B+'cellar_places.js').read()
assert cp_js.count('/*@CELLAR_PLACES@*/{}')==1 and '</script' not in cp_js.lower(), 'cellar_places'
cp_js=cp_js.replace('/*@CELLAR_PLACES@*/{}',json.dumps(xidx.places_index(),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'),1)
assert s.count('</script>\n<script>\n'+gist_sync_js)==1, 'cellar_places anchor'
s=s.replace('</script>\n<script>\n'+gist_sync_js,'</script>\n<script>\n'+cp_js+'\n</script>\n<script>\n'+gist_sync_js,1)
# end My Cellar on the maps block
open(OUT+'index.html','w').write(s); print('index',len(s))
import concurrent.futures, subprocess, tempfile
SUB_BUILDS=[
    'bordeaux/build.py',
    'oldworld/build.py',
    'jura/build.py',
    'rhone/build.py',
    'loire/build.py',
    'piedmont/build.py',   # Piedmont block
    'rioja/build.py',      # Rioja block
    'california/build.py', # California block
    'savoie/build.py',     # Savoie block
]
with tempfile.NamedTemporaryFile('w',suffix='.json',encoding='utf-8',delete=True) as xf:
    json.dump(xidx.all_indices(),xf,ensure_ascii=False,separators=(',',':')); xf.flush()
    env=dict(os.environ,WINE_ATLAS_XIDXS_CACHE=xf.name)
    def _run_sub(rel):
        r=subprocess.run([sys.executable,B+rel,OUT],env=env,capture_output=True,text=True,check=True)
        return r.stdout
    with concurrent.futures.ThreadPoolExecutor(max_workers=min(8,len(SUB_BUILDS))) as pool:
        for out_txt in pool.map(_run_sub,SUB_BUILDS):
            if out_txt: sys.stdout.write(out_txt)

# My Cellar on the maps (CC-037): bottle markers and "In your cellar" on every map page
cm_js=open(B+'cellar_map.js').read(); assert '</script' not in cm_js.lower()
for pg in ('oldworld','burgundy','chablis','bordeaux','nrhone','srhone','loire','jura','piedmont','rioja','savoie','california'):
    ms=open(OUT+pg+'.html').read(); mi=ms.rfind('</body>'); assert mi>0,('cellar map',pg)
    ms=ms[:mi]+'<script>\n'+cm_js+'\n</script>\n'+ms[mi:]
    # CC-044: the page works before its heaviest layers are in (latedata.py); this stays the last step on a map page
    open(OUT+pg+'.html','w').write(latedata.ready(ms,pg) if pg=='oldworld' else latedata.late(ms,pg))

import shutil
# Wines to Try (CC-021): append the Private Gist sync UI (no-op inside claude.ai)
ws=open(B+'original/wines.html').read()
wi=ws.rfind('</body>'); assert wi>0, 'wines body'
wines_gist_js=open(B+'wines_gist.js').read(); assert '</script' not in wines_gist_js.lower()
ws=ws[:wi]+'<script>\n'+wines_gist_js+'\n</script>\n'+ws[wi:]
wi=ws.rfind('</body>'); assert wi>0, 'wines body 2'
wines_sync_js=open(B+'wines_gist_sync.js').read(); assert '</script' not in wines_sync_js.lower()
ws=ws[:wi]+'<script>\n'+wines_sync_js+'\n</script>\n'+ws[wi:]   # CW-008: sync bar inside claude.ai
ws=latedata.ready(ws,'wines')
open(OUT+'wines.html','w').write(ws); print('wines',len(ws))
open(OUT+'cellar.html','w').write(latedata.ready(open(B+'original/cellar.html').read(),'cellar'))   # My Cellar block: published as built, plus the ready signal (CC-044)

