/* ===== Rioja Atlas (v38, Nov 2026) =====
   Rioja's three subzones -> its 140 villages -> bodegas and Viñedos Singulares.
   Uses build/region_core.js for shared engine logic. */
const VS=RJX.vs||[];
initRegionData(RJX,{tab:PG.tab,fitAspect:true,metricZoom:true,multireg:true,minW:1.5,coverFallback:[10,-47,904,1930]});
MAXW=HOME[2]*1.3;

const CLS={L:"Benchmark house",T:"Top estate",S:"New-wave star",H:"Large house",V:"Good value",C:"Co-operative"}, CLSS=CLS;
const TIERX={L:"One of Rioja's historic houses, a reference for the classic style",T:"A leading estate, priced and sought after as such",S:"A newer grower or estate whose wines are in demand",H:"A large house, often buying grapes as well as growing them",V:"A reliable wine for the price",C:"A growers' co-operative"};
const CORD={L:0,T:1,S:2,H:3,V:4,C:5}, KEY1=new Set(["L","T"]);
const ZTXT={
  alta:"The west and centre, south of the Ebro from Haro to Logroño, plus the Sonsierra villages on the north bank. Atlantic-influenced and fairly cool; clay-limestone, iron-rich clay and alluvial terraces. Home of the Haro railway-station houses.",
  alavesa:"The Álava villages between the Ebro and the Sierra de Cantabria, which shelters them from the north. Small plots of mostly Tempranillo on clay-limestone terraces, many of them old bush vines.",
  oriental:"The warmer, drier east, from Logroño's edge down the Ebro to Alfaro and up the Cidacos and Alhama valleys, with the Navarra villages across the river. Alluvial and iron-rich clay soils; Garnacha's home, especially on the slopes of Monte Yerga."};
const SPAIN_NOTE=`Spain has no public register of who owns which vineyard (the Catastro keeps owners private), so unlike the French tabs no producer's plots are drawn. Each bodega is shown at its winery, with its vineyard size as the bodega publishes it.`;
function short(n){ return n.replace(/^(Bodegas?|Bodegas y Viñedos) /,"").replace(/ \(.*\)$/,""); }
function paintOwners(){}
function setTS(){ const w=svgMap.getBoundingClientRect().width||600; svgMap.style.setProperty("--ts",(VBW/w).toFixed(4));
  svgMap.style.setProperty("--lk",(1.3*VBW/w).toFixed(4)); }
function declutter(){ regionDeclutter(); }
function sizeMarks(sc){ const px=v=>(v/sc).toFixed(4);
  svgMap.querySelectorAll("#gOwn .chp").forEach(c=>c.setAttribute("r",px(c.classList.contains("k1")?6.5:5)));
  const d=4.2/sc; svgMap.querySelectorAll("#gVs .vsm").forEach(p=>{ const x=+p.dataset.x, y=+p.dataset.y; p.setAttribute("d",`M${x} ${y-d}L${x+d} ${y}L${x} ${y+d}L${x-d} ${y}Z`); }); }

function stDots(k){ return `<span class="stdots" title="${[...(AI.st[k]||"")].map(c=>STN[c]).join(", ")}">`+[...(AI.st[k]||"")].map(c=>`<i class="gd ${c}"></i>`).join("")+`</span>`; }
function wineInfo(k){ const st=AI.st[k]||"", gr=AI.gr[k]||[];
  return `<h5>Wines and grapes</h5><p class="stl">`+[...st].map((c,j)=>`<span class="stb s${c}" data-wstyle="${c}"><i class="gd ${c}"></i>${STN[c]}${j===0&&st.length>1?" <small>main</small>":""}</span>`).join("")+`</p>`
   +(AI.note[k]?`<p class="note">${H(AI.note[k])}</p>`:"")
   +`<div class="tags">`+gr.map(([g,c])=>`<b class="g${c}" data-gcol="${c}" title="${GTT[c]}"><i class="gd ${c}"></i>${H(g)}</b>`).join("")+`</div>`
   +`<div class="gleg"><span><i class="gd r"></i>Red</span><span><i class="gd w"></i>White</span>${gr.some(x=>x[1]==="p")?`<span><i class="gd p"></i>Rosé</span>`:""}${gr.some(x=>x[1]==="b")?`<span><i class="gd b"></i>White grape in the red</span>`:""}</div>`; }

function buildMap(){
  let h=`<defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="1" height="1" patternTransform="rotate(45)"><rect id="hatchR" width=".3" height="1" fill="var(--unk)"/></pattern></defs>`;
  h+=`<defs>`+[...new Set(APPS.map(a=>(AI.st[a.k]||"")))].filter(x=>x).map(st=>`<pattern id="st-${st}" patternUnits="userSpaceOnUse" width="${4*st.length}" height="1" patternTransform="rotate(-35)">`+[...st].map((c,j)=>`<rect x="${4*j}" width="4" height="1" style="fill:var(--g-${c})"/>`).join("")+`</pattern>`).join("")+`</defs>`;
  h+=`<rect class="sky" x="-2000" y="-2000" width="5000" height="5000"/>`;
  const gd=SOIL.map(()=>[]); B.geol.forEach(([u,s])=>{ gd[UNITS[u][2]].push(dpath(s)); });
  h+=`<g id="gGeo" style="display:none">`+gd.map((d,k)=>d.length?`<path class="geo" style="fill:${soilVar(k)}" d="${d.join("")}"/>`:"").join("")+`</g>`;
  const ord=APPS.map((a,i)=>i).sort((i,j)=>APPS[j].ha-APPS[i].ha), RGO=REG.map(r=>r[0]);
  h+=`<g id="gReg">`+RGO.map(k=>{ const r=B.rg.find(x=>x.k===k); return r?`<path class="rga" data-reg="${k}" d="${dpath(r.g)}"/>`:""; }).join("")+`</g>`;
  h+=`<g id="gAoc">`+ord.map(i=>`<path class="aoc" data-app="${i}" style="--sf:url(#st-${AI.st[APPS[i].k]||"r"})" d="${dpath(APPS[i].g)}"/>`).join("")+`</g>`;
  h+=`<g id="gPlots"><g id="gUnk">`+Object.entries(B.unk).map(([k,s])=>`<path class="unk" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  h+=`<g id="gVs">`+VS.map((v,i)=>`<path class="vsm" data-vs="${i}" data-x="${v.xy[0]}" data-y="${v.xy[1]}" d=""/>`).join("")+`</g>`;
  h+=`<g id="gOwn">`+CH.map((c,i)=>`<circle class="chp bod${KEY1.has(c.c)?" k1":""}" data-ch="${i}" cx="${c.xy[0]}" cy="${c.xy[1]}" r="1"/>`).join("")+`</g>`;
  h+=`<g id="gSoil" style="display:none"></g>`;
  h+=`<g class="labs" id="gLabC">`+CH.map((c,i)=>c.xy?`<text class="lc${KEY1.has(c.c)?" k1":""}" data-ch="${i}" x="${c.xy[0]}" y="${c.xy[1]}" dy="-0.9em" text-anchor="middle">${H(c.lab||short(c.n))}</text>`:"").join("")+`</g></g>`;
  h+=`<g class="labs" id="gLab">`+B.rg.map(r=>`<text class="lr" data-reg="${r.k}" x="${r.xy[0]}" y="${r.xy[1]}" text-anchor="middle">${H(r.n)}</text>`).join("")+APPS.map((a,i)=>{ const b=a.bb;
      return `<text class="la" data-app="${i}" x="${((b[0]+b[2])/2).toFixed(1)}" y="${((b[1]+b[3])/2).toFixed(1)}" text-anchor="middle">${H(a.n)}</text>`; }).join("")+`</g>`;
  svgMap.innerHTML=h; paintOwners();
}
function tipText(t){ if(!t||!t.closest) return null;
  const c=t.closest(".chp"); if(c){ const C=CH[+c.dataset.ch]; return `<b>${H(C.n)}</b><small>${H(CLSS[C.c]||"")} · ${H(C.town)}${C.approx?" (village, winery not mapped)":""}</small>`; }
  const v=t.closest(".vsm"); if(v){ const V=VS[+v.dataset.vs]; return `<b>${H(V.n)}</b><small>Viñedo Singular · ${H(V.p)} · placed in ${H(APPS[V.a].n)}, not at the vineyard itself</small>`; }
  if(t.closest(".unk")) return `<b>Vineyard</b><small>OpenStreetMap · owner not public</small>`;
  const r=t.closest(".rga"); if(r&&r.dataset.reg!==S.reg){ const g=B.rg.find(x=>x.k===r.dataset.reg); return `<b>${H(g.n)}</b><small>click to see its villages</small>`; }
  const a=t.closest(".aoc"); if(a){ const A=APPS[+a.dataset.app]; return `<b>${H(A.n)}</b><small>${S.app===+a.dataset.app?"village":"click to see the village"} · ${fmt(A.mha)} ha of vines mapped</small>`; }
  return null; }
function classes(){
  const inReg=ai=>S.reg===null||APPS[ai].r===S.reg;
  svgMap.querySelectorAll(".aoc").forEach(p=>{ const ai=+p.dataset.app; p.classList.toggle("on",S.app===ai); p.classList.toggle("dim",!inReg(ai)||(S.app!==null&&S.app!==ai)); });
  svgMap.querySelectorAll(".la").forEach(p=>{ const ai=+p.dataset.app; p.style.display=(S.reg!==null&&S.app===null&&inReg(ai))||S.app===ai?"":"none"; });
  svgMap.querySelectorAll(".rga").forEach(p=>{ p.classList.toggle("cur",p.dataset.reg===S.reg); });
  const ak=S.app!==null?APPS[S.app].k:null;
  svgMap.querySelectorAll(".unk").forEach(p=>p.classList.toggle("off",ak!==null&&p.dataset.k!==ak));
  svgMap.querySelectorAll(".vsm").forEach(p=>{ const V=VS[+p.dataset.vs]; p.classList.toggle("dim",(S.app!==null&&V.a!==S.app)||(S.sel!==null&&!V.b.includes(S.sel))||!inReg(V.a)); p.classList.toggle("sel",S.sel!==null&&V.b.includes(S.sel)); });
  svgMap.querySelectorAll(".chp").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci];
    p.classList.toggle("off",(S.app!==null&&!c.apps.some(x=>x[0]===S.app))||!inReg(c.a));
    p.classList.toggle("sel",S.sel===ci); p.classList.toggle("dim",(S.sel!==null&&S.sel!==ci)||!inReg(c.a)||(S.app!==null&&S.sel===null&&!c.apps.some(x=>x[0]===S.app))); });
  svgMap.classList.toggle("lvl-home",S.reg===null); svgMap.classList.toggle("lvl-reg",S.reg!==null&&S.app===null); svgMap.classList.toggle("lvl-app",S.app!==null);
  svgMap.querySelectorAll(".lc").forEach(p=>{ const ci=+p.dataset.ch; p.classList.toggle("sel",S.sel===ci); p.style.display=inReg(CH[ci].a)?"":"none"; });
  $("#gOwn").style.display=S.mode==="own"?"":"none"; $("#gSoil").style.display=S.mode==="soil"?"":"none"; $("#gGeo").style.display=S.geo?"":"none";
  document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===S.mode)));
  if($("#geoTog")) $("#geoTog").setAttribute("aria-pressed",String(S.geo));
  document.querySelectorAll("#regChips [data-reg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.reg===(S.reg||""))));
  buildAppChips(); legend(); queueLabels();
  $("#mapBack").hidden=S.app===null&&S.sel===null;
  $("#mapTitle").textContent=S.app!==null?APPS[S.app].n+", mapped":S.reg?REG[REGI[S.reg]][1]+", mapped":"Rioja, mapped";
}
function goHome(){ S.reg=null; S.app=null; S.sel=null; classes(); setVB(homeVB(),true); infoHome(); sync(); }
function openReg(rk,animate){ S.reg=rk; S.app=null; S.sel=null; classes(); setVB(fitBox(regBox(rk),.05),animate); infoReg(rk); sync(); }
function openApp(ai,animate){ S.app=ai; S.reg=APPS[ai].r; S.sel=null; classes(); setVB(fitBox(appBox(ai),.06),animate); infoApp(ai); sync(); }
function pin(ci,fly){ const c=CH[ci]; S.sel=ci; if(S.app===null||!c.apps.some(x=>x[0]===S.app)) S.app=c.a; S.reg=APPS[S.app].r; classes(); infoCh(ci);
  if(fly&&c.bb) setVB(fitBox(c.bb,.15),true); else if(fly) setVB(fitBox(appBox(c.a),.06),true); sync(); }
function unpin(){ const ai=S.app; S.sel=null; classes(); if(ai!==null) infoApp(ai); else if(S.reg) infoReg(S.reg); else infoHome(); sync(); }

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
const prod=c=>(c.lab||c.n).replace(/^(Bodegas?|R\.) /,"").replace(/ co-op$/,"").replace(/ \(.*\)$/,"");
function wsName(c){ const p=prod(c), g=c.w.gv; return F(g).includes(F(p))?g:p+" "+g; }
function wineBlock(c){ const w=c.w; if(!w||!w.gv) return "";
  let h=`<h5>The wine</h5><p><b>${H(w.gv)}</b> <small class="note">the flagship</small> ${wlB(wsName(c),"")}</p><dl class="facts">`;
  if(w.p) h+=`<dt>Price</dt><dd>about $${w.p.toLocaleString("en")} a bottle <small class="note">(recent vintage, rough retail)</small></dd>`;
  if(!w.tb) h+=`<dt>Bottles</dt><dd><small class="note">not estimated: it buys most of its grapes</small></dd>`;
  if(w.gb||w.tb) h+=`<dt>Bottles</dt><dd>${w.gb?`about ${fmtN(w.gb)} of the flagship a year`:""}${w.gb&&w.tb?"; ":""}${w.tb?`${w.gb?"all wines ":""}roughly ${fmtN(w.tb)} a year from its own vines <small class="note">(estimate: published vineyard ha × a typical yield)</small>`:""}</dd>`;
  return h+`</dl>`+scoreStripGrid(w,"Wine Enthusiast has no reviews of this wine that we could match, so no scores are shown.","Wine Enthusiast (100-point scale), the flagship wine only. Filled: 97 or more; outlined: 95–96. A range such as 96–98 was scored from the barrel before bottling. Years missing were not reviewed there.")+WS_FOOT(); }
function vsList(ids){ return `<ul class="key vsl">`+ids.map(i=>{ const v=VS[i], bs=v.b.map(ci=>CH[ci]);
    return `<li ${v.b.length?`data-ch="${v.b[0]}"`:`data-vsgo="${i}"`}><span class="sw vsw"></span><span class="nm">${H(v.n)} <small>${H(bs.length?bs.map(c=>c.lab||c.n).join(", "):v.p)} · ${H(APPS[v.a].n)}</small></span><span class="ha">VS ${H(v.vn)}</span></li>`; }).join("")+`</ul>`; }
function infoApp(ai){
  const a=APPS[ai], rows=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].ha-p[0].ha));
  const vs=VS.map((v,i)=>[v,i]).filter(([v])=>v.a===ai).map(x=>x[1]);
  let h=`<h3>${H(a.n)}</h3><p class="sub">${H(REG[REGI[a.r]][1])} · ${H(a.prov)} · municipality ${a.ha.toLocaleString("en")} ha</p>`;
  if(a.mha) h+=`<p><b>${fmt(a.mha)} ha of vineyard mapped</b>${a.bot?` · roughly ${fmtN(a.bot)} bottles a year <small class="note">(estimate: mapped vineyard × a typical yield)</small>`:""}</p>`;
  else h+=`<p class="note">No vineyard is mapped in this village in OpenStreetMap, though there may be vines here.</p>`;
  h+=wineInfo(a.k);
  h+=`<h5>Bodegas here</h5>`+(rows.length?`<ul class="key">`+rows.map(([c,i])=>`<li data-ch="${i}"><span class="sw dot${KEY1.has(c.c)?" k1":""}"></span><span class="nm">${H(c.n)} <small>${H(CLSS[c.c]||"")}</small></span><span class="ha">${c.ha?"≈"+fmt(c.ha)+" ha":""}</span></li>`).join("")+`</ul>`:`<p class="note">None of the bodegas in this atlas has its winery here.</p>`);
  if(vs.length) h+=`<h5>Viñedos Singulares</h5>`+vsList(vs)+`<p class="note">Each is a single vineyard recognised by the Consejo Regulador and the Ministry (old vines, low natural yields, hand-picked, tasted twice). The official list gives its village, not its outline, so it is shown as a marker in the village.</p>`;
  if(a.ter){ const t=a.ter; h+=`<h5>Lie of the land</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average, falling to the ${ASP(t.asp)}</dd><dt>Block</dt><dd>the village's largest block of mapped vineyard, ${fmt(t.ha)} ha</dd></dl>`+(t.prof?profileSVG(t.prof.len,t.prof.pts):""); }
  h+=`<p class="note">"Vineyard mapped" is OpenStreetMap's vineyard inside the municipality. It covers about 59,000 of Rioja's roughly 66,000 ha, with gaps in some villages.</p>`;
  mapInfo.innerHTML=h;
}
function infoCh(ci){
  const c=CH[ci], a=APPS[c.a];
  let h=`<h3>${H(c.n)}</h3><p class="sub">${H(a.n)} · ${H(REG[REGI[a.r]][1])}</p><p><span class="badge" title="${H(TIERX[c.c]||"")}">${H(CLS[c.c]||"")}</span> <small class="note">${H(TIERX[c.c]||"")} (our view)</small></p>`+wineBlock(c);
  h+=`<h5>The bodega</h5><p class="note">${H(c.note)}</p><dl class="facts"><dt>Vineyards</dt><dd>${c.ha?`about ${fmt(c.ha)} ha of its own <small class="note">(published figure, rounded)</small>`:"buys most of its grapes"}</dd>`
   +`<dt>Winery</dt><dd>${c.approx?`in ${H(c.town)} <small class="note">(not found on the map, shown at the village)</small>`:`${H(c.town)} <small class="note">(OpenStreetMap place "${H(c.wn)}")</small>`}</dd></dl>`
   +`<p class="note"><span class="conf c-x">plots not public</span> Spain publishes no register of vineyard owners, so its vines are not drawn.</p>`;
  if(c.vs.length) h+=`<h5>Its Viñedos Singulares</h5>`+vsList(c.vs);
  const t=c.ter;
  if(t){ h+=`<h5>Lie of the land round the winery</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average, falling to the ${ASP(t.asp)}</dd><dt>Block</dt><dd>${c.blk} ha</dd></dl>`
    +(t.prof?profileSVG(t.prof.len,t.prof.pts):"")+`<p class="note">The largest block of mapped vineyard within 1.5 km of the winery, which is not necessarily the bodega's own.</p>`; }
  h+=`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-fly="${ci}">Zoom to the winery</button> · <button type="button" class="tlink" data-app="${c.a}">All of ${H(a.n)}</button></p>`;
  mapInfo.innerHTML=h;
}
function buildAppChips(){ const list=APPS.map((a,i)=>[a,i]).filter(([a])=>S.reg===null||a.r===S.reg);
  $("#appChips").innerHTML=list.map(([a,i])=>{ const nb=CH.filter(c=>c.a===i).length, nv=VS.filter(v=>v.a===i).length; if(!nb&&!nv&&S.app!==i) return ""; return `<button class="chip" type="button" data-app="${i}" aria-pressed="${S.app===i}" title="${nb} bodega${nb===1?"":"s"}, ${nv} Viñedo${nv===1?"":"s"} Singular${nv===1?"":"es"}">${H(a.n)}<span class="ha">${nb?nb+"●":""}${nb&&nv?" ":""}${nv?nv+"◆":""}</span></button>`; }).join(""); }
function legend(){ $("#mapLeg").innerHTML=`<li><span class="swatch dot k1"></span>Benchmark house or top estate</li><li><span class="swatch dot"></span>Other bodegas (at the winery)</li><li><span class="swatch dia"></span>Viñedo Singular, placed in its village</li><li><span class="swatch" style="background:repeating-linear-gradient(45deg,var(--unk) 0 1.5px,transparent 1.5px 4px);outline:1px solid var(--line-2)"></span>Vineyard (OpenStreetMap), owner not public</li><li><span class="swatch" style="background:var(--g-r);opacity:.45"></span>Village area, shaded by the wines it makes</li>`; }
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>{ APPS.forEach((a,ai)=>{ if(a.r!==rk) return; const cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].ha-p[0].ha));
    if(!cs.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")}${c.vs.length?` · ${c.vs.length} Viñedo${c.vs.length>1?"s":""} Singular${c.vs.length>1?"es":""}`:""}</span><span class="ch">${c.ha?"≈"+fmt(c.ha)+" ha":"–"}</span><span></span></button>`).join("")+`</div>`; }); });
  $("#clist").innerHTML=h; }

bootRegion({
  atlasTitle:PG.title, drawerLabel:"Domaine",
  profileEx:2, profileSubj:"the domaine's largest block of vines", profileSame:"the same for every domaine",
  onQueueLabels:sizeMarks,
  onMapClick(t){ const v=t&&t.closest&&t.closest("[data-vs]"); if(v){ const V=VS[+v.dataset.vs]; if(V.b.length) pin(V.b[0],false); else openApp(V.a,true); return true; } return false; },
  onInfoClick(e){ const vv=e.target.closest("[data-vsgo]"); if(vv){ const V=VS[+vv.dataset.vsgo]; openApp(V.a,true); return true; } return false; },
  extraIdx(idx){ VS.forEach((v,i)=>idx.push({t:"vs",i,n:v.n,s:"Viñedo Singular · "+APPS[v.a].n})); },
  onSearchHit(x){ if(x.t==="vs"){ const V=VS[x.i]; if(V.b.length) pin(V.b[0],true); else openApp(V.a,true); return true; } return false; },
  init(){ S.reg=null; vbCur=homeVB(); applyVB(vbCur); classes(); infoHome(); buildList(); }
});
