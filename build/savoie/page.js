/* ===== Savoie Atlas (CC-042, Dec 2026) =====
   Sectors -> crus -> producers. The crus are drawn round the vineyard mapped in their official villages and
   the producers are dots at their wineries (no plots: see build/savoie/data.py). Uses build/region_core.js
   for the shared map, drawer, search and deep-link logic; wines and grapes per cru come from appinfo_data.js. */
initRegionData(SAV,{tab:"savoie",fitAspect:true,metricZoom:true,multireg:true,minW:2.5,coverFallback:[-390,-243,1244,1396]});
MAXW=HOME[2]*1.3;

const CLS={L:"Cult grower",T:"Leading estate",E:"Family estate",H:"Wine house",F:"Co-operative"}, CLSS=CLS;
const CORD={L:0,T:1,E:2,H:3,F:4}, KEY1=new Set(["L","T"]);
const TIER={cult:"Cult wine",top:"Leading estate",ref:"Benchmark",cl:"Classic estate",val:"Good value",big:"Large producer"};
const SAME={Ttop:1,Lcult:1,Hbig:1,Fbig:1,Ecl:1};
const TIERX={cult:"Sought-after and allocated; prices far above the rest of the region",top:"One of Savoie's leading producers",ref:"A reference producer for its cru",cl:"A classic family estate",val:"A reliable wine for the price",big:"A large house or co-operative"};
const WINES=(window.APPINFO||{}).savoie||{}, stOf=k=>{ const s=((WINES[k]||{}).st||"w").replace("p",""); return s.length>1?"m":s; };
function short(n){ return n.replace(/^(Domaine|Maison) (des |du |de la |de l'|de )?/,"").replace(/ \(.*\)$/,""); }
const lab=c=>c.lab||short(c.n);
function paintOwners(){}
function setTS(){ const w=svgMap.getBoundingClientRect().width||600; svgMap.style.setProperty("--ts",(VBW/w).toFixed(4)); }
function declutter(){ regionDeclutter(); }
/* dots, stripes and labels keep their size on screen */
function sizeMarks(sc){ const px=v=>(v/sc).toFixed(4);
  svgMap.querySelectorAll("#gOwn .chp").forEach(c=>c.setAttribute("r",px(c.classList.contains("k1")?6.5:5)));
  const p=document.getElementById("stm"); if(p){ const u=5/sc; p.setAttribute("width",(2*u).toFixed(4)); p.setAttribute("height",u.toFixed(4));
    p.querySelectorAll("rect").forEach((r,i)=>{ r.setAttribute("x",(i*u).toFixed(4)); r.setAttribute("width",u.toFixed(4)); r.setAttribute("height",u.toFixed(4)); }); } }
const ctxApp=ci=>{ const c=CH[ci]; return S.app!==null&&c.apps.some(x=>x[0]===S.app)?S.app:c.a; };

function buildMap(){
  let h=`<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="1" height="1" patternTransform="rotate(45)"><rect id="hatchR" width=".3" height="1" fill="var(--unk)"/></pattern>`
   +`<pattern id="stm" patternUnits="userSpaceOnUse" width="2" height="1" patternTransform="rotate(-35)"><rect width="1" height="1" style="fill:var(--g-w)"/><rect x="1" width="1" height="1" style="fill:var(--g-r)"/></pattern></defs>`;
  h+=`<rect class="sky" x="-2000" y="-2000" width="5000" height="5000"/>`;
  const ord=APPS.map((a,i)=>i).sort((i,j)=>APPS[j].ha-APPS[i].ha);
  h+=`<g id="gReg">`+B.rg.map(r=>`<path class="rga" data-reg="${r.k}" d="${dpath(r.g)}"/>`).join("")+`</g>`;
  h+=`<g id="gAoc">`+ord.map(i=>`<path class="aoc w-${stOf(APPS[i].k)}" data-app="${i}" d="${dpath(APPS[i].g)}"/>`).join("")+`</g>`;
  h+=`<g id="gPlots"><g id="gUnk">`+Object.entries(B.unk).map(([k,s])=>`<path class="unk" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  const dots=CH.map((c,i)=>i).sort((i,j)=>KEY1.has(CH[i].c)-KEY1.has(CH[j].c));
  h+=`<g id="gOwn">`+dots.map(i=>`<circle class="chp bod${KEY1.has(CH[i].c)?" k1":""}" data-ch="${i}" cx="${CH[i].xy[0]}" cy="${CH[i].xy[1]}" r="1"/>`).join("")+`</g><g id="gSoil" style="display:none"></g>`;
  h+=`<g class="labs" id="gLabC">`+CH.map((c,i)=>`<text class="lc${KEY1.has(c.c)?" k1":""}" data-ch="${i}" x="${c.xy[0]}" y="${c.xy[1]}" dy="-0.9em" text-anchor="middle">${H(lab(c))}</text>`).join("")+`</g></g>`;
  h+=`<g class="labs" id="gLab">`+B.rg.map(r=>`<text class="lr" data-reg="${r.k}" x="${r.xy[0]}" y="${r.xy[1]}" text-anchor="middle">${H(r.n)}</text>`).join("")
    +APPS.map((a,i)=>`<text class="la" data-app="${i}" x="${a.lxy[0]}" y="${a.lxy[1]}" text-anchor="middle">${H(a.n)}</text>`).join("")+`</g>`;
  svgMap.innerHTML=h;
}
function tipText(t){ if(!t||!t.closest) return null;
  const c=t.closest(".chp"); if(c){ const C=CH[+c.dataset.ch]; return `<b>${H(C.n)}</b><small>${H(CLSS[C.c]||"")} · ${H(C.town)}${C.approx?" (village, winery not mapped)":""}</small>`; }
  const r=t.closest(".rga"); if(r&&r.dataset.reg!==S.reg){ const g=B.rg.find(x=>x.k===r.dataset.reg); return `<b>${H(g.n)}</b><small>click to see its crus</small>`; }
  const a=t.closest(".aoc"); if(a){ const A=APPS[+a.dataset.app]; return `<b>${H(A.n)}</b><small>${S.app===+a.dataset.app?"cru":"click to see the cru"} · ${fmt(A.mha)} ha of vines mapped</small>`; }
  return null; }
function classes(){
  const inReg=ai=>S.reg===null||APPS[ai].r===S.reg, inC=c=>S.reg===null||c.apps.some(x=>APPS[x[0]].r===S.reg);
  svgMap.querySelectorAll(".aoc").forEach(p=>{ const ai=+p.dataset.app; p.classList.toggle("on",S.app===ai); p.classList.toggle("dim",!inReg(ai)||(S.app!==null&&S.app!==ai)); });
  svgMap.querySelectorAll(".la").forEach(p=>{ const ai=+p.dataset.app; p.style.display=(S.reg!==null&&S.app===null&&inReg(ai))||S.app===ai?"":"none"; });
  svgMap.querySelectorAll(".rga").forEach(p=>p.classList.toggle("cur",p.dataset.reg===S.reg));
  const ak=S.app!==null?APPS[S.app].k:null;
  svgMap.querySelectorAll(".unk").forEach(p=>p.classList.toggle("off",ak!==null&&p.dataset.k!==ak));
  svgMap.querySelectorAll(".chp").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci], here=S.app===null||c.apps.some(x=>x[0]===S.app);
    p.classList.toggle("off",!here||!inC(c)); p.classList.toggle("sel",S.sel===ci); p.classList.toggle("dim",(S.sel!==null&&S.sel!==ci)||!inC(c)||!here); });
  svgMap.classList.toggle("lvl-home",S.reg===null); svgMap.classList.toggle("lvl-reg",S.reg!==null&&S.app===null); svgMap.classList.toggle("lvl-app",S.app!==null);
  svgMap.querySelectorAll(".lc").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci]; p.classList.toggle("sel",S.sel===ci); p.style.display=inC(c)&&(S.app===null||c.apps.some(x=>x[0]===S.app))?"":"none"; });
  document.querySelectorAll("#regChips [data-reg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.reg===(S.reg||""))));
  buildAppChips(); legend(); queueLabels();
  $("#mapBack").hidden=S.reg===null&&S.app===null&&S.sel===null;
  $("#mapTitle").textContent=S.app!==null?APPS[S.app].n+", mapped":S.reg?REG[REGI[S.reg]][1]+", mapped":"Savoie, mapped";
}
function goHome(){ S.reg=null; S.app=null; S.sel=null; classes(); setVB(homeVB(),true); infoHome(); sync(); }
/* a sector's view takes in all its wineries (one is by Lake Annecy), a cru's those within 4 km of its vines */
const withDots=(bx,f,m)=>uni([bx].concat(CH.filter(c=>f(c)&&c.xy[0]>=bx[0]-m&&c.xy[0]<=bx[2]+m&&c.xy[1]>=bx[1]-m&&c.xy[1]<=bx[3]+m).map(c=>[c.xy[0],c.xy[1],c.xy[0],c.xy[1]])));
function openReg(rk,animate){ S.reg=rk; S.app=null; S.sel=null; classes(); setVB(fitBox(withDots(regBox(rk),c=>APPS[c.a].r===rk,1e4),.05),animate); infoReg(rk); sync(); }
function openApp(ai,animate){ S.app=ai; S.reg=APPS[ai].r; S.sel=null; classes(); setVB(fitBox(withDots(appBox(ai),c=>c.a===ai,40),.08),animate); infoApp(ai); sync(); }
/* ai: the cru to show the producer in, for one that makes wine in several */
function pin(ci,fly,ai){ const c=CH[ci]; if(!c) return; S.sel=ci;
  if(ai!==undefined&&ai!==null&&c.apps.some(x=>x[0]===ai)) S.app=ai; else if(S.app===null||!c.apps.some(x=>x[0]===S.app)) S.app=c.a;
  S.reg=APPS[S.app].r; classes(); infoCh(ci); if(fly) setVB(fitBox(c.bb,.1),true); sync(); }
function unpin(){ const ai=S.app; S.sel=null; classes(); if(ai!==null) infoApp(ai); else infoHome(); sync(); }

const nIn=ai=>CH.filter(c=>c.apps.some(x=>x[0]===ai)).length, s1=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const appLi=i=>{ const a=APPS[i], n=nIn(i); return `<li data-app="${i}" style="cursor:pointer"><span class="sw" style="background:${stOf(a.k)==="m"?"linear-gradient(90deg,var(--g-w) 50%,var(--g-r) 50%)":`var(--g-${stOf(a.k)})`};opacity:.75"></span><span class="nm">${H(a.n)}${a.crus.length?` <small>with ${H(a.crus.join(", "))}</small>`:""} <small>${n?s1(n,"producer"):"no producer here yet"}</small></span><span class="ha">${fmt(a.mha)} ha</span></li>`; };
function infoHome(){
  const nv=APPS.reduce((s,a)=>s+a.mha,0);
  mapInfo.innerHTML=`<h3>Savoie</h3><p class="sub">${CH.length} producers · ${APPS.length} areas in ${REG.length} sectors · ${fmt(nv)} ha of vineyard mapped</p>`
   +`<p class="note">Small patches of vines on the warm lower slopes of the French Alps. About seven bottles in ten are white. Jacquère makes the light, fresh everyday whites; Altesse (sold as Roussette de Savoie) and Roussanne (here called Bergeron) the serious ones; Mondeuse is the great local red.</p>`
   +`<h5>Sectors</h5><ul class="key">`+B.rg.map(r=>`<li data-reg="${r.k}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(r.n)} <small>${s1(CH.filter(c=>APPS[c.a].r===r.k).length,"producer")}</small></span><span class="ha">${fmt(r.mha)} ha</span></li>`).join("")+`</ul>`
   +`<h5>How the names work</h5><p class="note"><b>Vin de Savoie</b> covers the region, and 16 villages or slopes may add their own name (Apremont, Chignin, Arbin and so on). <b>Roussette de Savoie</b> is Altesse only, with four crus of its own: Frangy, Marestel, Monterminod and Monthoux. <b>Seyssel</b> is a separate appellation. <b>Crémant de Savoie</b> is the sparkling wine, and <b>Vin des Allobroges</b> the looser regional label some of the best growers prefer.</p>`
   +`<h5>How to read it</h5><p class="note">Dots are producers at their wineries, not their vines. Green is vineyard mapped by OpenStreetMap. Cru outlines are approximate: drawn round the mapped vineyard of each cru's official villages.</p>`;
}
function infoReg(rk){ const r=B.rg.find(x=>x.k===rk), as=APPS.map((a,i)=>i).filter(i=>APPS[i].r===rk);
  mapInfo.innerHTML=`<h3>${H(r.n)}</h3><p class="sub">${s1(as.length,"area")} · ${s1(CH.filter(c=>APPS[c.a].r===rk).length,"producer")} · ${fmt(r.mha)} ha of vineyard mapped</p><p class="note">${H(r.tx)}</p><h5>${rk==="alpes"?"Vineyards":"Crus and areas"}</h5><ul class="key">`+as.map(appLi).join("")+`</ul>`; }
/* critics' scores: each one with the critic's name; Vinography scores out of 10, so its words are kept as published */
const yv=y=>typeof y==="number"?y:0;
const scLi=([y,wn,v,cr])=>`<li><span class="sy">${y}</span><span class="wn">${H(wn)} <small>${H(cr)}</small></span>${typeof v==="number"?`<b class="${sband(v)}">${v}</b>`:`<b title="${H(v)} out of 10">${H(v.replace(" to ","–").replace("about ","≈"))}<small>/10</small></b>`}</li>`;
const scAll=w=>[].concat(w.sc||[],w.sn||[]).sort((a,b)=>yv(b[0])-yv(a[0])||(+b[2]||0)-(+a[2]||0));
/* the newest n reviews, the older ones folded away */
const scList=(L,n)=>`<ul class="wsc">`+L.slice(0,n).map(scLi).join("")+`</ul>`+(L.length>n?`<details class="more"><summary>${L.length-n} older reviews</summary><ul class="wsc">`+L.slice(n).map(scLi).join("")+`</ul></details>`:"");
function scoreBlock(w){ const L=scAll(w);
  if(!L.length) return `<h5 class="sch">Critics' scores</h5><p class="note">We found no professional critic's score for this producer that is free to read, so none is shown.</p>`;
  return `<h5 class="sch">Critics' scores</h5>`+scList(L,10)+`<p class="note">Published scores we could read, with the critic's name${w.sn?"; Vinography scores out of 10, the others out of 100":", out of 100"}. Many vintages and cuvées are missing.</p>`; }
function wsName(c){ const p=lab(c).replace(/ \(.*\)$/,""), g=c.w.gv; return F(g).includes(F(p))?g:p+" "+g; }
function wineBlock(c){ const w=c.w;
  let h=`<h5>The wine</h5><p><b>${H(w.gv)}</b> <small class="note">the bottle it is best known for</small> ${wlB(wsName(c),"")}</p><dl class="facts">`;
  if(w.p) h+=`<dt>Price</dt><dd>about $${w.p.toLocaleString("en")} a bottle <small class="note">(recent vintage, rough US retail)</small></dd>`;
  h+=`<dt>Bottles</dt><dd>${w.tb?`roughly ${fmtN(w.tb)} a year <small class="note">(estimate from its published vineyard and a typical yield)</small>`:`<small class="note">not estimated: no published vineyard size</small>`}</dd>`;
  return h+`</dl>`+scoreBlock(w)+WS_FOOT(); }
/* a producer with wines from several crus: the crus, and its wines in each */
function multiApp(ci){ const c=CH[ci], cur=ctxApp(ci); if(c.apps.length<2) return "";
  return `<h5 class="ma-h">Makes wine in ${c.apps.length} crus</h5><ul class="key ma-list">`+c.apps.slice().sort((p,q)=>(q[0]===cur)-(p[0]===cur)).map(([ai])=>`<li data-pinapp="${ci}~${ai}"${ai===cur?' class="cur"':""} title="See ${H(c.n)} in ${H(APPS[ai].n)}"><span class="sw" style="background:var(--accent);opacity:${ai===cur?.85:.3}"></span><span class="nm">${H(APPS[ai].n)}${ai===cur?'<small class="ma-t">shown</small>':""}${ai===c.a?'<small class="ma-t">home</small>':""}</span></li>`).join("")+`</ul>`; }
function topWines(ci){ const c=CH[ci], L=c.w.tops||[], cur=APPS[ctxApp(ci)].k; if(!L.length) return "";
  const ks=[...new Set([cur].concat(L.map(x=>x[0])))].filter(k=>L.some(x=>x[0]===k)), nm=k=>APPS.find(a=>a.k===k).n;
  return `<h5 class="tw-h">${ks.length>1?"Top wines by cru":"Its wines"}</h5><dl class="facts tw">`+ks.map(k=>`<dt${k===cur?' class="cur"':""}>${H(nm(k))}</dt><dd>${L.filter(x=>x[0]===k).map(x=>`<span class="tw-w">${H(x[1])}</span>`).join("")}</dd>`).join("")+`</dl><p class="note">The best-known wines, with the grape; not every cuvée.</p>`; }
const facing=sp=>sp?`<dt>Height</dt><dd>${sp.z0}–${sp.z1} m</dd><dt>Slope</dt><dd>${sp.sl}% on average, mostly facing ${ASP(sp.asp)}</dd>`:"";
function infoApp(ai){
  const a=APPS[ai], rows=CH.map((c,i)=>[c,i]).filter(([c])=>c.apps.some(x=>x[0]===ai)).sort((p,q)=>((q[0].a===ai)-(p[0].a===ai))||(CORD[p[0].c]-CORD[q[0].c])||(q[0].ha-p[0].ha));
  let h=`<h3>${H(a.n)}</h3><p class="sub">${H(REG[REGI[a.r]][1])} · ${fmt(a.mha)} ha of vineyard mapped</p>`;
  if(a.bot) h+=`<p><b>Roughly ${fmtN(a.bot)} bottles a year</b> <small class="note">(estimate: the mapped vineyard × a typical yield, whatever name the wine is sold under)</small></p>`;
  h+=`<p class="note">${H(a.tx)}</p>`+(a.crus.length?`<p class="note">Also drawn here: <b>${H(a.crus.join(", "))}</b>, a cru of its own on the same slopes.</p>`:"");
  h+=`<h5>Producers</h5>`+(rows.length?`<ul class="key">`+rows.map(([c,i])=>`<li data-ch="${i}"><span class="sw dot${KEY1.has(c.c)?" k1":""}"></span><span class="nm">${H(c.n)} <small>${H(CLSS[c.c]||"")}${c.a!==ai?" · based in "+H(APPS[c.a].n):""}</small></span><span class="ha">${c.ha?"≈"+fmt(c.ha)+" ha":""}</span></li>`).join("")+`</ul><p class="note">Hectares are each producer's whole vineyard as published, not only its vines here.</p>`:`<p class="note">None of the producers in this atlas is based here, or makes a wine under this name that we know of.</p>`);
  h+=`<h5>Lie of the land</h5><dl class="facts">`+facing(a.sp)+`<dt>Villages</dt><dd>${H(a.com.join(", "))}</dd></dl>`;
  if(a.ter&&a.ter.prof) h+=profileSVG(a.ter.prof.len,a.ter.prof.pts,null,"the cru's largest block of mapped vineyard");
  mapInfo.innerHTML=h+`<p class="note">The outline is ours, drawn round the vineyard OpenStreetMap maps in these villages, so it is approximate; INAO's own delimitation goes plot by plot.</p>`;
}
function infoCh(ci){
  const c=CH[ci], a=APPS[ctxApp(ci)];
  let h=`<h3>${H(c.n)}</h3><p class="sub">${H(a.n)} · ${H(REG[REGI[a.r]][1])}</p><p><span class="badge">${H(CLS[c.c]||"")}</span>${c.w.t&&!SAME[c.c+c.w.t]?` <span class="tier t-${c.w.t}" title="${H(TIERX[c.w.t])}">${H(TIER[c.w.t])}</span>`:""}</p>`+wineBlock(c)+multiApp(ci)+topWines(ci);
  h+=`<h5>The producer</h5><p class="note">${H(c.note)}</p><dl class="facts"><dt>Vineyards</dt><dd>${c.ha?`about ${fmt(c.ha)} ha <small class="note">(published figure)</small>`:`<small class="note">no published figure found</small>`}</dd><dt>Based</dt><dd>${H(c.town)}${c.approx?` <small class="note">(winery not found on the map, shown at the village)</small>`:""}</dd></dl>`;
  const t=c.ter;
  if(t){ h+=`<h5>Lie of the land round the winery</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average, falling to the ${ASP(t.asp)}</dd><dt>Block</dt><dd>${c.blk} ha</dd></dl>`
    +(t.prof?profileSVG(t.prof.len,t.prof.pts):"")+`<p class="note">The largest block of mapped vineyard within 1.5 km, which is not necessarily the producer's own.</p>`; }
  h+=`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-fly="${ci}">Zoom to the ${c.approx?"village":"winery"}</button> · <button type="button" class="tlink" data-app="${ctxApp(ci)}">All of ${H(a.n)}</button></p>`;
  mapInfo.innerHTML=h;
}
function buildAppChips(){ $("#appChips").innerHTML=APPS.map((a,i)=>[a,i]).filter(([a])=>S.reg===null||a.r===S.reg).map(([a,i])=>{ const n=nIn(i); return `<button class="chip" type="button" data-app="${i}" aria-pressed="${S.app===i}" title="${s1(n,"producer")}">${H(a.n)}${n?`<span class="ha">${n}●</span>`:""}</button>`; }).join(""); }
function legend(){ const sw=(b,o)=>`<span class="swatch" style="background:${b};opacity:${o||1}"></span>`;
  $("#mapLeg").innerHTML=`<li><span class="swatch dot k1"></span>Cult grower or leading estate</li><li><span class="swatch dot"></span>Other producers (at the winery)</li><li>${sw("var(--vine)")}Vineyard (OpenStreetMap)</li><li>${sw("var(--g-w)",.45)}White cru</li><li>${sw("var(--g-r)",.45)}Red cru</li><li>${sw("repeating-linear-gradient(-55deg,var(--g-w) 0 3px,var(--g-r) 3px 6px)",.5)}White and red</li>`; }
function critSection(){ const rows=CH.map((c,i)=>[c,i,scAll(c.w)]).filter(x=>x[2].length).sort((p,q)=>q[2].length-p[2].length);
  $("#vintBody").innerHTML=`<div class="crit">`+rows.map(([c,i,L])=>{ const n=L.map(x=>x[2]).filter(v=>typeof v==="number");
    return `<div class="crg"><button type="button" class="tlink crn" data-go="${i}">${H(c.n)}</button><span class="crs">${s1(L.length,"review")}${n.length?" · best "+Math.max(...n):""}</span>${scList(L,8)}</div>`; }).join("")+`</div>`
   +`<p class="note">No score we could read: ${CH.filter(c=>!scAll(c.w).length).map(c=>H(lab(c))).join(", ")}.</p>`; }
$("#vintBody").addEventListener("click",e=>{ const b=e.target.closest("[data-go]"); if(b) openDrawer(+b.dataset.go,b); });
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>APPS.forEach((a,ai)=>{ if(a.r!==rk) return; const cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].ha-p[0].ha)); if(!cs.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")}${c.w.t!=="cl"&&!SAME[c.c+c.w.t]?" · "+H(TIER[c.w.t]):""}</span><span class="ch">${c.ha?"≈"+fmt(c.ha)+" ha":"–"}</span><span></span></button>`).join("")+`</div>`; }));
  $("#clist").innerHTML=h; }
/* a cru in the "Makes wine in" list opens the producer there, in the panel and in the drawer */
document.addEventListener("click",e=>{ const l=e.target.closest&&e.target.closest("[data-pinapp]"); if(!l) return; const [ci,ai]=l.dataset.pinapp.split("~").map(Number); pin(ci,true,ai);
  const d=$("#dwBody"); if(d&&d.contains(l)){ d.innerHTML=mapInfo.innerHTML; d.scrollTop=0; } });

bootRegion({
  atlasTitle:"Savoie Atlas", drawerLabel:"Producer",
  profileEx:2, profileSubj:"that block of vines", profileSame:"the same for every producer",
  onQueueLabels:sizeMarks,
  extraIdx(idx){ APPS.forEach((a,i)=>a.crus.forEach(n=>idx.push({t:"sub",i,n,s:"cru, drawn with "+a.n}))); },
  onSearchHit(x){ if(x.t==="sub"){ openApp(x.i,true); return true; } return false; },
  init(){ vbCur=homeVB(); applyVB(vbCur); classes(); infoHome(); critSection(); buildList(); }
});
