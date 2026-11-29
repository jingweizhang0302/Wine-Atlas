/* ===== Bordeaux Atlas (Nov 2026) =====
   Regions -> appellations -> châteaux, with each château's vines drawn plot by plot from the
   French land registry. Uses build/region_core.js for shared map/pan/zoom/drawer/WS-CT/search/deep-link logic. */
initRegionData(BDX,{tab:"bordeaux",coverFallback:[-455,-205,1420,1240]});

const CLS={"1":"1855 · First growth","2":"1855 · Second growth","3":"1855 · Third growth","4":"1855 · Fourth growth","5":"1855 · Fifth growth",
  "1G":"1855 · First growth · Graves cru classé","G":"Graves cru classé (1959)","SP":"1855 Sauternes · Premier cru supérieur",
  "S1":"1855 Sauternes · First growth","S2":"1855 Sauternes · Second growth","SA":"Premier grand cru classé A (2022)","SB":"Premier grand cru classé B (2022)",
  "SX":"Left the Saint-Émilion classification in 2021–22","PO":"Pomerol: never classified","CB":"Unclassified, highly regarded"};
const CLSS={"1":"First growth","2":"Second growth","3":"Third growth","4":"Fourth growth","5":"Fifth growth","1G":"First growth","G":"Cru classé","SP":"Premier cru supérieur","S1":"Premier cru","S2":"Deuxième cru","SA":"1er GCC A","SB":"1er GCC B","SX":"Unclassified","PO":"Pomerol","CB":"Unclassified"};
const CORD={"1":0,"1G":0,"SP":0,"SA":1,"PO":2,"SX":1,"2":3,"S1":3,"SB":3,"G":4,"3":5,"S2":6,"4":7,"5":8,"CB":9};
const KEY1=new Set(["1","1G","SP","SA","SX"]);
const TIER={icon:"First-growth level",s2:"Super second",rb:"Right Bank star",up:"Plays above its classification",cl:"Classed growth",cb:"Good value",sx:"Top Sauternes",sc:"Classed Sauternes"};
const TIERX={icon:"Priced and judged with the first growths",s2:"A classed growth that trades and scores just below the first growths",rb:"One of the most sought-after Pomerol or Saint-Émilion wines",up:"Its standing today is above its official rank",cl:"In line with its official rank",cb:"A reliable wine for the price",sx:"Among the leading sweet wines after Yquem",sc:"A classed Sauternes or Barsac"};
const SOILX={"Petrus":"Not on this map: Petrus sits on a small dome of dense blue clay (smectite) that breaks through the gravel, too small for a 1:50,000 sheet to show.",
  "Château Cheval Blanc":"Cheval Blanc is known for its mix of gravel and clay on the Pomerol side of Saint-Émilion; the map shows the gravel terraces only broadly.",
  "Château Ausone":"Ausone's vines are on the limestone slope and terraces below the town; the map's limestone and colluvium units match that broadly."};
const bankOf=ci=>{ const a=APPS[CH[ci].a]; return a.k==="sauternes"||a.k==="barsac"?"sweet":(a.r==="stem"||a.r==="pomerol"?"right":"left"); };
const conf=h=>h==="n"?`<span class="conf c-n" title="The château's own name is in the registered company's name">named in register</span>`:h==="o"?`<span class="conf c-o" title="The registered company is this château's known owner, under another name">owner's company</span>`:`<span class="conf c-x">not found in register</span>`;
function short(n){ return n.replace(/^Château /,"").replace(/ & .*$/,"").replace(/ \(.*\)$/,""); }
function setTS(){ const w=svgMap.getBoundingClientRect().width||600, hh=svgMap.getBoundingClientRect().height||860;
  const sc=Math.min(w/VBW,hh/VBH); svgMap.style.setProperty("--ts",(1/sc).toFixed(4)); }
function appBox(ai){ const a=APPS[ai]; if(a.k==="haut-medoc"||a.k==="graves"){ const bs=CH.filter(c=>c.a===ai&&c.bb).map(c=>c.bb); if(bs.length) return uni(bs); } return a.bb; }

function buildMap(){
  let h=`<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="1" height="1" patternTransform="rotate(45)"><rect id="hatchR" width=".3" height="1" fill="var(--unk)"/></pattern></defs>`;
  h+=`<rect class="sky" x="-2000" y="-2000" width="5000" height="5000"/>`;
  const gd=SOIL.map(()=>[]); B.geol.forEach(([u,s])=>{ gd[UNITS[u][2]].push(dpath(s)); });
  h+=`<g id="gGeo" style="display:none">`+gd.map((d,k)=>d.length?`<path class="geo" style="fill:${soilVar(k)}" d="${d.join("")}"/>`:"").join("")+`</g>`;
  const ord=APPS.map((a,i)=>i).sort((i,j)=>APPS[j].ha-APPS[i].ha);
  const RGO=["graves","medoc","stem","pessac","pomerol"];
  h+=`<g id="gReg">`+RGO.map(k=>{ const r=B.rg.find(x=>x.k===k); return r?`<path class="rga" data-reg="${k}" d="${dpath(r.g)}"/>`:""; }).join("")+`</g>`;
  h+=`<g id="gAoc">`+ord.map(i=>`<path class="aoc" data-app="${i}" d="${dpath(APPS[i].g)}"/>`).join("")+`</g>`;
  h+=`<g id="gPlots"><g id="gUnk">`+Object.entries(B.unk).map(([k,s])=>`<path class="unk" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  h+=`<g id="gOth">`+Object.entries(B.other).map(([k,s])=>`<path class="oth" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  const byC=CH.map(()=>[]), byCS=CH.map(()=>({}));
  PL.forEach(p=>{ const d=dpath(p[4]); byC[p[0]].push(d); const sk=p[2]>=0?UNITS[p[2]][2]:5; (byCS[p[0]][sk]=byCS[p[0]][sk]||[]).push(d); });
  h+=`<g id="gOwn">`+byC.map((d,i)=>d.length?`<path class="chp" data-ch="${i}" d="${d.join("")}"/>`:"").join("")+`</g>`;
  h+=`<g id="gSoil" style="display:none">`+byCS.map((o,i)=>Object.entries(o).map(([k,d])=>`<path class="chp" data-ch="${i}" data-sk="${k}" style="fill:${soilVar(k)}" d="${d.join("")}"/>`).join("")).join("")+`</g>`;
  h+=`<g class="labs" id="gLabC">`+CH.map((c,i)=>c.xy?`<text class="lc${KEY1.has(c.c)||c.n==="Petrus"?" k1":""}" data-ch="${i}" x="${c.xy[0]}" y="${c.xy[1]}" text-anchor="middle">${H(c.lab||short(c.n))}</text>`:"").join("")+`</g></g>`;
  h+=`<g class="labs" id="gLab">`+B.rg.map(r=>`<text class="lr" data-reg="${r.k}" x="${r.xy[0]}" y="${r.xy[1]}" text-anchor="middle">${H(r.n)}</text>`).join("")+APPS.map((a,i)=>{ if(a.k==="haut-medoc"||a.k==="graves") return ""; const b=a.bb;
      return `<text class="la" data-app="${i}" x="${((b[0]+b[2])/2).toFixed(1)}" y="${((b[1]+b[3])/2).toFixed(1)}" text-anchor="middle">${H(a.n.replace(" Grand Cru",""))}</text>`; }).join("")+`</g>`;
  svgMap.innerHTML=h; paintOwners();
}
function tipText(t){ if(!t||!t.closest) return null;
  const c=t.closest(".chp"); if(c){ const C=CH[+c.dataset.ch], sk=c.dataset.sk; return `<b>${H(C.n)}</b><small>${H(CLSS[C.c]||"")}${sk!=null?" · "+H(SOIL[sk][1]):""}</small>`; }
  if(t.closest(".oth")) return `<b>Another company's vines</b><small>not one of the châteaux in this atlas</small>`;
  const r=t.closest(".rga"); if(r&&r.dataset.reg!==S.reg){ const g=B.rg.find(x=>x.k===r.dataset.reg); return `<b>${H(g.n)}</b><small>click to see its appellations</small>`; }
  const a=t.closest(".aoc"); if(a){ const A=APPS[+a.dataset.app]; return `<b>${H(A.n)}</b><small>${S.app===+a.dataset.app?"appellation":"click to see its plots"}</small>`; }
  return null; }
function classes(){
  const inReg=ai=>S.reg===null||APPS[ai].r===S.reg;
  svgMap.querySelectorAll(".aoc").forEach(p=>{ const ai=+p.dataset.app; p.classList.toggle("on",S.app===ai); p.classList.toggle("dim",!inReg(ai)||(S.app!==null&&S.app!==ai)); });
  svgMap.querySelectorAll(".la").forEach(p=>{ const ai=+p.dataset.app; p.style.display=(S.reg!==null&&S.app===null&&inReg(ai))||S.app===ai?"":"none"; });
  svgMap.querySelectorAll(".rga").forEach(p=>{ p.classList.toggle("cur",p.dataset.reg===S.reg); });
  const ak=S.app!==null?APPS[S.app].k:null;
  svgMap.querySelectorAll(".oth").forEach(p=>p.classList.toggle("off",ak!==null&&p.dataset.k!==ak));
  svgMap.querySelectorAll(".chp").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci];
    p.classList.toggle("off",(S.app!==null&&!c.apps.some(x=>x[0]===S.app))||!inReg(c.a));
    p.classList.toggle("sel",S.sel===ci); p.classList.toggle("dim",(S.sel!==null&&S.sel!==ci)||!inReg(c.a)||(S.app!==null&&S.sel===null&&!c.apps.some(x=>x[0]===S.app))); });
  svgMap.classList.toggle("lvl-home",S.reg===null); svgMap.classList.toggle("lvl-reg",S.reg!==null&&S.app===null); svgMap.classList.toggle("lvl-app",S.app!==null);
  svgMap.querySelectorAll(".lc").forEach(p=>{ const ci=+p.dataset.ch; p.classList.toggle("sel",S.sel===ci); p.style.display=inReg(CH[ci].a)?"":"none"; });
  $("#gOwn").style.display=S.mode==="own"?"":"none"; $("#gSoil").style.display=S.mode==="soil"?"":"none"; $("#gGeo").style.display=S.geo?"":"none";
  document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===S.mode)));
  $("#geoTog").setAttribute("aria-pressed",String(S.geo));
  document.querySelectorAll("#regChips [data-reg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.reg===(S.reg||""))));
  buildAppChips(); legend();
  $("#mapBack").hidden=S.reg===null&&S.app===null&&S.sel===null;
  $("#mapTitle").textContent=S.app!==null?APPS[S.app].n+", mapped":S.reg?REG[REGI[S.reg]][1]+", mapped":"Bordeaux, mapped";
}
function goHome(){ S.reg=null; S.app=null; S.sel=null; classes(); setVB(HOME.slice(),true); infoHome(); sync(); }
function openReg(rk,animate){ S.reg=rk; S.app=null; S.sel=null; classes(); setVB(fitBox(regBox(rk),.05),animate); infoReg(rk); sync(); }
function openApp(ai,animate){ S.app=ai; S.reg=APPS[ai].r; S.sel=null; classes(); setVB(fitBox(appBox(ai),.06),animate); infoApp(ai); sync(); }
function pin(ci,fly){ const c=CH[ci]; S.sel=ci; if(S.app===null||!c.apps.some(x=>x[0]===S.app)) S.app=c.a; S.reg=APPS[S.app].r; classes(); infoCh(ci);
  if(fly&&c.bb) setVB(fitBox(c.bb,.35),true); else if(fly) setVB(fitBox(appBox(c.a),.06),true); sync(); }
function unpin(){ const ai=S.app; S.sel=null; classes(); if(ai!==null) infoApp(ai); else infoHome(); sync(); }

function infoHome(){
  const tot=CH.reduce((a,c)=>a+c.ha,0), np=PL.length;
  mapInfo.innerHTML=`<h3>Bordeaux</h3><p class="sub">${CH.filter(c=>c.np).length} châteaux · ${np.toLocaleString("en")} plots · ${fmt(tot)} ha of their vines on record</p>`
   +`<h5>Regions</h5><ul class="key">`+REG.map(([k,n])=>{ const ha=CH.filter(c=>APPS[c.a].r===k).reduce((a,c)=>a+c.ha,0);
      return `<li data-reg="${k}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(n)}</span><span class="ha">${fmt(ha)} ha</span></li>`; }).join("")+`</ul>`
   +`<h5>How to read it</h5><p class="note">Each château's vines have their own colour. Grey: vines of other companies. Hatched: vineyard whose owner is private, so not public. Click a plot for its château: who owns it, how sure we are, what gravel or rock it stands on, and the lie of the land.</p>`
   +`<p class="note">Bordeaux's great châteaux are mostly owned by companies, so far more of their land can be traced than in Burgundy, where most vines belong to families in their own names.</p>`;
}
function infoReg(rk){
  const apps=APPS.map((a,i)=>[a,i]).filter(([a])=>a.r===rk);
  mapInfo.innerHTML=`<h3>${H(REG[REGI[rk]][1])}</h3><p class="sub">${apps.length} appellation${apps.length>1?"s":""} in this atlas</p><h5>Appellations</h5><ul class="key">`
   +apps.map(([a,i])=>{ const n=CH.filter(c=>c.a===i&&c.np).length, ha=CH.filter(c=>c.a===i).reduce((s,c)=>s+c.ha,0);
     return `<li data-app="${i}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(a.n)} <small>${n} châteaux</small></span><span class="ha">${fmt(ha)} ha</span></li>`; }).join("")+`</ul>`
   +`<h5>Soil under the châteaux' vines</h5>`+soilKey(soilSum(ci=>APPS[CH[ci].a].r===rk));
}
function wineBlock(c){ const w=c.w; if(!w||!w.gv) return "";
  const appN=(APPS[c.a]&&APPS[c.a].n)||"";
  let h=`<h5>The wine</h5><p><b>${H(w.gv)}</b> <small class="note">the grand vin</small> ${wlB(w.gv,appN)}</p><dl class="facts">`;
  if(w.p) h+=`<dt>Price</dt><dd>about $${w.p.toLocaleString("en")} a bottle <small class="note">(recent vintage, rough retail)</small></dd>`;
  if(w.gb||w.tb) h+=`<dt>Bottles</dt><dd>${w.gb?`about ${fmtN(w.gb)} of the grand vin a year`:""}${w.gb&&w.tb?"; ":""}${w.tb?`${w.gb?"all wines ":""}roughly ${fmtN(w.tb)} a year <small class="note">(estimate from its registered vines)</small>`:""}</dd>`;
  return h+`</dl>`+scoreStripGrid(w,"Wine Enthusiast has not published reviews of this wine, so no scores are shown.","Wine Enthusiast (100-point scale), the grand vin only. Filled: 97 or more; outlined: 95–96. A range such as 96–98 was scored from the barrel before bottling. Years missing were not reviewed there.")+WS_FOOT(); }
function infoApp(ai){
  const a=APPS[ai];
  const rows=CH.map((c,i)=>[i,(c.apps.find(x=>x[0]===ai)||[0,0])[1]]).filter(r=>r[1]>0).sort((p,q)=>q[1]-p[1]);
  const oth=(B.othha||{})[a.k]||0, unk=(B.unkha||{})[a.k]||0, missing=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai&&!c.np);
  let h=`<h3>${H(a.n)}</h3><p class="sub">${H(REG[REGI[a.r]][1])} · appellation area ${a.ha.toLocaleString("en")} ha (INAO delimitation)</p>`;
  if(a.bot) h+=`<p><b>Roughly ${fmtN(a.bot)} bottles a year</b> <small class="note">(estimate: about ${a.mha.toLocaleString("en")} ha of mapped vineyard × a typical yield${a.k==="st-emilion"?"; Saint-Émilion and Saint-Émilion Grand Cru together":a.k==="haut-medoc"?"; only part of Haut-Médoc is mapped, so the true figure is higher":""})</small></p>`;
  if(S.mode==="own"){
    h+=`<h5>Who owns the vines</h5><ul class="key">`+rows.map(([i,ha])=>`<li data-ch="${i}"><span class="sw" style="background:${chCol(i)}"></span><span class="nm">${H(short(CH[i].n))} <small>${H(CLSS[CH[i].c]||"")}</small></span><span class="ha">${fmt(ha)} ha</span></li>`).join("")
     +`<li><span class="sw" style="background:var(--oth)"></span><span class="nm">Other companies</span><span class="ha">${fmt(oth)} ha</span></li>`
     +(unk?`<li><span class="sw hat"></span><span class="nm">Owner not public</span><span class="ha">≈${fmt(unk)} ha</span></li>`:"")+`</ul>`
     +`<p class="note">${a.k==="haut-medoc"||a.k==="graves"?"This appellation is large; the map shows it around the châteaux in this atlas. ":""}"Owner not public" is mapped vineyard (OpenStreetMap) inside the appellation with no company on the register, so roughly the vines of private owners.</p>`;
  } else {
    h+=`<h5>What the châteaux' vines stand on</h5>`+soilKey(soilSum(()=>true,ai))+`<p class="note">Château plots only, by the main geological unit under each plot (BRGM 1:50,000).</p>`;
  }
  if(missing.length) h+=`<h5>Not found in the register</h5><p class="note">${missing.map(([c])=>H(c.n)).join(", ")}. ${missing.length>1?"Their":"Its"} land is held under a name we could not tie to ${missing.length>1?"them":"it"}, or privately.</p>`;
  mapInfo.innerHTML=h;
}
function vintMini(ci){ const bk=bankOf(ci), rows=B.vint[bk].filter(r=>r[0]>=2012).slice(0,12);
  return `<div class="vml">${bk==="left"?"Left Bank reds":bk==="right"?"Right Bank reds":"Sauternes and Barsac"} · Wine Spectator</div><div class="vmc">`
   +rows.map(r=>`<button type="button" class="vc sm ${band(r[1])}" data-vy="${r[0]}" data-bank="${bk}" title="${r[0]}: ${r[1]} · ${H(r[2])}">${String(r[0]).slice(2)}</button>`).join("")+`</div>`; }
function infoCh(ci){
  const c=CH[ci], a=APPS[c.a];
  let h=`<h3>${H(c.n)}</h3><p class="sub">${H(a.n)} · ${H(REG[REGI[a.r]][1])}</p><p><span class="badge">${H(CLS[c.c]||"")}</span>${c.w&&c.w.t?` <span class="tier t-${c.w.t}" title="${H(TIERX[c.w.t])}">${H(TIER[c.w.t])}</span>`:""}</p>`+wineBlock(c);
  h+=`<h5>Ownership on record</h5>`;
  if(!c.reg.length){ h+=`<p>${conf("x")}</p><p class="note">${H(c.note)}</p>`; mapInfo.innerHTML=h; return; }
  h+=`<p>${conf(c.reg[0][1])}${c.split===2?` <span class="conf c-s" title="One company owns this estate and its sister estates, and the register does not say which plot is whose. We gave each plot to the nearest estate, sized to the published vineyard areas.">split inferred</span>`:c.split?` <span class="conf c-s" title="The company also owns other estates; only its plots in this estate's commune are shown here">split by commune</span>`:""} <b>${fmt(c.ha)} ha</b> of vines in ${c.np} plot${c.np>1?"s":""}</p>`
    +`<p class="note">Registered to ${c.reg.map(r=>`<b>${H(r[0])}</b>`).join(", ")}.${c.note?" "+H(c.note):""}</p>`;
  if(c.apps.length>1) h+=`<p class="note">By appellation: ${c.apps.map(([ai,ha])=>`${ai>=0?H(APPS[ai].n):"outside the appellations"} ${fmt(ha)} ha`).join(" · ")}.</p>`;
  h+=`<h5>Soil and gravel</h5>`+soilBar(c.soil,c.ha);
  const g=c.units.find(u=>UNITS[u[0]][2]<=3), top=c.units[0];
  const unit=u=>{ const U=UNITS[u[0]]; return `<div class="gtype"><b>${H(SOIL[U[2]][1])} · ${fmt(u[1])} ha</b><small>BRGM unit ${H(U[0])}: ${H(U[1])}</small></div>`; };
  if(g){ h+=`<p class="note"><b>Gravel type.</b> ${g===top?"Most of the vines are on":"The main gravel is"} the unit below.</p>`+unit(g); if(top&&top!==g) h+=`<p class="note">The largest unit overall:</p>`+unit(top); }
  else if(top){ h+=`<p class="note"><b>No gravel terrace</b> under these vines on the 1:50,000 map. The main unit:</p>`+unit(top); }
  h+=soilKey(c.soil)+(SOILX[c.n]?`<p class="note">${H(SOILX[c.n])}</p>`:"")+`<p class="note">From the BRGM 1:50,000 geological map: good for the broad terrace or rock under a plot, too coarse for features a few dozen metres across.</p>`;
  const t=c.ter;
  if(t){ h+=`<h5>Lie of the land</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average, falling to the ${ASP(t.asp)}</dd><dt>Largest block</dt><dd>${c.blk} ha</dd></dl>`+(t.prof?profileSVG(t.prof.len,t.prof.pts):""); }
  h+=`<h5>Recent vintages</h5>`+vintMini(ci)+`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-fly="${ci}">Zoom to its vines</button> · <button type="button" class="tlink" data-app="${c.a}">All of ${H(a.n)}</button></p>`;
  mapInfo.innerHTML=h;
}
function buildAppChips(){ const list=APPS.map((a,i)=>[a,i]).filter(([a])=>S.reg===null||a.r===S.reg);
  $("#appChips").innerHTML=list.map(([a,i])=>{ const ha=CH.filter(c=>c.a===i).reduce((s,c)=>s+c.ha,0); if(!ha&&S.app!==i) return ""; return `<button class="chip" type="button" data-app="${i}" aria-pressed="${S.app===i}">${H(a.n)}<span class="ha">${fmt(ha)} ha</span></button>`; }).join(""); }
function legend(){ const el=$("#mapLeg"), P=dark()?PALD:PAL;
  if(S.mode==="own") el.innerHTML=`<li><span class="swatch" style="background:${P[0]}"></span><span class="swatch" style="background:${P[1]}"></span><span class="swatch" style="background:${P[2]}"></span>A château's vines (one colour each)</li><li><span class="swatch" style="background:var(--oth)"></span>Other companies' vines</li><li><span class="swatch" style="background:repeating-linear-gradient(45deg,var(--unk) 0 1.5px,transparent 1.5px 4px);outline:1px solid var(--line-2)"></span>Vineyard, owner not public</li><li><span class="swatch" style="background:var(--aoc);outline:1px solid var(--aoc-line)"></span>Appellation (INAO)</li>`;
  else el.innerHTML=SOIL.map(([k,n],i)=>`<li><span class="swatch" style="background:${soilVar(i)}"></span>${H(n)}</li>`).join("")+`<li><span class="swatch" style="background:var(--oth)"></span>Other companies</li>`;
  if(S.geo) el.insertAdjacentHTML("beforeend",`<li>Geology map shown faintly under the plots, in the same soil colours</li>`); }
const BANKS=[["left","Left Bank reds (Médoc, Pessac-Léognan)"],["right","Right Bank reds (Pomerol, St-Émilion)"],["sweet","Sauternes and Barsac"]];
function vintSection(){ const ys=[...new Set(BANKS.flatMap(([k])=>B.vint[k].map(r=>r[0])))].filter(y=>y>=1995).sort((a,b)=>b-a);
  const cell=(k,y)=>{ const r=B.vint[k].find(x=>x[0]===y); return r?`<button type="button" class="vc ${band(r[1])}" data-vy="${y}" data-bank="${k}" title="${y}: ${r[1]} · ${H(r[2])}">${r[1]}</button>`:`<span class="vc vb0">–</span>`; };
  $("#vintBody").innerHTML=`<div class="vlegend"><span><span class="vc vb5"></span>97–100</span><span><span class="vc vb4"></span>94–96</span><span><span class="vc vb3"></span>91–93</span><span><span class="vc vb2"></span>88–90</span><span><span class="vc vb1"></span>85–87</span><span><span class="vc vb0"></span>below 85</span></div>`
   +`<div class="vgrid"><div class="vtab" style="--vn:${ys.length}"><span class="vrl"></span>${ys.map(y=>`<span class="vy">${String(y).slice(2)}</span>`).join("")}`
   +BANKS.map(([k,n])=>`<span class="vrl">${H(n)}</span>`+ys.map(y=>cell(k,y)).join("")).join("")+`</div></div><div class="vdet" id="vdet"></div>`; }
function vdetail(y){ y=+y; const el=$("#vdet"); if(!el) return; document.querySelectorAll("#vintBody .vc.on").forEach(c=>c.classList.remove("on"));
  document.querySelectorAll(`#vintBody .vc[data-vy="${y}"]`).forEach(c=>c.classList.add("on"));
  const n=B.vint.notes[String(y)];
  el.innerHTML=`<h3>${y}</h3><div class="vds">`+BANKS.map(([k,nm])=>{ const r=B.vint[k].find(x=>x[0]===y); return `<div><span>${H(nm)}</span>${r?`<b>${r[1]}</b> · ${H(r[2])}`:`<span class="vnone">not rated</span>`}</div>`; }).join("")+`</div>`+(n?`<p>${H(n)}</p>`:`<p class="note">Scores only for this year.</p>`); }
document.addEventListener("click",e=>{ const v=e.target.closest&&e.target.closest("[data-vy]"); if(!v) return; e.preventDefault(); vdetail(v.dataset.vy);
  if(!v.closest("#vintages")) $("#vintages").scrollIntoView({behavior:"smooth",block:"start"}); });
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>{ APPS.forEach((a,ai)=>{ if(a.r!==rk) return; const cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].ha-p[0].ha));
    if(!cs.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")}${c.w&&c.w.t&&c.w.t!=="cl"&&c.w.t!=="sc"?" · "+H(TIER[c.w.t]):""}${c.reg.length?"":" · not found in register"}</span><span class="ch">${c.np?fmt(c.ha)+" ha":"–"}</span>${c.np?soilBar(c.soil,c.ha):"<span></span>"}</button>`).join("")+`</div>`; }); });
  $("#clist").innerHTML=h; }

bootRegion({
  atlasTitle:"Bordeaux Atlas", drawerLabel:"Château",
  profileEx:10, profileSubj:"the château's largest block of vines", profileSame:"the same for every château",
  init(){ vbCur=HOME.slice(); applyVB(vbCur); classes(); infoHome(); vintSection(); vdetail(2022); buildList(); }
});
