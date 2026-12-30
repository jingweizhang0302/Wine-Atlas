/* ===== California Atlas (CC-041, Dec 2026) =====
   Nine regions -> their AVAs (which nest) -> wineries at their doors and famous vineyards.
   Uses build/region_core.js for shared engine logic. A producer that makes wine in several AVAs is listed in
   each, with its top wines there (rule F20). */
const VS=CAX.vs||[];
/* each winery's land and buildings (land.py -> land_data.js, CC-043): the property it stands on, how it was matched, and
   where its main building is, which is a better place for its dot and its name than the point we had */
CAX.ch.forEach(c=>{ const L=CAL[c.n]; if(!L||L.none){ c.none=L&&L.none; return; } c.land=L; c.xy=L.p; c.bb=L.bb; if(L.h) delete c.approx; });
/* names on the whole-state map: short, and nudged off their neighbours and off the edge of a phone (map units) */
const LRX={napa:["Napa",60,20],sonoma:["Sonoma",-190,-200],north:["Mendocino",0,0],bay:["Santa Cruz Mtns",-250,420],monterey:["Monterey",60,-60],slo:["Paso Robles",-40,0],sb:["Santa Barbara",-200,-150],sierra:["Sierra Foothills",-40,330],valley:["Lodi",60,60]};
initRegionData(CAX,{tab:PG.tab,fitAspect:true,metricZoom:true,multireg:true,minW:1.5,coverFallback:[-7075,-2813,4125,5087]});
MAXW=HOME[2]*1.3;

const CLS={L:"Landmark",T:"Top estate",S:"Small and sought after",H:"Large house",V:"Good value"}, CLSS=CLS;
const TIERX={L:"A name the rest of California is measured against",T:"A leading estate, priced and sought after as such",S:"A small producer whose wines sell out quickly, often from a mailing list",H:"A large producer whose wines are easy to find",V:"A reliable wine for the price"};
const CORD={L:0,T:1,S:2,H:3,V:4}, KEY1=new Set(["L"]);
const ZTXT={
  napa:"One valley about 48 km long and rarely more than a few kilometres wide, between the Mayacamas and the Vaca mountains. Cool by the bay at the south end, hot at Calistoga in the north, with small AVAs for each stretch of floor and each mountain. Los Carneros, at the foot, is shared with Sonoma.",
  sonoma:"Bigger and more varied than Napa: cold ridges by the Pacific, the foggy Russian River Valley, and the warmer Dry Creek, Alexander and Knights valleys inland. Several of its AVAs overlap, so a vineyard can carry more than one name.",
  north:"The two counties north of Sonoma. Anderson Valley opens to the ocean and is one of California's coolest places to grow grapes; the rest of Mendocino is warm, dry and full of old vines. Lake County's vineyards are high, on volcanic ground round Clear Lake.",
  bay:"Vineyards round San Francisco Bay: high, wooded ridges in the Santa Cruz Mountains, the warm Livermore and Santa Clara valleys, and a few old blocks left among the towns of Contra Costa County.",
  monterey:"The Salinas Valley is a wind tunnel from Monterey Bay: cold at the north end, warm enough for Cabernet at the south. The Santa Lucia Highlands sit on its western bench; Chalone and Mt. Harlan are lone limestone vineyards in the Gabilan range to the east.",
  slo:"Paso Robles is hot by day and cold by night, with eleven smaller AVAs since 2014, from steep limestone hills in the west to rolling plains in the east. South of it, Edna Valley and Arroyo Grande are only a few kilometres from the ocean and among the coolest vineyards in the state.",
  sb:"The mountains here run east to west, so the valleys lie open to the Pacific. Each kilometre inland is a little warmer: Pinot Noir and Chardonnay near the sea, Syrah in the middle, Bordeaux grapes at the far end.",
  sierra:"Gold Rush country. Small vineyards at about 300 to 900 m on the western slope of the Sierra Nevada, on granite and volcanic soils, with some of the oldest Zinfandel vines in America.",
  valley:"The flat land where the Sacramento and San Joaquin rivers meet, cooled in the evening by air from the bay. Lodi has more vineyard than Napa and Sonoma together, some of it bush vines over a hundred years old on deep sand."};
const nLand=CAX.ch.filter(c=>c.land&&c.land.ha).length;
const OWN_NOTE=`California publishes property lines but not who owns them. So a winery is drawn as the property it stands on, with the vines and buildings there (${nLand} of ${CAX.ch.length}). It may own or rent more elsewhere. A dashed line means the match is likely, not certain. The others work from a street in town, and only their building is drawn.`;
const HOW={map:"",near:"placed on the nearest mapped vines to where it is known to lie",ava:"only its AVA is certain, so the marker is set near the middle of it"};
const LVL=(()=>{ const f=i=>APPS[i].pa==null?0:1+f(APPS[i].pa); return APPS.map((a,i)=>f(i)); })();   // how deep an AVA nests
const UNDER=APPS.map((a,i)=>{ const s=new Set([i]); let n; do{ n=s.size; APPS.forEach((b,j)=>{ if(b.pa!=null&&s.has(b.pa)) s.add(j); }); }while(s.size>n); return s; });   // an AVA and those inside it
const madeIn=(c,ai)=>c.apps.some(x=>x[0]===ai);
const hereOf=ai=>CH.map((c,i)=>[c,i]).filter(([c])=>UNDER[ai].has(c.a));            // wineries that stand in it (or in an AVA inside it)
const alsoOf=ai=>CH.map((c,i)=>[c,i]).filter(([c])=>!UNDER[ai].has(c.a)&&madeIn(c,ai));  // others that bottle a wine from it
const byTier=(p,q)=>(CORD[p[0].c]-CORD[q[0].c])||(q[0].w.p-p[0].w.p);
S.vs=null;
function short(n){ return n.replace(/ \(.*\)$/,"").replace(/ (Vineyards & Winery|Vineyard & Winery|Winery & Vineyards|Family Winery|Family Vineyards|Family Wines|Family Cellars|Wine Cellars|Wine Company|Wine Co\.|Winery|Vineyards|Cellars|Wines|Estate)$/,""); }
function paintOwners(){}
function setTS(){ const w=svgMap.getBoundingClientRect().width||600; svgMap.style.setProperty("--ts",(VBW/w).toFixed(4));
  svgMap.style.setProperty("--lk",(1.3*VBW/w).toFixed(4)); }
function declutter(){ regionDeclutter(t=>{ const d=t.dataset; if(t.classList.contains("lr")) return 3e6;
  if(t.classList.contains("la")) return (+d.app===S.app?2.9e6:2e6)+APPS[+d.app].mha;
  if(t.classList.contains("sel")) return 2.95e6;
  if(t.classList.contains("lv")) return 5e5;
  const c=CH[+d.ch]||{c:"V",w:{p:0}}; return 1e6-1e5*CORD[c.c]+(c.w.p||0); }); }
const LANDPX=8;
function sizeMarks(sc){ const px=v=>(v/sc).toFixed(4), w=vbCur[2], far=w>1500, mid=w>500;
  /* the vineyard is one coarse shape while the whole state shows, real fields from about 90 km across */
  svgMap.classList.toggle("fine",w<900);
  /* a winery's dot gives way to its land (or, in town, its building) once that is big enough to see */
  svgMap.classList.toggle("near",sc>20); svgMap.classList.toggle("mid",sc>10);
  svgMap.querySelectorAll("#gOwn .chp").forEach(c=>{ const k=c.classList.contains("k1"), L=CH[+c.dataset.ch].land; c.classList.toggle("drawn",w<900&&!!(L&&L.z&&L.z*sc>=LANDPX));
    c.__lab=c.__lab||svgMap.querySelector(`.lc[data-ch="${c.dataset.ch}"]`); c.__lab.setAttribute("y",c.classList.contains("drawn")?L.t:CH[+c.dataset.ch].xy[1]);   // the name sits on top of the building
    c.setAttribute("r",px(c.classList.contains("sel")?7:far?(k?3.2:2.2):mid?(k?5:3.6):(k?6.5:5))); });
  const d=(mid?3.4:4.6)/sc; svgMap.querySelectorAll("#gVs .vsm").forEach(p=>{ const x=+p.dataset.x, y=+p.dataset.y, r=p.classList.contains("sel")?d*1.6:d; p.setAttribute("d",`M${x} ${y-r}L${x+r} ${y}L${x} ${y+r}L${x-r} ${y}Z`); }); }

function stDots(k){ return `<span class="stdots" title="${[...(AI.st[k]||"")].map(c=>STN[c]).join(", ")}">`+[...(AI.st[k]||"")].map(c=>`<i class="gd ${c}"></i>`).join("")+`</span>`; }
function wineInfo(k){ const st=AI.st[k]||"", gr=AI.gr[k]||[];
  return `<h5>Wines and grapes</h5><p class="stl">`+[...st].map((c,j)=>`<span class="stb s${c}" data-wstyle="${c}"><i class="gd ${c}"></i>${STN[c]}${j===0&&st.length>1?" <small>main</small>":""}</span>`).join("")+`</p>`
   +(AI.note[k]?`<p class="note">${H(AI.note[k])}</p>`:"")
   +`<div class="tags">`+gr.map(([g,c])=>`<b class="g${c}" data-gcol="${c}" title="${GTT[c]}"><i class="gd ${c}"></i>${H(g)}</b>`).join("")+`</div>`
   +`<div class="gleg"><span><i class="gd r"></i>Red</span>${gr.some(x=>x[1]==="w")?`<span><i class="gd w"></i>White</span>`:""}${st.includes("p")?`<span><i class="gd p"></i>Rosé, mostly from the red grapes</span>`:""}</div>`; }

function buildMap(){
  let h=`<defs>`+[...new Set(APPS.map(a=>(AI.st[a.k]||"r")))].map(st=>`<pattern id="st-${st}" patternUnits="userSpaceOnUse" width="${4*st.length}" height="1" patternTransform="rotate(-35)">`+[...st].map((c,j)=>`<rect x="${4*j}" width="4" height="1" style="fill:var(--g-${c})"/>`).join("")+`</pattern>`).join("")+`</defs>`;
  h+=`<rect class="sky" x="-9000" y="-5000" width="16000" height="13000"/>`;
  const ord=APPS.map((a,i)=>i).sort((i,j)=>APPS[j].ha-APPS[i].ha);
  h+=`<g id="gReg">`+B.rg.slice().sort((a,b)=>b.ha-a.ha).map(r=>`<path class="rga" data-reg="${r.k}" d="${dpath(r.g)}"/>`).join("")+`</g>`;
  h+=`<g id="gAoc">`+ord.map(i=>`<path class="aoc" data-app="${i}" d="${dpath(APPS[i].g)}"/>`).join("")+`</g>`;
  h+=`<path class="vwide" d="${dpath(B.wide)}"/>`;
  h+=`<g id="gPlots"><g id="gUnk">`+Object.entries(B.unk).map(([k,s])=>`<path class="unk" data-k="${k}" d="${dpath(s)}"/>`).join("")+`</g>`;
  /* under the dots: the property (dashed where only likely), its vines, its buildings and the winery's own building */
  h+=`<g id="gLand">`+CH.map((c,i)=>{ const L=c.land; if(!L) return ""; const p=(k,cl,own)=>L[k]?`<path class="${cl}"${own?` data-ch="${i}"`:""} d="${dpath(L[k])}"/>`:"";
      return `<g class="wg${KEY1.has(c.c)?" k1":""}" data-w="${i}">`+p("l","chp wl lk",1)+p("s","chp wl",1)+p("v","wv")+p("b","wo")+p("m","chp wm",1)+`</g>`; }).join("")+`</g>`;
  h+=`<g id="gVs">`+VS.map((v,i)=>`<path class="vsm${v.how==="ava"?" apx":""}" data-vs="${i}" data-x="${v.xy[0]}" data-y="${v.xy[1]}" d=""/>`).join("")+`</g>`;
  h+=`<g id="gOwn">`+CH.map((c,i)=>[c,i]).sort((p,q)=>CORD[q[0].c]-CORD[p[0].c]).map(([c,i])=>`<circle class="chp bod${KEY1.has(c.c)?" k1":""}" data-ch="${i}" cx="${c.xy[0]}" cy="${c.xy[1]}" r="1"/>`).join("")+`</g>`;
  h+=`<g class="labs" id="gLabC">`+VS.map((v,i)=>`<text class="lv" data-vsl="${i}" x="${v.xy[0]}" y="${v.xy[1]}" dy="1.6em" text-anchor="middle">${H(v.n)}</text>`).join("")
    +CH.map((c,i)=>`<text class="lc${KEY1.has(c.c)?" k1":""}" data-ch="${i}" x="${c.xy[0]}" y="${c.xy[1]}" dy="-0.9em" text-anchor="middle">${H(c.lab||short(c.n))}</text>`).join("")+`</g></g>`;
  h+=`<g class="labs" id="gLab">`+B.rg.map(r=>`<text class="lr" data-reg="${r.k}" x="${r.xy[0]+LRX[r.k][1]}" y="${r.xy[1]+LRX[r.k][2]}" text-anchor="middle">${H(LRX[r.k][0])}</text>`).join("")
    +APPS.map((a,i)=>`<text class="la" data-app="${i}" x="${a.xy[0]}" y="${a.xy[1]}" text-anchor="middle">${H(a.n)}</text>`).join("")+`</g>`;
  svgMap.innerHTML=h;
  svgMap.querySelectorAll(".unk").forEach(p=>{ p.__a=p.dataset.k.split(".").map(Number); });
}
function tipText(t){ if(!t||!t.closest) return null;
  const c=t.closest(".chp"); if(c){ const C=CH[+c.dataset.ch], L=C.land||{}, k=c.classList;
    const what=k.contains("wl")?`Its land${k.contains("lk")?" (likely)":""}: ${fmt(k.contains("lk")?L.lh:L.ha-(L.lh||0))} ha`:k.contains("wm")?"The winery":"Winery";
    return `<b>${H(C.n)}</b><small>${what} · ${H(C.town)} · ${H(CLSS[C.c]||"")}</small>`; }
  const v=t.closest(".vsm"); if(v){ const V=VS[+v.dataset.vs]; return `<b>${H(V.n)}</b><small>Famous vineyard · ${H(APPS[V.a].n)}${V.how!=="map"?" · "+HOW[V.how]:""}</small>`; }
  const r=t.closest(".rga"); if(r&&r.dataset.reg!==S.reg){ const g=B.rg.find(x=>x.k===r.dataset.reg); return `<b>${H(g.n)}</b><small>click to see its AVAs</small>`; }
  const a=t.closest(".aoc"); if(a){ const A=APPS[+a.dataset.app]; return `<b>${H(A.n)}</b><small>AVA${S.app===+a.dataset.app?"":" · click to open"} · ${A.mha>=1?fmt(A.mha)+" ha of vineyard":"no vineyard mapped"}</small>`; }
  return null; }
function classes(){
  const inReg=ai=>S.reg===null||APPS[ai].r===S.reg, U=S.app!==null?UNDER[S.app]:null;
  const inRegC=c=>S.reg===null||c.apps.some(x=>APPS[x[0]].r===S.reg);
  const selA=S.sel!==null?new Set(CH[S.sel].apps.map(x=>x[0])):S.vs!==null?new Set([VS[S.vs].a]):null;
  svgMap.querySelectorAll(".aoc").forEach(p=>{ const ai=+p.dataset.app, mine=!!(selA&&selA.has(ai)); p.classList.toggle("on",S.app===ai||mine);
    const anc=S.app!==null&&ai!==S.app&&UNDER[ai].has(S.app);
    p.classList.toggle("anc",anc); p.classList.toggle("far",!inReg(ai)&&!mine); p.classList.toggle("dim",!mine&&!anc&&(!inReg(ai)||(U!==null&&!U.has(ai)))); });
  svgMap.querySelectorAll(".la").forEach(p=>{ const ai=+p.dataset.app; p.style.display=(S.reg!==null&&S.app===null&&inReg(ai))||(U&&U.has(ai)&&S.sel===null)||S.app===ai||(selA&&selA.has(ai))?"":"none"; });
  svgMap.querySelectorAll(".rga").forEach(p=>{ p.classList.toggle("cur",p.dataset.reg===S.reg); });
  svgMap.querySelectorAll(".unk").forEach(p=>{ p.classList.toggle("off",S.app!==null&&!p.__a.includes(S.app)); p.classList.toggle("out",S.reg!==null&&!p.__a.some(inReg)); });
  svgMap.querySelectorAll(".vsm").forEach(p=>{ const i=+p.dataset.vs, V=VS[i]; p.classList.toggle("sel",S.vs===i||(S.sel!==null&&V.b.includes(S.sel)));
    p.classList.toggle("dim",!inReg(V.a)||(U!==null&&!U.has(V.a)&&!(S.sel!==null&&V.b.includes(S.sel)))||(S.sel!==null&&!V.b.includes(S.sel))||(S.vs!==null&&S.vs!==i)); });
  svgMap.querySelectorAll(".lv").forEach(p=>{ const i=+p.dataset.vsl, V=VS[i], pk=S.vs===i||(S.sel!==null&&V.b.includes(S.sel)); p.classList.toggle("sel",pk);
    p.style.display=pk||(S.sel===null&&S.vs===null&&U!==null&&U.has(V.a))?"":"none"; });
  const inApp=c=>S.app===null||U.has(c.a)||madeIn(c,S.app);
  svgMap.querySelectorAll(".chp").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci], own=S.vs!==null&&VS[S.vs].b.includes(ci);
    p.classList.toggle("sel",S.sel===ci); p.classList.toggle("off",!inRegC(c));
    p.classList.toggle("dim",S.sel!==null?S.sel!==ci:S.vs!==null?!own:(!inRegC(c)||!inApp(c))); });
  svgMap.querySelectorAll(".wg").forEach(g=>{ const ci=+g.dataset.w, c=CH[ci], own=S.vs!==null&&VS[S.vs].b.includes(ci);
    g.classList.toggle("sel",S.sel===ci); g.classList.toggle("dim",S.sel!==null?S.sel!==ci:S.vs!==null?!own:(!inRegC(c)||!inApp(c))); });
  svgMap.classList.toggle("lvl-home",S.reg===null); svgMap.classList.toggle("lvl-reg",S.reg!==null&&S.app===null); svgMap.classList.toggle("lvl-app",S.app!==null);
  svgMap.querySelectorAll(".lc").forEach(p=>{ const ci=+p.dataset.ch, c=CH[ci]; p.classList.toggle("sel",S.sel===ci); p.style.display=S.sel===ci||(S.sel===null&&inRegC(c)&&inApp(c))?"":"none"; });
  document.querySelectorAll("#regChips [data-reg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.reg===(S.reg||""))));
  buildAppChips(); legend(); queueLabels();
  $("#mapBack").hidden=S.reg===null&&S.app===null&&S.sel===null;
  $("#mapTitle").textContent=S.app!==null?APPS[S.app].n+", mapped":S.reg?REG[REGI[S.reg]][1]+", mapped":"California, mapped";
}
function goHome(){ S.reg=null; S.app=null; S.sel=null; S.vs=null; classes(); setVB(homeVB(),true); infoHome(); sync(); }
function openReg(rk,animate){ S.reg=rk; S.app=null; S.sel=null; S.vs=null; classes(); setVB(fitBox(regBox(rk),.05),animate); infoReg(rk); sync(); }
function openApp(ai,animate){ S.app=ai; S.reg=APPS[ai].r; S.sel=null; S.vs=null; classes(); setVB(fitBox(appBox(ai),.06),animate); infoApp(ai); sync(); }
/* the AVA a producer's panel is about: the one being looked at if it makes wine there, else its home */
function ctxApp(ci){ const c=CH[ci]; return S.app!==null&&madeIn(c,S.app)?S.app:c.a; }
function pin(ci,fly,ai){ const c=CH[ci]; S.sel=ci; S.vs=null; if(ai!=null&&ai>=0&&madeIn(c,ai)) S.app=ai; S.app=ctxApp(ci); S.reg=APPS[S.app].r; classes(); infoCh(ci);
  if(fly) setVB(fitBox(S.app===c.a?c.bb:appBox(S.app),.15),true); sync(); }
function unpin(){ const ai=S.app; S.sel=null; S.vs=null; classes(); if(ai!==null) infoApp(ai); else if(S.reg) infoReg(S.reg); else infoHome(); sync(); }
function selectVs(i,fly){ const v=VS[i]; S.sel=null; S.vs=i; if(S.app===null||!UNDER[S.app].has(v.a)) S.app=v.a; S.reg=APPS[S.app].r; classes(); infoVs(i);
  if(fly) setVB(fitBox([v.xy[0]-18,v.xy[1]-18,v.xy[0]+18,v.xy[1]+18],.1),true); sync(); }

function infoHome(){
  const nv=B.rg.reduce((s,r)=>s+r.mha,0);
  mapInfo.innerHTML=`<h3>California</h3><p class="sub">${REG.length} regions · ${APPS.length} AVAs · ${CH.length} wineries · ${VS.length} famous vineyards</p>`
   +`<p class="note">From Mendocino down to Santa Barbara, about 550 km of coast, plus the Sierra Foothills and Lodi inland. What decides a site here is less how far north it is than how open it is to the cold Pacific: fog and wind come in through every gap in the coastal hills.</p>`
   +`<h5>The nine regions</h5><ul class="key two">`+REG.map(([k,n])=>{ const r=B.rg.find(x=>x.k===k), nb=CH.filter(c=>APPS[c.a].r===k).length;
      return `<li data-reg="${k}" style="cursor:pointer"><span class="sw" style="background:var(--accent);opacity:.25"></span><span class="nm">${H(n)} <small>${APPS.filter(a=>a.r===k).length} AVAs, ${nb} wineries</small></span><span class="ha">${fmt(r.mha)} ha</span></li>`; }).join("")+`</ul>`
   +wineInfo("__california")
   +`<h5>How to read it</h5><p class="note">Click a region for its AVAs (American Viticultural Areas, the official names on labels), then an AVA for its grapes, wineries and vineyards. Many AVAs sit inside a larger one. Green is vineyard. Wineries are dots until you are close enough to see their land; diamonds are famous vineyards.</p>`
   +`<p class="note">${OWN_NOTE}</p>`
   +`<p class="note"><b>Not on this map:</b> Southern California (Temecula, San Diego, Malibu and the desert), the San Joaquin Valley south of Lodi, and the far north. Hectares are all grapes, about ${fmt(nv)} ha here.</p>`;
}
const nWin=ai=>hereOf(ai).length;
function avaRow(a,i){ const n=nWin(i), m=alsoOf(i).length; return `<li data-app="${i}" style="cursor:pointer${LVL[i]?`;padding-left:${4+12*LVL[i]}px`:""}">${stDots(a.k)}<span class="nm">${H(a.n)} <small>${n?n+(n>1?" wineries":" winery"):""}${n&&m?", ":""}${m?m+(n?" more":m>1?" wineries":" winery")+" elsewhere bottle"+(m>1?"":"s")+" it":""}</small></span><span class="ha">${a.mha>=1?fmt(a.mha)+" ha":"–"}</span></li>`; }
function avaTree(test){ const out=[], add=i=>{ if(test(i)) out.push(i); APPS.map((b,j)=>[b,j]).filter(([b])=>b.pa===i).sort((p,q)=>q[0].mha-p[0].mha).forEach(([b,j])=>add(j)); };
  APPS.map((b,j)=>[b,j]).filter(([b])=>b.pa==null).sort((p,q)=>q[0].mha-p[0].mha).forEach(([b,j])=>add(j)); return out; }
function winRows(L,right){ return `<ul class="key">`+L.map(([c,i])=>`<li data-ch="${i}"><span class="sw dot${KEY1.has(c.c)?" k1":""}"></span><span class="nm">${H(c.lab||c.n)} <small>${right?H(right(c)):H(CLSS[c.c]||"")}</small></span><span class="ha">$${c.w.p.toLocaleString("en")}</span></li>`).join("")+`</ul>`; }
function infoReg(rk){
  const r=B.rg.find(x=>x.k===rk), ids=avaTree(i=>APPS[i].r===rk), cs=CH.map((c,i)=>[c,i]).filter(([c])=>APPS[c.a].r===rk).sort(byTier), vs=VS.filter(v=>APPS[v.a].r===rk).length;
  mapInfo.innerHTML=`<h3>${H(REG[REGI[rk]][1])}</h3><p class="sub">${ids.length} AVAs · ${cs.length} wineries${vs?` · ${vs} famous vineyard${vs>1?"s":""}`:""} · ${fmt(r.mha)} ha of vineyard</p>`
   +`<p class="note">${H(ZTXT[rk])}</p>`+wineInfo("__"+rk)
   +`<h5>Its AVAs</h5><ul class="key two">`+ids.map(i=>avaRow(APPS[i],i)).join("")+`</ul><p class="note">Indented AVAs lie inside the one above them, and their hectares count in it too.</p>`
   +`<h5>Wineries here</h5>`+winRows(cs)+`<p class="note">Prices are our rough US retail for each winery's best-known wine.</p>`;
}
const prod=c=>c.lab||short(c.n);
function wsName(c){ const p=prod(c), g=c.w.gv; return F(g).includes(F(p))?g:p+" "+g; }
function wineBlock(c){ const w=c.w;
  let h=`<h5>The wine</h5><p><b>${H(w.gv)}</b> <small class="note">the bottle it is best known for</small> ${wlB(wsName(c),"")}</p><dl class="facts">`;
  if(w.p) h+=`<dt>Price</dt><dd>about $${w.p.toLocaleString("en")} a bottle <small class="note">(recent vintage, rough US retail)</small></dd>`;
  if(w.tb) h+=`<dt>Bottles</dt><dd>roughly ${fmtN(w.tb)} a year, all its wines <small class="note">(our rough estimate)</small></dd>`;
  return h+`</dl>`+scoreStripGrid(w,"We found no Wine Enthusiast reviews of this wine that we could match, so no scores are shown.","Wine Enthusiast (100-point scale), this wine only, by vintage. Years missing were not found in its public ratings.")+WS_FOOT(); }
function vsList(ids,cur){ return `<ul class="key vsl">`+ids.map(i=>{ const v=VS[i], bs=v.b.map(ci=>CH[ci].lab||short(CH[ci].n));
    return `<li data-vsgo="${i}" style="cursor:pointer"><span class="sw vsw${v.how==="ava"?" apx":""}"></span><span class="nm">${H(v.n)} <small>${H(cur?APPS[v.a].n:bs.length?bs.join(", "):v.gr)}</small></span><span class="ha"></span></li>`; }).join("")+`</ul>`; }
function infoApp(ai){
  const a=APPS[ai], here=hereOf(ai).sort(byTier), also=alsoOf(ai).sort(byTier), kids=avaTree(i=>i!==ai&&UNDER[ai].has(i));
  const vs=VS.map((v,i)=>[v,i]).filter(([v])=>UNDER[ai].has(v.a)).map(x=>x[1]);
  let h=`<h3>${H(a.n)}</h3><p class="sub">${H(REG[REGI[a.r]][1])} · AVA${a.yr?" since "+a.yr:""}${a.pa!=null?` · inside ${H(APPS[a.pa].n)}`:""} · area ${a.ha.toLocaleString("en")} ha</p>`;
  if(a.mha>=1) h+=`<p><b>${fmt(a.mha)} ha of vineyard</b>${a.bot?` · roughly ${fmtN(a.bot)} bottles a year <small class="note">(estimate: mapped vineyard × a typical yield)</small>`:""}</p>`;
  else h+=`<p class="note">No vineyard is mapped inside this AVA in the state's crop survey; what there is, is very small.</p>`;
  h+=wineInfo(a.k);
  if(kids.length) h+=`<h5>AVAs inside it</h5><ul class="key two">`+kids.map(i=>{ const l=LVL[i]; LVL[i]=l-LVL[ai]-1; const r=avaRow(APPS[i],i); LVL[i]=l; return r; }).join("")+`</ul>`;
  h+=`<h5>Wineries here</h5>`+(here.length?winRows(here,c=>c.a!==ai?APPS[c.a].n:CLSS[c.c]):`<p class="note">None of the wineries in this atlas stands here.</p>`);
  if(also.length) h+=`<h5>Others who bottle it</h5>`+winRows(also,c=>((c.aw||{})[ai]||[])[0]||"home: "+APPS[c.a].n);
  if(vs.length) h+=`<h5>Famous vineyards</h5>`+vsList(vs);
  if(a.ter){ const t=a.ter; h+=`<h5>Lie of the land</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average${t.asp==null?", close to flat":", falling to the "+ASP(t.asp)}</dd><dt>Block</dt><dd>its largest block of vineyard, ${fmt(t.ha)} ha</dd></dl>`+(t.prof?profileSVG(t.prof.len,t.prof.pts,2,"the AVA's largest block of vineyard"):""); }
  if(a.mha>=1) h+=`<p class="note">Vineyard is what the state's 2022 crop survey mapped inside the AVA${a.r==="valley"?"; in this region some of it may be table or raisin grapes":""}.</p>`;
  mapInfo.innerHTML=h;
}
/* what is drawn for a winery, and how sure we are that it is right */
function landBlock(c){ const L=c.land, town=H(c.town), AC=ha=>`${fmt(ha)} ha <small class="note">(${Math.round(ha*2.471).toLocaleString("en")} acres)</small>`;
  if(!L) return `<h5>Its land</h5><p class="note">Not drawn. ${H(c.none||"We could not tell which property is its own.")} The dot is where the winery is listed.</p>`;
  if(!L.ha) return `<h5>Its land</h5><p class="note">It works from a building in ${town}, which is drawn. Which vines are its own is not public.</p>`;
  const h=L.h, why=[];
  if(h.includes("c")) why.push("Napa County's public list of wineries puts it there");
  if(h.includes("a")) why.push("its street address is the property's");
  if(h.includes("r")) why.push(`Monterey County's 2017 ranch map lists it as the farmer${L.r?` (${L.r.map(H).join(", ")})`:""}`);
  if(h.includes("o")) why.push("OpenStreetMap has vines there under its name");
  const sure=why.length?`Matched because ${why.length>1?why.slice(0,-1).join(", ")+" and "+why[why.length-1]:why[0]}.`:"";
  const lk=h.includes("p")?(why.length?` The dashed part, ${fmt(L.lh)} ha, is likely but not certain: the winery is listed as standing there, under a different address or none.`:`Likely, not certain, so its outline is dashed: the winery stands on this property, but the property has a different address or none.`):"";
  return `<h5>Its land</h5><dl class="facts"><dt>Property</dt><dd>${AC(L.ha)}</dd><dt>Vines on it</dt><dd>${L.vh>=.1?AC(L.vh):"none in the state's crop survey"}</dd></dl>`
    +`<p class="note">${L.town?`The winery itself is in a building in ${town}; this is its land elsewhere. `:""}${sure}${lk} It may own or rent more: owners are not public.${L.m?"":" No building is mapped there, so the dot stays."}${L.lb?` <button type="button" class="tlink" data-landfly="${CH.indexOf(c)}">Show all of its land</button>`:""}</p>`; }
function infoCh(ci){
  const c=CH[ci], cur=ctxApp(ci), a=APPS[cur], aw=c.aw||{};
  let h=`<h3>${H(c.n)}</h3><p class="sub">${H(a.n)} · ${H(REG[REGI[a.r]][1])} · winery: ${H(c.town)}${cur!==c.a?` (home: ${H(APPS[c.a].n)})`:""}</p><p><span class="badge" title="${H(TIERX[c.c]||"")}">${H(CLS[c.c]||"")}</span> <small class="note">${H(TIERX[c.c]||"")} (our view)</small></p>`+wineBlock(c);
  if(c.apps.length>1){ const L=c.apps.map(x=>x[0]).sort((p,q)=>(q===cur)-(p===cur));
    h+=`<h5>Makes wine from ${c.apps.length} AVAs</h5><ul class="key">`+L.map(ai=>{ const n=(aw[ai]||[]).length; return `<li data-pinapp="${ci}~${ai}" style="cursor:pointer"${ai===cur?' class="cur"':""}><span class="sw" style="background:var(--accent);opacity:${ai===cur?1:.4}"></span><span class="nm">${H(APPS[ai].n)}${ai===cur?" <small>shown</small>":""}${ai===c.a?" <small>winery here</small>":""}</span><span class="ha">${n?n+" wine"+(n>1?"s":""):""}</span></li>`; }).join("")+`</ul>`
      +`<h5>Top wines by AVA</h5><dl class="facts tw">`+L.map(ai=>`<dt>${H(APPS[ai].n)}</dt><dd>${(aw[ai]||[]).length?aw[ai].map(H).join(" · "):`<small class="note">the winery is here; its wines carry the names below</small>`}</dd>`).join("")+`</dl><p class="note">The best-known bottlings, not a full list. Click an AVA to see the producer there.</p>`; }
  h+=landBlock(c)+`<h5>About it</h5><p class="note">${H(c.note)}</p>`;
  if(c.vs.length) h+=`<h5>Famous vineyards it bottles</h5>`+vsList(c.vs,true);
  const t=c.ter;
  if(t){ h+=`<h5>Lie of the land round the winery</h5><dl class="facts"><dt>Height</dt><dd>${Math.round(t.zmin)}–${Math.round(t.zmax)} m (mean ${Math.round(t.zmean)} m)</dd><dt>Slope</dt><dd>${t.grade}% on average${t.asp==null?", close to flat":", falling to the "+ASP(t.asp)}</dd><dt>Block</dt><dd>${fmt(c.blk)} ha</dd></dl>`
    +(t.prof?profileSVG(t.prof.len,t.prof.pts,2,"the largest block of vineyard near the winery"):"")+`<p class="note">The largest block of vineyard within 1.5 km of the winery, which is not necessarily its own.</p>`; }
  h+=`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-fly="${ci}">Zoom to the winery</button> · <button type="button" class="tlink" data-app="${cur}">All of ${H(a.n)}</button></p>`;
  mapInfo.innerHTML=h;
}
function infoVs(i){ const v=VS[i], a=APPS[v.a];
  mapInfo.innerHTML=ATLAS_BACK.btn(a.n,`data-app="${v.a}"`)+`<h3>${H(v.n)}</h3><p class="sub">Famous vineyard · ${H(a.n)} · ${H(REG[REGI[a.r]][1])}</p><p class="note">${H(v.note)}</p><dl class="facts"><dt>Grapes</dt><dd>${H(v.gr)}</dd></dl>`
   +`<h5>Producers here who bottle it</h5>`+(v.b.length?winRows(v.b.map(ci=>[CH[ci],ci])):`<p class="note">None of the wineries in this atlas.</p>`)
   +`<p class="note">${v.how==="map"?"The marker is on the vineyard, but its outline is not drawn: vineyard boundaries are not public.":v.how==="near"?"The marker is approximate: "+HOW.near+".":"The marker is not the vineyard's real position: "+HOW.ava+"."}</p>`
   +`<p class="note" style="margin-top:12px"><button type="button" class="tlink" data-vsfly="${i}">Zoom to the marker</button></p>`; }
function buildAppChips(){ const ids=S.reg===null?[]:avaTree(i=>APPS[i].r===S.reg);
  $("#appChips").innerHTML=ids.map(i=>{ const a=APPS[i], n=nWin(i); return `<button class="chip" type="button" data-app="${i}" aria-pressed="${S.app===i}" title="${n} winer${n===1?"y":"ies"}">${H(a.n)}${n?`<span class="ha">${n}●</span>`:""}</button>`; }).join(""); }
function legend(){ $("#mapLeg").innerHTML=`<li><span class="swatch dot k1"></span>Landmark winery</li><li><span class="swatch dot"></span>Other wineries</li><li><span class="swatch land"></span>A winery's land, its vines and buildings (zoom in)</li><li><span class="swatch land lk"></span>Land that is likely its own</li><li><span class="swatch dia"></span>Famous vineyard</li><li><span class="swatch dia apx"></span>Famous vineyard, only its AVA is certain</li><li><span class="swatch" style="background:var(--vine)"></span>Vineyard (state crop survey, 2022), owner not public</li><li><span class="swatch" style="background:var(--aoc);outline:1px solid var(--aoc-line)"></span>AVA</li>`; }
function buildList(){ let h="";
  REG.forEach(([rk,rn])=>avaTree(i=>APPS[i].r===rk).forEach(ai=>{ const a=APPS[ai], cs=CH.map((c,i)=>[c,i]).filter(([c])=>c.a===ai).sort(byTier);
    if(!cs.length) return;
    h+=`<div class="cgrp"><h3>${H(a.n)}</h3><div class="gsub">${H(rn)}</div>`+cs.map(([c,i])=>`<button type="button" class="crow" data-go="${i}"><span class="cn">${H(c.n)}</span><span class="cc">${H(CLSS[c.c]||"")} · ${H(c.w.gv)}</span><span class="ch">$${c.w.p.toLocaleString("en")}</span><span class="cr">${c.apps.length>1?"also "+c.apps.slice(1,5).map(x=>H(APPS[x[0]].n)).join(" · ")+(c.apps.length>5?" …":""):""}</span></button>`).join("")+`</div>`; }));
  $("#clist").innerHTML=h; }

bootRegion({
  atlasTitle:PG.title, drawerLabel:"Winery",
  profileEx:2, profileSubj:"the largest block of vineyard near the winery", profileSame:"the same everywhere on this page",
  onQueueLabels:sizeMarks,
  onMapClick(t){ const v=t&&t.closest&&t.closest("[data-vs]"); if(v){ const i=+v.dataset.vs; if(S.vs===i) unpin(); else selectVs(i,false); return true; }
    const go=t&&t.closest&&t.closest(".rga,.lr[data-reg],[data-app],[data-ch]"); if(go&&(go.dataset.ch!=null||(go.dataset.app!=null?+go.dataset.app!==S.app:go.dataset.reg!==S.reg))) return false;
    if(S.vs!==null){ unpin(); return true; } return false; },
  onInfoClick(e){ const q=s=>e.target.closest(s); let x;
    if((x=q("[data-pinapp]"))){ const [ci,ai]=x.dataset.pinapp.split("~").map(Number); pin(ci,true,ai); return true; }
    if((x=q("[data-vsgo]"))){ selectVs(+x.dataset.vsgo,true); return true; }
    if((x=q("[data-landfly]"))){ setVB(fitBox(CH[+x.dataset.landfly].land.lb,.1),true); return true; }
    if((x=q("[data-vsfly]"))){ selectVs(+x.dataset.vsfly,true); return true; } return false; },
  extraIdx(idx){ VS.forEach((v,i)=>idx.push({t:"vs",i,n:v.n,s:"famous vineyard · "+APPS[v.a].n})); },
  onSearchHit(x){ if(x.t==="vs"){ selectVs(x.i,true); return true; } return false; },
  init(){
    const dw=document.getElementById("dwBody");
    if(dw) dw.addEventListener("click",e=>{ const pa=e.target.closest("[data-pinapp]"), vg=e.target.closest("[data-vsgo]");
      if(pa){ const [ci,ai]=pa.dataset.pinapp.split("~").map(Number); pin(ci,true,ai); dw.innerHTML=mapInfo.innerHTML; dw.scrollTop=0; }
      else if(e.target.closest("[data-landfly]")){ const i=+e.target.closest("[data-landfly]").dataset.landfly; closeDrawer(); setVB(fitBox(CH[i].land.lb,.1),true); $("#map").scrollIntoView({behavior:"smooth",block:"start"}); }
      else if(vg){ closeDrawer(); selectVs(+vg.dataset.vsgo,true); $("#map").scrollIntoView({behavior:"smooth",block:"start"}); } });
    S.reg=null; vbCur=homeVB(); applyVB(vbCur); classes(); infoHome(); buildList(); }
});
