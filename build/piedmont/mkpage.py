# Makes build/piedmont/page.js from the Jura page's code (build/jura/page.js) plus the Piedmont-specific
# parts below, with asserted line ranges and replacements so a change in the Jura page fails loudly.
# The Piedmont page has no land-registry plots (Italy has no public owner register): producers are
# winery markers, tied to the village areas of the crus they bottle. Grape and style chips and the label
# declutter come from the Rhône page (v34/v36).
# Run: python3 build/piedmont/mkpage.py   (then build.py)
import os, re
D=os.path.dirname(os.path.abspath(__file__))+'/'
J=open(D+'../jura/page.js').read().split('\n')
def rng(a,b,first=None):   # Jura lines a..b (1-based, inclusive); first: what line a must start with
    if first: assert J[a-1].startswith(first), (a,J[a-1][:60])
    return '\n'.join(J[a-1:b])
def find(prefix,start=1):
    for i in range(start-1,len(J)):
        if J[i].startswith(prefix): return i+1
    raise AssertionError('not in jura page.js: '+prefix)
L_dpath=find('/* ---------- geometry'); L_kind=find('/* ---------- kind of producer')
L_vb=find('/* ---------- view box'); L_q=find('function queueLabels'); L_render=find('function renderMap')
L_tip=find('/* ---------- hover'); L_nav=find('/* ---------- navigation'); L_side=find('/* ---------- the side pane')
L_wine=find('/* ---------- v22: the wine itself'); L_wb=find('function wineBlock'); L_app=find('function infoApp')
L_prof=find('function profileSVG'); L_ch=find('function infoCh'); L_click=find('mapInfo.addEventListener("click"')
L_leg=find('function legend'); L_crit=find('/* ---------- critics'); L_list=find('/* ---------- the producer list')
L_dw=find('document.body.insertAdjacentHTML')
HEAD=r'''/* ===== Piedmont Atlas (v1, Nov 2026) =====
   Barolo and Barbaresco by village (the villages are the DOCGs' level-one official subzones, MGAs), Roero,
   Dogliani and Nizza, with the region's vineyards from OpenStreetMap and its best-known producers.
   Italy has no public register of who owns which vineyard, so producers are not drawn plot by plot:
   each one is a marker at its winery, tied to the villages of the crus (MGAs) it bottles.
   Made from the Jura page (build/jura/page.js, by build/piedmont/mkpage.py): the same base-map code
   (osm_addon.js, appended after this script) paints the streets in workers behind the SVG, so this page
   keeps the globals it relies on: svgMap, vbCur, vbAnim, applyVB, setVB, HOME, VBW, ZC, ZM, MULTIREG,
   mapSites, renderMap, queueLabels, drag, pinch. */
const $=s=>document.querySelector(s);
const H=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const F=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[’']/g," ").replace(/\bst\b/g,"saint").replace(/[^a-z0-9]+/g," ").trim();
const fmt=v=>v>=100?Math.round(v).toLocaleString("en"):v>=10?v.toFixed(1):v.toFixed(2);
const B=PIE, APPS=B.apps, CH=B.ch, PL=B.plots, SOIL=B.soil, UNITS=B.units;
const REG=B.regions, REGI={}; REG.forEach((r,i)=>REGI[r[0]]=i);
const TAB="piedmont";
'''
MAPPART=r'''const FRM=B.frame, PADF=10;
/* the home view is widened to the map box's shape, because the base map sizes town names from HOME and VBW (as on the Rhône page) */
const HOME=(()=>{ const h0=[FRM[0]-PADF,FRM[1]-PADF,FRM[2]-FRM[0]+2*PADF,FRM[3]-FRM[1]+2*PADF], el=document.getElementById("svgMap"), r=el.getBoundingClientRect();
  const asp=Math.max(0.45,Math.min(2.2,(r.width||600)/(r.height||860)));
  if(h0[2]/h0[3]>=asp){ const h=h0[2]/asp; return [h0[0],h0[1]+h0[3]/2-h/2,h0[2],h]; }
  const w=h0[3]*asp; return [h0[0]+h0[2]/2-w/2,h0[1],w,h0[3]]; })();
const VBW=HOME[2], VBH=HOME[3], ZC=28/VBW, ZM=82/VBW, MULTIREG=false;   /* zoom bands at 2.8 km and 8.2 km of view width */
const mapSites=[], TOWNS=[];
let vbCur=HOME.slice(), vbAnim=null, drag=null, pinch=null, DRAW=null;
const svgMap=$("#svgMap"), mapInfo=$("#mapInfo");
/* ---------- kind of producer (our market view: Piedmont has no official classification of estates) ---------- */
const CLS={L:"Legend",T:"Top estate",S:"Rising star",H:"Big house",V:"Good value",C:"Co-operative"};
const CLSS=CLS;
const CORD={L:0,T:1,S:2,H:3,V:4,C:5};
const KEY1=new Set(["L"]);
/* ---------- producer colours: producers sharing a village never share a colour ---------- */
const PAL=["#8E2A3B","#2F6F8F","#C27C2C","#4F7D3A","#7A4E9A","#C0506A","#2E8A7A","#8F6A2E","#4867B0","#A33E86","#6B8E23","#D0613A","#5C5C9E","#3E7F5F"];
const PALD=["#E07A8C","#6FB1D4","#E8A65C","#8DBF6E","#B48AD6","#F08AA2","#5FC2B0","#D2A766","#8CA6EE","#E07CC4","#A9CC5A","#F29A72","#A0A0E0","#79C29B"];
const COL=new Array(CH.length);
CH.forEach(c=>{ c.ha=c.crus.length; c.np=1; c.reg=[]; /* np: one drawn mark per producer (its winery dot), no plots */ });
{ const order=CH.map((c,i)=>i).sort((i,j)=>CH[j].crus.length-CH[i].crus.length), apS=i=>new Set(CH[i].apps.map(x=>x[0]).concat([CH[i].a])), done=[];
  order.forEach(i=>{ const A=apS(i), used=new Set(done.filter(j=>[...apS(j)].some(x=>A.has(x))).map(j=>COL[j]));
    let k=0; while(used.has(k)&&k<PAL.length-1) k++; if(used.has(k)) k=done.length%PAL.length; COL[i]=k; done.push(i); }); }
const uni=bs=>bs.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],[1e9,1e9,-1e9,-1e9]);
/* a producer's box: its winery and the villages of its crus */
CH.forEach(c=>{ c.bb=uni(c.apps.map(x=>APPS[x[0]].bb).concat([[c.xy[0],c.xy[1],c.xy[0],c.xy[1]]])); });
/* mapped vineyard (OpenStreetMap) in each appellation area */
const APPHA=APPS.map(a=>a.mha||0);
const appN=ai=>CH.filter(c=>c.apps.some(x=>x[0]===ai)).length;
const dark=()=>{ const t=document.documentElement.dataset.theme; return t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches); };
const chCol=ci=>(dark()?PALD:PAL)[COL[ci]||0];
/* ---------- state ---------- */
const S={reg:null, app:null, sel:null, mode:"own", geo:false};
/* ---------- the map ---------- */
const NS="http://www.w3.org/2000/svg";
function buildMap(){
  let h=`<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="1" height="1" patternTransform="rotate(45)"><rect id="hatchR" width=".3" height="1" fill="var(--unk)"/></pattern></defs>`;
  h+=`<rect class="sky" x="-2000" y="-2000" width="5000" height="5000"/>`;
  h+=`<g id="gReg">`+REG.map(([k])=>{ const r=B.rg.find(x=>x.k===k); return r?`<path class="rga" data-reg="${k}" d="${dpath(r.g)}"/>`:""; }).join("")+`</g>`;
  const ord=APPS.map((a,i)=>i).sort((i,j)=>APPS[j].ha-APPS[i].ha);
  h+=`<g id="gAoc">`+ord.map(i=>`<path class="aoc" data-app="${i}" d="${dpath(APPS[i].g)}"/>`).join("")+`</g>`;
  h+=`<g id="gPlots">`;
  /* the vineyards: OpenStreetMap, owner not public */
  h+=`<g id="gUnk">`+Object.entries(B.unk).map(([k,s])=>`<path class="unk vine" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  /* the wineries: one marker each (several in one town sit on a small ring round it) */
  h+=`<g id="gOwn">`+CH.map((c,i)=>`<circle class="chp wm" data-ch="${i}" cx="${c.xy[0]}" cy="${c.xy[1]}" r="1"/>`).join("")+`</g>`;
  h+=`<g class="labs" id="gLabC">`+CH.map((c,i)=>`<text class="lc${KEY1.has(c.c)?" k1":""}" data-ch="${i}" x="${c.xy[0]}" y="${c.xy[1]}" dy="-1.1em" text-anchor="middle">${H(c.lab||c.n)}</text>`).join("")+`</g></g>`;
  h+=`<g class="labs" id="gLab">`+B.rg.map(r=>`<text class="lr" data-reg="${r.k}" x="${r.xy[0]}" y="${r.xy[1]}" text-anchor="middle">${H(r.n)}</text>`).join("")
    +APPS.map((a,i)=>`<text class="la" data-app="${i}" x="${a.xy[0]}" y="${a.xy[1]}" text-anchor="middle">${H(a.n.replace(" (village)",""))}</text>`).join("")+`</g>`;
  svgMap.innerHTML=h;
  paintOwners();
}
function short(n){ return n.replace(/ \(.*\)$/,""); }
function paintOwners(){ svgMap.querySelectorAll("#gOwn .chp").forEach(p=>p.style.fill=chCol(+p.dataset.ch)); }
/* the base map sizes town names by --ts × (view width / VBW); SVG labels keep one on-screen size (--lk) */
function setTS(){ const w=svgMap.getBoundingClientRect().width||600; svgMap.style.setProperty("--ts",(VBW/w).toFixed(4));
  svgMap.style.setProperty("--lk",(1.3*VBW/w).toFixed(4)); }
'''
QUEUE=r'''/* labels that would overlap are hidden: region and village names first, then the picked producer, then legends and top estates */
function declutter(){ const boxes=[], ok=b=>!boxes.some(d=>b.left<d.right&&b.right>d.left&&b.top<d.bottom&&b.bottom>d.top);
  const els=[...svgMap.querySelectorAll(".labs text")]; els.forEach(t=>t.classList.remove("hid"));
  const shown=els.filter(t=>t.style.display!=="none"&&getComputedStyle(t).display!=="none");
  const pr=t=>t.classList.contains("lr")?3e6:t.classList.contains("la")?2e6:t.classList.contains("sel")?1e6:(10-(CORD[(CH[+t.dataset.ch]||{}).c]||5))*10+((CH[+t.dataset.ch]||{}).crus||[]).length;
  shown.sort((a,b)=>pr(b)-pr(a)).forEach(t=>{ const r=t.getBoundingClientRect(); if(!r.width) return; const b={left:r.left-2,right:r.right+2,top:r.top-1,bottom:r.bottom+1};
    if(ok(b)) boxes.push(b); else t.classList.add("hid"); }); }
function queueLabels(){ clearTimeout(lqT); lqT=setTimeout(()=>{ const sc=Math.min((svgMap.clientWidth||600)/vbCur[2],(svgMap.clientHeight||860)/vbCur[3]);
  svgMap.querySelectorAll("#gOwn .wm").forEach(c=>c.setAttribute("r",((c.classList.contains("sel")?7:4.5)/sc).toFixed(4)));
  try{ declutter(); }catch(e){} const r=document.getElementById("hatchR"), p=document.getElementById("hatch"); if(!r||!p) return;
  const u=4.5/sc;
  p.setAttribute("width",u.toFixed(4)); p.setAttribute("height",u.toFixed(4)); r.setAttribute("width",(u*.3).toFixed(4)); r.setAttribute("height",u.toFixed(4)); },60); }'''
TIPCLS=r'''/* ---------- hover: what is this ---------- */
const tip=document.createElement("div"); tip.className="maptip"; tip.hidden=true; $("#mapbox").appendChild(tip);
function tipText(t){ if(!t||!t.closest) return null;
  const c=t.closest(".chp"); if(c){ const C=CH[+c.dataset.ch]; return `<b>${H(C.n)}</b><small>${H(CLSS[C.c]||"")} · winery at ${H(C.town)}</small>`; }
  const v=t.closest(".vine"); if(v){ const ai=APPS.findIndex(a=>a.k===v.dataset.k), A=APPS[ai];
    const ps=S.sel!==null&&CH[S.sel].apps.some(x=>x[0]===ai)?[S.sel]:CH.map((c,i)=>i).filter(i=>CH[i].apps.some(x=>x[0]===ai));
    return `<b>Vineyard · ${H(A.n)}</b><small>${ps.length?(S.sel!==null&&ps[0]===S.sel?H(CH[S.sel].n)+" bottles "+CH[S.sel].crus.filter(x=>x[1]===ai).map(x=>H(x[0])).join(", ")+" here":ps.length+" producer"+(ps.length>1?"s":"")+" in this atlas bottle crus here"):"owner not public"}</small>`; }
  const r=t.closest(".rga"); if(r&&r.dataset.reg!==S.reg){ const g=B.rg.find(x=>x.k===r.dataset.reg); return `<b>${H(g.n)}</b><small>click to see its ${g.k==="barolo"||g.k==="barbaresco"?"villages":"vineyards"}</small>`; }
  const a=t.closest(".aoc"); if(a){ const A=APPS[+a.dataset.app]; return `<b>${H(A.n)}</b><small>${S.app===+a.dataset.app?(A.crus.length?A.crus.length+" main crus listed":"appellation area"):"click to see its vineyards"}</small>`; }
  return null; }
svgMap.addEventListener("pointermove",e=>{ if(e.pointerType==="touch"||drag||pinch){ tip.hidden=true; return; }
  const h=tipText(e.target); if(!h){ tip.hidden=true; return; }
  if(tip.innerHTML!==h) tip.innerHTML=h; tip.hidden=false;
  const r=$("#mapbox").getBoundingClientRect(), w=tip.offsetWidth, x=e.clientX-r.left, y=e.clientY-r.top;
  tip.style.left=Math.min(r.width-w-6,Math.max(6,x+14))+"px"; tip.style.top=Math.max(6,y-tip.offsetHeight-10)+"px"; });
svgMap.addEventListener("pointerleave",()=>{ tip.hidden=true; });
svgMap.addEventListener("pointerdown",()=>{ tip.hidden=true; });
/* ---------- classes on the map: what is dimmed, what is picked ---------- */
function classes(){
  const inReg=ai=>S.reg===null||APPS[ai].r===S.reg;
  /* a producer counts as in a region when it bottles a cru there or its home area is there */
  const inRegC=c=>S.reg===null||APPS[c.a].r===S.reg||c.apps.some(x=>APPS[x[0]].r===S.reg);
  const selA=S.sel!==null?new Set(CH[S.sel].apps.map(x=>x[0])):null;
  svgMap.querySelectorAll(".aoc").forEach(p=>{ const ai=+p.dataset.app; p.classList.toggle("on",S.app===ai||(selA&&selA.has(ai)));
    p.classList.toggle("dim",!inReg(ai)||(S.app!==null&&S.app!==ai&&!(selA&&selA.has(ai)))); });
  svgMap.querySelectorAll(".la").forEach(p=>{ const ai=+p.dataset.app; p.style.display=(S.reg!==null&&inReg(ai))||S.app===ai||(selA&&selA.has(ai))?"":"none"; });
  svgMap.querySelectorAll(".rga").forEach(p=>{ p.classList.toggle("cur",p.dataset.reg===S.reg); });
  /* v20: vineyards outside the chosen area let clicks through to the greyed areas below */
  const ak=S.app!==null?APPS[S.app].k:null;
  svgMap.querySelectorAll(".vine").forEach(p=>{ const ai=APPS.findIndex(a=>a.k===p.dataset.k);
    p.classList.toggle("off",ak!==null&&p.dataset.k!==ak&&!(selA&&selA.has(ai))); p.classList.toggle("selv",!!(selA&&selA.has(ai))); });
  svgMap.classList.toggle("lvl-home",S.reg===null); svgMap.classList.toggle("lvl-reg",S.reg!==null&&S.app===null); svgMap.classList.toggle("lvl-app",S.app!==null);
  svgMap.querySelectorAll(".chp").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci];
    p.classList.toggle("sel",S.sel===ci); p.classList.toggle("off",!inRegC(c));
    p.classList.toggle("dim",(S.sel!==null&&S.sel!==ci)||!inRegC(c)||(S.app!==null&&S.sel===null&&!c.apps.some(x=>x[0]===S.app)&&c.a!==S.app)); });
  svgMap.querySelectorAll(".lc").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci]; p.classList.toggle("sel",S.sel===ci);
    p.style.display=S.sel===ci||(S.sel===null&&inRegC(c)&&(S.app===null||c.apps.some(x=>x[0]===S.app)||c.a===S.app))?"":"none"; });
  document.querySelectorAll("#regChips [data-reg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.reg===(S.reg||""))));
  buildAppChips(); legend(); queueLabels();
  $("#mapBack").hidden=S.reg===null&&S.app===null&&S.sel===null;
  $("#mapTitle").textContent=S.app!==null?APPS[S.app].n+", mapped":S.reg?REG[REGI[S.reg]][1]+", mapped":"Piedmont, mapped";
}'''
SIDE=r'''/* ---------- the side pane ---------- */
const STN={r:"Red",w:"White",p:"Rosé"}, GTT={r:"Used for red wine here",w:"Used for white wine here",p:"Used for rosé here"};
function wineInfo(a){ const st=a.st||"", gr=a.gr||[];
  return `<h5>Wines and grapes</h5><p class="stl">`+[...st].map((c,j)=>`<span class="stb s${c}" data-wstyle="${c}"><i class="gd ${c}"></i>${STN[c]}${j===0&&st.length>1?" <small>main</small>":""}</span>`).join("")+`</p>`
   +(a.note?`<p class="note">${H(a.note)}</p>`:"")
   +`<div class="tags">`+gr.map(([g,c])=>`<b class="g${c}" data-gcol="${c}" title="${GTT[c]}"><i class="gd ${c}"></i>${H(g)}</b>`).join("")+`</div>`
   +`<div class="gleg"><span><i class="gd r"></i>Red</span><span><i class="gd w"></i>White</span>${gr.some(x=>x[1]==="p")?`<span><i class="gd p"></i>Rosé</span>`:""}</div>`; }
const VILL=rk=>rk==="barolo"||rk==="barbaresco";
function infoHome(){
  const tot=APPS.reduce((s,a)=>s+(a.mha||0),0);
  mapInfo.innerHTML=`<h3>Piedmont</h3><p class="sub">${REG.length} areas · ${APPS.length} village and appellation areas · ${CH.length} producers · about ${fmt(tot)} ha of mapped vineyard</p>`
   +`<h5>Areas</h5><ul class="key">`+REG.map(([k,n])=>{ const r=B.rg.find(x=>x.k===k), nc=CH.filter(c=>APPS[c.a].r===k).length;
      return `<li data-reg="${k}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(n)} <small>${nc} producers</small></span><span class="ha">${fmt(r.mha)} ha</span></li>`; }).join("")+`</ul>`
   +`<h5>How to read it</h5><p class="note">Areas first: click Barolo or Barbaresco to see its villages, then a village for its crus and the producers who bottle them. The green ground is vineyard (OpenStreetMap). Each dot is a producer's winery; click one for its wines, its crus and where they are.</p>`
   +`<p class="note">Italy has no public register of who owns which vineyard, so unlike the French tabs this page cannot draw each estate's plots. The crus (MGAs) each producer bottles are public, on its labels, and the village areas they sit in are drawn. The official cru outlines are not published as open data, so the crus are listed, not drawn.</p>`;
}
function infoReg(rk){
  const apps=APPS.map((a,i)=>[a,i]).filter(([a])=>a.r===rk), r=B.rg.find(x=>x.k===rk);
  let h=`<h3>${H(REG[REGI[rk]][1])}</h3><p class="sub">${VILL(rk)?apps.length+" villages · ":""}about ${fmt(r.mha)} ha of mapped vineyard</p>`;
  if(VILL(rk)) h+=`<h5>Villages</h5><ul class="key">`+apps.map(([a,i])=>{ const n=appN(i);
     return `<li data-app="${i}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(a.n)} <small>${n} producer${n===1?"":"s"} with crus here</small></span><span class="ha">${fmt(APPHA[i])} ha</span></li>`; }).join("")+`</ul>`
     +`<p class="note">Each village is an official subzone (MGA) of the DOCG, and holds its named crus. Hectares are mapped vineyard (OpenStreetMap) in the village, of every grape, not only Nebbiolo.</p>`;
  else { const ai=apps[0][1]; h+=wineInfo(apps[0][0])+`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-app="${ai}">Open ${H(apps[0][0].n)}</button></p>`; }
  const cs=CH.map((c,i)=>[c,i]).filter(([c])=>APPS[c.a].r===rk).sort((p,q)=>CORD[p[0].c]-CORD[q[0].c]);
  h+=`<h5>Producers based here</h5><ul class="key">`+cs.map(([c,i])=>`<li data-ch="${i}"><span class="sw" style="background:${chCol(i)};border-radius:50%"></span><span class="nm">${H(c.lab||c.n)} <small>${H(CLSS[c.c]||"")}</small></span><span class="ha">${c.w&&c.w.p?"$"+c.w.p:""}</span></li>`).join("")+`</ul>`;
  mapInfo.innerHTML=h;
}
function soilSum(){ return []; }
function soilBar(){ return ""; }'''
APP=r'''function infoApp(ai){
  const a=APPS[ai];
  const rows=CH.map((c,i)=>[i,c.crus.filter(x=>x[1]===ai).map(x=>x[0])]).filter(r=>r[1].length).sort((p,q)=>CORD[CH[p[0]].c]-CORD[CH[q[0]].c]||q[1].length-p[1].length);
  const vill=VILL(a.r);
  let h=`<h3>${H(a.n)}</h3><p class="sub">${H(REG[REGI[a.r]][1])} · ${vill?"village of the DOCG (official subzone)":"appellation"} · area about ${a.ha.toLocaleString("en")} ha</p>`;
  if(a.how==="p") h+=`<p class="note"><span class="conf c-s">approximate area</span> Only part of this commune is in ${H(REG[REGI[a.r]][1])}; the area drawn is its vineyard next to the fully included villages, so the edge is an estimate.</p>`;
  if(a.bot) h+=`<p><b>Roughly ${fmtN(a.bot)} bottles a year</b> <small class="note">(estimate: about ${a.mha.toLocaleString("en")} ha of mapped vineyard × a typical yield; it includes the other wines these vineyards make)</small></p>`;
  h+=wineInfo(a);
  if(a.crus&&a.crus.length) h+=`<h5>Its best-known crus (MGAs)</h5><div class="tags crus">`+a.crus.map(n=>`<b>${H(n)}</b>`).join("")+`</div><p class="note">The main crus only, not the full official list. Their outlines are not published as open data, so they are not drawn.</p>`;
  h+=`<h5>Producers with crus here</h5>`+(rows.length?`<ul class="key">`+rows.map(([i,cs])=>`<li data-ch="${i}"><span class="sw" style="background:${chCol(i)};border-radius:50%"></span><span class="nm">${H(CH[i].lab||CH[i].n)} <small>${cs.map(H).join(", ")}</small></span><span class="ha">${H(CLSS[CH[i].c]||"")}</span></li>`).join("")+`</ul>`:`<p class="note">None of the producers in this atlas bottles a cru from here.</p>`);
  const t=a.ter;
  if(t){ h+=`<h5>Lie of the land</h5><dl class="facts">${a.zr?`<dt>Vineyards</dt><dd>${a.zr[0]}–${a.zr[1]} m above sea level</dd>`:""}<dt>Largest block</dt><dd>${a.blk} ha, ${Math.round(t.zmin)}–${Math.round(t.zmax)} m, ${t.grade}% on average, falling to the ${ASP(t.asp)}</dd></dl>`;
    if(t.prof) h+=profileSVG(t.prof.len,t.prof.pts).replace("across the producer's largest block of vines","across the largest block of mapped vineyard here"); }
  h+=`<p class="note">Vineyard: OpenStreetMap (landuse=vineyard), about ${fmt((B.unkha||{})[a.k]||0)} ha here; owners are not public in Italy.</p>`;
  mapInfo.innerHTML=h;
}'''
CHP=r'''const DPRE={barolo:"Barolo",barbaresco:"Barbaresco"};
function ctxApp(ci){ const c=CH[ci]; return S.app!==null&&(S.app===c.a||c.apps.some(x=>x[0]===S.app))?S.app:c.a; }
function infoCh(ci){
  const c=CH[ci], cur=ctxApp(ci), a=APPS[cur], home=APPS[c.a];
  let h=`<h3>${H(c.n)}</h3><p class="sub">${H(a.n)} · ${H(REG[REGI[a.r]][1])} · winery at ${H(c.town)}${cur!==c.a?` (home: ${H(home.n)})`:""}</p><p><span class="badge">${H(CLS[c.c]||"")}</span>${c.w&&c.w.t&&!SAME[c.c+c.w.t]?` <span class="tier t-${c.w.t}" title="${H(TIERX[c.w.t])}">${H(TIER[c.w.t])}</span>`:""}</p>`+wineBlock(c);
  const byV={}; c.crus.forEach(([n,ai])=>(byV[ai]=byV[ai]||[]).push(n));
  const vs=Object.keys(byV).map(Number).sort((p,q)=>(q===cur)-(p===cur)||byV[q].length-byV[p].length);
  if(vs.length){
    h+=`<h5>${vs.length>1?`Bottles crus from ${vs.length} villages`:"Where its crus are"}</h5><ul class="key">`+vs.map(ai=>`<li data-pinapp="${ci}~${ai}" style="cursor:pointer"${ai===cur?' class="cur"':""}><span class="sw" style="background:${chCol(ci)};opacity:${ai===cur?1:.5}"></span><span class="nm">${H(APPS[ai].n)}${ai===cur?" <small>shown</small>":""}${ai===c.a?" <small>home</small>":""}</span><span class="ha">${byV[ai].length} cru${byV[ai].length>1?"s":""}</span></li>`).join("")+`</ul>`;
    const gv=(c.w&&c.w.gv)||"", F=t=>t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
    const wn=(n,ai)=>{ const b=n.replace(/ \(.*\)$/,""); if(gv&&F(gv).includes(F(b))) return gv; const p=DPRE[APPS[ai].r]; return p?p+" "+b:b; };
    h+=`<h5>Top wines${vs.length>1?" by village":""}</h5><dl class="facts tw">`+vs.map(ai=>`<dt>${H(APPS[ai].n)}</dt><dd>${byV[ai].map(n=>H(wn(n,ai))).join(" · ")}</dd>`).join("")+`</dl>`
     +`<p class="note">From its labels: the main cru bottlings, not a full record of the vines it owns. Italy has no public register of vineyard owners, so its plots are not drawn; the villages of its crus are highlighted on the map.${vs.length>1?" Click a village to see the producer there.":""}</p>`; }
  h+=`<h5>About it</h5><p class="note">${H(c.note)}${c.pha?` About <b>${c.pha} ha</b> of vines <small>(published estate size, rough)</small>.`:""}</p>`;
  const t=a.ter;
  if(t&&VILL(a.r)) h+=`<h5>Lie of the land in ${H(a.n)}</h5><dl class="facts">${a.zr?`<dt>Vineyards</dt><dd>${a.zr[0]}–${a.zr[1]} m</dd>`:""}<dt>Largest block</dt><dd>${a.blk} ha, ${t.grade}% on average, falling to the ${ASP(t.asp)}</dd></dl>`
     +(t.prof?profileSVG(t.prof.len,t.prof.pts).replace("across the producer's largest block of vines","across the largest block of mapped vineyard in "+H(a.n)):"");
  h+=`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-fly="${ci}">Zoom to its villages</button> · <button type="button" class="tlink" data-app="${cur}">All of ${H(a.n)}</button></p>`;
  mapInfo.innerHTML=h;
}'''
LEG=r'''function legend(){ const el=$("#mapLeg");
  el.innerHTML=`<li><span class="swatch" style="background:${PAL[0]};border-radius:50%"></span><span class="swatch" style="background:${PAL[1]};border-radius:50%"></span>A producer's winery (one colour each)</li><li><span class="swatch" style="background:var(--vine)"></span>Vineyard (OpenStreetMap), owner not public</li><li><span class="swatch" style="background:var(--aoc);outline:1px solid var(--aoc-line)"></span>Village or appellation area</li>`; }'''
LIST=r'''/* ---------- the producer list ---------- */
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>{ APPS.forEach((a,ai)=>{ if(a.r!==rk) return; const cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].crus.length-p[0].crus.length));
    if(!cs.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")}${c.w&&c.w.t&&!SAME[c.c+c.w.t]?" · "+H(TIER[c.w.t]):""} · ${H(c.w.gv)}</span><span class="ch">${c.w.p?"$"+c.w.p.toLocaleString("en"):"–"}</span><span class="cr">${c.crus.slice(0,4).map(x=>H(x[0].replace(/ \(.*\)$/,""))).join(" · ")}${c.crus.length>4?" …":""}</span></button>`).join("")+`</div>`; }); });
  $("#clist").innerHTML=h; }'''
out=[HEAD.rstrip('\n'),
     rng(L_dpath,L_kind-1,'/* ---------- geometry').split('const FRM=')[0].rstrip('\n'),
     MAPPART.rstrip('\n'),
     rng(L_vb,L_q-1,'/* ---------- view box'),
     QUEUE,
     rng(L_render,L_tip-1,'function renderMap').replace("const uni=bs=>bs.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],[1e9,1e9,-1e9,-1e9]);\n",""),
     TIPCLS,
     rng(L_nav,L_side-1,'/* ---------- navigation'),
     SIDE,
     rng(L_wine,L_wb-1,'/* ---------- v22'),
     rng(L_wb,L_app-1,'function wineBlock'),
     APP,
     rng(L_prof,L_ch-1,'function profileSVG'),
     CHP,
     rng(L_click,L_leg-1,'mapInfo.addEventListener("click"'),
     LEG,
     rng(L_crit,L_list-1,'/* ---------- critics'),
     LIST,
     rng(L_dw,len(J),'document.body.insertAdjacentHTML')]
s='\n'.join(out)+'\n'
REPL=[
 # Jura-specific wording and data
 ('const SOILX={};',''),
 ('TIERX={cult:"Sought-after and allocated; prices far above the rest of the region",top:"One of the Jura\'s leading estates"','TIERX={cult:"Sought-after and allocated; prices far above the rest of the region",top:"One of Piedmont\'s leading estates"'),
 ('const SAME={Ttop:1,Lcult:1,Hbig:1,Fbig:1,Ecl:1};','const SAME={Ttop:1,Lcult:1,Hbig:1,Cbig:1,Lref:1,Vval:1};'),
 ('The Jura is lightly covered, so many vintages and cuvées are missing.','Coverage is uneven, so some vintages and cuvées are missing.'),
 ('<small class="note">(recent vintage, rough US retail${CLAV(w.gv)?"; the 62 cl clavelin":""})</small>','<small class="note">(recent vintage, rough US retail)</small>'),
 ('const CLAV=gv=>/Vin Jaune|Château-Chalon/.test(gv);\n',''),
 ('document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{ S.mode=b.dataset.mode; classes(); if(S.sel!==null) infoCh(S.sel); else if(S.app!==null) infoApp(S.app); });\n',''),
 ('$("#geoTog").onclick=()=>{ S.geo=!S.geo; classes(); };\n',''),
 ('In the Jura Atlas','In the Piedmont Atlas'),
 ("Wine Enthusiast has not published reviews of this producer's wines, so no scores are shown.","Wine Enthusiast has no reviews of this producer's top wine, so no scores are shown."),
 ("Wine Enthusiast (100-point scale), every wine of this producer it reviewed. Coverage is uneven","Wine Enthusiast (100-point scale), its reviews of this producer's top wine by vintage (read 26 Nov 2026). Coverage is uneven"),
 ("/* ---------- critics' scores: every Wine Enthusiast review we have, by producer ---------- */","/* ---------- critics' scores: Wine Enthusiast's reviews of each producer's top wine (raw/we_scores.json) ---------- */"),
 ('  const k=e.target.closest("[data-ch]"); if(k){ pin(+k.dataset.ch,true); return; }','  const pa=e.target.closest("[data-pinapp]"); if(pa){ const [ci,ai]=pa.dataset.pinapp.split("~").map(Number); pin(ci,true,ai); return; }\n  const k=e.target.closest("[data-ch]"); if(k){ pin(+k.dataset.ch,true); return; }'),
 ('/* ---------- links: #tab=jura&place=ch~arbois~Domaine du Pélican ---------- */','/* ---------- links: #tab=piedmont&place=ch~b-monforte~Giacomo Conterno ---------- */'),
 ('function pin(ci,fly){ const c=CH[ci]; S.sel=ci; if(S.app===null||!c.apps.some(x=>x[0]===S.app)) { S.app=c.a; }','function pin(ci,fly,ai){ const c=CH[ci]; S.sel=ci; if(ai!=null) S.app=ai; if(S.app===null||!(c.apps.some(x=>x[0]===S.app)||c.a===S.app)) { S.app=c.a; }'),
 ('Heights ×${ex===EX?EX+", the same for every producer":ex.toFixed(1)}','Heights ×${ex===EX?EX+", the same everywhere on this page":ex.toFixed(1)}'),
 ('$("#mapBack").onclick=()=>goHome();','$("#mapBack").onclick=()=>goHome();\nfunction vintMini(){ return ""; }'),
]
for a,b in REPL:
    assert s.count(a)==1,('replace',a[:70],s.count(a)); s=s.replace(a,b)
for bad in ('JUR','Jura','geoTog','clavelin'):
    if bad in s: print('WARN',bad,[l[:120] for l in s.split('\n') if bad in l])
open(D+'page.js','w').write(s); print('page.js',len(s))
