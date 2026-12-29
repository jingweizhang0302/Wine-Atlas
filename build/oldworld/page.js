/* Old World map page (France, Spain, Italy). Data: window.FRG (geometry, geo.py) and window.FRR (facts, regions.js + regions_es_it.js). */
(function(){
"use strict";
const G=window.FRG, R=window.FRR, NS="http://www.w3.org/2000/svg";
const svg=document.getElementById("map"), wrap=document.getElementById("wrap"), tip=document.getElementById("tip");
const pane=document.getElementById("pane"), pbody=document.getElementById("pbody");
/* draw order: big regions first so small ones sit on top */
const FR_ORDER=["languedoc","loire","southwest","champagne","provence","bordeaux","rhone","corsica","burgundy","alsace","auvergne","rhone_n","jura","beaujolais","bugey","savoie","chablis","lorraine"];
const ORDER=Object.keys(R).filter(k=>R[k].cc&&G.reg[k]).sort((a,b)=>G.reg[b].ha-G.reg[a].ha).concat(FR_ORDER);
const CC=k=>R[k].cc||"fr";
/* label placement: offset from the region's inner point (km), optional leader line */
const LBL={
  champagne:[0,-6],alsace:[24,-4,1],lorraine:[30,-16,1],chablis:[-34,-30,1],burgundy:[-40,14,1],beaujolais:[-50,8,1],
  jura:[36,-10,1],savoie:[40,-2,1],bugey:[16,34,1],rhone_n:[40,-6,1],rhone:[-6,-28,1],loire:[-20,-40],
  auvergne:[-40,40,1],bordeaux:[-6,0],southwest:[0,40],languedoc:[-10,32],provence:[30,30],corsica:[0,0]
};
const el=(n,a,p)=>{ const e=document.createElementNS(NS,n); for(const k in a) e.setAttribute(k,a[k]); if(p) p.appendChild(e); return e; };
const [fx,fy,fw,fh]=G.base.frame;
const HOME=[fx-30,fy-20,fw+60,fh+40];
let vb=HOME.slice(), sel=null;
/* layers */
const gRoot=el("g",{},svg);
el("rect",{x:fx-2000,y:fy-2000,width:fw+4000,height:fh+4000,fill:"transparent"},gRoot);
el("path",{id:"nb",d:G.base.nb},gRoot);
{ const [ix,iy,iw,ih]=G.base.inset; el("rect",{id:"inset",x:ix,y:iy,width:iw,height:ih,rx:6},gRoot); }
el("path",{id:"fr",d:G.base.france},gRoot);
el("path",{id:"adm",d:G.base.adm},gRoot);
const gReg=el("g",{id:"regs"},gRoot);
el("path",{id:"lakes",d:G.base.lakes},gRoot);
el("path",{id:"riv",d:G.base.riv},gRoot);
/* v35: national borders above regions, with a halo so they read over any fill */
el("path",{id:"borders-halo",d:G.base.borders},gRoot);
el("path",{id:"borders",d:G.base.borders},gRoot);
{ const gC=el("g",{id:"ctys"},gRoot); (G.base.countries||[]).forEach(([n,x,y])=>{ const t=el("text",{x,y,class:"cty-name"+(n==="FRANCE"||n==="SPAIN"||n==="ITALY"?"":" minor"),"text-anchor":"middle"},gC); t.textContent=n; }); }
const gCity=el("g",{},gRoot), gLead=el("g",{},gRoot), gLbl=el("g",{},gRoot);
const paths={};
ORDER.forEach(k=>{ const r=G.reg[k], f=R[k]; if(!r||!f) return;
  const p=el("path",{d:r.d,class:"rg",fill:f.col,"data-k":k,"fill-rule":"evenodd"},gReg); paths[k]=p; });
G.base.cities.forEach(([n,x,y,rank])=>{ const g=el("g",{class:"city r"+rank},gCity);
  el("circle",{cx:x,cy:y,class:rank===1?"big":""},g);
  const t=el("text",{x,y,dx:"0.45em",dy:"0.35em"},g); t.textContent=n; });
/* a region gets the TAB mark only once its tab is in the atlas shell (unpublished tabs stay unmarked) */
const _tabOk={};
function hasTab(k){ const t=R[k]&&R[k].tab; if(!t) return false; if(!(t in _tabOk)) _tabOk[t]=tabExists(t); return _tabOk[t]; }
const LBLS=[];
ORDER.forEach(k=>{ const r=G.reg[k], f=R[k], o=LBL[k]||[0,0]; if(!r||!f) return;
  const ln=o[2]?el("line",{x1:r.c[0],y1:r.c[1],class:"lead"},gLead):null;
  const t=el("text",{class:"lbl"+(["lorraine","chablis","bugey","jura","savoie","beaujolais","rhone_n","auvergne"].includes(k)?" small":""),"text-anchor":o[0]<-10?"end":o[0]>10?"start":"middle","data-k":k},gLbl);
  t.textContent=f.name;
  if(hasTab(k)){ const s=el("tspan",{class:"tag",dx:"4"},t); s.textContent="TAB"; }
  LBLS.push([t,ln,r.c,o,k]);
});
/* label offsets are in screen pixels, so names keep their distance from the region at any zoom */
/* a name shows once its region is big enough on screen (France's small regions appear as you zoom in) */
const SIZE={}; function sizeOf(q){ if(SIZE[q]==null){ const b=paths[q].getBBox(); SIZE[q]=Math.max(b.width,b.height); } return SIZE[q]; }
let lastK=null;
/* place names; drop any that would overlap a name already placed (selected, then tabbed, then larger regions first) */
function placeLabels(k){ if(lastK&&Math.abs(k/lastK-1)<0.004&&!placeLabels.force) return; lastK=k; placeLabels.force=false;
  const pri=q=>(q===sel?3e9:0)+(R[q].tab?1e9:0)+sizeOf(q);
  const L=LBLS.slice().sort((A,B)=>pri(B[4])-pri(A[4])), boxes=[];
  L.forEach(([t,ln,c,o,q])=>{ let on=q===sel||sizeOf(q)/k>=(CC(q)==="fr"?14:24);
    if(on){ const x=c[0]+o[0]*k, y=c[1]+o[1]*k; t.setAttribute("x",x); t.setAttribute("y",y); t.style.display="";
      const b=t.getBBox(), pad=3*k, r=[b.x-pad,b.y-pad,b.x+b.width+pad,b.y+b.height+pad];
      if(q!==sel&&boxes.some(s=>r[0]<s[2]&&r[2]>s[0]&&r[1]<s[3]&&r[3]>s[1])) on=false; else boxes.push(r);
      if(on&&ln){ ln.setAttribute("x2",x+(o[0]>0?-3:o[0]<0?3:0)*k); ln.setAttribute("y2",y-4*k); } }
    t.style.display=on?"":"none"; if(ln) ln.style.display=on?"":"none"; });
  /* v37: a town name under a region name is hidden (region names win), so the two never overlap */
  gCity.querySelectorAll("g.city").forEach(g=>{ g.style.visibility=""; const t=g.querySelector("text"); if(!t||getComputedStyle(g).display==="none") return;
    const b=t.getBBox(); if(!b.width) return;
    if(boxes.some(s=>b.x<s[2]&&b.x+b.width>s[0]&&b.y<s[3]&&b.y+b.height>s[1])) g.style.visibility="hidden"; }); }
/* viewBox */
function aspectFit(v){ const W=wrap.clientWidth||1, H=wrap.clientHeight||1, a=W/H; let [x,y,w,h]=v;
  if(w/h>a){ const nh=w/a; y-=(nh-h)/2; h=nh; } else { const nw=h*a; x-=(nw-w)/2; w=nw; } return [x,y,w,h]; }
function apply(){ const v=vb; svg.setAttribute("viewBox",v.join(" "));
  const k=v[2]/(wrap.clientWidth||1); svg.style.setProperty("--k",k.toFixed(4)); placeLabels(k);
  svg.classList.toggle("z1", v[2]<HOME[2]*0.6); svg.classList.toggle("z2", v[2]<HOME[2]*0.3); }
function home(){ vb=clamp(aspectFit(HOME)); apply(); }
function clamp(v){ let [x,y,w,h]=v; const maxW=aspectFit(HOME)[2]*1.4, minW=40;
  if(w>maxW){ const s=maxW/w; x+=w*(1-s)/2; y+=h*(1-s)/2; w*=s; h*=s; }
  if(w<minW){ const s=minW/w; x+=w*(1-s)/2; y+=h*(1-s)/2; w*=s; h*=s; }
  x=Math.min(Math.max(x,fx-w*0.7),fx+fw-w*0.3); y=Math.min(Math.max(y,fy-h*0.7),fy+fh-h*0.3);
  /* v36: and never past the land data (base.cover): shrink a view bigger than it, then keep it inside */
  const C=G.base.cover; if(C){ const s=Math.min(1,(C[2]-C[0])/w,(C[3]-C[1])/h); if(s<1){ x+=w*(1-s)/2; y+=h*(1-s)/2; w*=s; h*=s; }
    x=Math.min(Math.max(x,C[0]),C[2]-w); y=Math.min(Math.max(y,C[1]),C[3]-h); }
  return [x,y,w,h]; }
function zoomAt(f,px,py){ const r=wrap.getBoundingClientRect(); const ux=(px-r.left)/r.width, uy=(py-r.top)/r.height;
  const [x,y,w,h]=vb, nw=w*f, nh=h*f; vb=clamp([x+(w-nw)*ux,y+(h-nh)*uy,nw,nh]); apply(); }
let anim=null;
function flyTo(t){ t=clamp(aspectFit(t)); const s=vb.slice(), D=420; let t0=null; cancelAnimationFrame(anim);
  const step=n=>{ if(t0===null) t0=n; let u=Math.max(0,Math.min(1,(n-t0)/D)); u=1-Math.pow(1-u,3); vb=s.map((v,i)=>v+(t[i]-v)*u); apply(); if(u<1) anim=requestAnimationFrame(step); };
  anim=requestAnimationFrame(step); }
/* pointer: pan, pinch, click */
const pts=new Map(); let moved=0, last=null, pinch0=null;
wrap.addEventListener("pointerdown",e=>{ if(e.target.closest(".zbtn,.nv-open")) return; wrap.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]); moved=0; last=[e.clientX,e.clientY];
  if(pts.size===2){ const [a,b]=[...pts.values()]; pinch0={d:Math.hypot(a[0]-b[0],a[1]-b[1]),vb:vb.slice(),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]}; } });
wrap.addEventListener("pointermove",e=>{
  if(!pts.has(e.pointerId)){ hover(e); return; }
  pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2&&pinch0){ const [a,b]=[...pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if(d<10) return;
    vb=pinch0.vb.slice(); zoomAt(pinch0.d/d,pinch0.m[0],pinch0.m[1]); moved=99; return; }
  const dx=e.clientX-last[0], dy=e.clientY-last[1]; last=[e.clientX,e.clientY]; moved+=Math.abs(dx)+Math.abs(dy);
  if(moved>4){ wrap.classList.add("drag"); tip.style.display="none"; const k=vb[2]/wrap.clientWidth; vb=clamp([vb[0]-dx*k,vb[1]-dy*k,vb[2],vb[3]]); apply(); } });
const up=e=>{ const was=pts.has(e.pointerId); pts.delete(e.pointerId); if(pts.size<2) pinch0=null; wrap.classList.remove("drag");
  if(was&&e.type==="pointerup"&&moved<=4&&pts.size===0){ const t=document.elementFromPoint(e.clientX,e.clientY), k=t&&t.closest&&t.closest("[data-k]"); select(k?k.getAttribute("data-k"):null,false); } };
wrap.addEventListener("pointerup",up); wrap.addEventListener("pointercancel",up);
wrap.addEventListener("pointerleave",()=>{ tip.style.display="none"; });
wrap.addEventListener("wheel",e=>{ e.preventDefault(); zoomAt(Math.exp(e.deltaY*(e.ctrlKey?0.01:0.0022)),e.clientX,e.clientY); },{passive:false});
wrap.addEventListener("dblclick",e=>{ e.preventDefault(); zoomAt(0.5,e.clientX,e.clientY); });
document.getElementById("zin").onclick=()=>{ const r=wrap.getBoundingClientRect(); zoomAt(0.6,r.left+r.width/2,r.top+r.height/2); };
document.getElementById("zout").onclick=()=>{ const r=wrap.getBoundingClientRect(); zoomAt(1/0.6,r.left+r.width/2,r.top+r.height/2); };
document.getElementById("zhome").onclick=()=>flyTo(HOME);
function hover(e){ const t=e.target.closest&&e.target.closest("[data-k]");
  if(!t){ tip.style.display="none"; return; } const k=t.getAttribute("data-k"), r=wrap.getBoundingClientRect();
  tip.textContent=R[k].name+(hasTab(k)?" · has its own tab":""); tip.style.display="block";
  tip.style.left=Math.min(e.clientX-r.left+12,r.width-tip.offsetWidth-6)+"px"; tip.style.top=(e.clientY-r.top+14)+"px"; }
/* region navigation: a left pane with one collapsible section per country (v38) */
const chips=document.getElementById("rlist"), body=document.getElementById("body");
const CHIP_FR=["champagne","alsace","lorraine","chablis","burgundy","beaujolais","jura","savoie","bugey","rhone_n","rhone","loire","auvergne","bordeaux","southwest","languedoc","provence","corsica"];
const CHIP=CHIP_FR.concat(Object.keys(R).filter(k=>R[k].cc==="es"),Object.keys(R).filter(k=>R[k].cc==="it"));
const CNAME={fr:"France",es:"Spain",it:"Italy"};
const TABNAME={burgundy:"Burgundy",chablis:"Chablis",bordeaux:"Bordeaux",rhone:"Rhône",nrhone:"Northern Rhône",srhone:"Southern Rhône",loire:"Loire Valley",jura:"Jura",piedmont:"Piedmont",rioja:"Rioja"};
const PHONE=()=>matchMedia("(max-width:820px)").matches;
const store={ get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} } };
const shut=store.get("ow-nav-collapsed2",{});   /* which sections the viewer has folded, by group:country */
const secH={};
/* CC-014: the pane has two groups, regions with their own tab first, then the regions on this map only,
   each grouped by country. In the first group the name zooms to the region and opens its overview here,
   and the TAB button beside it goes straight to the region's tab (the top bar no longer has region tabs). */
const GRP=k=>hasTab(k)?"tab":"map";
const GNAME={tab:"With their own tab",map:"On this map only"};
function setOpen(id,open){ const h=secH[id]; h.setAttribute("aria-expanded",String(open)); shut[id]=!open; store.set("ow-nav-collapsed2",shut); }
["tab","map"].forEach(g=>{ const gk=CHIP.filter(k=>GRP(k)===g); if(!gk.length) return;
  const gh=document.createElement("div"); gh.className="grp-h"; gh.dataset.g=g; gh.textContent=GNAME[g]; chips.appendChild(gh);
  ["fr","es","it"].forEach(c=>{ const keys=gk.filter(k=>CC(k)===c); if(!keys.length) return; const id=g+":"+c;
  const sec=document.createElement("section"); sec.className="cty-sec"; sec.dataset.c=c; sec.dataset.g=g;
  const h=document.createElement("button"); h.className="cty-h"; h.dataset.c=c; h.dataset.g=g; h.setAttribute("aria-expanded",String(!shut[id])); h.setAttribute("aria-controls","rl-"+g+"-"+c);
  h.innerHTML='<span class="chev" aria-hidden="true">▾</span>'+CNAME[c]+'<span class="n">'+keys.length+'</span>';
  /* opening a country also shows it on the map; closing it just folds the list */
  h.onclick=()=>{ const open=h.getAttribute("aria-expanded")!=="true"; setOpen(id,open); if(open){ select(null); flyTo(G.base.boxes[c]); } };
  const ul=document.createElement("ul"); ul.id="rl-"+g+"-"+c;
  keys.forEach(k=>{ const f=R[k], li=document.createElement("li"), b=document.createElement("button"); b.className="chip"; b.dataset.k=k; b.setAttribute("aria-pressed","false");
    b.innerHTML='<i style="background:'+f.col+'"></i><span>'+f.name+'</span>';
    b.onclick=()=>{ select(sel===k?null:k,true); if(PHONE()) navShow(false); }; li.appendChild(b);
    if(g==="tab"){ const t=document.createElement("button"); t.className="tb"; t.dataset.open=k; t.textContent="TAB ↗";
      t.title="Open the "+(TABNAME[f.tab]||f.name)+" tab"; t.setAttribute("aria-label",t.title);
      t.onclick=e=>{ e.stopPropagation(); openTab(k); }; li.appendChild(t); li.className="has-tab"; }
    ul.appendChild(li); });
  sec.append(h,ul); chips.appendChild(sec); secH[id]=h; }); });
document.getElementById("nvall").onclick=()=>{ select(null); flyTo(HOME); };
/* the whole pane can be hidden too; on phones it starts hidden and slides over the map */
function navShow(on){ body.classList.toggle("nv-closed",!on); if(!PHONE()) store.set("ow-nav-hidden",!on);
}
body.classList.toggle("nv-closed",PHONE()||store.get("ow-nav-hidden",false));
document.getElementById("nvx").onclick=()=>navShow(false);
document.getElementById("nvopen").onclick=()=>navShow(true);
document.getElementById("nvscrim").onclick=()=>navShow(false);
/* links to other tabs */
/* CC-014: region tabs have no top-bar button any more, so ask the shell which tabs exist (__hasTab);
   the nav-button test is kept for a shell without it (the checker's stand-in shell) */
function tabExists(t){ try{ const P=window.parent; if(typeof P.__hasTab==="function") return !!P.__hasTab(t); return !!P.document.querySelector('nav [data-tab="'+t+'"]'); }catch(e){ return false; } }
function openTab(k){ const f=R[k], P=window.parent;
  try{ if(f.place&&P.__goPlace){ P.__goPlace(f.tab,f.place[0],f.place[1],f.place[2]); return; } if(P.__showTab){ P.__showTab(f.tab); return; } }catch(e){}
  if(window.parent===window) location.href=f.tab+".html"; }   /* CC-032: inside the tab bar never load another tab's page into this frame */
/* grape colour for the "Main grapes" chips, by the wine it makes in that region: white, red, or both.
   Grey and pink-skinned grapes (Pinot Gris, Gewürztraminer) make white wine, so they count as white. */
const RED=new Set("Aglianico|Barbera|Bobal|Cabernet Franc|Cabernet Sauvignon|Callet|Cannonau|Carignan|Carignano|Cariñena|Cariñena (Samsó)|Cesanese|Cinsault|Corvina|Croatina (Bonarda)|Dolcetto|Fer Servadou|Frappato|Fumin|Gaglioppo|Gamay|Garnacha|Garnacha Tintorera|Graciano|Grenache|Hondarrabi Beltza|Lacrima|Lagrein|Lambrusco|Listán Negro|Magliocco|Malbec (Côt)|Manto Negro|Mazuelo|Mencía|Merlot|Monastrell|Mondeuse|Monica|Montepulciano|Mourvèdre|Nebbiolo|Nebbiolo (Chiavennasca)|Nebbiolo (Picotendro)|Negramoll|Negroamaro|Nerello Mascalese|Nero d'Avola|Nero di Troia|Nielluccio|Négrette|Petit Rouge|Petit Verdot|Piedirosso|Pinot Meunier|Pinot Nero|Pinot Noir|Poulsard|Primitivo|Refosco|Rondinella|Rossese|Sagrantino|Sangiovese|Schiava|Sciaccarellu|Syrah|Tannat|Tempranillo|Tempranillo (Cencibel)|Tempranillo (Ull de Llebre)|Teroldego|Tibouren|Tintilia|Trousseau".split("|"));
/* "both": in that region the grape goes into white wine as well as red, e.g. Champagne's Pinots in
   blanc de noirs and still red Coteaux Champenois; Pinot Noir in Crémant d'Alsace and du Jura; Pinot Nero in Franciacorta */
const BOTH_IN={champagne:["Pinot Noir","Pinot Meunier"],alsace:["Pinot Noir"],jura:["Pinot Noir"],it_lombardia:["Pinot Nero"]};
const gcol=(g,k)=>(BOTH_IN[k]||[]).includes(g)?"b":RED.has(g)?"r":"w";
const GLEG='<div class="gleg"><span><i class="gd w"></i>White</span><span><i class="gd r"></i>Red</span><span><i class="gd b"></i>Both white and red wine here</span></div>';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function emptyPane(){ pbody.innerHTML='<div class="empty"><h2>The Old World</h2><p>The wine regions of France, Spain and Italy. Click a region on the map, or pick one from the list on the left, to see its grapes, styles and best-known appellations. Open a country in the list to zoom to it, or fold it away.</p><p>The regions with their own detailed atlas tab are listed first in the pane on the left; press <b style="color:var(--accent-ink)">TAB ↗</b> beside one to open its tab, or its name to see it here:</p><ul>'+
  CHIP.filter(hasTab).map(k=>'<li>'+esc(R[k].name)+'</li>').join("")+'</ul><p>Burgundy is shown in two parts, as in the atlas: Chablis on its own, and the rest of Burgundy.</p></div>'; const e=pbody.querySelector(".empty"); e.insertBefore(mcSlot("owhome"),e.children[2]); mcFill(); }
function render(k){ const f=R[k];
  let go="";
  if(f.tab){ const ok=tabExists(f.tab);
    go=ok?'<button class="go" id="go">Open the '+esc(TABNAME[f.tab]||f.name)+' tab'+(f.place?'<span>'+esc(f.place[2])+'</span>':'<span>Detailed map, vineyards and producers</span>')+'</button>'
         :'<div class="go off">'+esc(TABNAME[f.tab]||f.name)+' tab<span>Being built; the link will appear here once the tab is in the atlas.</span></div>'; }
  pbody.innerHTML='<div class="pane-hd"><i class="sw" style="background:'+f.col+'"></i><div><h2>'+esc(f.name)+'</h2><div class="sub">'+esc(f.sub)+'</div></div></div>'+go+
    '<p class="blurb">'+esc(f.blurb)+'</p><dl>'+
    '<div><dt>Main grapes</dt><dd><div class="tags">'+f.grapes.map(g=>{ const c=gcol(g,k); return '<b class="g'+c+'" title="'+(c==="r"?"Used for red wine here":c==="b"?"Used for both white and red wine here":"Used for white wine here")+'"><i class="gd '+c+'"></i>'+esc(g)+'</b>'; }).join("")+'</div>'+GLEG+'</dd></div>'+
    '<div><dt>Styles</dt><dd>'+esc(f.styles)+'</dd></div>'+
    (f.areas?'<div><dt>Districts</dt><dd>'+f.areas.map(esc).join(" · ")+'</dd></div>':'')+
    '<div><dt>Appellations to know</dt><dd>'+f.aocs.map(a=>'<span class="nw">'+esc(a)+'</span>').join(" · ")+'</dd></div>'+
    (f.ha?'<div><dt>Under vine</dt><dd>'+esc(f.ha)+'</dd></div>':'')+'</dl>'+
    '<p class="foot">'+(f.note?esc(f.note)+' ':'')+'Vineyard area is a rounded, approximate figure. '+(CC(k)==="fr"?'The coloured area on the map covers '+G.reg[k].n+' communes named in the region\'s AOC areas.':'The coloured area on the map is the land inside '+G.reg[k].n+' protected designations of origin ('+(CC(k)==="es"?'DO, DOCa and Vino de Pago':'DOC and DOCG')+'), cut at the regional border, from the EU wine PDO inventory.')+'</p>';
  pbody.querySelector(".blurb").before(mcSlot("ow~"+k)); mcFill();
  const g=document.getElementById("go"); if(g) g.onclick=()=>openTab(k); }
/* "In your cellar" (CC-037): build/cellar_map.js fills these slots and draws the markers through window.__ow */
function mcSlot(key){ const d=document.createElement("div"); d.className="mycel-slot"; d.dataset.mc=key; return d; }
function mcFill(){ if(window.__cellarMap) window.__cellarMap.fill(); }
function bboxOf(k){ const b=paths[k].getBBox(); return [b.x,b.y,b.width,b.height]; }
function select(k,fly){
  sel=k||null; svg.classList.toggle("has-sel",!!sel); placeLabels.force=true; lastK=null;
  try{ if(window.parent.__setPlace) window.parent.__setPlace("oldworld",sel?["rg",sel,R[sel].name]:null); }catch(e){}
  Object.keys(paths).forEach(q=>paths[q].classList.toggle("sel",q===sel));
  chips.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",String(c.dataset.k===sel)));
  if(sel){ gReg.appendChild(paths[sel]); render(sel); pane.classList.add("open"); pane.scrollTop=0;
    { const c=chips.querySelector('[data-k="'+sel+'"]'), cc=GRP(sel)+":"+CC(sel); if(secH[cc]&&secH[cc].getAttribute("aria-expanded")!=="true") setOpen(cc,true);
      if(c){ const r=c.getBoundingClientRect(), q=chips.getBoundingClientRect(); if(r.top<q.top+40||r.bottom>q.bottom) chips.scrollTo({top:chips.scrollTop+r.top-q.top-q.height/2+r.height/2,behavior:"smooth"}); } }
    if(fly){ const [x,y,w,h]=bboxOf(sel), m=Math.max(w,h)*0.6+40;
      /* on a phone the pane covers the lower part of the map: fit the region into the part left visible */
      const over=matchMedia("(max-width:820px)").matches, vis=over?Math.max(0.35,1-pane.offsetHeight/wrap.clientHeight):1;
      const t=aspectFit([x-m,y-m,w+2*m,(h+2*m)/vis]); if(vis<1) t[1]=y-m;
      flyTo(t); }
  } else { emptyPane(); pane.classList.remove("open"); ORDER.forEach(q=>paths[q]&&gReg.appendChild(paths[q])); }
}
document.getElementById("px").onclick=()=>select(null);
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&sel) select(null); });
window.addEventListener("resize",()=>{ if(!wrap.clientWidth||!wrap.clientHeight) return; vb=clamp(aspectFit(vb)); apply(); });
/* the map pane changes width when the region list is hidden or shown */
if(window.ResizeObserver) new ResizeObserver(()=>{ if(!wrap.clientWidth||!wrap.clientHeight) return; vb=clamp(aspectFit(vb)); apply(); }).observe(wrap);
/* links from the shell: #tab=oldworld&place=rg~<key>~<name> */
window.__openPlace=(kind,slug)=>{ if(R[slug]) select(slug,true); };
emptyPane(); home();
window.__ow={svg,wrap,select,fly:flyTo,name:k=>R[k]?R[k].name:k,centre:k=>G.reg[k]&&G.reg[k].c,
  fit:b=>{ const w=b[2]-b[0], h=b[3]-b[1], m=Math.max(w,h)*0.35+20; return clamp(aspectFit([b[0]-m,b[1]-m,w+2*m,h+2*m])); }};
})();
