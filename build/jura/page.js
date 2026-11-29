/* ===== Jura Atlas (Nov 2026) =====
   Sectors -> appellations -> producers, with each producer's company-held vines drawn plot by plot from
   the French land registry. Uses build/region_core.js for shared map/pan/zoom/drawer/WS-CT/search/deep-link logic. */
initRegionData(JUR,{tab:"jura",graphColor:true,coverFallback:[-190,-185,826,1035]});

const CLS={L:"Cult grower",T:"Leading estate",E:"Family estate",H:"Wine house",F:"Co-operative"}, CLSS=CLS;
const CORD={L:0,T:1,E:2,H:3,F:4}, KEY1=new Set(["L","T"]);
const TIER={cult:"Cult wine",top:"Leading estate",ref:"Benchmark",cl:"Classic estate",val:"Good value",big:"Large house"};
const SAME={Ttop:1,Lcult:1,Hbig:1,Fbig:1,Ecl:1};
const TIERX={cult:"Sought-after and allocated; prices far above the rest of the region",top:"One of the Jura's leading estates",ref:"The reference producer for its appellation",cl:"A classic family estate",val:"A reliable wine for the price",big:"A large house or co-operative"};
const APPHA=APPS.map(()=>0); PL.forEach(p=>{ if(p[6]>=0) APPHA[p[6]]+=p[1]; });
const appN=ai=>new Set(PL.filter(p=>p[6]===ai).map(p=>p[0])).size;
const conf=h=>h==="n"?`<span class="conf c-n" title="The producer's own name is in the registered company's name">named in register</span>`:h==="o"?`<span class="conf c-o" title="The registered company is this producer's known owner or family land company, under another name">owner's company</span>`:`<span class="conf c-x" title="No company in the register holds these vines: they are owned by the family in their own names, which is not public">not found in register</span>`;
function short(n){ return n.replace(/^(Domaine|Maison) (des |du |de la |de l'|de )?/,"").replace(/ \(.*\)$/,""); }
function setTS(){ const w=svgMap.getBoundingClientRect().width||600, hh=svgMap.getBoundingClientRect().height||860;
  const sc=Math.min(w/VBW,hh/VBH); svgMap.style.setProperty("--ts",(1/sc).toFixed(4)); }

function buildMap(){
  let h=`<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="1" height="1" patternTransform="rotate(45)"><rect id="hatchR" width=".3" height="1" fill="var(--unk)"/></pattern></defs>`;
  h+=`<rect class="sky" x="-2000" y="-2000" width="5000" height="5000"/>`;
  const gd=SOIL.map(()=>[]); B.geol.forEach(([u,s])=>{ gd[UNITS[u][2]].push(dpath(s)); });
  h+=`<g id="gGeo" style="display:none">`+gd.map((d,k)=>d.length?`<path class="geo" style="fill:${soilVar(k)}" d="${d.join("")}"/>`:"").join("")+`</g>`;
  const ord=APPS.map((a,i)=>i).sort((i,j)=>APPS[j].ha-APPS[i].ha), RGO=["nord","seille","etoile","sud"];
  h+=`<g id="gReg">`+RGO.map(k=>{ const r=B.rg.find(x=>x.k===k); return r?`<path class="rga" data-reg="${k}" d="${dpath(r.g)}"/>`:""; }).join("")+`</g>`;
  h+=`<g id="gAoc">`+ord.map(i=>`<path class="aoc" data-app="${i}" d="${dpath(APPS[i].g)}"/>`).join("")+`</g>`;
  h+=`<g id="gPlots"><g id="gUnk">`+Object.entries(B.unk).map(([k,s])=>`<path class="unk" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  h+=`<g id="gOth">`+Object.entries(B.other).map(([k,s])=>`<path class="oth" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  const byC=CH.map(()=>[]), byCS=CH.map(()=>({}));
  PL.forEach(p=>{ const d=dpath(p[4]); byC[p[0]].push(d); const sk=p[2]>=0?UNITS[p[2]][2]:5; (byCS[p[0]][sk]=byCS[p[0]][sk]||[]).push(d); });
  h+=`<g id="gOwn">`+byC.map((d,i)=>d.length?`<path class="chp" data-ch="${i}" d="${d.join("")}"/>`:"").join("")+`</g>`;
  h+=`<g id="gSoil" style="display:none">`+byCS.map((o,i)=>Object.entries(o).map(([k,d])=>`<path class="chp" data-ch="${i}" data-sk="${k}" style="fill:${soilVar(k)}" d="${d.join("")}"/>`).join("")).join("")+`</g>`;
  h+=`<g class="labs" id="gLabC">`+CH.map((c,i)=>c.xy?`<text class="lc${KEY1.has(c.c)?" k1":""}" data-ch="${i}" x="${c.xy[0]}" y="${c.xy[1]}" text-anchor="middle">${H(c.lab||short(c.n))}</text>`:"").join("")+`</g></g>`;
  h+=`<g class="labs" id="gLab">`+B.rg.map(r=>`<text class="lr" data-reg="${r.k}" x="${r.xy[0]}" y="${r.xy[1]}" text-anchor="middle">${H(r.n)}</text>`).join("")+APPS.map((a,i)=>{ if(a.k.startsWith("cdj-")) return ""; const b=a.lxy?[a.lxy[0],a.lxy[1],a.lxy[0],a.lxy[1]]:a.bb;
      return `<text class="la" data-app="${i}" x="${((b[0]+b[2])/2).toFixed(1)}" y="${((b[1]+b[3])/2).toFixed(1)}" text-anchor="middle">${H(a.n.replace("Arbois Pupillin","Pupillin"))}</text>`; }).join("")+`</g>`;
  svgMap.innerHTML=h; paintOwners();
}
function tipText(t){ if(!t||!t.closest) return null;
  const c=t.closest(".chp"); if(c){ const C=CH[+c.dataset.ch], sk=c.dataset.sk; return `<b>${H(C.n)}</b><small>${H(CLSS[C.c]||"")}${sk!=null?" · "+H(SOIL[sk][1]):""}</small>`; }
  if(t.closest(".oth")) return `<b>Another company's vines</b><small>not one of the producers in this atlas</small>`;
  const r=t.closest(".rga"); if(r&&r.dataset.reg!==S.reg){ const g=B.rg.find(x=>x.k===r.dataset.reg); return `<b>${H(g.n)}</b><small>click to see its appellations</small>`; }
  const a=t.closest(".aoc"); if(a){ const A=APPS[+a.dataset.app]; return `<b>${H(A.n)}</b><small>${S.app===+a.dataset.app?"appellation":"click to see its plots"}</small>`; }
  return null; }
function classes(){
  const inReg=ai=>S.reg===null||APPS[ai].r===S.reg;
  const inRegC=c=>S.reg===null||APPS[c.a].r===S.reg||c.apps.some(x=>x[0]>=0&&APPS[x[0]].r===S.reg);
  svgMap.querySelectorAll(".aoc").forEach(p=>{ const ai=+p.dataset.app; p.classList.toggle("on",S.app===ai); p.classList.toggle("dim",!inReg(ai)||(S.app!==null&&S.app!==ai)); });
  svgMap.querySelectorAll(".la").forEach(p=>{ const ai=+p.dataset.app; p.style.display=(S.reg!==null&&S.app===null&&inReg(ai))||S.app===ai?"":"none"; });
  svgMap.querySelectorAll(".rga").forEach(p=>{ p.classList.toggle("cur",p.dataset.reg===S.reg); });
  const ak=S.app!==null?APPS[S.app].k:null;
  svgMap.querySelectorAll(".oth").forEach(p=>p.classList.toggle("off",ak!==null&&p.dataset.k!==ak));
  svgMap.querySelectorAll(".chp").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci];
    p.classList.toggle("off",(S.app!==null&&!c.apps.some(x=>x[0]===S.app))||!inRegC(c));
    p.classList.toggle("sel",S.sel===ci); p.classList.toggle("dim",(S.sel!==null&&S.sel!==ci)||!inRegC(c)||(S.app!==null&&S.sel===null&&!c.apps.some(x=>x[0]===S.app))); });
  svgMap.classList.toggle("lvl-home",S.reg===null); svgMap.classList.toggle("lvl-reg",S.reg!==null&&S.app===null); svgMap.classList.toggle("lvl-app",S.app!==null);
  svgMap.querySelectorAll(".lc").forEach(p=>{ const ci=+p.dataset.ch; p.classList.toggle("sel",S.sel===ci); p.style.display=inRegC(CH[ci])?"":"none"; });
  $("#gOwn").style.display=S.mode==="own"?"":"none"; $("#gSoil").style.display=S.mode==="soil"?"":"none"; $("#gGeo").style.display=S.geo?"":"none";
  document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===S.mode)));
  $("#geoTog").setAttribute("aria-pressed",String(S.geo));
  document.querySelectorAll("#regChips [data-reg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.reg===(S.reg||""))));
  buildAppChips(); legend();
  $("#mapBack").hidden=S.reg===null&&S.app===null&&S.sel===null;
  $("#mapTitle").textContent=S.app!==null?APPS[S.app].n+", mapped":S.reg?REG[REGI[S.reg]][1]+", mapped":"The Jura, mapped";
}
function goHome(){ S.reg=null; S.app=null; S.sel=null; classes(); setVB(HOME.slice(),true); infoHome(); sync(); }
function openReg(rk,animate){ S.reg=rk; S.app=null; S.sel=null; classes(); setVB(fitBox(regBox(rk),.05),animate); infoReg(rk); sync(); }
function openApp(ai,animate){ S.app=ai; S.reg=APPS[ai].r; S.sel=null; classes(); setVB(fitBox(appBox(ai),.06),animate); infoApp(ai); sync(); }
function pin(ci,fly){ const c=CH[ci]; S.sel=ci; if(S.app===null||!c.apps.some(x=>x[0]===S.app)) S.app=c.a; S.reg=APPS[S.app].r; classes(); infoCh(ci);
  if(fly&&c.bb) setVB(fitBox(c.bb,.35),true); else if(fly) setVB(fitBox(appBox(c.a),.06),true); sync(); }
function unpin(){ const ai=S.app; S.sel=null; classes(); if(ai!==null) infoApp(ai); else infoHome(); sync(); }

function infoHome(){
  const tot=CH.reduce((a,c)=>a+c.ha,0), np=PL.length, nl=CH.filter(c=>c.np).length;
  mapInfo.innerHTML=`<h3>The Jura</h3><p class="sub">${CH.length} producers, ${nl} of them with vines on record · ${np.toLocaleString("en")} plots · ${fmt(tot)} ha of their vines</p>`
   +`<h5>Sectors</h5><ul class="key">`+REG.map(([k,n])=>{ const ha=APPS.reduce((s,a,i)=>s+(a.r===k?APPHA[i]:0),0), nc=CH.filter(c=>APPS[c.a].r===k).length;
      return `<li data-reg="${k}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(n)} <small>${nc} producers</small></span><span class="ha">${fmt(ha)} ha</span></li>`; }).join("")+`</ul>`
   +`<h5>How to read it</h5><p class="note">Each producer's vines have their own colour. Grey: vines of other companies. Hatched: vineyard whose owner is private, so not public. Click a plot for its producer: who owns it, how sure we are, the wine it is known for, what rock it stands on, and the lie of the land.</p>`
   +`<p class="note">The Jura is a land of small family growers who mostly own their vines in their own names, so only about 900 of its roughly 2,100 ha can be traced to a company. Several of its most famous names (Overnoy, Ganevat, Macle, Labet) are in that private part: they are listed with their wines, and marked "not found in register".</p>`;
}
function infoReg(rk){
  const apps=APPS.map((a,i)=>[a,i]).filter(([a])=>a.r===rk);
  mapInfo.innerHTML=`<h3>${H(REG[REGI[rk]][1])}</h3><p class="sub">${apps.length} appellation area${apps.length>1?"s":""} in this atlas</p><h5>Appellations</h5><ul class="key">`
   +apps.map(([a,i])=>{ const n=appN(i), ha=APPHA[i];
     return `<li data-app="${i}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(a.n)} <small>${n} producer${n===1?"":"s"} with plots</small></span><span class="ha">${fmt(ha)} ha</span></li>`; }).join("")+`</ul>`
   +`<h5>Rock under the producers' vines</h5>`+soilKey(soilSum(ci=>APPS[CH[ci].a].r===rk));
}
const CLAV=gv=>/Vin Jaune|Château-Chalon/.test(gv);
function wineBlock(c){ const w=c.w; if(!w||!w.gv) return "";
  const full=(c.lab||short(c.n))+" "+w.gv;
  let h=`<h5>The wine</h5><p><b>${H(w.gv)}</b> <small class="note">the bottle it is best known for</small> ${wlB(full,"")}</p><dl class="facts">`;
  if(w.p) h+=`<dt>Price</dt><dd>about $${w.p.toLocaleString("en")} a bottle <small class="note">(recent vintage, rough US retail${CLAV(w.gv)?"; the 62 cl clavelin":""})</small></dd>`;
  if(w.gb||w.tb) h+=`<dt>Bottles</dt><dd>${w.gb?`about ${fmtN(w.gb)} of it a year`:""}${w.gb&&w.tb?"; ":""}${w.tb?`${w.gb?"all wines ":""}roughly ${fmtN(w.tb)} a year <small class="note">(estimate from its ${w.tbs==="pub"?"published estate size":"registered vines"})</small>`:""}</dd>`;
  return h+`</dl>`+scoreStripList(w,"Wine Enthusiast has not published reviews of this producer's wines, so no scores are shown.","Wine Enthusiast (100-point scale), every wine of this producer it reviewed. The Jura is lightly covered, so many vintages and cuvées are missing.")+WS_FOOT(); }
function infoApp(ai){
  const a=APPS[ai], rows=CH.map((c,i)=>[i,(c.apps.find(x=>x[0]===ai)||[0,0])[1]]).filter(r=>r[1]>0).sort((p,q)=>q[1]-p[1]);
  const oth=(B.othha||{})[a.k]||0, unk=(B.unkha||{})[a.k]||0, missing=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai&&!c.np);
  let h=`<h3>${H(a.n)}</h3><p class="sub">${H(REG[REGI[a.r]][1])} · appellation area ${a.ha.toLocaleString("en")} ha (INAO delimitation)</p>`;
  if(a.bot) h+=`<p><b>Roughly ${fmtN(a.bot)} bottles a year</b> <small class="note">(estimate: about ${a.mha.toLocaleString("en")} ha of mapped vineyard × a typical yield${a.k.startsWith("cdj-")?"; part of this sector's vines go to Crémant du Jura and other labels":""})</small></p>`;
  if(S.mode==="own"){
    h+=`<h5>Who owns the vines</h5><ul class="key">`+rows.map(([i,ha])=>`<li data-ch="${i}"><span class="sw" style="background:${chCol(i)}"></span><span class="nm">${H(CH[i].lab||short(CH[i].n))} <small>${H(CLSS[CH[i].c]||"")}</small></span><span class="ha">${fmt(ha)} ha</span></li>`).join("")
     +`<li><span class="sw" style="background:var(--oth)"></span><span class="nm">Other companies</span><span class="ha">${fmt(oth)} ha</span></li>`
     +(unk?`<li><span class="sw hat"></span><span class="nm">Owner not public</span><span class="ha">≈${fmt(unk)} ha</span></li>`:"")+`</ul>`
     +`<p class="note">"Owner not public" is mapped vineyard (OpenStreetMap) inside the appellation with no company on the register, so roughly the vines of private owners and families.</p>`;
  } else {
    h+=`<h5>What the producers' vines stand on</h5>`+soilKey(soilSum(()=>true,ai))+`<p class="note">Producers' plots only, by the main geological unit under each plot (BRGM 1:50,000).</p>`;
  }
  if(missing.length) h+=`<h5>Family-owned, no plots on record</h5><ul class="key">`+missing.map(([c,i])=>`<li data-ch="${i}"><span class="sw hat"></span><span class="nm">${H(c.lab||short(c.n))} <small>${H(CLSS[c.c]||"")}${c.w&&c.w.t?" · "+H(TIER[c.w.t]):""}</small></span><span class="ha">${c.pha?"≈"+c.pha+" ha":""}</span></li>`).join("")+`</ul><p class="note">These producers own their vines in their own names, so their plots are not public; the hectares are their published estate size. Click one for its wines.</p>`;
  mapInfo.innerHTML=h;
}
function infoCh(ci){
  const c=CH[ci], a=APPS[c.a];
  let h=`<h3>${H(c.n)}</h3><p class="sub">${H(a.n)} · ${H(REG[REGI[a.r]][1])}</p><p><span class="badge">${H(CLS[c.c]||"")}</span>${c.w&&c.w.t&&!SAME[c.c+c.w.t]?` <span class="tier t-${c.w.t}" title="${H(TIERX[c.w.t])}">${H(TIER[c.w.t])}</span>`:""}</p>`+wineBlock(c);
  h+=`<h5>Ownership on record</h5>`;
  if(!c.reg.length){ h+=`<p>${conf("x")}${c.pha?` about <b>${c.pha} ha</b> of vines <small class="note">(published estate size)</small>`:""}</p><p class="note">${H(c.note)}${c.town?" Based at "+H(c.town)+".":""}</p>`
    +`<p class="note">No company in the land register holds this producer's vines, so its plots cannot be drawn.</p><p class="note" style="margin-top:12px"><button type="button" class="tlink" data-app="${c.a}">All of ${H(a.n)}</button></p>`; mapInfo.innerHTML=h; return; }
  h+=`<p>${conf(c.reg[0][1])}${c.split===2?` <span class="conf c-s" title="One company owns this estate and its sister estates, and the register does not say which plot is whose. We gave each plot to the nearest estate, sized to the published vineyard areas.">split inferred</span>`:c.split?` <span class="conf c-s" title="The company also owns other estates; only its plots in this estate's commune are shown here">split by commune</span>`:""} <b>${fmt(c.ha)} ha</b> of vines in ${c.np} plot${c.np>1?"s":""}</p>`
    +(c.towns&&c.towns.length?`<p class="note">Mostly in ${c.towns.slice(0,4).map(([t,ha])=>`${H(t)} ${fmt(ha)} ha`).join(" · ")}.</p>`:"")
    +`<p class="note">Registered to ${c.reg.map(r=>`<b>${H(r[0])}</b>`).join(", ")}.${c.note?" "+H(c.note):""}</p>`;
  if(c.apps.length>1) h+=`<p class="note">By appellation: ${c.apps.map(([ai,ha])=>`${ai>=0?H(APPS[ai].n):"outside the appellations"} ${fmt(ha)} ha`).join(" · ")}.</p>`;
  h+=`<h5>Soil and rock</h5>`+soilBar(c.soil,c.ha);
  const top=c.units[0], nxt=c.units[1], unit=u=>{ const U=UNITS[u[0]]; return `<div class="gtype"><b>${H(SOIL[U[2]][1])} · ${fmt(u[1])} ha</b><small>BRGM unit ${H(U[0])}: ${H(U[1])}</small></div>`; };
  if(top) h+=`<p class="note">The main geological unit under these vines${nxt?", then the next":""}:</p>`+unit(top)+(nxt?unit(nxt):"");
  h+=soilKey(c.soil)+`<p class="note">From the BRGM 1:50,000 geological map: good for the broad rock under a plot, too coarse for features a few dozen metres across.</p>`;
  const t=c.ter;
  if(t){ h+=`<h5>Lie of the land</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average, falling to the ${ASP(t.asp)}</dd><dt>Largest block</dt><dd>${c.blk} ha</dd></dl>`+(t.prof?profileSVG(t.prof.len,t.prof.pts):""); }
  h+=`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-fly="${ci}">Zoom to its vines</button> · <button type="button" class="tlink" data-app="${c.a}">All of ${H(a.n)}</button></p>`;
  mapInfo.innerHTML=h;
}
function buildAppChips(){ const list=APPS.map((a,i)=>[a,i]).filter(([a])=>S.reg===null||a.r===S.reg);
  $("#appChips").innerHTML=list.map(([a,i])=>{ const ha=APPHA[i]; return `<button class="chip" type="button" data-app="${i}" aria-pressed="${S.app===i}">${H(a.n)}${ha?`<span class="ha">${fmt(ha)} ha</span>`:""}</button>`; }).join(""); }
function legend(){ const el=$("#mapLeg"), P=dark()?PALD:PAL;
  if(S.mode==="own") el.innerHTML=`<li><span class="swatch" style="background:${P[0]}"></span><span class="swatch" style="background:${P[1]}"></span><span class="swatch" style="background:${P[2]}"></span>A producer's vines (one colour each)</li><li><span class="swatch" style="background:var(--oth)"></span>Other companies' vines</li><li><span class="swatch" style="background:repeating-linear-gradient(45deg,var(--unk) 0 1.5px,transparent 1.5px 4px);outline:1px solid var(--line-2)"></span>Vineyard, owner not public</li><li><span class="swatch" style="background:var(--aoc);outline:1px solid var(--aoc-line)"></span>Appellation (INAO)</li>`;
  else el.innerHTML=SOIL.map(([k,n],i)=>`<li><span class="swatch" style="background:${soilVar(i)}"></span>${H(n)}</li>`).join("")+`<li><span class="swatch" style="background:var(--oth)"></span>Other companies</li>`;
  if(S.geo) el.insertAdjacentHTML("beforeend",`<li>Geology map shown faintly under the plots, in the same soil colours</li>`); }
function critSection(){ const rows=CH.map((c,i)=>[c,i]).filter(([c])=>c.w&&c.w.sc&&c.w.sc.length).sort((p,q)=>q[0].w.sc.length-p[0].w.sc.length);
  if(!rows.length){ $("#vintBody").innerHTML=`<p class="note">No published scores.</p>`; return; }
  $("#vintBody").innerHTML=`<div class="crit">`+rows.map(([c,i])=>{ const L=c.w.sc.slice().sort((a,b)=>b[0]-a[0]||b[2]-a[2]), best=Math.max(...L.map(x=>x[2]));
    return `<div class="crg"><button type="button" class="tlink crn" data-go="${i}">${H(c.n)}</button><span class="crs">${L.length} review${L.length>1?"s":""} · best ${best}</span><ul class="wsc">`
      +L.map(([y,wn,v])=>`<li><span class="sy">${y}</span><span class="wn">${H(wn)}</span><b class="${sband(v)}">${v}</b></li>`).join("")+`</ul></div>`; }).join("")+`</div>`
   +`<p class="note">Not reviewed there: ${CH.filter(c=>!(c.w&&c.w.sc&&c.w.sc.length)).map(c=>H(c.lab||short(c.n))).join(", ")}.</p>`; }
$("#vintBody").addEventListener("click",e=>{ const b=e.target.closest("[data-go]"); if(b) openDrawer(+b.dataset.go,b); });
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>{ APPS.forEach((a,ai)=>{ if(a.r!==rk) return; const cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].ha-p[0].ha));
    if(!cs.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")}${c.w&&c.w.t&&c.w.t!=="cl"&&!SAME[c.c+c.w.t]?" · "+H(TIER[c.w.t]):""}${c.reg.length?"":" · family-owned"+(c.pha?", ≈"+c.pha+" ha":"")}</span><span class="ch">${c.np?fmt(c.ha)+" ha":"–"}</span>${c.np?soilBar(c.soil,c.ha):"<span></span>"}</button>`).join("")+`</div>`; }); });
  $("#clist").innerHTML=h; }

bootRegion({
  atlasTitle:"Jura Atlas", drawerLabel:"Producer",
  profileEx:2, profileSubj:"the producer's largest block of vines", profileSame:"the same for every producer",
  init(){ vbCur=HOME.slice(); applyVB(vbCur); classes(); infoHome(); critSection(); buildList(); }
});
