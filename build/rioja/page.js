/* ===== Rioja Atlas (v38, Nov 2026) =====
   Rioja's three subzones -> its 140 villages (municipalities) -> its well-known bodegas and the
   Viñedos Singulares. Made from the Rhône page (build/rhone/page.js, v36), itself made from the
   Bordeaux page. Spain publishes no register of who owns which vineyard, so bodegas are drawn at their
   wineries, the vineyard of each village is OpenStreetMap's, and each Viñedo Singular is placed in its
   village (the list gives the municipality, not the plot). The same base-map code (osm_addon.js,
   appended after this script) paints the streets in workers behind the SVG, so this page keeps the
   globals it relies on: svgMap, vbCur, vbAnim, applyVB, setVB, HOME, VBW, ZC, ZM, MULTIREG, mapSites,
   renderMap, queueLabels, drag, pinch. */
const $=s=>document.querySelector(s);
const H=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const F=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[’']/g," ").replace(/\bst\b/g,"saint").replace(/[^a-z0-9]+/g," ").trim();
const fmt=v=>v>=100?Math.round(v).toLocaleString("en"):v>=10?v.toFixed(1):v.toFixed(2);
const B=RJX, APPS=B.apps, CH=B.ch, PL=B.plots, SOIL=B.soil, UNITS=B.units;
const REG=B.regions, REGI={}; REG.forEach((r,i)=>REGI[r[0]]=i);
/* v36: one page per region (nrhone.html, srhone.html); build.py puts PG (tab, region key, names) and
   AI (each appellation's wine styles and main grapes, from appinfo.py) before this file */
const TAB=PG.tab, RK1=null, VS=B.vs||[];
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
/* v34: the frame is tall and narrow; the home view is widened to the map box's shape (as Bordeaux's
   roughly is), because the base map sizes town names from HOME and VBW */
const HOME=(()=>{ const h0=[FRM[0]-PADF,FRM[1]-PADF,FRM[2]-FRM[0]+2*PADF,FRM[3]-FRM[1]+2*PADF], el=document.getElementById("svgMap"), r=el.getBoundingClientRect();
  const asp=Math.max(0.45,Math.min(2.2,(r.width||600)/(r.height||860))); if(h0[2]/h0[3]>=asp) return h0;
  const w=h0[3]*asp; return [h0[0]+h0[2]/2-w/2,h0[1],w,h0[3]]; })();
const VBW=HOME[2], VBH=HOME[3], ZC=28/VBW, ZM=82/VBW, MULTIREG=true;   /* zoom bands kept at 2.8 km and 8.2 km of view width */
const mapSites=[], TOWNS=[];
let vbCur=HOME.slice(), vbAnim=null, drag=null, pinch=null, DRAW=null;
const svgMap=$("#svgMap"), mapInfo=$("#mapInfo");
/* ---------- tiers: Rioja classes wines by ageing and origin, not producers, so this is our market view ---------- */
const CLS={L:"Benchmark house",T:"Top estate",S:"New-wave star",H:"Large house",V:"Good value",C:"Co-operative"};
const CLSS=CLS;
const TIERX={L:"One of Rioja's historic houses, a reference for the classic style",T:"A leading estate, priced and sought after as such",S:"A newer grower or estate whose wines are in demand",H:"A large house, often buying grapes as well as growing them",V:"A reliable wine for the price",C:"A growers' co-operative"};
const CORD={L:0,T:1,S:2,H:3,V:4,C:5};
const KEY1=new Set(["L","T"]);
/* ---------- owner colours: neighbours in one appellation never share a colour ---------- */
const PAL=["#8E2A3B","#2F6F8F","#C27C2C","#4F7D3A","#7A4E9A","#C0506A","#2E8A7A","#8F6A2E","#4867B0","#A33E86","#6B8E23","#D0613A","#5C5C9E","#3E7F5F"];
const PALD=["#E07A8C","#6FB1D4","#E8A65C","#8DBF6E","#B48AD6","#F08AA2","#5FC2B0","#D2A766","#8CA6EE","#E07CC4","#A9CC5A","#F29A72","#A0A0E0","#79C29B"];
const COL=new Array(CH.length);
APPS.forEach((a,ai)=>{ CH.map((c,i)=>[i,c]).filter(([i,c])=>c.a===ai).sort((p,q)=>q[1].ha-p[1].ha).forEach(([i],k)=>COL[i]=k%PAL.length); });
const dark=()=>{ const t=document.documentElement.dataset.theme; return t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches); };
const chCol=ci=>(dark()?PALD:PAL)[COL[ci]||0];
const soilVar=k=>`var(--s${k})`;
/* ---------- state ---------- */
const S={reg:null, app:null, sel:null, mode:"own", geo:false};
/* ---------- the map ---------- */
const NS="http://www.w3.org/2000/svg";
function buildMap(){
  let h=`<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="1" height="1" patternTransform="rotate(45)"><rect id="hatchR" width=".3" height="1" fill="var(--unk)"/></pattern></defs>`;
  h+=`<defs>`+[...new Set(APPS.map(a=>(AI.st[a.k]||"")))].filter(x=>x).map(st=>`<pattern id="st-${st}" patternUnits="userSpaceOnUse" width="${4*st.length}" height="1" patternTransform="rotate(-35)">`+[...st].map((c,j)=>`<rect x="${4*j}" width="4" height="1" style="fill:var(--g-${c})"/>`).join("")+`</pattern>`).join("")+`</defs>`;
  h+=`<rect class="sky" x="-2000" y="-2000" width="5000" height="5000"/>`;
  /* geology (off unless asked for): one path per soil family */
  const gd=SOIL.map(()=>[]); B.geol.forEach(([u,s])=>{ gd[UNITS[u][2]].push(dpath(s)); });
  h+=`<g id="gGeo" style="display:none">`+gd.map((d,k)=>d.length?`<path class="geo" style="fill:${soilVar(k)}" d="${d.join("")}"/>`:"").join("")+`</g>`;
  /* appellations: the big two (Haut-Médoc, Graves) underneath */
  const ord=APPS.map((a,i)=>i).sort((i,j)=>APPS[j].ha-APPS[i].ha);
  /* v19: one all-embracing area per region, shown on the overview; click one to go in */
  const RGO=REG.map(r=>r[0]);
  h+=`<g id="gReg">`+RGO.map(k=>{ const r=B.rg.find(x=>x.k===k); return r?`<path class="rga" data-reg="${k}" d="${dpath(r.g)}"/>`:""; }).join("")+`</g>`;
  h+=`<g id="gAoc">`+ord.map(i=>`<path class="aoc" data-app="${i}" style="--sf:url(#st-${AI.st[APPS[i].k]||"r"})" d="${dpath(APPS[i].g)}"/>`).join("")+`</g>`;
  h+=`<g id="gPlots">`;
  h+=`<g id="gUnk">`+Object.entries(B.unk).map(([k,s])=>`<path class="unk" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  /* bodegas: one marker each, at the winery; Viñedos Singulares: a small diamond each, in its village */
  h+=`<g id="gVs">`+VS.map((v,i)=>`<path class="vsm" data-vs="${i}" data-x="${v.xy[0]}" data-y="${v.xy[1]}" d=""/>`).join("")+`</g>`;
  h+=`<g id="gOwn">`+CH.map((c,i)=>`<circle class="chp bod${KEY1.has(c.c)?" k1":""}" data-ch="${i}" cx="${c.xy[0]}" cy="${c.xy[1]}" r="1"/>`).join("")+`</g>`;
  h+=`<g id="gSoil" style="display:none"></g>`;
  /* labels */
  h+=`<g class="labs" id="gLabC">`+CH.map((c,i)=>c.xy?`<text class="lc${KEY1.has(c.c)?" k1":""}" data-ch="${i}" x="${c.xy[0]}" y="${c.xy[1]}" dy="-0.9em" text-anchor="middle">${H(c.lab||short(c.n))}</text>`:"").join("")+`</g></g>`;
  h+=`<g class="labs" id="gLab">`+B.rg.map(r=>`<text class="lr" data-reg="${r.k}" x="${r.xy[0]}" y="${r.xy[1]}" text-anchor="middle">${H(r.n)}</text>`).join("")+APPS.map((a,i)=>{ const b=a.bb;
      return `<text class="la" data-app="${i}" x="${((b[0]+b[2])/2).toFixed(1)}" y="${((b[1]+b[3])/2).toFixed(1)}" text-anchor="middle">${H(a.n)}</text>`; }).join("")
    +`</g>`;
  svgMap.innerHTML=h;
  paintOwners();
}
const STN={r:"Red",w:"White",p:"Rosé"}, GTT={r:"Used for red wine here",w:"Used for white wine here",p:"Used for rosé here",b:"A white grape that goes into the red here"};
function stWords(k){ return [...(AI.st[k]||"")].map(c=>`<tspan class="s-${c}">${STN[c]}</tspan>`).join(" · "); }
function stDots(k){ return `<span class="stdots" title="${[...(AI.st[k]||"")].map(c=>STN[c]).join(", ")}">`+[...(AI.st[k]||"")].map(c=>`<i class="gd ${c}"></i>`).join("")+`</span>`; }
function wineInfo(k){ const st=AI.st[k]||"", gr=AI.gr[k]||[];
  return `<h5>Wines and grapes</h5><p class="stl">`+[...st].map((c,j)=>`<span class="stb s${c}" data-wstyle="${c}"><i class="gd ${c}"></i>${STN[c]}${j===0&&st.length>1?" <small>main</small>":""}</span>`).join("")+`</p>`
   +(AI.note[k]?`<p class="note">${H(AI.note[k])}</p>`:"")
   +`<div class="tags">`+gr.map(([g,c])=>`<b class="g${c}" data-gcol="${c}" title="${GTT[c]}"><i class="gd ${c}"></i>${H(g)}</b>`).join("")+`</div>`
   +`<div class="gleg"><span><i class="gd r"></i>Red</span><span><i class="gd w"></i>White</span>${gr.some(x=>x[1]==="p")?`<span><i class="gd p"></i>Rosé</span>`:""}${gr.some(x=>x[1]==="b")?`<span><i class="gd b"></i>White grape in the red</span>`:""}</div>`; }
function short(n){ return n.replace(/^(Bodegas?|Bodegas y Viñedos) /,"").replace(/ \(.*\)$/,""); }
function paintOwners(){ }   /* bodega markers take their colour from the tier (page.html CSS) */
/* v34: the base map sizes town names by --ts × (view width / VBW). The Rhône frame is tall and narrow,
   so the scale is taken from the map's real width (views are fitted to the box), not the frame's fit. */
function setTS(){ const w=svgMap.getBoundingClientRect().width||600; svgMap.style.setProperty("--ts",(VBW/w).toFixed(4));
  svgMap.style.setProperty("--lk",(1.3*VBW/w).toFixed(4)); }   /* SVG labels keep one on-screen size (about Bordeaux's on a desktop), phones included */
const homeVB=()=>HOME.slice();
/* ---------- view box: animated moves ---------- */
/* keep the visible area inside the base-map data (FARB printed by bmap.py) */
const COVER=(typeof OSMB!=="undefined"&&OSMB.C)||[10,-47,904,1930];   /* v36: the box the base map fills (bmap.py) */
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
/* v34: labels that would overlap are hidden: region and appellation names first, then the picked domaine, then by hectares */
function declutter(){ const boxes=[], ok=b=>!boxes.some(d=>b.left<d.right&&b.right>d.left&&b.top<d.bottom&&b.bottom>d.top);
  const els=[...svgMap.querySelectorAll(".labs text")]; els.forEach(t=>t.classList.remove("hid"));
  const shown=els.filter(t=>t.style.display!=="none"&&getComputedStyle(t).display!=="none");
  const pr=t=>t.classList.contains("lr")?3e6:t.classList.contains("la")?2e6:t.classList.contains("sel")?1e6:(CH[+t.dataset.ch]||{ha:0}).ha;
  shown.sort((a,b)=>pr(b)-pr(a)).forEach(t=>{ const r=t.getBoundingClientRect(); if(!r.width) return; const b={left:r.left-2,right:r.right+2,top:r.top-1,bottom:r.bottom+1};
    if(ok(b)) boxes.push(b); else t.classList.add("hid"); }); }
function queueLabels(){ clearTimeout(lqT); lqT=setTimeout(()=>{ try{ declutter(); }catch(e){} const r=document.getElementById("hatchR"), p=document.getElementById("hatch"); if(!r||!p) return;
  const sc=Math.min((svgMap.clientWidth||600)/vbCur[2],(svgMap.clientHeight||860)/vbCur[3]), u=4.5/sc;
  p.setAttribute("width",u.toFixed(4)); p.setAttribute("height",u.toFixed(4)); r.setAttribute("width",(u*.3).toFixed(4)); r.setAttribute("height",u.toFixed(4));
  sizeMarks(sc); },60); }
/* markers keep one size on screen: bodegas 5 px (7 px for the benchmark houses and top estates), Viñedos Singulares 4 px */
function sizeMarks(sc){ const px=v=>(v/sc).toFixed(4);
  svgMap.querySelectorAll("#gOwn .chp").forEach(c=>c.setAttribute("r",px(c.classList.contains("k1")?6.5:5)));
  const d=4.2/sc; svgMap.querySelectorAll("#gVs .vsm").forEach(p=>{ const x=+p.dataset.x, y=+p.dataset.y; p.setAttribute("d",`M${x} ${y-d}L${x+d} ${y}L${x} ${y+d}L${x-d} ${y}Z`); }); }
function renderMap(){ classes(); }
/* fit a box [x0,y0,x1,y1] into the map's shape, with a margin */
function fitBox(b,pad){ pad=pad==null?.08:pad; let w=b[2]-b[0], h=b[3]-b[1]; w=Math.max(w,4); h=Math.max(h,4);
  const cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2, r=(svgMap.clientWidth||600)/(svgMap.clientHeight||860);
  w*=1+2*pad; h*=1+2*pad; if(w/h>r) h=w/r; else w=h*r; return [cx-w/2,cy-h/2,w,h]; }
const uni=bs=>bs.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],[1e9,1e9,-1e9,-1e9]);
function appBox(ai){ return APPS[ai].bb; }
function regBox(rk){ const bs=[]; APPS.forEach((a,i)=>{ if(a.r===rk) bs.push(appBox(i)); }); return uni(bs); }
/* ---------- pan and zoom ---------- */
function toMap(cx,cy){ const r=svgMap.getBoundingClientRect(), v=vbCur, sc=Math.min(r.width/v[2],r.height/v[3]);
  const ox=(r.width-v[2]*sc)/2, oy=(r.height-v[3]*sc)/2; return [v[0]+(cx-r.left-ox)/sc, v[1]+(cy-r.top-oy)/sc, sc]; }
const MINW=1.5; let MAXW=HOME[2]*1.3;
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
  const v=t&&t.closest&&t.closest("[data-vs]"); if(v){ const V=VS[+v.dataset.vs]; if(V.b.length) pin(V.b[0],false); else openApp(V.a,true); return; }
  const rg=t&&t.closest&&t.closest(".rga"); if(rg&&rg.dataset.reg!==S.reg){ openReg(rg.dataset.reg,true); return; }
  const a=t&&t.closest&&t.closest("[data-app]"); if(a){ openApp(+a.dataset.app,true); return; }
  if(S.sel!==null){ unpin(); return; }
  if(S.app!==null){ const ai=S.app; S.app=null; if(S.reg) openReg(S.reg,true); else goHome(); return; }
  if(S.reg!==null) goHome();
}
/* ---------- hover: whose plot is this ---------- */
const tip=document.createElement("div"); tip.className="maptip"; tip.hidden=true; $("#mapbox").appendChild(tip);
function tipText(t){ if(!t||!t.closest) return null;
  const c=t.closest(".chp"); if(c){ const C=CH[+c.dataset.ch]; return `<b>${H(C.n)}</b><small>${H(CLSS[C.c]||"")} · ${H(C.town)}${C.approx?" (village, winery not mapped)":""}</small>`; }
  const v=t.closest(".vsm"); if(v){ const V=VS[+v.dataset.vs]; return `<b>${H(V.n)}</b><small>Viñedo Singular · ${H(V.p)} · placed in ${H(APPS[V.a].n)}, not at the vineyard itself</small>`; }
  if(t.closest(".unk")) return `<b>Vineyard</b><small>OpenStreetMap · owner not public</small>`;
  const r=t.closest(".rga"); if(r&&r.dataset.reg!==S.reg){ const g=B.rg.find(x=>x.k===r.dataset.reg); return `<b>${H(g.n)}</b><small>click to see its villages</small>`; }
  const a=t.closest(".aoc"); if(a){ const A=APPS[+a.dataset.app]; return `<b>${H(A.n)}</b><small>${S.app===+a.dataset.app?"village":"click to see the village"} · ${fmt(A.mha)} ha of vines mapped</small>`; }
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
  svgMap.querySelectorAll(".aoc").forEach(p=>{ const ai=+p.dataset.app; p.classList.toggle("on",S.app===ai); p.classList.toggle("dim",!inReg(ai)||(S.app!==null&&S.app!==ai)); });
  svgMap.querySelectorAll(".la").forEach(p=>{ const ai=+p.dataset.app; p.style.display=(S.reg!==null&&S.app===null&&inReg(ai))||S.app===ai?"":"none"; });
  svgMap.querySelectorAll(".rga").forEach(p=>{ p.classList.toggle("cur",p.dataset.reg===S.reg); });
  /* v20: plots outside the chosen appellation let clicks through to the greyed areas below, so another appellation or region is one click away */
  const ak=S.app!==null?APPS[S.app].k:null;
  svgMap.querySelectorAll(".unk").forEach(p=>p.classList.toggle("off",ak!==null&&p.dataset.k!==ak));
  svgMap.querySelectorAll(".vsm").forEach(p=>{ const V=VS[+p.dataset.vs]; p.classList.toggle("dim",(S.app!==null&&V.a!==S.app)||(S.sel!==null&&!V.b.includes(S.sel))||!inReg(V.a)); p.classList.toggle("sel",S.sel!==null&&V.b.includes(S.sel)); });
  svgMap.querySelectorAll(".chp").forEach(p=>{ const c=CH[+p.dataset.ch]; p.classList.toggle("off",(S.app!==null&&!c.apps.some(x=>x[0]===S.app))||!inReg(c.a)); });
  svgMap.classList.toggle("lvl-home",S.reg===null); svgMap.classList.toggle("lvl-reg",S.reg!==null&&S.app===null); svgMap.classList.toggle("lvl-app",S.app!==null);
  svgMap.querySelectorAll(".chp").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci];
    p.classList.toggle("sel",S.sel===ci); p.classList.toggle("dim",(S.sel!==null&&S.sel!==ci)||!inReg(c.a)||(S.app!==null&&S.sel===null&&!c.apps.some(x=>x[0]===S.app))); });
  svgMap.querySelectorAll(".lc").forEach(p=>{ const ci=+p.dataset.ch; p.classList.toggle("sel",S.sel===ci); p.style.display=inReg(CH[ci].a)?"":"none"; });
  /* v17: no box round the selection; the château's own plots show it (owner's request) */
  $("#gOwn").style.display=S.mode==="own"?"":"none"; $("#gSoil").style.display=S.mode==="soil"?"":"none"; $("#gGeo").style.display=S.geo?"":"none";
  document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===S.mode)));
  if($("#geoTog")) $("#geoTog").setAttribute("aria-pressed",String(S.geo));
  document.querySelectorAll("#regChips [data-reg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.reg===(S.reg||""))));
  buildAppChips(); legend(); queueLabels();
  $("#mapBack").hidden=S.app===null&&S.sel===null;
  $("#mapTitle").textContent=S.app!==null?APPS[S.app].n+", mapped":S.reg?REG[REGI[S.reg]][1]+", mapped":"Rioja, mapped";
}
/* ---------- navigation ---------- */
function goHome(){ S.reg=null; S.app=null; S.sel=null; classes(); setVB(homeVB(),true); infoHome(); sync(); }
function openReg(rk,animate){ S.reg=rk; S.app=null; S.sel=null; classes(); setVB(fitBox(regBox(rk),.05),animate); infoReg(rk); sync(); }
function openApp(ai,animate){ S.app=ai; S.reg=APPS[ai].r; S.sel=null; classes(); setVB(fitBox(appBox(ai),.06),animate); infoApp(ai); sync(); }
function pin(ci,fly){ const c=CH[ci]; S.sel=ci; if(S.app===null||!c.apps.some(x=>x[0]===S.app)) { S.app=c.a; } S.reg=APPS[S.app].r; classes(); infoCh(ci);
  if(fly&&c.bb) setVB(fitBox(c.bb,.15),true);
  else if(fly) setVB(fitBox(appBox(c.a),.06),true);
  sync(); }
function unpin(){ const ai=S.app; S.sel=null; classes(); if(ai!==null) infoApp(ai); else if(S.reg) infoReg(S.reg); else infoHome(); sync(); }
$("#mapBack").onclick=()=>goHome();
/* ---------- the side pane ---------- */
const conf=h=>h==="n"?`<span class="conf c-n" title="The domaine's own name (or its family's) is in the registered company's name">named in register</span>`:h==="o"?`<span class="conf c-o" title="The registered company is this domaine's known owner, under another name">owner's company</span>`:`<span class="conf c-x">not found in register</span>`;
function soilBar(list,tot){ tot=tot||list.reduce((a,x)=>a+x[1],0)||1; return `<div class="sbar" aria-hidden="true">`+list.map(([k,v])=>`<span style="width:${(100*v/tot).toFixed(2)}%;background:${soilVar(k)}" title="${H(SOIL[k][1])}: ${fmt(v)} ha"></span>`).join("")+`</div>`; }
function soilKey(list){ const tot=list.reduce((a,x)=>a+x[1],0)||1; return `<ul class="key">`+list.map(([k,v])=>`<li><span class="sw" style="background:${soilVar(k)}"></span><span class="nm">${H(SOIL[k][1])}</span><span class="ha">${fmt(v)} ha · ${Math.round(100*v/tot)}%</span></li>`).join("")+`</ul>`; }
/* Rioja: the home pane (all three subzones) and a subzone's pane */
const ZTXT={
  alta:"The west and centre, south of the Ebro from Haro to Logroño, plus the Sonsierra villages on the north bank. Atlantic-influenced and fairly cool; clay-limestone, iron-rich clay and alluvial terraces. Home of the Haro railway-station houses.",
  alavesa:"The Álava villages between the Ebro and the Sierra de Cantabria, which shelters them from the north. Small plots of mostly Tempranillo on clay-limestone terraces, many of them old bush vines.",
  oriental:"The warmer, drier east, from Logroño's edge down the Ebro to Alfaro and up the Cidacos and Alhama valleys, with the Navarra villages across the river. Alluvial and iron-rich clay soils; Garnacha's home, especially on the slopes of Monte Yerga."};
const SPAIN_NOTE=`Spain has no public register of who owns which vineyard (the Catastro keeps owners private), so unlike the French tabs no producer's plots are drawn. Each bodega is shown at its winery, with its vineyard size as the bodega publishes it.`;
function infoHome(){
  const nv=APPS.reduce((s,a)=>s+a.mha,0);
  mapInfo.innerHTML=`<h3>Rioja</h3><p class="sub">DOCa Rioja · ${APPS.length} villages · ${CH.length} bodegas · ${VS.length} Viñedos Singulares · ${fmt(nv)} ha of vineyard mapped</p>`
   +`<p class="note">Spain's best-known red wine, along about 100 km of the upper Ebro. Tempranillo leads, with Garnacha, Graciano and Mazuelo; Viura makes most whites. Wines are labelled by ageing (Crianza, Reserva, Gran Reserva) and, since 2017, also by origin: zone, village (Vino de Municipio) and Viñedo Singular.</p>`
   +`<h5>The three zones</h5><ul class="key">`+REG.map(([k,n])=>{ const r=B.rg.find(x=>x.k===k), nb=CH.filter(c=>APPS[c.a].r===k).length;
      return `<li data-reg="${k}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(n)} <small>${APPS.filter(a=>a.r===k).length} villages · ${nb} bodegas</small></span><span class="ha">${fmt(r.mha)} ha</span></li>`; }).join("")+`</ul>`
   +wineInfo("__rioja")
   +`<h5>How to read it</h5><p class="note">Each village is shaded by the wines it makes. Dots are the bodegas, at their wineries; small diamonds are the Viñedos Singulares, set in their village. Hatched: vineyard mapped by OpenStreetMap. Click a zone, a village or a dot.</p>`
   +`<p class="note">${SPAIN_NOTE}</p>`;
}
function infoReg(rk){
  const apps=APPS.map((a,i)=>[a,i]).filter(([a])=>a.r===rk), r=B.rg.find(x=>x.k===rk);
  const top=apps.filter(([a,i])=>CH.some(c=>c.a===i)||VS.some(v=>v.a===i)).sort((p,q)=>q[0].mha-p[0].mha);
  const rest=apps.filter(x=>!top.includes(x)).sort((p,q)=>q[0].mha-p[0].mha);
  mapInfo.innerHTML=`<h3>${H(REG[REGI[rk]][1])}</h3><p class="sub">${apps.length} villages · ${CH.filter(c=>APPS[c.a].r===rk).length} bodegas · ${VS.filter(v=>APPS[v.a].r===rk).length} Viñedos Singulares · ${fmt(r.mha)} ha of vineyard mapped</p>`
   +`<p class="note">${H(ZTXT[rk])}</p>`+wineInfo("__"+rk)
   +`<h5>Villages with bodegas or Viñedos Singulares here</h5><ul class="key">`
   +top.map(([a,i])=>{ const nb=CH.filter(c=>c.a===i).length, nv=VS.filter(v=>v.a===i).length;
     return `<li data-app="${i}" style="cursor:pointer">${stDots(a.k)}<span class="nm">${H(a.n)} <small>${[nb?nb+" bodega"+(nb>1?"s":""):"",nv?nv+" Viñedo"+(nv>1?"s":"")+" Singular"+(nv>1?"es":""):""].filter(x=>x).join(" · ")}</small></span><span class="ha">${fmt(a.mha)} ha</span></li>`; }).join("")+`</ul>`
   +(rest.length?`<p class="note"><b>Other villages:</b> ${rest.map(([a,i])=>`<button type="button" class="tlink" data-app="${i}">${H(a.n)}</button>`).join(", ")}.</p>`:"")
   +`<p class="note">Zones are drawn by municipality. Álava's villages are Rioja Alavesa and Navarra's are Rioja Oriental; in La Rioja we put the line at the Iregua river (Logroño stays in Rioja Alta), our reading of the official list.</p>`;
}
function soilSum(test,ai){ const m={}; PL.forEach(p=>{ if(!test(p[0])) return; if(ai!=null&&p[6]!==ai) return; const k=p[2]>=0?UNITS[p[2]][2]:6; m[k]=(m[k]||0)+p[1]; });
  return Object.entries(m).map(([k,v])=>[+k,v]).sort((a,b)=>b[1]-a[1]); }
/* ---------- v22: the wine itself ---------- */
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
/* v28: critics' scores by vintage (Wine Enthusiast), newest first; a range is a barrel-sample score */
function scoreStrip(w){ const sc=w.sc; if(!sc) return `<h5 class="sch">Critic's scores by vintage</h5><p class="note">Wine Enthusiast has no reviews of this wine that we could match, so no scores are shown.</p>`;
  const ys=Object.keys(sc).sort((a,b)=>b-a); if(!ys.length) return "";
  const band=v=>{ const n=Array.isArray(v)?(v[0]+v[1])/2:v; return n>=97?"s5":n>=95?"s4":n>=93?"s3":n>=90?"s2":"s1"; };
  const cell=y=>{ const v=sc[y], rng=Array.isArray(v), t=rng?v[0]+"–"+v[1]:String(v);
    return `<li class="${band(v)}${rng?" rg":""}" title="${y}: ${t} points${rng?" (barrel sample, before bottling)":""}"><span class="sy">${y}</span><b>${t}</b></li>`; };
  return `<h5 class="sch">Critic's scores by vintage</h5><ul class="scores">${ys.map(cell).join("")}</ul>`
   +`<p class="note">Wine Enthusiast (100-point scale), the flagship wine only. Filled: 97 or more; outlined: 95–96. A range such as 96–98 was scored from the barrel before bottling. Years missing were not reviewed there.</p>`; }
const prod=c=>(c.lab||c.n).replace(/^(Bodegas?|R\.) /,"").replace(/ co-op$/,"").replace(/ \(.*\)$/,"");
function wsName(c){ const p=prod(c), g=c.w.gv; return F(g).includes(F(p))?g:p+" "+g; }
function wineBlock(c){ const w=c.w; if(!w||!w.gv) return "";
  let h=`<h5>The wine</h5><p><b>${H(w.gv)}</b> <small class="note">the flagship</small> ${wlB(wsName(c),"")}</p><dl class="facts">`;
  if(w.p) h+=`<dt>Price</dt><dd>about $${w.p.toLocaleString("en")} a bottle <small class="note">(recent vintage, rough retail)</small></dd>`;
  if(!w.tb) h+=`<dt>Bottles</dt><dd><small class="note">not estimated: it buys most of its grapes</small></dd>`;
  if(w.gb||w.tb) h+=`<dt>Bottles</dt><dd>${w.gb?`about ${fmtN(w.gb)} of the flagship a year`:""}${w.gb&&w.tb?"; ":""}${w.tb?`${w.gb?"all wines ":""}roughly ${fmtN(w.tb)} a year from its own vines <small class="note">(estimate: published vineyard ha × a typical yield)</small>`:""}</dd>`;
  h+=`</dl>`+scoreStrip(w)
   +`<p class="note">Tier, price and bottle counts are our rough estimates from general trade knowledge, not live data. </p><label class="wsopt"><input type="checkbox" data-wsauct ${WSAUCT()?"checked":""}> Include auctions in Wine-Searcher results</label><p class="wsnote">WS searches Wine-Searcher for California sellers, leaving out "by request" and in-bond offers; CT searches CellarTracker.</p>`;
  return h; }
/* a village (municipality) */
function vsList(ids){ return `<ul class="key vsl">`+ids.map(i=>{ const v=VS[i], bs=v.b.map(ci=>CH[ci]);
    return `<li ${v.b.length?`data-ch="${v.b[0]}"`:`data-vsgo="${i}"`}><span class="sw vsw"></span><span class="nm">${H(v.n)} <small>${H(bs.length?bs.map(c=>c.lab||c.n).join(", "):v.p)} · ${H(APPS[v.a].n)}</small></span><span class="ha">VS ${H(v.vn)}</span></li>`; }).join("")+`</ul>`; }
function infoApp(ai){
  const a=APPS[ai];
  const rows=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].ha-p[0].ha));
  const vs=VS.map((v,i)=>[v,i]).filter(([v])=>v.a===ai).map(x=>x[1]);
  let h=`<h3>${H(a.n)}</h3><p class="sub">${H(REG[REGI[a.r]][1])} · ${H(a.prov)} · municipality ${a.ha.toLocaleString("en")} ha</p>`;
  if(a.mha) h+=`<p><b>${fmt(a.mha)} ha of vineyard mapped</b>${a.bot?` · roughly ${fmtN(a.bot)} bottles a year <small class="note">(estimate: mapped vineyard × a typical yield)</small>`:""}</p>`;
  else h+=`<p class="note">No vineyard is mapped in this village in OpenStreetMap, though there may be vines here.</p>`;
  h+=wineInfo(a.k);
  h+=`<h5>Bodegas here</h5>`+(rows.length?`<ul class="key">`+rows.map(([c,i])=>`<li data-ch="${i}"><span class="sw dot${KEY1.has(c.c)?" k1":""}"></span><span class="nm">${H(c.n)} <small>${H(CLSS[c.c]||"")}</small></span><span class="ha">${c.ha?"≈"+fmt(c.ha)+" ha":""}</span></li>`).join("")+`</ul>`:`<p class="note">None of the bodegas in this atlas has its winery here.</p>`);
  if(vs.length) h+=`<h5>Viñedos Singulares</h5>`+vsList(vs)+`<p class="note">Each is a single vineyard recognised by the Consejo Regulador and the Ministry (old vines, low natural yields, hand-picked, tasted twice). The official list gives its village, not its outline, so it is shown as a marker in the village.</p>`;
  if(a.ter){ const t=a.ter; h+=`<h5>Lie of the land</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average, falling to the ${ASP(t.asp)}</dd><dt>Block</dt><dd>the village's largest block of mapped vineyard, ${fmt(t.ha)} ha</dd></dl>`;
    if(t.prof) h+=profileSVG(t.prof.len,t.prof.pts); }
  h+=`<p class="note">"Vineyard mapped" is OpenStreetMap's vineyard inside the municipality. It covers about 59,000 of Rioja's roughly 66,000 ha, with gaps in some villages.</p>`;
  mapInfo.innerHTML=h;
}
function profileSVG(len,pts){
  /* as the Burgundy atlas draws it, at one vertical exaggeration for every domaine: ×2, as Burgundy
     (the northern slopes are steep; in the flatter south the drawing is capped, below) */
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
   +`<figcaption>${drop.toFixed(drop<10?1:0)} m of fall over ${len} m (about ${grade}%) across the domaine's largest block of vines, top to bottom. Heights ×${ex===EX?EX+", the same for every domaine":ex.toFixed(1)}.</figcaption></figure>`;
}
const ASP=a=>a==null?"flat":["north","north-east","east","south-east","south","south-west","west","north-west"][Math.round(a/45)%8];
function infoCh(ci){
  const c=CH[ci], a=APPS[c.a];
  let h=`<h3>${H(c.n)}</h3><p class="sub">${H(a.n)} · ${H(REG[REGI[a.r]][1])}</p><p><span class="badge" title="${H(TIERX[c.c]||"")}">${H(CLS[c.c]||"")}</span> <small class="note">${H(TIERX[c.c]||"")} (our view)</small></p>`+wineBlock(c);
  h+=`<h5>The bodega</h5><p class="note">${H(c.note)}</p><dl class="facts"><dt>Vineyards</dt><dd>${c.ha?`about ${fmt(c.ha)} ha of its own <small class="note">(published figure, rounded)</small>`:"buys most of its grapes"}</dd>`
   +`<dt>Winery</dt><dd>${c.approx?`in ${H(c.town)} <small class="note">(not found on the map, shown at the village)</small>`:`${H(c.town)} <small class="note">(OpenStreetMap place "${H(c.wn)}")</small>`}</dd></dl>`;
  h+=`<p class="note"><span class="conf c-x">plots not public</span> Spain publishes no register of vineyard owners, so its vines are not drawn.</p>`;
  if(c.vs.length) h+=`<h5>Its Viñedos Singulares</h5>`+vsList(c.vs);
  const t=c.ter;
  if(t){ h+=`<h5>Lie of the land round the winery</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average, falling to the ${ASP(t.asp)}</dd><dt>Block</dt><dd>${c.blk} ha</dd></dl>`;
    if(t.prof) h+=profileSVG(t.prof.len,t.prof.pts);
    h+=`<p class="note">The largest block of mapped vineyard within 1.5 km of the winery, which is not necessarily the bodega's own.</p>`; }
  h+=`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-fly="${ci}">Zoom to the winery</button> · <button type="button" class="tlink" data-app="${c.a}">All of ${H(a.n)}</button></p>`;
  mapInfo.innerHTML=h;
}
mapInfo.addEventListener("click",e=>{
  const k=e.target.closest("[data-ch]"); if(k){ pin(+k.dataset.ch,true); return; }
  const f=e.target.closest("[data-fly]"); if(f){ const c=CH[+f.dataset.fly]; if(c.bb) setVB(fitBox(c.bb,.35),true); return; }
  const vv=e.target.closest("[data-vsgo]"); if(vv){ const V=VS[+vv.dataset.vsgo]; openApp(V.a,true); return; }
  const fa=e.target.closest("[data-flyall]"); if(fa){ const c=CH[+fa.dataset.flyall]; S.app=null; S.reg=null; classes(); infoCh(+fa.dataset.flyall); setVB(fitBox(c.bba,.2),true); return; }
  const ap=e.target.closest("[data-app]"); if(ap){ openApp(+ap.dataset.app,true); return; }
  const r=e.target.closest("[data-reg]"); if(r){ openReg(r.dataset.reg,true); return; }
});
mapInfo.addEventListener("mouseover",e=>{ const k=e.target.closest("li[data-ch]"); svgMap.querySelectorAll(".chp.hov").forEach(p=>p.classList.remove("hov"));
  if(k) svgMap.querySelectorAll(`.chp[data-ch="${k.dataset.ch}"]`).forEach(p=>p.classList.add("hov")); });
/* ---------- chips and legend ---------- */
$("#regChips").insertAdjacentHTML("beforeend",REG.map(([k,n])=>`<button class="chip" type="button" data-reg="${k}" aria-pressed="false">${H(n)}</button>`).join(""));
$("#regChips").addEventListener("click",e=>{ const b=e.target.closest("[data-reg]"); if(!b) return; if(S.reg===b.dataset.reg&&S.app===null&&S.sel===null) goHome(); else openReg(b.dataset.reg,true); });
function buildAppChips(){ const el=$("#appChips"); const list=APPS.map((a,i)=>[a,i]).filter(([a])=>S.reg===null||a.r===S.reg);
  el.innerHTML=list.map(([a,i])=>{ const nb=CH.filter(c=>c.a===i).length, nv=VS.filter(v=>v.a===i).length; if(!nb&&!nv&&S.app!==i) return ""; return `<button class="chip" type="button" data-app="${i}" aria-pressed="${S.app===i}" title="${nb} bodega${nb===1?"":"s"}, ${nv} Viñedo${nv===1?"":"s"} Singular${nv===1?"":"es"}">${H(a.n)}<span class="ha">${nb?nb+"●":""}${nb&&nv?" ":""}${nv?nv+"◆":""}</span></button>`; }).join(""); }
$("#appChips").addEventListener("click",e=>{ const b=e.target.closest("[data-app]"); if(!b) return; const ai=+b.dataset.app; if(S.app===ai&&S.sel===null) openReg(APPS[ai].r,true); else openApp(ai,true); });
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{ S.mode=b.dataset.mode; classes(); if(S.sel!==null) infoCh(S.sel); else if(S.app!==null) infoApp(S.app); });
if($("#geoTog")) $("#geoTog").onclick=()=>{ S.geo=!S.geo; classes(); };
function legend(){ const el=$("#mapLeg");
  el.innerHTML=`<li><span class="swatch dot k1"></span>Benchmark house or top estate</li><li><span class="swatch dot"></span>Other bodegas (at the winery)</li><li><span class="swatch dia"></span>Viñedo Singular, placed in its village</li><li><span class="swatch" style="background:repeating-linear-gradient(45deg,var(--unk) 0 1.5px,transparent 1.5px 4px);outline:1px solid var(--line-2)"></span>Vineyard (OpenStreetMap), owner not public</li><li><span class="swatch" style="background:var(--g-r);opacity:.45"></span>Village area, shaded by the wines it makes</li>`; }
/* ---------- vintages ---------- */
function band(s){ const n=parseInt(s,10); if(!n) return "vb0"; return n>=97?"vb5":n>=94?"vb4":n>=91?"vb3":n>=88?"vb2":n>=85?"vb1":"vb0"; }
/* ---------- the domaine list ---------- */
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>{ APPS.forEach((a,ai)=>{ if(a.r!==rk) return; const cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].ha-p[0].ha));
    if(!cs.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")}${c.vs.length?` · ${c.vs.length} Viñedo${c.vs.length>1?"s":""} Singular${c.vs.length>1?"es":""}`:""}</span><span class="ch">${c.ha?"≈"+fmt(c.ha)+" ha":"–"}</span><span></span></button>`).join("")+`</div>`; }); });
  $("#clist").innerHTML=h; }
/* v23: a row opens the domaine's panel in a drawer at the side, where you are; the map follows behind */
document.body.insertAdjacentHTML("beforeend",`<div class="scrim" id="scrim"></div><aside class="drawer" id="cdrawer" role="dialog" aria-modal="true" aria-label="Domaine" aria-hidden="true"><div class="dw-hd"><button type="button" class="chip" id="dwMap">Show on the map</button><button type="button" class="dw-x" id="dwX" aria-label="Close">×</button></div><div class="dw-body mapinfo" id="dwBody"></div></aside>`);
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
VS.forEach((v,i)=>IDX.push({t:"vs",i,n:v.n,s:"Viñedo Singular · "+APPS[v.a].n}));
IDX.forEach(x=>x.f=F(x.n));
const XA=(typeof XIDXS!=="undefined"?XIDXS:[]).map(([tab,name,list])=>({tab,name,list:list.map(x=>({x,f:F(x[2])}))}));
const XLAB={v:"village",c:"",d:"domaine",pl:""};
function search(){ const q=F($("#q").value), el=$("#results"); $("#qclr").hidden=!$("#q").value; if(q.length<2){ el.hidden=true; el.innerHTML=""; return; }
  const hits=IDX.filter(x=>x.f.includes(q)).sort((a,b)=>(a.f.indexOf(q)?1:0)-(b.f.indexOf(q)?1:0)||a.f.length-b.f.length).slice(0,14);
  let h=`<div class="rh">In the ${H(PG.title)}</div><div class="rl">`+(hits.length?hits.map(x=>`<button type="button" data-hit="${IDX.indexOf(x)}">${H(x.n)}<small>${H(x.s)}</small></button>`).join(""):`<span class="none">Nothing here by that name.</span>`)+`</div>`;
  XA.forEach((A,ai)=>{ const xs=A.list.filter(o=>o.f.includes(q)).sort((a,b)=>(a.f.indexOf(q)?1:0)-(b.f.indexOf(q)?1:0)||a.f.length-b.f.length);
    if(!xs.length) return; const top=xs.slice(0,8);
    h+=`<div class="rh" style="margin-top:8px">Also in the ${H(A.name)}${xs.length>top.length?` (${xs.length}, best ${top.length} shown)`:""}</div><div class="rl">`+top.map(o=>`<button type="button" data-x="${ai}~${A.list.indexOf(o)}">${H(o.x[2])}<small>${H(o.x[3]||XLAB[o.x[0]]||"")}</small></button>`).join("")+`</div>`; });
  el.innerHTML=h; el.hidden=false; }
$("#q").addEventListener("input",search);
$("#q").addEventListener("keydown",e=>{ if(e.key==="Enter"){ const b=$("#results [data-hit],#results [data-x]"); if(b){ e.preventDefault(); b.click(); } } else if(e.key==="Escape"){ $("#q").value=""; search(); } }); $("#qclr").onclick=()=>{ $("#q").value=""; search(); $("#q").focus(); };
$("#results").addEventListener("click",e=>{ const b=e.target.closest("[data-hit]");
  if(b){ const x=IDX[+b.dataset.hit]; if(x.t==="ch") pin(x.i,true); else if(x.t==="ap") openApp(x.i,true); else if(x.t==="vs"){ const V=VS[x.i]; if(V.b.length) pin(V.b[0],true); else openApp(V.a,true); } else openReg(x.k,true); $("#results").hidden=true; $("#map").scrollIntoView({behavior:"smooth",block:"start"}); return; }
  const o=e.target.closest("[data-x]"); if(o){ const [ai,j]=o.dataset.x.split("~").map(Number), A=XA[ai], x=A.list[j].x, p=par();
    try{ if(x[0]==="d"){ if(p&&p.__goAtlas) p.__goAtlas(A.tab,x[2]); } else if(p&&p.__goPlace) p.__goPlace(A.tab,x[0],x[1],x[2]); }catch(err){} } });
/* ---------- links: #tab=rioja&place=rg~alavesa~Rioja Alavesa, ap~haro~Haro, ch~haro~Bodegas Muga ---------- */
function par(){ try{ return window.parent!==window?window.parent:null; }catch(e){ return null; } }
function placeNow(){ if(S.sel!==null){ const ai=S.app!==null&&(CH[S.sel].apps||[]).some(x=>x[0]===S.app)?S.app:CH[S.sel].a; return ["ch",APPS[ai].k,CH[S.sel].n]; } if(S.app!==null) return ["ap",APPS[S.app].k,APPS[S.app].n]; if(S.reg&&REGI[S.reg]!=null) return ["rg",S.reg,REG[REGI[S.reg]][1]]; return null; }
function sync(){ const p=par(); try{ if(p&&p.__setPlace) p.__setPlace(TAB,placeNow()); }catch(e){} }
window.__openPlace=(kind,slug,name)=>{
  if(kind==="ch"){ const i=CH.findIndex(c=>c.n===name)>=0?CH.findIndex(c=>c.n===name):CH.findIndex(c=>F(c.n)===F(name)); if(i<0) return false; const ai=APPS.findIndex(a=>a.k===slug); if(ai>=0&&(CH[i].apps||[]).some(x=>x[0]===ai)) S.app=ai; pin(i,true); return true; }
  if(kind==="ap"){ const i=APPS.findIndex(a=>a.k===slug); if(i<0) return false; openApp(i,true); return true; }
  if(kind==="rg"&&REGI[slug]!=null){ openReg(slug,true); return true; }
  return false; };
/* ---------- theme ---------- */
const reTheme=()=>{ paintOwners(); if(S.sel!==null) infoCh(S.sel); else if(S.app!==null) infoApp(S.app); if($("#cdrawer").classList.contains("open")) $("#dwBody").innerHTML=mapInfo.innerHTML; };
try{ matchMedia("(prefers-color-scheme: dark)").addEventListener("change",reTheme); }catch(e){}
try{ new MutationObserver(reTheme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]}); }catch(e){}
/* ---------- start ---------- */
buildMap(); setTS(); try{ new ResizeObserver(()=>{ setTS(); queueLabels(); }).observe(svgMap); }catch(e){}
/* v24: the base-map add-on (appended after this script) replaces applyVB; wrap its version too so the clamp holds */
setTimeout(()=>{ const a=window.applyVB; if(typeof a==="function"&&!a.__cl){ const f=function(v){ clampVB(v); return a(v); }; f.__cl=1; window.applyVB=f; } },0);
S.reg=null; vbCur=homeVB(); applyVB(vbCur); classes(); infoHome(); buildList();
