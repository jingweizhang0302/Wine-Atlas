/* ===== Piedmont Atlas (v1, Nov 2026) =====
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
/* ---------- geometry ---------- */
function dpath(s){
  if(!s) return "";
  let out="";
  for(const poly of s.split(" ")) for(const r of poly.split(";")){
    const v=r.split(","); let x=+v[0], y=+v[1]; out+="M"+(x/100).toFixed(2)+" "+(y/100).toFixed(2);
    for(let i=2;i<v.length;i+=2){ x+=+v[i]; y+=+v[i+1]; out+="L"+(x/100).toFixed(2)+" "+(y/100).toFixed(2); }
    out+="Z"; }
  return out;
}
const FRM=B.frame, PADF=10;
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
/* ---------- view box: animated moves ---------- */
/* v24: keep the visible area inside the base-map data (FARB in bmap.py, cut by the fetch box) */
const COVER=OSMB.C||[-190,-185,826,1035];   /* v36: OSMB.C, the box the base-map data fills */
function clampVB(v){ const r=svgMap.getBoundingClientRect(), asp=(r.width||600)/(r.height||860);
  const vw=Math.max(v[2],v[3]*asp), vh=Math.max(v[3],v[2]/asp);
  const ax=(cx,w,lo,hi)=>w>=hi-lo?(lo+hi)/2:Math.max(lo+w/2,Math.min(hi-w/2,cx));
  v[0]=ax(v[0]+v[2]/2,vw,COVER[0],COVER[2])-v[2]/2; v[1]=ax(v[1]+v[3]/2,vh,COVER[1],COVER[3])-v[3]/2; return v; }
function applyVB(v){
  clampVB(v);
  svgMap.setAttribute("viewBox",v.join(" "));
  svgMap.style.setProperty("--mz",(v[2]/VBW).toFixed(4));
  svgMap.classList.toggle("zoomed",v[2]<VBW*ZC); svgMap.classList.toggle("midz",v[2]<VBW*ZM);
  queueLabels();
}
function setVB(to,animate){
  const from=vbCur.slice(); cancelAnimationFrame(vbAnim);
  if(!animate){ vbCur=to; applyVB(to); return; }
  let t0=null; const step=now=>{ if(t0===null) t0=now; const k=Math.min(1,(now-t0)/420), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    vbCur=to.map((v,j)=>from[j]+(v-from[j])*e); applyVB(vbCur); if(k<1) vbAnim=requestAnimationFrame(step); };
  vbAnim=requestAnimationFrame(step);
}
/* the hatch is drawn in map units, so it is resized to stay a few pixels wide at any zoom */
let lqT=null;
/* labels that would overlap are hidden: region and village names first, then the picked producer, then legends and top estates */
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
  p.setAttribute("width",u.toFixed(4)); p.setAttribute("height",u.toFixed(4)); r.setAttribute("width",(u*.3).toFixed(4)); r.setAttribute("height",u.toFixed(4)); },60); }
function renderMap(){ classes(); }
/* fit a box [x0,y0,x1,y1] into the map's shape, with a margin */
function fitBox(b,pad){ pad=pad==null?.08:pad; let w=b[2]-b[0], h=b[3]-b[1]; w=Math.max(w,4); h=Math.max(h,4);
  const cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2, r=(svgMap.clientWidth||600)/(svgMap.clientHeight||860);
  w*=1+2*pad; h*=1+2*pad; if(w/h>r) h=w/r; else w=h*r; return [cx-w/2,cy-h/2,w,h]; }
function appBox(ai){ return APPS[ai].bb; }
function regBox(rk){ const bs=[]; APPS.forEach((a,i)=>{ if(a.r===rk) bs.push(appBox(i)); }); return uni(bs); }
/* ---------- pan and zoom ---------- */
function toMap(cx,cy){ const r=svgMap.getBoundingClientRect(), v=vbCur, sc=Math.min(r.width/v[2],r.height/v[3]);
  const ox=(r.width-v[2]*sc)/2, oy=(r.height-v[3]*sc)/2; return [v[0]+(cx-r.left-ox)/sc, v[1]+(cy-r.top-oy)/sc, sc]; }
const MINW=VBW/700, MAXW=HOME[2]*1.4;   /* v24: the thin far base map covers this much */
function zoomAt(cx,cy,f){ cancelAnimationFrame(vbAnim); const [mx,my]=toMap(cx,cy), v=vbCur;
  let w=v[2]*f; w=Math.max(MINW,Math.min(MAXW,w)); const k=w/v[2]; vbCur=[mx-(mx-v[0])*k,my-(my-v[1])*k,v[2]*k,v[3]*k]; applyVB(vbCur); }
svgMap.addEventListener("wheel",e=>{ e.preventDefault(); zoomAt(e.clientX,e.clientY,Math.exp((e.ctrlKey?2.5:1)*e.deltaY*(e.deltaMode===1?0.05:0.0016))); },{passive:false});
const ptrs=new Map(); let moved=0, downT=null;
svgMap.addEventListener("pointerdown",e=>{ svgMap.setPointerCapture(e.pointerId); ptrs.set(e.pointerId,[e.clientX,e.clientY]); moved=0; downT=e.target;
  cancelAnimationFrame(vbAnim);
  if(ptrs.size===1){ drag={x:e.clientX,y:e.clientY,v:vbCur.slice()}; svgMap.classList.add("drag"); }
  if(ptrs.size===2){ const p=[...ptrs.values()]; pinch={d:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),m:[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2]}; drag=null; } });
svgMap.addEventListener("pointermove",e=>{ if(!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&ptrs.size===2){ const p=[...ptrs.values()], d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]), m=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2];
    const [,,sc]=toMap(m[0],m[1]); vbCur=[vbCur[0]-(m[0]-pinch.m[0])/sc,vbCur[1]-(m[1]-pinch.m[1])/sc,vbCur[2],vbCur[3]]; applyVB(vbCur);
    zoomAt(m[0],m[1],pinch.d/d); pinch={d,m}; moved+=10; return; }
  if(drag){ const r=svgMap.getBoundingClientRect(), sc=Math.min(r.width/drag.v[2],r.height/drag.v[3]); const dx=e.clientX-drag.x, dy=e.clientY-drag.y; moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));
    if(moved>3){ vbCur=[drag.v[0]-dx/sc,drag.v[1]-dy/sc,drag.v[2],drag.v[3]]; applyVB(vbCur); } } });
const endPtr=e=>{ if(!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
  if(ptrs.size<2) pinch=null;
  if(ptrs.size===0){ const wasDrag=drag; drag=null; svgMap.classList.remove("drag"); if(moved<=3&&wasDrag&&e.type==="pointerup") clickAt(downT); applyVB(vbCur); }
  else if(ptrs.size===1){ const p=[...ptrs.values()][0]; drag={x:p[0],y:p[1],v:vbCur.slice()}; } };
svgMap.addEventListener("pointerup",endPtr); svgMap.addEventListener("pointercancel",endPtr);
$("#zin").onclick=()=>{ const r=svgMap.getBoundingClientRect(); smoothZoom(r.left+r.width/2,r.top+r.height/2,0.5); };
$("#zout").onclick=()=>{ const r=svgMap.getBoundingClientRect(); smoothZoom(r.left+r.width/2,r.top+r.height/2,2); };
function smoothZoom(cx,cy,f){ const [mx,my]=toMap(cx,cy), v=vbCur; let w=Math.max(MINW,Math.min(MAXW,v[2]*f)); const k=w/v[2];
  setVB([mx-(mx-v[0])*k,my-(my-v[1])*k,v[2]*k,v[3]*k],true); }
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&S.sel!==null){ unpin(); } });
function clickAt(t){
  const c=t&&t.closest&&t.closest("[data-ch]"); if(c){ pin(+c.dataset.ch,false); return; }
  const rg=t&&t.closest&&t.closest(".rga"); if(rg&&rg.dataset.reg!==S.reg){ openReg(rg.dataset.reg,true); return; }
  const a=t&&t.closest&&t.closest("[data-app]"); if(a){ openApp(+a.dataset.app,true); return; }
  if(S.sel!==null){ unpin(); return; }
  if(S.app!==null){ const ai=S.app; S.app=null; if(S.reg) openReg(S.reg,true); else goHome(); return; }
  if(S.reg!==null) goHome();
}
/* ---------- hover: what is this ---------- */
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
}
/* ---------- navigation ---------- */
function goHome(){ S.reg=null; S.app=null; S.sel=null; classes(); setVB(HOME.slice(),true); infoHome(); sync(); }
function openReg(rk,animate){ S.reg=rk; S.app=null; S.sel=null; classes(); setVB(fitBox(regBox(rk),.05),animate); infoReg(rk); sync(); }
function openApp(ai,animate){ S.app=ai; S.reg=APPS[ai].r; S.sel=null; classes(); setVB(fitBox(appBox(ai),.06),animate); infoApp(ai); sync(); }
function pin(ci,fly,ai){ const c=CH[ci]; S.sel=ci; if(ai!=null) S.app=ai; if(S.app===null||!(c.apps.some(x=>x[0]===S.app)||c.a===S.app)) { S.app=c.a; } S.reg=APPS[S.app].r; classes(); infoCh(ci);
  if(fly&&c.bb) setVB(fitBox(c.bb,.35),true);
  else if(fly) setVB(fitBox(appBox(c.a),.06),true);
  sync(); }
function unpin(){ const ai=S.app; S.sel=null; classes(); if(ai!==null) infoApp(ai); else infoHome(); sync(); }
$("#mapBack").onclick=()=>goHome();
function vintMini(){ return ""; }
/* ---------- the side pane ---------- */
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
function soilBar(){ return ""; }
/* ---------- v22: the wine itself ---------- */
const TIER={cult:"Cult wine",top:"Leading estate",ref:"Benchmark",cl:"Classic estate",val:"Good value",big:"Large house"};
const SAME={Ttop:1,Lcult:1,Hbig:1,Cbig:1,Lref:1,Vval:1};
const TIERX={cult:"Sought-after and allocated; prices far above the rest of the region",top:"One of Piedmont's leading estates",ref:"The reference producer for its appellation",cl:"A classic family estate",val:"A reliable wine for the price",big:"A large house or co-operative"};
const fmtN=n=>n>=1e6?(n/1e6).toFixed(n>=1e7?0:1)+" million":Math.round(n).toLocaleString("en");
const qq=s=>encodeURIComponent(s);
const ascB=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[Œœ]/g,"oe").replace(/[Ææ]/g,"ae");
const CTSTOPB=new Set(["chateau","clos","domaine","de","du","des","la","le","les","l","d","et"]);
/* v29: the auction choice is kept in memory too (storage can be blocked in the viewer), and picked up
   from the other tabs' frames when they change it */
let WSA=null;
const WSAUCT=()=>{ if(WSA!==null) return WSA; try{ return localStorage.getItem("atlas-ws-auction")==="1"; }catch(e){ return false; } };
window.addEventListener("storage",e=>{ if(e.key==="atlas-ws-auction") setWsAuctionB(e.newValue==="1",true); });
function wsB(gv,app){ const q=ascB(gv+" "+app).toLowerCase().replace(/[^a-z0-9]+/g,"+").replace(/^\+|\+$/g,"");
  return "https://www.wine-searcher.com/find/"+q+"/1/usa-ca/-/"+(WSAUCT()?"ndtpe":"ndpe"); }
function ctB(gv,app){ const w=ascB(gv+" "+app).toLowerCase().replace(/[^a-z0-9]+/g," ").split(" ").filter(x=>x&&!CTSTOPB.has(x));
  const seen=new Set(), q=w.filter(x=>!seen.has(x)&&seen.add(x));
  return "https://www.cellartracker.com/list.asp?fInStock=0&Table=List&iUserOverride=0&szSearch="+encodeURIComponent(q.join(" ")); }
function setWsAuctionB(on,fromOther){ WSA=!!on; if(!fromOther){ try{ localStorage.setItem("atlas-ws-auction",on?"1":"0"); }catch(e){} }
  document.querySelectorAll("a.wl-ws").forEach(a=>{ a.href=a.href.replace(/\/1\/usa-ca\/-\/nd(t?)pe$/,"/1/usa-ca/-/"+(on?"ndtpe":"ndpe")); });
  document.querySelectorAll("[data-wsauct]").forEach(c=>{ c.checked=!!on; }); }
document.addEventListener("change",e=>{ const c=e.target.closest&&e.target.closest("[data-wsauct]"); if(c) setWsAuctionB(c.checked); });
/* outside links (Wine-Searcher, CellarTracker): the viewer only opens new windows for links in the top
   page, so hand the click to the parent page and open it from there, as the Burgundy page does */
document.addEventListener("click",e=>{ const a=e.target.closest&&e.target.closest("a[href]"); if(!a) return;
  const h=a.getAttribute("href")||""; if(h.charAt(0)==="#"||!/^https?:/i.test(a.href)||window.parent===window) return;
  try{ if(new URL(a.href).origin===location.origin) return; }catch(err){ return; }
  try{ const pd=window.parent.document, x=pd.createElement("a"); x.href=a.href; x.target="_blank"; x.rel="noopener noreferrer";
    x.style.display="none"; pd.body.appendChild(x); e.preventDefault(); x.click(); x.remove(); }catch(err){} },true);
function wlB(gv,app){ const n=H(gv);
  return `<span class="wl"><a class="wl-ws" href="${wsB(gv,app)}" target="_blank" rel="noopener noreferrer" title="Search Wine-Searcher for ${n}" aria-label="Wine-Searcher: ${n}">WS</a><a class="wl-ct" href="${ctB(gv,app)}" target="_blank" rel="noopener noreferrer" title="Search CellarTracker for ${n}" aria-label="CellarTracker: ${n}">CT</a></span>`; }
/* critics' scores (Wine Enthusiast): a list of reviewed wines, newest vintage first */
const sband=n=>n>=97?"s5":n>=95?"s4":n>=93?"s3":n>=90?"s2":"s1";
function scoreStrip(w){ const sc=w.sc;
  if(!sc||!sc.length) return `<h5 class="sch">Critics' scores</h5><p class="note">Wine Enthusiast has no reviews of this producer's top wine, so no scores are shown.</p>`;
  const L=sc.slice().sort((a,b)=>b[0]-a[0]||b[2]-a[2]);
  return `<h5 class="sch">Critics' scores</h5><ul class="wsc">`+L.map(([y,wn,v])=>`<li><span class="sy">${y}</span><span class="wn">${H(wn)}</span><b class="${sband(v)}">${v}</b></li>`).join("")+`</ul>`
   +`<p class="note">Wine Enthusiast (100-point scale), its reviews of this producer's top wine by vintage (read 26 Nov 2026). Coverage is uneven, so some vintages and cuvées are missing.</p>`; }
function wineBlock(c){ const w=c.w; if(!w||!w.gv) return "";
  const full=(c.lab||short(c.n))+" "+w.gv;
  let h=`<h5>The wine</h5><p><b>${H(w.gv)}</b> <small class="note">the bottle it is best known for</small> ${wlB(full,"")}</p><dl class="facts">`;
  if(w.p) h+=`<dt>Price</dt><dd>about $${w.p.toLocaleString("en")} a bottle <small class="note">(recent vintage, rough US retail)</small></dd>`;
  if(w.gb||w.tb) h+=`<dt>Bottles</dt><dd>${w.gb?`about ${fmtN(w.gb)} of it a year`:""}${w.gb&&w.tb?"; ":""}${w.tb?`${w.gb?"all wines ":""}roughly ${fmtN(w.tb)} a year <small class="note">(estimate from its ${w.tbs==="pub"?"published estate size":"registered vines"})</small>`:""}</dd>`;
  h+=`</dl>`+scoreStrip(w)
   +`<p class="note">Tier, price and bottle counts are our rough estimates from general trade knowledge, not live data. </p><label class="wsopt"><input type="checkbox" data-wsauct ${WSAUCT()?"checked":""}> Include auctions in Wine-Searcher results</label><p class="wsnote">WS searches Wine-Searcher for California sellers, leaving out "by request" and in-bond offers; CT searches CellarTracker.</p>`;
  return h; }
function infoApp(ai){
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
}
function profileSVG(len,pts){
  /* as the Burgundy atlas draws it, at one vertical exaggeration for every producer: the Revermont
     slopes are steep, so ×2 as in Burgundy. */
  const P=pts.split(",").map(s=>s.split(":").map(Number)); if(P.length<3||!len) return "";
  const EX=2, W=300, pad=2, zs=P.map(p=>p[1]), z0=Math.min(...zs), z1=Math.max(...zs), zr=Math.max(z1-z0,0.5);
  const iw=W-2*pad, kx=iw/len; let ih=zr*kx*EX, ex=EX; const MAXH=W*0.9;
  if(ih>MAXH){ ih=MAXH; ex=ih/(zr*kx); }
  const Hh=Math.max(ih,3)+2*pad, x=d=>pad+d*kx, y=z=>pad+(z1-z)/zr*ih;
  /* drawn from its high end */
  const hiFirst=P[0][1]>=P[P.length-1][1], Q=hiFirst?P:P.map(p=>[len-p[0],p[1]]).reverse();
  const line=Q.map((p,i)=>(i?"L":"M")+x(p[0]).toFixed(1)+" "+y(p[1]).toFixed(1)).join(""), base=(Hh-pad).toFixed(1);
  const area=line+`L${x(Q[Q.length-1][0]).toFixed(1)} ${base}L${x(Q[0][0]).toFixed(1)} ${base}Z`;
  const drop=z1-z0, pxPerM=(ih/W)*230/Math.max(drop,0.5), GAP=15, step=[1,2,5,10,20,25,50].find(st=>st*pxPerM>=GAP)||50;
  let ticks="", grid=""; const pct=z=>(y(z)/Hh*100).toFixed(2)+"%";
  if(drop*pxPerM<GAP) ticks=`<span class="tp-y" style="top:50%">−${Math.max(1,Math.round(drop))} m</span>`;
  else { for(let d=0; d<=drop+1e-6; d+=step){ const z=z1-d; ticks+=`<span class="tp-y" style="top:${pct(z)}">${d?"−"+d+" m":"0 m"}</span>`; if(d) grid+=`<line x1="${pad}" x2="${W-pad}" y1="${y(z).toFixed(1)}" y2="${y(z).toFixed(1)}" class="tp-g"/>`; }
    /* a fall smaller than one step still gets its foot marked */
    if(drop<step&&drop*pxPerM>=GAP) ticks+=`<span class="tp-y" style="top:${pct(z0)}">−${drop.toFixed(drop<10?1:0)} m</span>`; }
  const grade=(100*drop/len).toFixed(1);
  return `<figure class="tprof"><div class="tp-box"><div class="tp-ax" aria-hidden="true">${ticks}</div><svg viewBox="0 0 ${W} ${Hh.toFixed(1)}" role="img" aria-label="Elevation profile, ${z1.toFixed(0)} m down to ${z0.toFixed(0)} m over ${len} m">${grid}<path d="${area}" class="tp-a"/><path d="${line}" class="tp-l"/></svg></div>`
   +`<div class="tp-lab"><span>top · ${z1.toFixed(0)} m</span><span>${z0.toFixed(0)} m · foot</span></div>`
   +`<figcaption>${drop.toFixed(drop<10?1:0)} m of fall over ${len} m (about ${grade}%) across the producer's largest block of vines, top to bottom. Heights ×${ex===EX?EX+", the same everywhere on this page":ex.toFixed(1)}.</figcaption></figure>`;
}
const ASP=a=>a==null?"flat":["north","north-east","east","south-east","south","south-west","west","north-west"][Math.round(a/45)%8];

const DPRE={barolo:"Barolo",barbaresco:"Barbaresco"};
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
}
mapInfo.addEventListener("click",e=>{
  const pa=e.target.closest("[data-pinapp]"); if(pa){ const [ci,ai]=pa.dataset.pinapp.split("~").map(Number); pin(ci,true,ai); return; }
  const k=e.target.closest("[data-ch]"); if(k){ pin(+k.dataset.ch,true); return; }
  const f=e.target.closest("[data-fly]"); if(f){ const c=CH[+f.dataset.fly]; if(c.bb) setVB(fitBox(c.bb,.35),true); return; }
  const ap=e.target.closest("[data-app]"); if(ap){ openApp(+ap.dataset.app,true); return; }
  const r=e.target.closest("[data-reg]"); if(r){ openReg(r.dataset.reg,true); return; }
});
mapInfo.addEventListener("mouseover",e=>{ const k=e.target.closest("li[data-ch]"); svgMap.querySelectorAll(".chp.hov").forEach(p=>p.classList.remove("hov"));
  if(k) svgMap.querySelectorAll(`.chp[data-ch="${k.dataset.ch}"]`).forEach(p=>p.classList.add("hov")); });
/* ---------- chips and legend ---------- */
$("#regChips").insertAdjacentHTML("beforeend",REG.map(([k,n])=>`<button class="chip" type="button" data-reg="${k}" aria-pressed="false">${H(n)}</button>`).join(""));
$("#regChips").addEventListener("click",e=>{ const b=e.target.closest("[data-reg]"); if(!b) return; if(S.reg===b.dataset.reg&&S.app===null&&S.sel===null) goHome(); else openReg(b.dataset.reg,true); });
function buildAppChips(){ const el=$("#appChips"); const list=APPS.map((a,i)=>[a,i]).filter(([a])=>S.reg===null||a.r===S.reg);
  el.innerHTML=list.map(([a,i])=>{ const ha=APPHA[i]; return `<button class="chip" type="button" data-app="${i}" aria-pressed="${S.app===i}">${H(a.n)}${ha?`<span class="ha">${fmt(ha)} ha</span>`:""}</button>`; }).join(""); }
$("#appChips").addEventListener("click",e=>{ const b=e.target.closest("[data-app]"); if(!b) return; const ai=+b.dataset.app; if(S.app===ai&&S.sel===null) openReg(APPS[ai].r,true); else openApp(ai,true); });
function legend(){ const el=$("#mapLeg"), P=dark()?PALD:PAL;
  el.innerHTML=`<li><span class="swatch" style="background:${P[0]};border-radius:50%"></span><span class="swatch" style="background:${P[1]};border-radius:50%"></span>A producer's winery (one colour each)</li><li><span class="swatch" style="background:var(--vine)"></span>Vineyard (OpenStreetMap), owner not public</li><li><span class="swatch" style="background:var(--aoc);outline:1px solid var(--aoc-line)"></span>Village or appellation area</li>`; }
/* ---------- critics' scores: Wine Enthusiast's reviews of each producer's top wine (raw/we_scores.json) ---------- */
function critSection(){ const rows=CH.map((c,i)=>[c,i]).filter(([c])=>c.w&&c.w.sc&&c.w.sc.length).sort((p,q)=>q[0].w.sc.length-p[0].w.sc.length);
  if(!rows.length){ $("#vintBody").innerHTML=`<p class="note">No published scores.</p>`; return; }
  $("#vintBody").innerHTML=`<div class="crit">`+rows.map(([c,i])=>{ const L=c.w.sc.slice().sort((a,b)=>b[0]-a[0]||b[2]-a[2]), best=Math.max(...L.map(x=>x[2]));
    return `<div class="crg"><button type="button" class="tlink crn" data-go="${i}">${H(c.n)}</button><span class="crs">${L.length} review${L.length>1?"s":""} · best ${best}</span><ul class="wsc">`
      +L.map(([y,wn,v])=>`<li><span class="sy">${y}</span><span class="wn">${H(wn)}</span><b class="${sband(v)}">${v}</b></li>`).join("")+`</ul></div>`; }).join("")+`</div>`
   +`<p class="note">Not reviewed there: ${CH.filter(c=>!(c.w&&c.w.sc&&c.w.sc.length)).map(c=>H(c.lab||short(c.n))).join(", ")}.</p>`; }
$("#vintBody").addEventListener("click",e=>{ const b=e.target.closest("[data-go]"); if(b) openDrawer(+b.dataset.go,b); });
/* ---------- the producer list ---------- */
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>{ APPS.forEach((a,ai)=>{ if(a.r!==rk) return; const cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].crus.length-p[0].crus.length));
    if(!cs.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")}${c.w&&c.w.t&&!SAME[c.c+c.w.t]?" · "+H(TIER[c.w.t]):""} · ${H(c.w.gv)}</span><span class="ch">${c.w.p?"$"+c.w.p.toLocaleString("en"):"–"}</span><span class="cr">${c.crus.slice(0,4).map(x=>H(x[0].replace(/ \(.*\)$/,""))).join(" · ")}${c.crus.length>4?" …":""}</span></button>`).join("")+`</div>`; }); });
  $("#clist").innerHTML=h; }
document.body.insertAdjacentHTML("beforeend",`<div class="scrim" id="scrim"></div><aside class="drawer" id="cdrawer" role="dialog" aria-modal="true" aria-label="Producer" aria-hidden="true"><div class="dw-hd"><button type="button" class="chip" id="dwMap">Show on the map</button><button type="button" class="dw-x" id="dwX" aria-label="Close">×</button></div><div class="dw-body mapinfo" id="dwBody"></div></aside>`);
let dwFocus=null;
function openDrawer(ci,origin){ pin(ci,true); $("#dwBody").innerHTML=mapInfo.innerHTML; $("#dwBody").scrollTop=0;
  dwFocus=origin||null; $("#cdrawer").classList.add("open"); $("#cdrawer").setAttribute("aria-hidden","false"); $("#scrim").classList.add("open"); $("#dwX").focus({preventScroll:true}); }
function closeDrawer(){ if(!$("#cdrawer").classList.contains("open")) return; $("#cdrawer").classList.remove("open"); $("#cdrawer").setAttribute("aria-hidden","true"); $("#scrim").classList.remove("open");
  if(dwFocus&&document.contains(dwFocus)) dwFocus.focus({preventScroll:true}); dwFocus=null; }
$("#dwX").onclick=closeDrawer; $("#scrim").onclick=closeDrawer;
$("#dwMap").onclick=()=>{ closeDrawer(); $("#map").scrollIntoView({behavior:"smooth",block:"start"}); };
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&$("#cdrawer").classList.contains("open")){ e.stopPropagation(); closeDrawer(); } },true);
$("#clist").addEventListener("click",e=>{ const b=e.target.closest("[data-go]"); if(!b) return; openDrawer(+b.dataset.go,b); });
/* ---------- search, here and in the other atlases ---------- */
const IDX=[]; APPS.forEach((a,i)=>IDX.push({t:"ap",i,n:a.n,s:REG[REGI[a.r]][1]+" · appellation"}));
REG.forEach(([k,n])=>IDX.push({t:"rg",k,n,s:"region"})); CH.forEach((c,i)=>{ IDX.push({t:"ch",i,n:c.n,s:(CLSS[c.c]||"")+" · "+APPS[c.a].n}); (c.aka||[]).forEach(n=>{ if(!F(c.n).includes(F(n))) IDX.push({t:"ch",i,n,s:"drawn with "+(c.lab||short(c.n))}); }); });
IDX.forEach(x=>x.f=F(x.n));
const XA=(typeof XIDXS!=="undefined"?XIDXS:[]).map(([tab,name,list])=>({tab,name,list:list.map(x=>({x,f:F(x[2])}))}));
const XLAB={v:"village",c:"",d:"domaine",pl:""};
function search(){ const q=F($("#q").value), el=$("#results"); $("#qclr").hidden=!$("#q").value; if(q.length<2){ el.hidden=true; el.innerHTML=""; return; }
  const hits=IDX.filter(x=>x.f.includes(q)).sort((a,b)=>(a.f.indexOf(q)?1:0)-(b.f.indexOf(q)?1:0)||a.f.length-b.f.length).slice(0,14);
  let h=`<div class="rh">In the Piedmont Atlas</div><div class="rl">`+(hits.length?hits.map(x=>`<button type="button" data-hit="${IDX.indexOf(x)}">${H(x.n)}<small>${H(x.s)}</small></button>`).join(""):`<span class="none">Nothing here by that name.</span>`)+`</div>`;
  XA.forEach((A,ai)=>{ const xs=A.list.filter(o=>o.f.includes(q)).sort((a,b)=>(a.f.indexOf(q)?1:0)-(b.f.indexOf(q)?1:0)||a.f.length-b.f.length);
    if(!xs.length) return; const top=xs.slice(0,8);
    h+=`<div class="rh" style="margin-top:8px">Also in the ${H(A.name)}${xs.length>top.length?` (${xs.length}, best ${top.length} shown)`:""}</div><div class="rl">`+top.map(o=>`<button type="button" data-x="${ai}~${A.list.indexOf(o)}">${H(o.x[2])}<small>${H(o.x[3]||XLAB[o.x[0]]||"")}</small></button>`).join("")+`</div>`; });
  el.innerHTML=h; el.hidden=false; }
$("#q").addEventListener("input",search);
$("#q").addEventListener("keydown",e=>{ if(e.key==="Enter"){ const b=$("#results [data-hit],#results [data-x]"); if(b){ e.preventDefault(); b.click(); } } else if(e.key==="Escape"){ $("#q").value=""; search(); } }); $("#qclr").onclick=()=>{ $("#q").value=""; search(); $("#q").focus(); };
$("#results").addEventListener("click",e=>{ const b=e.target.closest("[data-hit]");
  if(b){ const x=IDX[+b.dataset.hit]; if(x.t==="ch") pin(x.i,true); else if(x.t==="ap") openApp(x.i,true); else openReg(x.k,true); $("#results").hidden=true; $("#map").scrollIntoView({behavior:"smooth",block:"start"}); return; }
  const o=e.target.closest("[data-x]"); if(o){ const [ai,j]=o.dataset.x.split("~").map(Number), A=XA[ai], x=A.list[j].x, p=par();
    try{ if(x[0]==="d"){ if(p&&p.__goAtlas) p.__goAtlas(A.tab,x[2]); } else if(p&&p.__goPlace) p.__goPlace(A.tab,x[0],x[1],x[2]); }catch(err){} } });
/* ---------- links: #tab=piedmont&place=ch~b-monforte~Giacomo Conterno ---------- */
function par(){ try{ return window.parent!==window?window.parent:null; }catch(e){ return null; } }
function placeNow(){ if(S.sel!==null){ const ai=typeof ctxApp==="function"?ctxApp(S.sel):CH[S.sel].a; return ["ch",APPS[ai].k,CH[S.sel].n]; } if(S.app!==null) return ["ap",APPS[S.app].k,APPS[S.app].n]; if(S.reg) return ["rg",S.reg,REG[REGI[S.reg]][1]]; return null; }
function sync(){ const p=par(); try{ if(p&&p.__setPlace) p.__setPlace(TAB,placeNow()); }catch(e){} }
window.__openPlace=(kind,slug,name)=>{
  if(kind==="ch"){ const i=CH.findIndex(c=>c.n===name)>=0?CH.findIndex(c=>c.n===name):CH.findIndex(c=>F(c.n)===F(name)); if(i<0) return false; const ai=APPS.findIndex(a=>a.k===slug); pin(i,true,ai>=0?ai:null); return true; }
  if(kind==="ap"){ const i=APPS.findIndex(a=>a.k===slug); if(i<0) return false; openApp(i,true); return true; }
  if(kind==="rg"&&REGI[slug]!=null){ openReg(slug,true); return true; }
  return false; };
/* ---------- theme ---------- */
const reTheme=()=>{ paintOwners(); legend(); if(S.sel!==null) infoCh(S.sel); else if(S.app!==null) infoApp(S.app); if($("#cdrawer").classList.contains("open")) $("#dwBody").innerHTML=mapInfo.innerHTML; };
try{ matchMedia("(prefers-color-scheme: dark)").addEventListener("change",reTheme); }catch(e){}
try{ new MutationObserver(reTheme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]}); }catch(e){}
/* ---------- start ---------- */
buildMap(); setTS(); try{ new ResizeObserver(()=>{ setTS(); queueLabels(); }).observe(svgMap); }catch(e){}
/* v24: the base-map add-on (appended after this script) replaces applyVB; wrap its version too so the clamp holds */
setTimeout(()=>{ const a=window.applyVB; if(typeof a==="function"&&!a.__cl){ const f=function(v){ clampVB(v); return a(v); }; f.__cl=1; window.applyVB=f; } },0);
vbCur=HOME.slice(); applyVB(vbCur); classes(); infoHome(); critSection(); buildList();

