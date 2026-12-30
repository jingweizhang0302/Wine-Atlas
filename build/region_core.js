/* ===== Shared Regional Map Engine (CC-025, R1) =====
   Inlined before each region's page.js by build/<region>/build.py so every built HTML file remains
   100% self-contained while eliminating ~65% duplicated map/pan/zoom/drawer/WS-CT/search/deep-link code.
   Preserves all top-level globals required by multiapp.js, backnav.js, appinfo.js, labels.js,
   basemap/osm_addon.js, and build/check/check_feedback.js. */
const $=s=>document.querySelector(s);
const H=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const F=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[’']/g," ").replace(/\bst\b/g,"saint").replace(/[^a-z0-9]+/g," ").trim();
const fmt=v=>v>=100?Math.round(v).toLocaleString("en"):v>=10?v.toFixed(1):v.toFixed(2);
const fmtN=n=>n>=1e6?(n/1e6).toFixed(n>=1e7?0:1)+" million":Math.round(n).toLocaleString("en");
const qq=s=>encodeURIComponent(s);
const ascB=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[Œœ]/g,"oe").replace(/[Ææ]/g,"ae");
const CTSTOPB=new Set(["chateau","clos","domaine","de","du","des","la","le","les","l","d","et"]);
const ASP=a=>a==null?"flat":["north","north-east","east","south-east","south","south-west","west","north-west"][Math.round(a/45)%8];
const uni=bs=>bs.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],[1e9,1e9,-1e9,-1e9]);
const PAL=["#8E2A3B","#2F6F8F","#C27C2C","#4F7D3A","#7A4E9A","#C0506A","#2E8A7A","#8F6A2E","#4867B0","#A33E86","#6B8E23","#D0613A","#5C5C9E","#3E7F5F"];
const PALD=["#E07A8C","#6FB1D4","#E8A65C","#8DBF6E","#B48AD6","#F08AA2","#5FC2B0","#D2A766","#8CA6EE","#E07CC4","#A9CC5A","#F29A72","#A0A0E0","#79C29B"];
const dark=()=>{ const t=document.documentElement.dataset.theme; return t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches); };
const soilVar=k=>`var(--s${k})`;
const NS="http://www.w3.org/2000/svg";
const STN={r:"Red",w:"White",p:"Rosé"}, GTT={r:"Used for red wine here",w:"Used for white wine here",p:"Used for rosé here",b:"A white grape that goes into the red here"};

/* Shared contract globals */
const svgMap=$("#svgMap"), mapInfo=$("#mapInfo");
const mapSites=[], TOWNS=[];
const S={reg:null, app:null, sel:null, mode:"own", geo:false};   /* California adds S.vs, the famous vineyard picked (selectVs, infoVs in its page.js) */
let B, APPS, CH, PL, SOIL, UNITS, REG, REGI={}, TAB="";
let HOME=[0,0,600,860], VBW=600, VBH=860, ZC=0.075, ZM=0.22, MULTIREG=false;
let COVER=[-455,-205,1420,1240], MINW=1, MAXW=900, COL=[];
let vbCur=[0,0,600,860], vbAnim=null, drag=null, pinch=null, DRAW=null, lqT=null;
let __rcCfg={};

/* Packed shapes to path text: "x,y,dx,dy,…" in hundredths, ";" between rings, " " between polygons. Written for speed
   (CC-044): it runs over megabytes at startup, so it walks the characters once and never makes a list or calls toFixed. */
const D2=Array.from({length:100},(_,i)=>i?"."+(i<10?"0"+i:i%10?i:i/10):"");
const f2=n=>n<0?"-"+((-n/100)|0)+D2[-n%100]:((n/100)|0)+D2[n%100];
function dpath(s){
  if(!s) return "";
  const len=s.length; let out="", i=0, x=0, y=0, k=0;
  while(i<=len){
    let neg=false, n=0, c=s.charCodeAt(i);
    if(c===45){ neg=true; c=s.charCodeAt(++i); }
    while(c>=48&&c<=57){ n=n*10+c-48; c=s.charCodeAt(++i); }
    if(neg) n=-n;
    if(k===0) x=n; else if(k===1){ y=n; out+="M"+f2(x)+" "+f2(y); }
    else if(k&1){ y+=n; out+="L"+f2(x)+" "+f2(y); } else x+=n;
    k++; if(c!==44){ out+="Z"; k=0; } i++;
  }
  return out;
}

function initRegionData(dataObj, opts){
  opts=opts||{};
  B=dataObj; APPS=B.apps; CH=B.ch; PL=B.plots||[]; SOIL=B.soil||[]; UNITS=B.units||[];
  REG=B.regions; REGI={}; REG.forEach((r,i)=>REGI[r[0]]=i);
  if(B.rg) B.rg=B.rg.map(r=>Array.isArray(r)?{k:r[0],n:r[1],xy:r[2],g:r[3]}:r);
  TAB=opts.tab||"";
  const FRM=B.frame, padX=opts.padX!=null?opts.padX:10, padY=opts.padY!=null?opts.padY:10;
  const h0=[FRM[0]-padX,FRM[1]-padY,FRM[2]-FRM[0]+2*padX,FRM[3]-FRM[1]+2*padY];
  if(opts.fitAspect){
    const r=svgMap.getBoundingClientRect(), asp=Math.max(0.45,Math.min(2.2,(r.width||600)/(r.height||860)));
    if(h0[2]/h0[3]>=asp){
      if(opts.fitBothAxes){ const h=h0[2]/asp; HOME=[h0[0],h0[1]+h0[3]/2-h/2,h0[2],h]; }
      else HOME=h0;
    } else {
      const w=h0[3]*asp; HOME=[h0[0]+h0[2]/2-w/2,h0[1],w,h0[3]];
    }
  } else HOME=h0;
  VBW=opts.vbw||HOME[2]; VBH=HOME[3];
  ZC=opts.zc!=null?opts.zc:(opts.metricZoom?28/VBW:0.075);
  ZM=opts.zm!=null?opts.zm:(opts.metricZoom?82/VBW:0.22);
  MULTIREG=!!opts.multireg;
  COVER=(typeof OSMB!=="undefined"&&OSMB.C)||opts.coverFallback||B.cover||[-455,-205,1420,1240];
  MINW=opts.minW!=null?opts.minW:VBW/700;
  MAXW=opts.maxW!=null?opts.maxW:HOME[2]*1.4;
  vbCur=HOME.slice();
  COL=new Array(CH.length);
  if(opts.prepCh) opts.prepCh();
  if(opts.graphColor){
    const sortVal=opts.colorSort||((c)=>c.ha||0);
    const order=CH.map((c,i)=>i).sort((i,j)=>sortVal(CH[j])-sortVal(CH[i]));
    const apS=i=>new Set((CH[i].apps||[]).map(x=>x[0]).concat([CH[i].a]));
    const done=[];
    order.forEach(i=>{ const A=apS(i), used=new Set(done.filter(j=>[...apS(j)].some(x=>A.has(x))).map(j=>COL[j]));
      let k=0; while(used.has(k)&&k<PAL.length-1) k++; if(used.has(k)) k=done.length%PAL.length; COL[i]=k; done.push(i); });
  } else {
    APPS.forEach((a,ai)=>{ CH.map((c,i)=>[i,c]).filter(([i,c])=>c.a===ai).sort((p,q)=>(q[1].ha||0)-(p[1].ha||0)).forEach(([i],k)=>COL[i]=k%PAL.length); });
  }
}

/* CC-044: the vineyard with no named owner is a large part of some pages (2.8 MB on California), so build/latedata.py
   leaves its paths empty and sends the shapes after the page's scripts. Each batch is drawn as it comes in.
   The packed form is almost a path already (absolute start, then relative steps), so it is rewritten as text in whole
   hundredths and scaled down by the path's transform, about 15 times faster than dpath(). These paths have no outline and
   take no clicks, so the transform shows nowhere, except in the hatching: #hatchU is #hatch scaled back up. */
const upath=s=>s?s.replace(/(-?\d+,-?\d+),?([-\d,]*)[; ]?/g,(m,a,b)=>"M"+a+(b?"l"+b:"")+"z"):"";
window.__lateUnk=function(){ const P={}; svgMap.querySelectorAll("#gUnk .unk").forEach(p=>P[p.dataset.k]=p);
  const ht=document.getElementById("hatch");
  if(ht&&!document.getElementById("hatchU")){ const u=document.createElementNS(NS,"pattern"); u.id="hatchU"; u.setAttribute("href","#hatch"); u.setAttribute("patternTransform","scale(100) "+(ht.getAttribute("patternTransform")||"")); ht.after(u); }
  document.querySelectorAll("script[data-wa-unk]").forEach(s=>{ const k=s.dataset.waUnk, p=P[k], v=s.textContent; B.unk[k]=v;
    if(p){ p.setAttribute("transform","scale(.01)"); p.style.setProperty("--hatch","url(#hatchU)"); p.setAttribute("d",upath(v)); }
    s.textContent=""; s.remove(); }); };

/* The geology map stays off until its button is pressed, so its shapes are only made then (CC-044). */
function drawGeo(){ const g=$("#gGeo"); if(!g||g.firstChild||!B.geol) return; const gd=SOIL.map(()=>[]);
  B.geol.forEach(([u,s])=>gd[UNITS[u][2]].push(dpath(s)));
  g.innerHTML=gd.map((d,k)=>d.length?`<path class="geo" style="fill:${soilVar(k)}" d="${d.join("")}"/>`:"").join(""); }

const chCol=ci=>(dark()?PALD:PAL)[COL[ci]||0];
function paintOwners(){ svgMap.querySelectorAll("#gOwn .chp").forEach(p=>p.style.fill=chCol(+p.dataset.ch)); }
const homeVB=()=>HOME.slice();

/* ---------- view box & animated moves ---------- */
let __svgSz=null;
try{ new ResizeObserver(()=>{ const w=svgMap.clientWidth, h=svgMap.clientHeight; if(w>0&&h>0) __svgSz=[w,h]; }).observe(svgMap); }catch(e){}
function clampVB(v){ const w=__svgSz?__svgSz[0]:(svgMap.clientWidth||600), h=__svgSz?__svgSz[1]:(svgMap.clientHeight||860), asp=w/h;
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
  let t0=null; const step=now=>{ if(t0===null) t0=now; const k=Math.max(0,Math.min(1,(now-t0)/420)), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
    vbCur=to.map((v,j)=>from[j]+(v-from[j])*e); applyVB(vbCur); if(k<1) vbAnim=requestAnimationFrame(step); };
  vbAnim=requestAnimationFrame(step);
}
function regionDeclutter(prFn){
  const boxes=[], ok=b=>!boxes.some(d=>b.left<d.right&&b.right>d.left&&b.top<d.bottom&&b.bottom>d.top);
  const els=[...svgMap.querySelectorAll(".labs text")]; els.forEach(t=>t.classList.remove("hid"));
  const shown=els.filter(t=>t.style.display!=="none"&&getComputedStyle(t).display!=="none");
  const pr=prFn||(t=>t.classList.contains("lr")?3e6:t.classList.contains("la")?2e6:t.classList.contains("sel")?1e6:(CH[+t.dataset.ch]||{ha:0}).ha);
  shown.sort((a,b)=>pr(b)-pr(a)).forEach(t=>{ const r=t.getBoundingClientRect(); if(!r.width) return; const b={left:r.left-2,right:r.right+2,top:r.top-1,bottom:r.bottom+1};
    if(ok(b)) boxes.push(b); else t.classList.add("hid"); });
}
function queueLabels(){ clearTimeout(lqT); lqT=setTimeout(()=>{
  const sc=Math.min((svgMap.clientWidth||600)/vbCur[2],(svgMap.clientHeight||860)/vbCur[3]);
  if(typeof __rcCfg.onQueueLabels==="function"){ try{ __rcCfg.onQueueLabels(sc); }catch(e){} }
  if(typeof declutter==="function"){ try{ declutter(); }catch(e){} }
  const r=document.getElementById("hatchR"), p=document.getElementById("hatch"); if(!r||!p) return;
  const u=4.5/sc;
  p.setAttribute("width",u.toFixed(4)); p.setAttribute("height",u.toFixed(4)); r.setAttribute("width",(u*.3).toFixed(4)); r.setAttribute("height",u.toFixed(4)); },60); }
function renderMap(){ classes(); }
function fitBox(b,pad){ pad=pad==null?.08:pad; let w=b[2]-b[0], h=b[3]-b[1]; w=Math.max(w,4); h=Math.max(h,4);
  const cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2, r=(svgMap.clientWidth||600)/(svgMap.clientHeight||860);
  w*=1+2*pad; h*=1+2*pad; if(w/h>r) h=w/r; else w=h*r; return [cx-w/2,cy-h/2,w,h]; }
function appBox(ai){ return APPS[ai].bb; }
function regBox(rk){ const bs=[]; APPS.forEach((a,i)=>{ if(a.r===rk) bs.push(appBox(i)); }); return uni(bs); }

/* ---------- pan, pinch & wheel zoom (gestures shared by every map: build/mapnav.js) ---------- */
const NAV=MAPNAV.attach(svgMap,{
  get:()=>vbCur, set:v=>{ vbCur=v; applyVB(v); }, min:()=>MINW, max:()=>MAXW, stop:()=>cancelAnimationFrame(vbAnim),
  busy:(d,p)=>{ drag=d||null; pinch=p||null; svgMap.classList.toggle("drag",d); if(d||p) hideTip(); },
  click:(t,x,y)=>clickAt(aimAt(t,x,y)), end:()=>applyVB(vbCur) });
function toMap(cx,cy){ return NAV.toMap(cx,cy); }
function zoomAt(cx,cy,f){ NAV.zoomAt(cx,cy,f); }
function smoothZoom(cx,cy,f){ const [mx,my]=toMap(cx,cy), v=vbCur; let w=Math.max(MINW,Math.min(MAXW,v[2]*f)); const k=w/v[2];
  setVB([mx-(mx-v[0])*k,my-(my-v[1])*k,v[2]*k,v[3]*k],true); }
$("#zin").onclick=()=>{ const r=svgMap.getBoundingClientRect(); smoothZoom(r.left+r.width/2,r.top+r.height/2,0.5); };
$("#zout").onclick=()=>{ const r=svgMap.getBoundingClientRect(); smoothZoom(r.left+r.width/2,r.top+r.height/2,2); };
$("#zout").insertAdjacentHTML("afterend",'<button type="button" id="zall" class="zall" aria-label="Show the whole map" title="Show the whole map">All</button>');
$("#zall").onclick=()=>goHome();
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&(S.sel!==null||S.vs!=null)){ unpin(); } });
/* What a click or a hover at (x,y) is aimed at (CC-036). The thing under the pointer, unless that is
   bare ground: then the nearest area, or inside an appellation the nearest producer's plot, a few
   pixels away. Slivers of vineyard are easy to miss by one or two pixels. */
const AIM=".rga,.lr[data-reg],.aoc,.la,.chp,.cru,[data-vs]";
function aimAt(t,x,y){
  const on=q=>q&&q.closest?q.closest(AIM):null, d=on(t), cur=d&&d.dataset.app!=null&&+d.dataset.app===S.app;
  if(d&&!cur) return d;
  if(S.app!==null){ const c=MAPNAV.near(svgMap,x,y,7,q=>q.closest(".chp:not(.dim)")); if(c) return c;
    if(d||(t&&t.closest&&t.closest(".oth"))) return t; }
  return MAPNAV.near(svgMap,x,y,S.app!==null?8:14,q=>{ const a=on(q); return a&&!(a.dataset.app!=null&&+a.dataset.app===S.app)?a:null; })||t; }
/* open a place, but leave the camera alone when the view is already well inside it: flying there
   would zoom out, away from what was clicked */
function openNear(box,fn){ const v=vbCur.slice(), cx=v[0]+v[2]/2, cy=v[1]+v[3]/2; fn();
  if(v[2]*2.5<box[2]&&v[3]*2.5<box[3]&&cx>box[0]&&cx<box[0]+box[2]&&cy>box[1]&&cy<box[1]+box[3]) setVB(v,false); }
/* A click only ever goes towards something. Clicking bare ground lets go of the producer and leaves
   the camera where it is (it used to step back a level, so a near miss threw the view away); the
   way out is the All button on the map, the button above it, or zooming out. */
function clickAt(t){
  if(__rcCfg.onMapClick&&__rcCfg.onMapClick(t)) return;
  const c=t&&t.closest&&t.closest("[data-ch]"); if(c){ pin(+c.dataset.ch,false); return; }
  const rg=t&&t.closest&&t.closest(".rga,.lr[data-reg]"); if(rg&&rg.dataset.reg!==S.reg){ const k=rg.dataset.reg; openNear(fitBox(regBox(k),.05),()=>openReg(k,true)); return; }
  const a=t&&t.closest&&t.closest("[data-app]"); if(a&&+a.dataset.app!==S.app){ const i=+a.dataset.app; openNear(fitBox(appBox(i),.06),()=>openApp(i,true)); return; }
  if(S.sel!==null) unpin();
}

/* ---------- hover tooltip ---------- */
const tip=document.createElement("div"); tip.className="maptip"; tip.hidden=true; $("#mapbox").appendChild(tip);
let tipT=null, aimed=null;
function markAim(p){ if(aimed===p) return; if(aimed) aimed.classList.remove("aim"); aimed=p||null; if(aimed) aimed.classList.add("aim"); }
function hideTip(){ clearTimeout(tipT); tip.hidden=true; markAim(null); }
/* the outline a name on the map belongs to */
const areaOf=t=>{ const l=t&&t.closest&&t.closest(".lr[data-reg],.la"); if(!l) return t;
  return svgMap.querySelector(l.classList.contains("la")?`.aoc[data-app="${l.dataset.app}"]`:`.rga[data-reg="${l.dataset.reg}"]`)||t; };
function showTip(t,x0,y0){ const h=typeof tipText==="function"?tipText(t):null; if(!h){ tip.hidden=true; return false; }
  if(tip.innerHTML!==h) tip.innerHTML=h; tip.hidden=false;
  const r=$("#mapbox").getBoundingClientRect(), w=tip.offsetWidth, x=x0-r.left, y=y0-r.top;
  tip.style.left=Math.min(r.width-w-6,Math.max(6,x+14))+"px"; tip.style.top=Math.max(6,y-tip.offsetHeight-10)+"px"; return true; }
svgMap.addEventListener("pointermove",e=>{ if(e.pointerType==="touch"||drag||pinch){ hideTip(); return; }
  clearTimeout(tipT); const t=areaOf(e.target), x=e.clientX, y=e.clientY, d=t.closest&&t.closest(AIM);
  markAim(t!==e.target?t:null); showTip(t,x,y);
  /* beside something small: once the pointer rests, name and light up what a click would open */
  if(!d||(d.dataset.app!=null&&+d.dataset.app===S.app)) tipT=setTimeout(()=>{ if(NAV.down()) return; const q=areaOf(aimAt(t,x,y)); if(q!==t&&showTip(q,x,y)) markAim(q.closest(AIM)); },70); });
svgMap.addEventListener("pointerleave",hideTip);
svgMap.addEventListener("pointerdown",hideTip);

/* ---------- Wine-Searcher / CellarTracker links & auction sync ---------- */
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
document.addEventListener("click",e=>{ const a=e.target.closest&&e.target.closest("a[href]"); if(!a) return;
  const h=a.getAttribute("href")||""; if(h.charAt(0)==="#"||!/^https?:/i.test(a.href)||window.parent===window) return;
  try{ if(new URL(a.href).origin===location.origin) return; }catch(err){ return; }
  try{ const pd=window.parent.document, x=pd.createElement("a"); x.href=a.href; x.target="_blank"; x.rel="noopener noreferrer";
    x.style.display="none"; pd.body.appendChild(x); e.preventDefault(); x.click(); x.remove(); }catch(err){} },true);
function wlB(gv,app){ const n=H(gv);
  return `<span class="wl"><a class="wl-ws" href="${wsB(gv,app)}" target="_blank" rel="noopener noreferrer" title="Search Wine-Searcher for ${n}" aria-label="Wine-Searcher: ${n}">WS</a><a class="wl-ct" href="${ctB(gv,app)}" target="_blank" rel="noopener noreferrer" title="Search CellarTracker for ${n}" aria-label="CellarTracker: ${n}">CT</a></span>`; }
const WS_FOOT=()=>`<p class="note">Tier, price and bottle counts are our rough estimates from general trade knowledge, not live data. </p><label class="wsopt"><input type="checkbox" data-wsauct ${WSAUCT()?"checked":""}> Include auctions in Wine-Searcher results</label><p class="wsnote">WS searches Wine-Searcher for California sellers, leaving out "by request" and in-bond offers; CT searches CellarTracker.</p>`;

/* ---------- shared soil, scores, slope profile & vintage helpers ---------- */
function soilBar(list,tot){ if(!SOIL||!SOIL.length||!list) return ""; tot=tot||list.reduce((a,x)=>a+x[1],0)||1; return `<div class="sbar" aria-hidden="true">`+list.map(([k,v])=>`<span style="width:${(100*v/tot).toFixed(2)}%;background:${soilVar(k)}" title="${H(SOIL[k][1])}: ${fmt(v)} ha"></span>`).join("")+`</div>`; }
function soilKey(list){ const tot=list.reduce((a,x)=>a+x[1],0)||1; return `<ul class="key">`+list.map(([k,v])=>`<li><span class="sw" style="background:${soilVar(k)}"></span><span class="nm">${H(SOIL[k][1])}</span><span class="ha">${fmt(v)} ha · ${Math.round(100*v/tot)}%</span></li>`).join("")+`</ul>`; }
function soilSum(test,ai,defSoil){ const defK=defSoil!=null?defSoil:5, m={}; PL.forEach(p=>{ if(!test(p[0])) return; if(ai!=null&&p[6]!==ai) return; const k=p[2]>=0&&UNITS[p[2]]?UNITS[p[2]][2]:defK; m[k]=(m[k]||0)+p[1]; });
  return Object.entries(m).map(([k,v])=>[+k,v]).sort((a,b)=>b[1]-a[1]); }
const sband=n=>n>=97?"s5":n>=95?"s4":n>=93?"s3":n>=90?"s2":"s1";
function band(s){ const n=parseInt(s,10); if(!n) return "vb0"; return n>=97?"vb5":n>=94?"vb4":n>=91?"vb3":n>=88?"vb2":n>=85?"vb1":"vb0"; }
function scoreStripGrid(w,noneMsg,footNote){
  const sc=w.sc; if(!sc) return `<h5 class="sch">Critic's scores by vintage</h5><p class="note">${noneMsg}</p>`;
  const ys=Object.keys(sc).sort((a,b)=>b-a); if(!ys.length) return "";
  const bnd=v=>{ const n=Array.isArray(v)?(v[0]+v[1])/2:v; return n>=97?"s5":n>=95?"s4":n>=93?"s3":n>=90?"s2":"s1"; };
  const cell=y=>{ const v=sc[y], rng=Array.isArray(v), t=rng?v[0]+"–"+v[1]:String(v);
    return `<li class="${bnd(v)}${rng?" rg":""}" title="${y}: ${t} points${rng?" (barrel sample, before bottling)":""}"><span class="sy">${y}</span><b>${t}</b></li>`; };
  return `<h5 class="sch">Critic's scores by vintage</h5><ul class="scores">${ys.map(cell).join("")}</ul><p class="note">${footNote}</p>`;
}
function scoreStripList(w,noneMsg,footNote){
  const sc=w.sc;
  if(!sc||!sc.length) return `<h5 class="sch">Critics' scores</h5><p class="note">${noneMsg}</p>`;
  const L=sc.slice().sort((a,b)=>b[0]-a[0]||b[2]-a[2]);
  return `<h5 class="sch">Critics' scores</h5><ul class="wsc">`+L.map(([y,wn,v])=>`<li><span class="sy">${y}</span><span class="wn">${H(wn)}</span><b class="${sband(v)}">${v}</b></li>`).join("")+`</ul><p class="note">${footNote}</p>`;
}
function profileSVG(len,pts,exDef,subj,samePhrase){
  const P=pts.split(",").map(s=>s.split(":").map(Number)); if(P.length<3||!len) return "";
  const EX=exDef||(__rcCfg.profileEx||2), W=300, pad=2, zs=P.map(p=>p[1]), z0=Math.min(...zs), z1=Math.max(...zs), zr=Math.max(z1-z0,0.5);
  const iw=W-2*pad, kx=iw/len; let ih=zr*kx*EX, ex=EX; const MAXH=W*0.9;
  if(ih>MAXH){ ih=MAXH; ex=ih/(zr*kx); }
  const Hh=Math.max(ih,3)+2*pad, x=d=>pad+d*kx, y=z=>pad+(z1-z)/zr*ih;
  const hiFirst=P[0][1]>=P[P.length-1][1], Q=hiFirst?P:P.map(p=>[len-p[0],p[1]]).reverse();
  const line=Q.map((p,i)=>(i?"L":"M")+x(p[0]).toFixed(1)+" "+y(p[1]).toFixed(1)).join(""), base=(Hh-pad).toFixed(1);
  const area=line+`L${x(Q[Q.length-1][0]).toFixed(1)} ${base}L${x(Q[0][0]).toFixed(1)} ${base}Z`;
  const drop=z1-z0, pxPerM=(ih/W)*230/Math.max(drop,0.5), GAP=15, step=[1,2,5,10,20,25,50].find(st=>st*pxPerM>=GAP)||50;
  let ticks="", grid=""; const pct=z=>(y(z)/Hh*100).toFixed(2)+"%";
  if(drop*pxPerM<GAP) ticks=`<span class="tp-y" style="top:50%">−${Math.max(1,Math.round(drop))} m</span>`;
  else { for(let d=0; d<=drop+1e-6; d+=step){ const z=z1-d; ticks+=`<span class="tp-y" style="top:${pct(z)}">${d?"−"+d+" m":"0 m"}</span>`; if(d) grid+=`<line x1="${pad}" x2="${W-pad}" y1="${y(z).toFixed(1)}" y2="${y(z).toFixed(1)}" class="tp-g"/>`; }
    if(drop<step&&drop*pxPerM>=GAP) ticks+=`<span class="tp-y" style="top:${pct(z0)}">−${drop.toFixed(drop<10?1:0)} m</span>`; }
  const grade=(100*drop/len).toFixed(1);
  const what=subj||__rcCfg.profileSubj||"the domaine's largest block of vines";
  const same=samePhrase||__rcCfg.profileSame||"the same for every domaine";
  return `<figure class="tprof"><div class="tp-box"><div class="tp-ax" aria-hidden="true">${ticks}</div><svg viewBox="0 0 ${W} ${Hh.toFixed(1)}" role="img" aria-label="Elevation profile, ${z1.toFixed(0)} m down to ${z0.toFixed(0)} m over ${len} m">${grid}<path d="${area}" class="tp-a"/><path d="${line}" class="tp-l"/></svg></div>`
   +`<div class="tp-lab"><span>top · ${z1.toFixed(0)} m</span><span>${z0.toFixed(0)} m · foot</span></div>`
   +`<figcaption>${drop.toFixed(drop<10?1:0)} m of fall over ${len} m (about ${grade}%) across ${what}, top to bottom. Heights ×${ex===EX?EX+", "+same:ex.toFixed(1)}.</figcaption></figure>`;
}

/* ---------- drawer, search, deep links & startup ---------- */
let dwFocus=null, IDX=[], XA=null;
/* names in the other atlases, folded for searching the first time someone searches (CC-044) */
const xAll=()=>XA||(XA=(typeof XIDXS!=="undefined"?XIDXS:[]).map(([tab,name,list])=>({tab,name,list:list.map(x=>({x,f:F(x[2])}))})));
const XLAB={v:"village",c:"",d:"domaine",pl:""};
function openDrawer(ci,origin){ pin(ci,true); $("#dwBody").innerHTML=mapInfo.innerHTML; $("#dwBody").scrollTop=0;
  dwFocus=origin||null; $("#cdrawer").classList.add("open"); $("#cdrawer").setAttribute("aria-hidden","false"); $("#scrim").classList.add("open"); $("#dwX").focus({preventScroll:true}); }
function closeDrawer(){ if(!$("#cdrawer")||!$("#cdrawer").classList.contains("open")) return; $("#cdrawer").classList.remove("open"); $("#cdrawer").setAttribute("aria-hidden","true"); $("#scrim").classList.remove("open");
  if(dwFocus&&document.contains(dwFocus)) dwFocus.focus({preventScroll:true}); dwFocus=null; }
function search(){ const q=F($("#q").value), el=$("#results"); $("#qclr").hidden=!$("#q").value; if(q.length<2){ el.hidden=true; el.innerHTML=""; return; }
  const hits=IDX.filter(x=>x.f.includes(q)).sort((a,b)=>(a.f.indexOf(q)?1:0)-(b.f.indexOf(q)?1:0)||a.f.length-b.f.length).slice(0,14);
  let h=`<div class="rh">In the ${H(__rcCfg.atlasTitle||"Atlas")}</div><div class="rl">`+(hits.length?hits.map(x=>`<button type="button" data-hit="${IDX.indexOf(x)}">${H(x.n)}<small>${H(x.s)}</small></button>`).join(""):`<span class="none">Nothing here by that name.</span>`)+`</div>`;
  xAll().forEach((A,ai)=>{ const xs=A.list.filter(o=>o.f.includes(q)).sort((a,b)=>(a.f.indexOf(q)?1:0)-(b.f.indexOf(q)?1:0)||a.f.length-b.f.length);
    if(!xs.length) return; const top=xs.slice(0,8);
    h+=`<div class="rh" style="margin-top:8px">Also in the ${H(A.name)}${xs.length>top.length?` (${xs.length}, best ${top.length} shown)`:""}</div><div class="rl">`+top.map(o=>`<button type="button" data-x="${ai}~${A.list.indexOf(o)}">${H(o.x[2])}<small>${H(o.x[3]||XLAB[o.x[0]]||"")}</small></button>`).join("")+`</div>`; });
  el.innerHTML=h; el.hidden=false; }
function par(){ try{ return window.parent!==window?window.parent:null; }catch(e){ return null; } }
function placeNow(){
  if(S.vs!=null) return ["vs",APPS[VS[S.vs].a].k,VS[S.vs].n];
  if(S.sel!==null){ const ai=typeof ctxApp==="function"?ctxApp(S.sel):(S.app!==null&&(CH[S.sel].apps||[]).some(x=>x[0]===S.app)?S.app:CH[S.sel].a); return ["ch",APPS[ai].k,CH[S.sel].n]; }
  if(S.app!==null) return ["ap",APPS[S.app].k,APPS[S.app].n];
  if(!__rcCfg.noRegPlace&&S.reg&&REGI[S.reg]!=null) return ["rg",S.reg,REG[REGI[S.reg]][1]];
  return null;
}
function sync(){ const p=par(); try{ if(p&&p.__setPlace) p.__setPlace(TAB,placeNow()); }catch(e){} }
window.__openPlace=(kind,slug,name)=>{
  if(kind==="ch"){
    const i=CH.findIndex(c=>c.n===name)>=0?CH.findIndex(c=>c.n===name):CH.findIndex(c=>F(c.n)===F(name));
    if(i<0) return false;
    const ai=APPS.findIndex(a=>a.k===slug);
    if(pin.length>=3) pin(i,true,ai>=0?ai:undefined);
    else { if(ai>=0&&(CH[i].apps||[]).some(x=>x[0]===ai)) S.app=ai; pin(i,true); }
    return true;
  }
  if(kind==="vs"&&typeof selectVs==="function"){ const i=VS.findIndex(v=>v.n===name); if(i<0) return false; selectVs(i,true); return true; }
  if(kind==="ap"){ const i=APPS.findIndex(a=>a.k===slug); if(i<0) return false; openApp(i,true); return true; }
  if(kind==="rg"&&REGI[slug]!=null){ openReg(slug,true); return true; }
  return false;
};

function bootRegion(cfg){
  __rcCfg=cfg||{};
  $("#mapBack").onclick=()=>goHome();
  mapInfo.addEventListener("click",e=>{
    if(cfg.onInfoClick&&cfg.onInfoClick(e)) return;
    const k=e.target.closest("[data-ch]"); if(k){ pin(+k.dataset.ch,true); return; }
    const f=e.target.closest("[data-fly]"); if(f){ const c=CH[+f.dataset.fly]; if(c.bb) setVB(fitBox(c.bb,.35),true); return; }
    const fa=e.target.closest("[data-flyall]"); if(fa){ const c=CH[+fa.dataset.flyall]; S.app=null; S.reg=cfg.homeReg!=null?cfg.homeReg:null; classes(); infoCh(+fa.dataset.flyall); setVB(fitBox(c.bba,.2),true); return; }
    const ap=e.target.closest("[data-app]"); if(ap){ openApp(+ap.dataset.app,true); return; }
    const r=e.target.closest("[data-reg]"); if(r){ openReg(r.dataset.reg,true); return; }
  });
  mapInfo.addEventListener("mouseover",e=>{ const k=e.target.closest("li[data-ch]"); svgMap.querySelectorAll(".chp.hov").forEach(p=>p.classList.remove("hov"));
    if(k) svgMap.querySelectorAll(`.chp[data-ch="${k.dataset.ch}"]`).forEach(p=>p.classList.add("hov")); });
  $("#regChips").insertAdjacentHTML("beforeend",REG.map(([k,n])=>`<button class="chip" type="button" data-reg="${k}" aria-pressed="false">${H(n)}</button>`).join(""));
  $("#regChips").addEventListener("click",e=>{ const b=e.target.closest("[data-reg]"); if(!b) return; if(S.reg===b.dataset.reg&&S.app===null&&S.sel===null) goHome(); else openReg(b.dataset.reg,true); });
  $("#appChips").addEventListener("click",e=>{ const b=e.target.closest("[data-app]"); if(!b) return; const ai=+b.dataset.app; if(S.app===ai&&S.sel===null&&S.vs==null) openReg(APPS[ai].r,true); else openApp(ai,true); });
  document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{ S.mode=b.dataset.mode; classes(); if(S.sel!==null) infoCh(S.sel); else if(S.app!==null) infoApp(S.app); });
  if($("#geoTog")) $("#geoTog").onclick=()=>{ S.geo=!S.geo; if(S.geo) drawGeo(); classes(); };

  /* Side drawer */
  document.body.insertAdjacentHTML("beforeend",`<div class="scrim" id="scrim"></div><aside class="drawer" id="cdrawer" role="dialog" aria-modal="true" aria-label="${H(cfg.drawerLabel||"Producer")}" aria-hidden="true"><div class="dw-hd"><button type="button" class="chip" id="dwMap">Show on the map</button><button type="button" class="dw-x" id="dwX" aria-label="Close">×</button></div><div class="dw-body mapinfo" id="dwBody"></div></aside>`);
  $("#dwX").onclick=closeDrawer; $("#scrim").onclick=closeDrawer;
  $("#dwMap").onclick=()=>{ closeDrawer(); $("#map").scrollIntoView({behavior:"smooth",block:"start"}); };
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&$("#cdrawer").classList.contains("open")){ e.stopPropagation(); closeDrawer(); } },true);
  $("#clist").addEventListener("click",e=>{ const b=e.target.closest("[data-go]"); if(!b) return; openDrawer(+b.dataset.go,b); });

  /* Search index (local + cross-atlas) */
  IDX=[];
  APPS.forEach((a,i)=>IDX.push({t:"ap",i,n:a.n,s:REG[REGI[a.r]][1]+" · appellation"}));
  REG.forEach(([k,n])=>IDX.push({t:"rg",k,n,s:"region"}));
  const subOf=cfg.chSub||((c)=>(typeof CLSS!=="undefined"?(CLSS[c.c]||""):"")+" · "+APPS[c.a].n);
  CH.forEach((c,i)=>{ IDX.push({t:"ch",i,n:c.n,s:subOf(c)}); (c.aka||[]).forEach(n=>{ if(!F(c.n).includes(F(n))) IDX.push({t:"ch",i,n,s:"drawn with "+(c.lab||short(c.n))}); }); });
  if(cfg.extraIdx) cfg.extraIdx(IDX);
  IDX.forEach(x=>x.f=F(x.n));
  $("#q").addEventListener("input",search);
  $("#q").addEventListener("keydown",e=>{ if(e.key==="Enter"){ const b=$("#results [data-hit],#results [data-x]"); if(b){ e.preventDefault(); b.click(); } } else if(e.key==="Escape"){ $("#q").value=""; search(); } });
  $("#qclr").onclick=()=>{ $("#q").value=""; search(); $("#q").focus(); };
  $("#results").addEventListener("click",e=>{
    const b=e.target.closest("[data-hit]");
    if(b){ const x=IDX[+b.dataset.hit];
      if(cfg.onSearchHit&&cfg.onSearchHit(x)){}
      else if(x.t==="ch") pin(x.i,true); else if(x.t==="ap") openApp(x.i,true); else openReg(x.k,true);
      $("#results").hidden=true; $("#map").scrollIntoView({behavior:"smooth",block:"start"}); return; }
    const o=e.target.closest("[data-x]"); if(o){ const [ai,j]=o.dataset.x.split("~").map(Number), A=xAll()[ai], x=A.list[j].x, p=par();
      try{ if(x[0]==="d"){ if(p&&p.__goAtlas) p.__goAtlas(A.tab,x[2]); } else if(p&&p.__goPlace) p.__goPlace(A.tab,x[0],x[1],x[2]); }catch(err){} }
  });

  /* Theme sync */
  const reTheme=()=>{ paintOwners(); if(typeof legend==="function") legend(); if(S.vs!=null) infoVs(S.vs); else if(S.sel!==null) infoCh(S.sel); else if(S.app!==null) infoApp(S.app); if($("#cdrawer").classList.contains("open")) $("#dwBody").innerHTML=mapInfo.innerHTML; };
  try{ matchMedia("(prefers-color-scheme: dark)").addEventListener("change",reTheme); }catch(e){}
  try{ new MutationObserver(reTheme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]}); }catch(e){}

  /* Map boot */
  buildMap(); setTS(); try{ new ResizeObserver(()=>{ setTS(); queueLabels(); }).observe(svgMap); }catch(e){}
  setTimeout(()=>{ const a=window.applyVB; if(typeof a==="function"&&!a.__cl){ const f=function(v){ clampVB(v); return a(v); }; f.__cl=1; window.applyVB=f; } },0);
  if(cfg.init) cfg.init();
}
