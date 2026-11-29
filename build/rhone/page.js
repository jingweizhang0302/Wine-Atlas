/* ===== Rhône Atlas (v30+, Nov 2026) =====
   Northern and Southern Rhône -> appellations -> domaines, with each domaine's vines drawn plot by
   plot from the French land registry. Uses build/region_core.js for shared engine logic. */
const RK1=PG.rk;
initRegionData(RHX,{tab:PG.tab,fitAspect:true,metricZoom:true,minW:1.5,maxW:null,coverFallback:[10,-47,904,1930]});
MAXW=HOME[2]*1.3;

const CLS={L:"Legend",T:"Top estate",S:"Rising star",H:"Big house",V:"Good value",C:"Co-operative"}, CLSS=CLS;
const TIERX={L:"One of the Rhône's benchmark names, priced and sought after as such",T:"A leading estate of its appellation",S:"A grower whose wines are newly in demand",H:"A large house or négociant with its own vines",V:"A reliable wine for the price",C:"A growers' co-operative"};
const CORD={L:0,T:1,S:2,H:3,V:4,C:5}, KEY1=new Set(["L"]);
const bankOf=ci=>APPS[CH[ci].a].r;
const SOILX={"Château Rayas":"Rayas is known for sandy soils rather than Châteauneuf's famous rolled pebbles; the map's sand and safres units match that broadly.",
  "Domaine Jean-Louis Chave":"Chave's Hermitage is a blend from several hill sites: granite on the west (Bessards), loess and pebbles further east (Péléat, Rocoules, L'Hermite); the map shows the hill only broadly.",
  "Château-Grillet":"Château-Grillet is a granite amphitheatre of terraces; the map's granite and colluvium units match that broadly."};
const conf=h=>h==="n"?`<span class="conf c-n" title="The domaine's own name (or its family's) is in the registered company's name">named in register</span>`:h==="o"?`<span class="conf c-o" title="The registered company is this domaine's known owner, under another name">owner's company</span>`:`<span class="conf c-x">not found in register</span>`;
function short(n){ return n.replace(/^(Domaine|Château|Prieuré) (de la |de l'|du |des |de |d')?/,"").replace(/ \(.*\)$/,""); }
function setTS(){ const w=svgMap.getBoundingClientRect().width||600; svgMap.style.setProperty("--ts",(VBW/w).toFixed(4));
  svgMap.style.setProperty("--lk",(1.3*VBW/w).toFixed(4)); }
function declutter(){ regionDeclutter(); }

function stWords(k){ return [...(AI.st[k]||"")].map(c=>`<tspan class="s-${c}">${STN[c]}</tspan>`).join(" · "); }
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
  const ord=APPS.map((a,i)=>i).sort((i,j)=>APPS[j].ha-APPS[i].ha), RGO=[RK1];
  h+=`<g id="gReg">`+RGO.map(k=>{ const r=B.rg.find(x=>x.k===k); return r?`<path class="rga" data-reg="${k}" d="${dpath(r.g)}"/>`:""; }).join("")+`</g>`;
  h+=`<g id="gAoc">`+ord.map(i=>`<path class="aoc${APPS[i].k==="cdr"?" big":""}" data-app="${i}" style="--sf:url(#st-${AI.st[APPS[i].k]||"r"})" d="${dpath(APPS[i].g)}"/>`).join("")+`</g>`;
  h+=`<g id="gPlots"><g id="gUnk">`+Object.entries(B.unk).map(([k,s])=>`<path class="unk" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  h+=`<g id="gOth">`+Object.entries(B.other).map(([k,s])=>`<path class="oth" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  const byC=CH.map(()=>[]), byCS=CH.map(()=>({}));
  PL.forEach(p=>{ const d=dpath(p[4]); byC[p[0]].push(d); const sk=p[2]>=0?UNITS[p[2]][2]:6; (byCS[p[0]][sk]=byCS[p[0]][sk]||[]).push(d); });
  h+=`<g id="gOwn">`+byC.map((d,i)=>d.length?`<path class="chp" data-ch="${i}" d="${d.join("")}"/>`:"").join("")+`</g>`;
  h+=`<g id="gSoil" style="display:none">`+byCS.map((o,i)=>Object.entries(o).map(([k,d])=>`<path class="chp" data-ch="${i}" data-sk="${k}" style="fill:${soilVar(k)}" d="${d.join("")}"/>`).join("")).join("")+`</g>`;
  h+=`<g class="labs" id="gLabC">`+CH.map((c,i)=>c.xy?`<text class="lc${KEY1.has(c.c)?" k1":""}" data-ch="${i}" x="${c.xy[0]}" y="${c.xy[1]}" text-anchor="middle">${H(c.lab||short(c.n))}</text>`:"").join("")+`</g></g>`;
  h+=`<g class="labs" id="gLab">`+B.rg.map(r=>`<text class="lr" data-reg="${r.k}" x="${r.xy[0]}" y="${r.xy[1]}" text-anchor="middle">${H(r.n)}</text>`).join("")+APPS.map((a,i)=>{ const b=a.bb;
      return `<text class="la" data-app="${i}" x="${((b[0]+b[2])/2).toFixed(1)}" y="${((b[1]+b[3])/2).toFixed(1)}" text-anchor="middle">${H(a.n.replace(" Grand Cru",""))}<tspan class="lst" x="${((b[0]+b[2])/2).toFixed(1)}" dy="1.15em">${stWords(a.k)}</tspan></text>`; }).join("")+`</g>`;
  svgMap.innerHTML=h; paintOwners();
}
function tipText(t){ if(!t||!t.closest) return null;
  const c=t.closest(".chp"); if(c){ const C=CH[+c.dataset.ch], sk=c.dataset.sk; return `<b>${H(C.n)}</b><small>${H(CLSS[C.c]||"")}${sk!=null?" · "+H(SOIL[sk][1]):""}</small>`; }
  if(t.closest(".oth")) return `<b>Another company's vines</b><small>not one of the domaines in this atlas</small>`;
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
  buildAppChips(); legend(); queueLabels();
  $("#mapBack").hidden=S.app===null&&S.sel===null;
  $("#mapTitle").textContent=S.app!==null?APPS[S.app].n+", mapped":S.reg?REG[REGI[S.reg]][1]+", mapped":PG.name+", mapped";
}
function goHome(){ S.reg=RK1; S.app=null; S.sel=null; classes(); setVB(homeVB(),true); infoReg(RK1); sync(); }
function openReg(rk,animate){ S.reg=rk; S.app=null; S.sel=null; classes(); setVB(fitBox(regBox(rk),.05),animate); infoReg(rk); sync(); }
function openApp(ai,animate){ S.app=ai; S.reg=APPS[ai].r; S.sel=null; classes(); setVB(fitBox(appBox(ai),.06),animate); infoApp(ai); sync(); }
const ctxApp=ci=>{ const c=CH[ci]; return (S.app!==null&&c.apps.some(x=>x[0]===S.app))?S.app:c.a; };
function plotBox(ci,ai){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  PL.forEach(p=>{ if(p[0]!==ci||p[6]!==ai) return; for(const poly of p[4].split(" ")){ const v=poly.split(";")[0].split(",").map(Number); let x=0,y=0;
    for(let i=0;i+1<v.length;i+=2){ x+=v[i]; y+=v[i+1]; const X=x/100,Y=y/100; if(X<x0)x0=X; if(X>x1)x1=X; if(Y<y0)y0=Y; if(Y>y1)y1=Y; } } });
  return x1>x0?[x0,y0,x1,y1]:null; }
function pin(ci,fly,ai){ const c=CH[ci]; S.sel=ci; if(ai!==undefined&&ai>=0&&c.apps.some(x=>x[0]===ai)) S.app=ai; if(S.app===null||!c.apps.some(x=>x[0]===S.app)) S.app=c.a; S.reg=APPS[S.app].r; classes(); infoCh(ci);
  const pb=S.app!==c.a?plotBox(ci,S.app):null;
  if(fly&&pb) setVB(fitBox(pb,.35),true); else if(fly&&c.bb) setVB(fitBox(c.bb,.35),true); else if(fly) setVB(fitBox(appBox(c.a),.06),true); sync(); }
function unpin(){ const ai=S.app; S.sel=null; classes(); if(ai!==null) infoApp(ai); else infoReg(RK1); sync(); }

function infoReg(rk){
  const apps=APPS.map((a,i)=>[a,i]).filter(([a])=>a.r===rk), tot=CH.reduce((a,c)=>a+c.ha,0);
  mapInfo.innerHTML=`<h3>${H(REG[REGI[rk]][1])}</h3><p class="sub">${apps.length} appellations · ${CH.filter(c=>c.np).length} domaines · ${PL.length.toLocaleString("en")} plots · ${fmt(tot)} ha of their vines on record</p>`
   +`<p class="note">${H(PG.blurb)}</p><h5>Appellations</h5><ul class="key">`
   +apps.map(([a,i])=>{ const n=CH.filter(c=>c.a===i&&c.np).length, ha=CH.filter(c=>c.a===i).reduce((s,c)=>s+c.ha,0);
     return `<li data-app="${i}" style="cursor:pointer">${stDots(a.k)}<span class="nm">${H(a.n)} <small>${n} domaine${n===1?"":"s"} · ${[...(AI.st[a.k]||"")].map(c=>STN[c].toLowerCase()).join(", ")}</small></span><span class="ha">${fmt(ha)} ha</span></li>`; }).join("")+`</ul>`
   +`<div class="gleg"><span><i class="gd r"></i>Red</span><span><i class="gd w"></i>White</span>${apps.some(([a])=>(AI.st[a.k]||"").includes("p"))?`<span><i class="gd p"></i>Rosé</span>`:""}<span>main style first</span></div>`
   +`<h5>How to read it</h5><p class="note">Each appellation is shaded by the wines it makes (stripes when it makes several). Inside one, each domaine's vines have their own colour. Grey: vines of other companies. Hatched: vineyard whose owner is private, so not public. Click a plot for its domaine: who owns it, how sure we are, what rock it stands on, and the lie of the land.</p>`
   +`<p class="note">Many Rhône growers farm vines they own in their own names, which the register does not show, so some famous domaines are small here or missing.</p>`
   +`<h5>Soil under the domaines' vines</h5>`+soilKey(soilSum(ci=>APPS[CH[ci].a].r===rk,null,6));
}
const prod=c=>c.n.replace(/^Domaine (de la |de l'|du |des |de |d')?/,"").replace(/ \(.*\)$/,"").replace(/^E\. |^M\. /,"").replace(/ \(other estates\)$/,"");
function wsName(c){ const p=prod(c), g=c.w.gv; return F(g).includes(F(p))?g:p+" "+g; }
const ANM=(()=>{ const m={}; APPS.forEach(a=>m[a.k]=a.n); (PG.onames||[]).forEach(([k,n])=>m[k]=n); return m; })();
function multiApp(ci){ const c=CH[ci], cur=ctxApp(ci), ins=c.apps.filter(x=>x[0]>=0), xs=(c.xa||[]).filter(x=>x[0]!=="land outside the appellations");
  if(ins.length+xs.length<2&&!c.ho) return "";
  let h=`<h5>Makes wine in ${ins.length+xs.length} appellations</h5><ul class="key">`
   +ins.map(([ai,ha])=>`<li data-pinapp="${ci}~${ai}" style="cursor:pointer"${ai===cur?' class="cur"':""}>${stDots(APPS[ai].k)}<span class="nm">${H(APPS[ai].n)}${ai===cur?" <small>shown</small>":""}${ai===c.a&&!c.ho?" <small>home</small>":""}</span><span class="ha">${fmt(ha)} ha</span></li>`).join("")
   +xs.map(([n,ha])=>`<li data-xgo="${H(n)}" style="cursor:pointer"><span class="stdots"></span><span class="nm">${H(n)} <small>${H(PG.other)} tab${c.ho===n?" · home":""}</small></span><span class="ha">${fmt(ha)} ha</span></li>`).join("")+`</ul>`;
  return h+`<p class="note">${c.ho?`Its home is ${H(c.ho)}, on the ${H(PG.other)} tab; this page shows its vines in the ${H(PG.name)}. `:""}Hectares are the vines on record in each appellation. Click one to see the producer there.</p>`; }
function topWines(ci){ const c=CH[ci], L=(AI.top||{})[c.n]||[], cur=APPS[ctxApp(ci)].k, by={};
  L.forEach(([k,w])=>(by[k]=by[k]||[]).push(w));
  const keyOf=n=>{ const a=APPS.find(a=>a.n===n); if(a) return a.k; const o=(PG.onames||[]).find(x=>x[1]===n); return o?o[0]:null; };
  const home=c.ho?keyOf(c.ho):APPS[c.a].k;
  if(c.w&&c.w.gv&&home&&!by[home]) by[home]=[c.w.gv.replace(new RegExp("^"+(ANM[home]||"").replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+" "),"")];
  const ins=c.apps.filter(x=>x[0]>=0).map(x=>APPS[x[0]].k), xs=(c.xa||[]).map(x=>keyOf(x[0])).filter(k=>k);
  const all=[...new Set([...ins,...xs])], multi=all.length>1||!!c.ho, ks=[...new Set([cur,...all,...Object.keys(by)])].filter(k=>by[k]);
  if(!ks.length||(!multi&&by[ks[0]].length<2)) return "";
  const none=all.filter(k=>!by[k]);
  return `<h5>Top wines${multi?" by appellation":""}</h5><dl class="facts tw">`+ks.map(k=>`<dt>${H(ANM[k]||k)}</dt><dd>${by[k].map(w=>H(w)).join(" · ")}</dd>`).join("")+`</dl>`
   +(none.length?`<p class="note">No well-known cuvée of its own listed for ${none.map(k=>H(ANM[k]||k)).join(", ")}: those vines mostly go into its blends and négoce wines, or are sold.</p>`:"")
   +`<p class="note">The best-known wines, our summary; not every cuvée.</p>`; }
function wineBlock(c){ const w=c.w; if(!w||!w.gv) return "";
  let h=`<h5>The wine</h5><p><b>${H(w.gv)}</b> <small class="note">the flagship</small> ${wlB(wsName(c),"")}</p><dl class="facts">`;
  if(w.p) h+=`<dt>Price</dt><dd>about $${w.p.toLocaleString("en")} a bottle <small class="note">(recent vintage, rough retail)</small></dd>`;
  if(w.gb||w.tb) h+=`<dt>Bottles</dt><dd>${w.gb?`about ${fmtN(w.gb)} of the flagship a year`:""}${w.gb&&w.tb?"; ":""}${w.tb?`${w.gb?"all wines ":""}roughly ${fmtN(w.tb)} a year <small class="note">(estimate from its registered vines)</small>`:""}</dd>`;
  return h+`</dl>`+scoreStripGrid(w,"Wine Enthusiast has no reviews of this wine that we could match, so no scores are shown.","Wine Enthusiast (100-point scale), the flagship wine only. Filled: 97 or more; outlined: 95–96. A range such as 96–98 was scored from the barrel before bottling. Years missing were not reviewed there.")+WS_FOOT(); }
function infoApp(ai){
  const a=APPS[ai], rows=CH.map((c,i)=>[i,(c.apps.find(x=>x[0]===ai)||[0,0])[1]]).filter(r=>r[1]>0).sort((p,q)=>q[1]-p[1]);
  const oth=(B.othha||{})[a.k]||0, unk=(B.unkha||{})[a.k]||0, missing=(B.missing||[]).filter(m=>m[1]===ai).map(m=>[{n:m[0]}]);
  let h=`<h3>${H(a.n)}</h3><p class="sub">${H(REG[REGI[a.r]][1])} · appellation area ${a.ha.toLocaleString("en")} ha (INAO delimitation)</p>`;
  if(a.bot) h+=`<p><b>Roughly ${fmtN(a.bot)} bottles a year</b> <small class="note">(estimate: about ${a.mha.toLocaleString("en")} ha of mapped vineyard × a typical yield)</small></p>`;
  if(a.ax) h+=`<p class="note"><span class="conf c-s">approximate area</span> ${H(a.ax)}</p>`;
  h+=wineInfo(a.k);
  if(S.mode==="own"){
    h+=`<h5>Who owns the vines</h5><ul class="key">`+rows.map(([i,ha])=>`<li data-ch="${i}"><span class="sw" style="background:${chCol(i)}"></span><span class="nm">${H(CH[i].lab||CH[i].n)} <small>${H(CLSS[CH[i].c]||"")}</small></span><span class="ha">${fmt(ha)} ha</span></li>`).join("")
     +`<li><span class="sw" style="background:var(--oth)"></span><span class="nm">Other companies</span><span class="ha">${fmt(oth)} ha</span></li>`
     +(unk?`<li><span class="sw hat"></span><span class="nm">Owner not public</span><span class="ha">≈${fmt(unk)} ha</span></li>`:"")+`</ul>`
     +`<p class="note">${a.k==="st-joseph"?"Saint-Joseph's delimited area is mostly unplanted hillside; hatched vines are shown only near the plots on record. ":""}"Owner not public" is mapped vineyard (OpenStreetMap) inside the appellation with no company on the register, so roughly the vines of private owners.</p>`;
  } else {
    h+=`<h5>What the domaines' vines stand on</h5>`+soilKey(soilSum(()=>true,ai,6))+`<p class="note">Domaine plots only, by the main geological unit under each plot (BRGM 1:50,000).</p>`;
  }
  if(missing.length) h+=`<h5>Not found in the register</h5><p class="note">${missing.map(([c])=>H(c.n)).join(", ")}. ${missing.length>1?"Their":"Its"} vines are held privately or under a name we could not tie to ${missing.length>1?"them":"it"}, so ${missing.length>1?"they are":"it is"} not drawn.</p>`;
  mapInfo.innerHTML=h;
}
function vintMini(ci){ const bk=bankOf(ci), rows=B.vint[bk].filter(r=>r[0]>=2012).slice(0,12);
  return `<div class="vml">${bk==="north"?"Northern Rhône reds":"Southern Rhône reds"} · Wine Spectator</div><div class="vmc">`
   +rows.map(r=>`<button type="button" class="vc sm ${band(r[1])}" data-vy="${r[0]}" data-bank="${bk}" title="${r[0]}: ${r[1]} · ${H(r[2])}">${String(r[0]).slice(2)}</button>`).join("")+`</div>`; }
function infoCh(ci){
  const c=CH[ci], a=APPS[ctxApp(ci)];
  let h=`<h3>${H(c.n)}</h3><p class="sub">${H(a.n)} · ${H(REG[REGI[a.r]][1])}</p><p><span class="badge" title="${H(TIERX[c.c]||"")}">${H(CLS[c.c]||"")}</span> <small class="note">${H(TIERX[c.c]||"")} (our view)</small></p>`+wineBlock(c)+multiApp(ci)+topWines(ci);
  h+=`<h5>Ownership on record</h5>`;
  if(!c.reg.length){ h+=`<p>${conf("x")}</p><p class="note">${H(c.note)}</p>`; mapInfo.innerHTML=h; return; }
  h+=`<p>${conf(c.reg[0][1])}${c.split===2?` <span class="conf c-s" title="One company owns this estate and its sister estates, and the register does not say which plot is whose. We gave each plot to the nearest estate, sized to the published vineyard areas.">split inferred</span>`:c.split?` <span class="conf c-s" title="The company also owns other estates; only its plots in this estate's commune are shown here">split by commune</span>`:""} <b>${fmt(c.ha)} ha</b> of vines in ${c.np} plot${c.np>1?"s":""}</p>`
    +`<p class="note">Registered to ${c.reg.map(r=>`<b>${H(r[0])}</b>`).join(", ")}.${c.note?" "+H(c.note):""}</p>`;
  if(c.apps.length>1&&!c.apps.every(x=>x[0]>=0)) h+=`<p class="note">By appellation: ${c.apps.map(([ai,ha])=>`${ai>=0?H(APPS[ai].n):(APPS.some(a=>a.k==="cdr")?"land outside these appellations":"other land (mostly Côtes du Rhône)")} ${fmt(ha)} ha`).join(" · ")}.</p>`;
  h+=`<h5>Soil and rock</h5>`+soilBar(c.soil,c.ha);
  const unit=u=>{ const U=UNITS[u[0]]; return `<div class="gtype"><b>${H(SOIL[U[2]][1])} · ${fmt(u[1])} ha</b><small>BRGM unit ${H(U[0])}: ${H(U[1])}</small></div>`; };
  if(c.units.length) h+=`<p class="note"><b>The main geological units</b> under these vines:</p>`+c.units.slice(0,2).map(unit).join("");
  h+=soilKey(c.soil)+(SOILX[c.n]?`<p class="note">${H(SOILX[c.n])}</p>`:"")+`<p class="note">From the BRGM 1:50,000 geological map: good for the broad terrace or rock under a plot, too coarse for features a few dozen metres across.</p>`;
  const t=c.ter;
  if(t){ h+=`<h5>Lie of the land</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average, falling to the ${ASP(t.asp)}</dd><dt>Largest block</dt><dd>${c.blk} ha</dd></dl>`+(t.prof?profileSVG(t.prof.len,t.prof.pts):""); }
  h+=`<h5>Recent vintages</h5>`+vintMini(ci)+`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-fly="${ci}">Zoom to its vines</button>${c.bba&&c.bb&&c.bba.join()!==c.bb.join()?` · <button type="button" class="tlink" data-flyall="${ci}">All its plots</button>`:""} · <button type="button" class="tlink" data-app="${c.a}">All of ${H(a.n)}</button></p>`;
  mapInfo.innerHTML=h;
}
function buildAppChips(){ const list=APPS.map((a,i)=>[a,i]).filter(([a])=>S.reg===null||a.r===S.reg);
  $("#appChips").innerHTML=list.map(([a,i])=>{ const ha=CH.filter(c=>c.a===i).reduce((s,c)=>s+c.ha,0); if(!ha&&S.app!==i) return ""; return `<button class="chip" type="button" data-app="${i}" aria-pressed="${S.app===i}">${H(a.n)}<span class="ha">${fmt(ha)} ha</span></button>`; }).join(""); }
function legend(){ const el=$("#mapLeg"), P=dark()?PALD:PAL;
  if(S.mode==="own") el.innerHTML=`<li><span class="swatch" style="background:${P[0]}"></span><span class="swatch" style="background:${P[1]}"></span><span class="swatch" style="background:${P[2]}"></span>A domaine's vines (one colour each)</li><li><span class="swatch" style="background:var(--oth)"></span>Other companies' vines</li><li><span class="swatch" style="background:repeating-linear-gradient(45deg,var(--unk) 0 1.5px,transparent 1.5px 4px);outline:1px solid var(--line-2)"></span>Vineyard, owner not public</li><li><span class="swatch" style="background:var(--aoc);outline:1px solid var(--aoc-line)"></span>Appellation (INAO)</li>`;
  else el.innerHTML=SOIL.map(([k,n],i)=>`<li><span class="swatch" style="background:${soilVar(i)}"></span>${H(n)}</li>`).join("")+`<li><span class="swatch" style="background:var(--oth)"></span>Other companies</li>`;
  if(S.geo) el.insertAdjacentHTML("beforeend",`<li>Geology map shown faintly under the plots, in the same soil colours</li>`); }
const BANKS=[["north","Northern Rhône reds"],["south","Southern Rhône reds"]].filter(b=>b[0]===RK1);
function vintSection(){ const ys=[...new Set(BANKS.flatMap(([k])=>B.vint[k].map(r=>r[0])))].filter(y=>y>=1995).sort((a,b)=>b-a);
  const cell=(k,y)=>{ const r=B.vint[k].find(x=>x[0]===y); return r?`<button type="button" class="vc ${band(r[1])}" data-vy="${y}" data-bank="${k}" title="${y}: ${r[1]} · ${H(r[2])}">${r[1]}</button>`:`<span class="vc vb0">–</span>`; };
  $("#vintBody").innerHTML=`<div class="vlegend"><span><span class="vc vb5"></span>97–100</span><span><span class="vc vb4"></span>94–96</span><span><span class="vc vb3"></span>91–93</span><span><span class="vc vb2"></span>88–90</span><span><span class="vc vb1"></span>85–87</span><span><span class="vc vb0"></span>below 85</span></div>`
   +`<div class="vgrid"><div class="vtab" style="--vn:${ys.length}"><span class="vrl"></span>${ys.map(y=>`<span class="vy">${String(y).slice(2)}</span>`).join("")}`
   +BANKS.map(([k,n])=>`<span class="vrl">${H(n)}</span>`+ys.map(y=>cell(k,y)).join("")).join("")+`</div></div><div class="vdet" id="vdet"></div>`; }
function vdetail(y){ y=+y; const el=$("#vdet"); if(!el) return; document.querySelectorAll("#vintBody .vc.on").forEach(c=>c.classList.remove("on"));
  document.querySelectorAll(`#vintBody .vc[data-vy="${y}"]`).forEach(c=>c.classList.add("on"));
  const n=B.vint.notes[String(y)];
  el.innerHTML=`<h3>${y}</h3><div class="vds">`+BANKS.map(([k,nm])=>{ const r=B.vint[k].find(x=>x[0]===y); return `<div><span>${H(nm)}</span>${r?`<b>${r[1]}</b> · ${H(r[2])}`:`<span class="vnone">not rated</span>`}</div>`; }).join("")+`</div>`+(n?`<p>${H(n)}</p>`:""); }
document.addEventListener("click",e=>{ const v=e.target.closest&&e.target.closest("[data-vy]"); if(!v) return; e.preventDefault(); vdetail(v.dataset.vy);
  if(!v.closest("#vintages")) $("#vintages").scrollIntoView({behavior:"smooth",block:"start"}); });
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>{ APPS.forEach((a,ai)=>{ if(a.r!==rk) return; const cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort((p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].ha-p[0].ha));
    const ms=(B.missing||[]).filter(m=>m[1]===ai);
    if(!cs.length&&!ms.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")}${c.reg.length?"":" · not found in register"}</span><span class="ch">${c.np?fmt(c.ha)+" ha":"–"}</span>${c.np?soilBar(c.soil,c.ha):"<span></span>"}</button>`).join("")+(ms.length?`<p class="note cmiss">Not in the register, so not drawn: ${ms.map(m=>H(m[0])).join(", ")}.</p>`:"")+`</div>`; }); });
  $("#clist").innerHTML=h; }

bootRegion({
  atlasTitle:PG.title, drawerLabel:"Domaine", homeReg:RK1, noRegPlace:true,
  profileEx:2, profileSubj:"the domaine's largest block of vines", profileSame:"the same for every domaine",
  onInfoClick(e){
    const pa=e.target.closest("[data-pinapp]"); if(pa){ const [ci,ai]=pa.dataset.pinapp.split("~").map(Number); pin(ci,true,ai); return true; }
    const xg=e.target.closest("[data-xgo]"); if(xg&&S.sel!==null){ const n=CH[S.sel].n, k=(PG.onames||[]).find(x=>x[1]===xg.dataset.xgo); const p=par(); try{ if(p&&p.__goPlace&&k) p.__goPlace(PG.otab,"ch",k[0],n); }catch(err){} return true; }
    return false;
  },
  init(){
    const dw=document.getElementById("dwBody");
    if(dw) dw.addEventListener("click",e=>{ const pa=e.target.closest("[data-pinapp]"); if(pa){ const [ci,ai]=pa.dataset.pinapp.split("~").map(Number); pin(ci,true,ai); dw.innerHTML=mapInfo.innerHTML; dw.scrollTop=0; } });
    if(REG.length<2) $("#regChips").hidden=true;
    S.reg=RK1; vbCur=homeVB(); applyVB(vbCur); classes(); infoReg(RK1); vintSection(); vdetail(2020); buildList();
  }
});
