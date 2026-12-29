/* ===== Piedmont Atlas (v1, Nov 2026) =====
   Barolo and Barbaresco by village (MGAs), Roero, Dogliani and Nizza, with OpenStreetMap vineyards and
   best-known producers. Uses build/region_core.js for shared engine logic. */
initRegionData(PIE,{
  tab:"piedmont", fitAspect:true, fitBothAxes:true, metricZoom:true, graphColor:true,
  colorSort:c=>c.crus.length, coverFallback:[-190,-185,826,1035],
  prepCh(){ CH.forEach(c=>{ c.ha=c.crus.length; c.np=1; c.reg=[]; c.bb=uni(c.apps.map(x=>PIE.apps[x[0]].bb).concat([[c.xy[0],c.xy[1],c.xy[0],c.xy[1]]])); }); }
});

const CLS={L:"Legend",T:"Top estate",S:"Rising star",H:"Big house",V:"Good value",C:"Co-operative"}, CLSS=CLS;
const CORD={L:0,T:1,S:2,H:3,V:4,C:5}, KEY1=new Set(["L"]);
const TIER={cult:"Cult wine",top:"Leading estate",ref:"Benchmark",cl:"Classic estate",val:"Good value",big:"Large house"};
const SAME={Ttop:1,Lcult:1,Hbig:1,Cbig:1,Lref:1,Vval:1};
const TIERX={cult:"Sought-after and allocated; prices far above the rest of the region",top:"One of Piedmont's leading estates",ref:"The reference producer for its appellation",cl:"A classic family estate",val:"A reliable wine for the price",big:"A large house or co-operative"};
const APPHA=APPS.map(a=>a.mha||0);
const appN=ai=>CH.filter(c=>c.apps.some(x=>x[0]===ai)).length;
const VILL=rk=>rk==="barolo"||rk==="barbaresco", DPRE={barolo:"Barolo",barbaresco:"Barbaresco"};
function short(n){ return n.replace(/ \(.*\)$/,""); }
function setTS(){ const w=svgMap.getBoundingClientRect().width||600; svgMap.style.setProperty("--ts",(VBW/w).toFixed(4));
  svgMap.style.setProperty("--lk",(1.3*VBW/w).toFixed(4)); }
function declutter(){ regionDeclutter(t=>t.classList.contains("lr")?3e6:t.classList.contains("la")?2e6:t.classList.contains("sel")?1e6:t.classList.contains("lm")?(t.classList.contains("csel")?1.5e6:1+(MGA.mga[+t.dataset.cru][5]||0)/1e4):(10-(CORD[(CH[+t.dataset.ch]||{}).c]||5))*10+((CH[+t.dataset.ch]||{}).crus||[]).length); }

function wineInfo(a){ const st=a.st||"", gr=a.gr||[];
  return `<h5>Wines and grapes</h5><p class="stl">`+[...st].map((c,j)=>`<span class="stb s${c}" data-wstyle="${c}"><i class="gd ${c}"></i>${STN[c]}${j===0&&st.length>1?" <small>main</small>":""}</span>`).join("")+`</p>`
   +(a.note?`<p class="note">${H(a.note)}</p>`:"")
   +`<div class="tags">`+gr.map(([g,c])=>`<b class="g${c}" data-gcol="${c}" title="${GTT[c]}"><i class="gd ${c}"></i>${H(g)}</b>`).join("")+`</div>`
   +`<div class="gleg"><span><i class="gd r"></i>Red</span><span><i class="gd w"></i>White</span>${gr.some(x=>x[1]==="p")?`<span><i class="gd p"></i>Rosé</span>`:""}</div>`; }

function buildMap(){
  let h=`<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="1" height="1" patternTransform="rotate(45)"><rect id="hatchR" width=".3" height="1" fill="var(--unk)"/></pattern></defs>`;
  h+=`<rect class="sky" x="-2000" y="-2000" width="5000" height="5000"/>`;
  h+=`<g id="gReg">`+REG.map(([k])=>{ const r=B.rg.find(x=>x.k===k); return r?`<path class="rga" data-reg="${k}" d="${dpath(r.g)}"/>`:""; }).join("")+`</g>`;
  const ord=APPS.map((a,i)=>i).sort((i,j)=>APPS[j].ha-APPS[i].ha);
  h+=`<g id="gAoc">`+ord.map(i=>`<path class="aoc" data-app="${i}" d="${dpath(APPS[i].g)}"/>`).join("")+`</g>`;
  h+=`<g id="gPlots"><g id="gUnk">`+Object.entries(B.unk).map(([k,s])=>`<path class="unk vine" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  h+=`<g id="gCru">`+MGA.mga.map((m,i)=>`<path class="cru" data-cru="${i}" d="${dpath(m[2])}"/>`).join("")+`</g>`;
  h+=`<g id="gOwn">`+CH.map((c,i)=>`<circle class="chp wm" data-ch="${i}" cx="${c.xy[0]}" cy="${c.xy[1]}" r="1"/>`).join("")+`</g>`;
  h+=`<g class="labs" id="gLabC">`+CH.map((c,i)=>`<text class="lc${KEY1.has(c.c)?" k1":""}" data-ch="${i}" x="${c.xy[0]}" y="${c.xy[1]}" dy="-1.1em" text-anchor="middle">${H(c.lab||c.n)}</text>`).join("")+`</g></g>`;
  h+=`<g class="labs" id="gLab">`+B.rg.map(r=>`<text class="lr" data-reg="${r.k}" x="${r.xy[0]}" y="${r.xy[1]}" text-anchor="middle">${H(r.n)}</text>`).join("")
    +MGA.mga.map((m,i)=>`<text class="lm" data-cru="${i}" x="${m[3][0]}" y="${m[3][1]}" text-anchor="middle">${H(m[0])}</text>`).join("")
    +APPS.map((a,i)=>`<text class="la" data-app="${i}" x="${a.xy[0]}" y="${a.xy[1]}" text-anchor="middle">${H(a.n.replace(" (village)",""))}</text>`).join("")+`</g>`;
  svgMap.innerHTML=h; paintOwners();
}
function tipText(t){ if(!t||!t.closest) return null;
  const c=t.closest(".chp"); if(c){ const C=CH[+c.dataset.ch]; return `<b>${H(C.n)}</b><small>${H(CLSS[C.c]||"")} · winery at ${H(C.town)}</small>`; }
  const cu=t.closest(".cru"); if(cu){ const m=MGA.mga[+cu.dataset.cru], ps=cruProducers(m[0]);
    return `<b>${H(m[0])}</b><small>Cru (MGA) · ${H(cruVill(m))}${ps.length?` · ${ps.length} producer${ps.length>1?"s":""} here bottle it`:""}</small>`; }
  const v=t.closest(".vine"); if(v){ const ai=APPS.findIndex(a=>a.k===v.dataset.k), A=APPS[ai];
    const ps=S.sel!==null&&CH[S.sel].apps.some(x=>x[0]===ai)?[S.sel]:CH.map((c,i)=>i).filter(i=>CH[i].apps.some(x=>x[0]===ai));
    return `<b>Vineyard · ${H(A.n)}</b><small>${ps.length?(S.sel!==null&&ps[0]===S.sel?H(CH[S.sel].n)+" bottles "+CH[S.sel].crus.filter(x=>x[1]===ai).map(x=>H(x[0])).join(", ")+" here":ps.length+" producer"+(ps.length>1?"s":"")+" in this atlas bottle crus here"):"owner not public"}</small>`; }
  const r=t.closest(".rga"); if(r&&r.dataset.reg!==S.reg){ const g=B.rg.find(x=>x.k===r.dataset.reg); return `<b>${H(g.n)}</b><small>click to see its ${g.k==="barolo"||g.k==="barbaresco"?"villages":"vineyards"}</small>`; }
  const a=t.closest(".aoc"); if(a){ const A=APPS[+a.dataset.app]; return `<b>${H(A.n)}</b><small>${S.app===+a.dataset.app?((MGA.vm[A.k]||[]).length?(MGA.vm[A.k]||[]).length+" crus (MGAs) drawn":A.crus.length?A.crus.length+" main crus listed":"appellation area"):"click to see its vineyards"}</small>`; }
  return null; }
function classes(){
  const inReg=ai=>S.reg===null||APPS[ai].r===S.reg;
  const inRegC=c=>S.reg===null||APPS[c.a].r===S.reg||c.apps.some(x=>APPS[x[0]].r===S.reg);
  const selA=S.sel!==null?new Set(CH[S.sel].apps.map(x=>x[0])):null;
  svgMap.querySelectorAll(".aoc").forEach(p=>{ const ai=+p.dataset.app; p.classList.toggle("on",S.app===ai||(selA&&selA.has(ai)));
    p.classList.toggle("dim",!inReg(ai)||(S.app!==null&&S.app!==ai&&!(selA&&selA.has(ai)))); });
  svgMap.querySelectorAll(".la").forEach(p=>{ const ai=+p.dataset.app; p.style.display=(S.reg!==null&&inReg(ai))||S.app===ai||(selA&&selA.has(ai))?"":"none"; });
  svgMap.querySelectorAll(".rga").forEach(p=>{ p.classList.toggle("cur",p.dataset.reg===S.reg); });
  const ak=S.app!==null?APPS[S.app].k:null;
  svgMap.querySelectorAll(".vine").forEach(p=>{ const ai=APPS.findIndex(a=>a.k===p.dataset.k);
    p.classList.toggle("off",ak!==null&&p.dataset.k!==ak&&!(selA&&selA.has(ai))); p.classList.toggle("selv",!!(selA&&selA.has(ai))); });
  { const pickN=S.sel!==null?new Set(CH[S.sel].crus.map(x=>cruKey(x[0]))):null;
    svgMap.querySelectorAll(".cru").forEach(p=>{ const i=+p.dataset.cru, m=MGA.mga[i], inV=ak!==null&&m[1].includes(ak);
      const pk=!!(pickN&&pickN.has(cruKey(m[0]))&&(m[1].some(k=>selA&&selA.has(APPS.findIndex(a=>a.k===k)))));
      p.classList.toggle("show",inV||pk||S.cru===i); p.classList.toggle("faint",!inV&&!pk&&S.cru!==i&&S.reg!==null&&m[4]===S.reg);
      p.classList.toggle("pick",pk); p.classList.toggle("csel",S.cru===i); });
    svgMap.querySelectorAll(".lm").forEach(p=>{ const i=+p.dataset.cru, m=MGA.mga[i];
      const pk=!!(pickN&&pickN.has(cruKey(m[0]))&&(m[1].some(k=>selA&&selA.has(APPS.findIndex(a=>a.k===k)))));
      p.classList.toggle("show",(ak!==null&&m[1].includes(ak)&&S.sel===null)||pk||S.cru===i); p.classList.toggle("csel",S.cru===i); }); }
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
function goHome(){ S.reg=null; S.app=null; S.sel=null; classes(); setVB(HOME.slice(),true); infoHome(); sync(); }
function openReg(rk,animate){ S.reg=rk; S.app=null; S.sel=null; classes(); setVB(fitBox(regBox(rk),.05),animate); infoReg(rk); sync(); }
function openApp(ai,animate){ S.app=ai; S.reg=APPS[ai].r; S.sel=null; classes(); setVB(fitBox(appBox(ai),.06),animate); infoApp(ai); sync(); }
function pin(ci,fly,ai){ const c=CH[ci]; S.sel=ci; if(ai!=null&&ai>=0) S.app=ai; if(S.app===null||!(c.apps.some(x=>x[0]===S.app)||c.a===S.app)) S.app=c.a; S.reg=APPS[S.app].r; classes(); infoCh(ci);
  if(fly&&c.bb) setVB(fitBox(c.bb,.35),true); else if(fly) setVB(fitBox(appBox(c.a),.06),true); sync(); }
function unpin(){ const ai=S.app; S.sel=null; classes(); if(ai!==null) infoApp(ai); else infoHome(); sync(); }
function ctxApp(ci){ const c=CH[ci]; return S.app!==null&&(S.app===c.a||c.apps.some(x=>x[0]===S.app))?S.app:c.a; }

function infoHome(){
  const tot=APPS.reduce((s,a)=>s+(a.mha||0),0);
  mapInfo.innerHTML=`<h3>Piedmont</h3><p class="sub">${REG.length} areas · ${APPS.length} village and appellation areas · ${CH.length} producers · about ${fmt(tot)} ha of mapped vineyard</p>`
   +`<h5>Areas</h5><ul class="key">`+REG.map(([k,n])=>{ const r=B.rg.find(x=>x.k===k), nc=CH.filter(c=>APPS[c.a].r===k).length;
      return `<li data-reg="${k}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(n)} <small>${nc} producers</small></span><span class="ha">${fmt(r.mha)} ha</span></li>`; }).join("")+`</ul>`
   +`<h5>How to read it</h5><p class="note">Areas first: click Barolo or Barbaresco to see its villages, then a village for its crus (drawn and named) and the producers who bottle them; click a cru for its own panel. The green ground is vineyard (OpenStreetMap). Each dot is a producer's winery; click one for its wines, its crus and where they are.</p>`
   +`<p class="note">Italy has no public register of who owns which vineyard, so unlike the French tabs this page cannot draw each estate's plots. The crus (MGAs) each producer bottles are public, on its labels. In Barolo and Barbaresco every official cru is drawn, traced from the Consorzio's and Enogea's MGA maps: pick a village to see its crus, and a producer to see the crus it bottles.</p>`;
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
function wineBlock(c){ const w=c.w; if(!w||!w.gv) return "";
  const full=(c.lab||short(c.n))+" "+w.gv;
  let h=`<h5>The wine</h5><p><b>${H(w.gv)}</b> <small class="note">the bottle it is best known for</small> ${wlB(full,"")}</p><dl class="facts">`;
  if(w.p) h+=`<dt>Price</dt><dd>about $${w.p.toLocaleString("en")} a bottle <small class="note">(recent vintage, rough US retail)</small></dd>`;
  if(w.gb||w.tb) h+=`<dt>Bottles</dt><dd>${w.gb?`about ${fmtN(w.gb)} of it a year`:""}${w.gb&&w.tb?"; ":""}${w.tb?`${w.gb?"all wines ":""}roughly ${fmtN(w.tb)} a year <small class="note">(estimate from its ${w.tbs==="pub"?"published estate size":"registered vines"})</small>`:""}</dd>`;
  return h+`</dl>`+scoreStripList(w,"Wine Enthusiast has no reviews of this producer's top wine, so no scores are shown.","Wine Enthusiast (100-point scale), its reviews of this producer's top wine by vintage (read 26 Nov 2026). Coverage is uneven, so some vintages and cuvées are missing.")+WS_FOOT(); }
function infoApp(ai){
  const a=APPS[ai];
  const rows=CH.map((c,i)=>[i,c.crus.filter(x=>x[1]===ai).map(x=>x[0])]).filter(r=>r[1].length).sort((p,q)=>CORD[CH[p[0]].c]-CORD[CH[q[0]].c]||q[1].length-p[1].length);
  const vill=VILL(a.r);
  let h=`<h3>${H(a.n)}</h3><p class="sub">${H(REG[REGI[a.r]][1])} · ${vill?"village of the DOCG (official subzone)":"appellation"} · area about ${a.ha.toLocaleString("en")} ha</p>`;
  if(a.how==="p") h+=`<p class="note"><span class="conf c-s">approximate area</span> Only part of this commune is in ${H(REG[REGI[a.r]][1])}; the area drawn is its vineyard next to the fully included villages, so the edge is an estimate.</p>`;
  if(a.bot) h+=`<p><b>Roughly ${fmtN(a.bot)} bottles a year</b> <small class="note">(estimate: about ${a.mha.toLocaleString("en")} ha of mapped vineyard × a typical yield; it includes the other wines these vineyards make)</small></p>`;
  h+=wineInfo(a);
  const vm=MGA.vm[a.k]||[];
  if(vm.length){ const kn=new Set((a.crus||[]).map(cruKey));
    h+=`<h5>Its ${vm.length} crus (MGAs)</h5><div class="tags crus">`+vm.map(n=>`<b class="mg${kn.has(cruKey(n))?" kn":""}" data-cru="${cruIdx(n,a.k)}">${H(n)}</b>`).join("")+`</div><p class="note">The full official list${a.k==="b-monforte"?" (the labeled map names 10 of the 11 it counts here)":""}; the best-known are in bold. Click one, or its outline on the map. Outlines are traced from the Consorzio's and Enogea's MGA maps and fitted to this map, so their edges are approximate.${a.how==="p"?" Crus can run past this village's estimated edge.":""}</p>`; }
  else if(a.crus&&a.crus.length) h+=`<h5>Its best-known crus</h5><div class="tags crus">`+a.crus.map(n=>`<b>${H(n)}</b>`).join("")+`</div>`;
  h+=`<h5>Producers with crus here</h5>`+(rows.length?`<ul class="key">`+rows.map(([i,cs])=>`<li data-ch="${i}"><span class="sw" style="background:${chCol(i)};border-radius:50%"></span><span class="nm">${H(CH[i].lab||CH[i].n)} <small>${cs.map(H).join(", ")}</small></span><span class="ha">${H(CLSS[CH[i].c]||"")}</span></li>`).join("")+`</ul>`:`<p class="note">None of the producers in this atlas bottles a cru from here.</p>`);
  const t=a.ter;
  if(t){ h+=`<h5>Lie of the land</h5><dl class="facts">${a.zr?`<dt>Vineyards</dt><dd>${a.zr[0]}–${a.zr[1]} m above sea level</dd>`:""}<dt>Largest block</dt><dd>${a.blk} ha, ${Math.round(t.zmin)}–${Math.round(t.zmax)} m, ${t.grade}% on average, falling to the ${ASP(t.asp)}</dd></dl>`;
    if(t.prof) h+=profileSVG(t.prof.len,t.prof.pts,2,"the largest block of mapped vineyard here"); }
  h+=`<p class="note">Vineyard: OpenStreetMap (landuse=vineyard), about ${fmt((B.unkha||{})[a.k]||0)} ha here; owners are not public in Italy.</p>`;
  mapInfo.innerHTML=h;
}
function infoCh(ci){
  const c=CH[ci], cur=ctxApp(ci), a=APPS[cur], home=APPS[c.a];
  let h=`<h3>${H(c.n)}</h3><p class="sub">${H(a.n)} · ${H(REG[REGI[a.r]][1])} · winery at ${H(c.town)}${cur!==c.a?` (home: ${H(home.n)})`:""}</p><p><span class="badge">${H(CLS[c.c]||"")}</span>${c.w&&c.w.t&&!SAME[c.c+c.w.t]?` <span class="tier t-${c.w.t}" title="${H(TIERX[c.w.t])}">${H(TIER[c.w.t])}</span>`:""}</p>`+wineBlock(c);
  const byV={}; c.crus.forEach(([n,ai])=>(byV[ai]=byV[ai]||[]).push(n));
  const vs=Object.keys(byV).map(Number).sort((p,q)=>(q===cur)-(p===cur)||byV[q].length-byV[p].length);
  if(vs.length){
    h+=`<h5>${vs.length>1?`Bottles crus from ${vs.length} villages`:"Where its crus are"}</h5><ul class="key">`+vs.map(ai=>`<li data-pinapp="${ci}~${ai}" style="cursor:pointer"${ai===cur?' class="cur"':""}><span class="sw" style="background:${chCol(ci)};opacity:${ai===cur?1:.5}"></span><span class="nm">${H(APPS[ai].n)}${ai===cur?" <small>shown</small>":""}${ai===c.a?" <small>home</small>":""}</span><span class="ha">${byV[ai].length} cru${byV[ai].length>1?"s":""}</span></li>`).join("")+`</ul>`;
    const gv=(c.w&&c.w.gv)||"", fn=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    const wn=(n,ai)=>{ const b=n.replace(/ \(.*\)$/,""); if(gv&&fn(gv).includes(fn(b))) return gv; const p=DPRE[APPS[ai].r]; return p?p+" "+b:b; };
    h+=`<h5>Top wines${vs.length>1?" by village":""}</h5><dl class="facts tw">`+vs.map(ai=>`<dt>${H(APPS[ai].n)}</dt><dd>${byV[ai].map(n=>H(wn(n,ai))).join(" · ")}</dd>`).join("")+`</dl>`
     +`<p class="note">From its labels: the main cru bottlings, not a full record of the vines it owns. Italy has no public register of vineyard owners, so its plots are not drawn; the crus it bottles are highlighted on the map, and their villages outlined.${vs.length>1?" Click a village to see the producer there.":""}</p>`; }
  h+=`<h5>About it</h5><p class="note">${H(c.note)}${c.pha?` About <b>${c.pha} ha</b> of vines <small>(published estate size, rough)</small>.`:""}</p>`;
  const t=a.ter;
  if(t&&VILL(a.r)) h+=`<h5>Lie of the land in ${H(a.n)}</h5><dl class="facts">${a.zr?`<dt>Vineyards</dt><dd>${a.zr[0]}–${a.zr[1]} m</dd>`:""}<dt>Largest block</dt><dd>${a.blk} ha, ${t.grade}% on average, falling to the ${ASP(t.asp)}</dd></dl>`
     +(t.prof?profileSVG(t.prof.len,t.prof.pts,2,"the largest block of mapped vineyard in "+H(a.n)):"");
  h+=`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-fly="${ci}">Zoom to its villages</button> · <button type="button" class="tlink" data-app="${cur}">All of ${H(a.n)}</button></p>`;
  mapInfo.innerHTML=h;
}
function buildAppChips(){ const list=APPS.map((a,i)=>[a,i]).filter(([a])=>S.reg===null||a.r===S.reg);
  $("#appChips").innerHTML=list.map(([a,i])=>{ const ha=APPHA[i]; return `<button class="chip" type="button" data-app="${i}" aria-pressed="${S.app===i}">${H(a.n)}${ha?`<span class="ha">${fmt(ha)} ha</span>`:""}</button>`; }).join(""); }
function legend(){ const el=$("#mapLeg"), P=dark()?PALD:PAL;
  el.innerHTML=`<li><span class="swatch" style="background:${P[0]};border-radius:50%"></span><span class="swatch" style="background:${P[1]};border-radius:50%"></span>A producer's winery (one colour each)</li><li><span class="swatch" style="background:var(--vine)"></span>Vineyard (OpenStreetMap), owner not public</li><li><span class="swatch" style="background:var(--aoc);outline:1px solid var(--aoc-line)"></span>Village or appellation area</li><li><span class="swatch" style="background:transparent;outline:1px solid var(--accent)"></span>Cru (MGA), traced from the official maps</li>`; }
function critSection(){ const rows=CH.map((c,i)=>[c,i]).filter(([c])=>c.w&&c.w.sc&&c.w.sc.length).sort((p,q)=>q[0].w.sc.length-p[0].w.sc.length);
  if(!rows.length){ $("#vintBody").innerHTML=`<p class="note">No published scores.</p>`; return; }
  $("#vintBody").innerHTML=`<div class="crit">`+rows.map(([c,i])=>{ const L=c.w.sc.slice().sort((a,b)=>b[0]-a[0]||b[2]-a[2]), best=Math.max(...L.map(x=>x[2]));
    return `<div class="crg"><button type="button" class="tlink crn" data-go="${i}">${H(c.n)}</button><span class="crs">${L.length} review${L.length>1?"s":""} · best ${best}</span><ul class="wsc">`
      +L.map(([y,wn,v])=>`<li><span class="sy">${y}</span><span class="wn">${H(wn)}</span><b class="${sband(v)}">${v}</b></li>`).join("")+`</ul></div>`; }).join("")+`</div>`
   +`<p class="note">Not reviewed there: ${CH.filter(c=>!(c.w&&c.w.sc&&c.w.sc.length)).map(c=>H(c.lab||short(c.n))).join(", ")}.</p>`; }
$("#vintBody").addEventListener("click",e=>{ const b=e.target.closest("[data-go]"); if(b) openDrawer(+b.dataset.go,b); });
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>{ APPS.forEach((a,ai)=>{ if(a.r!==rk) return; const cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].crus.length-p[0].crus.length));
    if(!cs.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")}${c.w&&c.w.t&&!SAME[c.c+c.w.t]?" · "+H(TIER[c.w.t]):""} · ${H(c.w.gv)}</span><span class="ch">${c.w.p?"$"+c.w.p.toLocaleString("en"):"–"}</span><span class="cr">${c.crus.slice(0,4).map(x=>H(x[0].replace(/ \(.*\)$/,""))).join(" · ")}${c.crus.length>4?" …":""}</span></button>`).join("")+`</div>`; }); });
  $("#clist").innerHTML=h; }

/* ---------- MGA crus ---------- */
S.cru=null;
function cruKey(n){ return String(n).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/\s*\((part|in [^)]*|[^)]*)\)\s*$/,"").replace(/[’']/g,"'").replace(/\s*-\s*/g,"-").replace(/^s\. ?/,"san ").trim(); }
function cruIdx(n,k){ const key=cruKey(n); let j=MGA.mga.findIndex(m=>cruKey(m[0])===key&&m[1].includes(k)); if(j<0) j=MGA.mga.findIndex(m=>cruKey(m[0])===key); return j; }
function cruVill(m){ return m[1].length?m[1].map(k=>{ const a=APPS.find(x=>x.k===k); return a?a.n.replace(" (village)",""):k; }).join(" and "):"Cherasco (not drawn on this page)"; }
function cruProducers(n){ const key=cruKey(n); return CH.map((c,i)=>[c,i]).filter(([c])=>c.crus.some(x=>cruKey(x[0])===key)).map(([c,i])=>i); }
function infoCru(i){ const m=MGA.mga[i], ps=cruProducers(m[0]), others=MGA.mga.map((x,j)=>[x,j]).filter(([x,j])=>j!==i&&cruKey(x[0])===cruKey(m[0]));
  const vl=m[1].map(k=>APPS.findIndex(a=>a.k===k)).filter(x=>x>=0);
  let h=`<h3>${H(m[0])}</h3><p class="sub">Cru (MGA) of ${H(REG[REGI[m[4]]][1])} · in ${vl.length?vl.map(ai=>`<a href="#" data-app="${ai}">${H(APPS[ai].n.replace(" (village)",""))}</a>`).join(" and "):"Cherasco"} · about ${fmt(Math.round(m[5]||0))} ha as drawn</p>`;
  if(others.length) h+=`<p class="note">The cru carries on into ${others.map(([x,j])=>`<a href="#" data-cru="${j}">${H(cruVill(x))}</a>`).join(" and ")}, drawn there separately.</p>`;
  h+=`<h5>Producers here who bottle it</h5>`+(ps.length?`<ul class="key">`+ps.map(ci=>`<li data-ch="${ci}"><span class="sw" style="background:${chCol(ci)};border-radius:50%"></span><span class="nm">${H(CH[ci].lab||CH[ci].n)} <small>${H(CH[ci].town||"")}</small></span><span class="ha">${H(CLSS[CH[ci].c]||"")}</span></li>`).join("")+`</ul>`:`<p class="note">None of the ${CH.length} producers in this atlas lists it among its main crus.</p>`);
  h+=`<p class="note">Outline traced from the Consorzio's and Enogea's MGA maps and fitted to this map, so its edge is approximate (often by 50 to 100 m). The area is measured on the drawing, so it is a rough guide only.</p>`;
  mapInfo.innerHTML=h; }
function selectCru(i){ const m=MGA.mga[i]; if(!m) return; const ks=m[1].map(k=>APPS.findIndex(a=>a.k===k)).filter(x=>x>=0);
  const ai=ks.includes(S.app)?S.app:(ks[0]!=null?ks[0]:null); const flyV=ai!==S.app;
  S.sel=null; S.cru=i; if(ai!==null){ S.app=ai; S.reg=APPS[ai].r; } else { S.reg=m[4]; }
  classes(); infoCru(i); if(flyV&&ai!==null) setVB(fitBox(appBox(ai),.06),true); sync(); }
["goHome","openReg","openApp","pin","unpin"].forEach(fn=>{ const o=window[fn]; if(typeof o!=="function") return; window[fn]=function(){ S.cru=null; return o.apply(this,arguments); }; });

bootRegion({
  atlasTitle:"Piedmont Atlas", drawerLabel:"Producer",
  profileEx:2, profileSubj:"the producer's largest block of vines", profileSame:"the same everywhere on this page",
  onQueueLabels(sc){ svgMap.querySelectorAll("#gOwn .wm").forEach(c=>c.setAttribute("r",((c.classList.contains("sel")?7:4.5)/sc).toFixed(4))); },
  onInfoClick(e){ const pa=e.target.closest("[data-pinapp]"); if(pa){ const [ci,ai]=pa.dataset.pinapp.split("~").map(Number); pin(ci,true,ai); return true; }
    const cu=e.target.closest("[data-cru]"); if(cu&&+cu.dataset.cru>=0){ e.preventDefault(); selectCru(+cu.dataset.cru); return true; }
    if(e.target.closest("a[data-app]")) e.preventDefault(); return false; },
  onMapClick(t){ const cu=t&&t.closest&&t.closest(".cru"); if(cu&&!(t.closest("[data-ch]"))){ const i=+cu.dataset.cru; if(S.cru===i){ S.cru=null; classes(); infoApp(S.app); sync(); } else selectCru(i); return true; }
    /* CC-036: another village or area opens on the first click, also while a cru is picked */
    const go=t&&t.closest&&t.closest(".rga,.lr[data-reg],[data-app]"); if(go&&(go.dataset.app!=null?+go.dataset.app!==S.app:go.dataset.reg!==S.reg)) return false;
    if(S.cru!==null&&!(t&&t.closest&&t.closest("[data-ch]"))){ S.cru=null; classes(); if(S.app!==null) infoApp(S.app); else infoHome(); sync(); return true; } return false; },
  init(){
    const dw=document.getElementById("dwBody");
    if(dw) dw.addEventListener("click",e=>{ const pa=e.target.closest("[data-pinapp]"); if(pa){ const [ci,ai]=pa.dataset.pinapp.split("~").map(Number); pin(ci,true,ai); dw.innerHTML=mapInfo.innerHTML; dw.scrollTop=0; } });
    vbCur=HOME.slice(); applyVB(vbCur); classes(); infoHome(); critSection(); buildList();
  }
});
