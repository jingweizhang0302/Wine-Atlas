/* My Cellar on the maps (CC-037), part 2 of 2: what a map page shows about the owner's bottles.
   build_rel.py adds this after every map page's own scripts. The shell (cellar_places.js) says which bottles
   belong to which place; this file draws them:
   - a gold marker with the number of bottles over each producer, vineyard or region (places too close to tell
     apart share one marker, which zooms in or opens their appellation), and a gold outline round the vines;
   - "My bottles" at the top left of the map hides and shows the markers (remembered in this browser);
   - "In your cellar" in the info panels: each bottle, linked to My Cellar.
   The markers are HTML buttons in a layer over the map, not part of its SVG: the page's own click, hover and redraw
   code never sees them. A drag that starts on a marker is handed to the map, so it still pans. Nothing shows when
   the cellar cannot be read (signed out, or the Gist not connected). */
(function(){
  if(window.__cellarMap) return;
  const P=(()=>{ try{ return window.parent!==window?window.parent:null; }catch(e){ return null; } })();
  const A=(()=>{ try{ return P&&P.__cellarPlaces||null; }catch(e){ return null; } })();
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const bottles=n=>n+(n===1?" bottle":" bottles");
  const KEY="atlas-my-bottles";
  let on=true; try{ on=localStorage.getItem(KEY)!=="0"; }catch(e){}

  /* ---------- one adapter per page family: where a place is on the map, and how to go to it ---------- */
  const mid=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2];
  function regionPage(){
    const ak={}; APPS.forEach((a,i)=>ak[a.k]=i);
    const appAt=ai=>APPS[ai].lxy||mid(APPS[ai].bb);
    return { tab:TAB, svg:svgMap, box:svgMap.parentElement,
      at(p){
        if(p.kind==="ch"){ const c=CH.find(x=>x.n===p.name); if(!c) return null; const a=APPS[c.a];
          return c.xy?{x:c.xy[0],y:c.xy[1],app:c.a,reg:a.r}:{x:appAt(c.a)[0],y:appAt(c.a)[1],app:c.a,reg:a.r,near:a.n}; }
        if(p.kind==="ap"){ const i=ak[p.slug]; if(i===undefined) return null; const c=appAt(i); return {x:c[0],y:c[1],app:i,reg:APPS[i].r}; }
        if(p.kind==="vs"&&typeof VS!=="undefined"){ const v=VS.find(x=>x.n===p.name); return v?{x:v.xy[0],y:v.xy[1],app:v.a,reg:APPS[v.a].r,near:v.how==="ava"?APPS[v.a].n:undefined}:null; }   /* California's famous vineyards */
        if(p.kind==="rg"&&REGI[p.slug]!=null){ const c=mid(regBox(p.slug)); return {x:c[0],y:c[1],reg:p.slug}; }
        return null; },
      go(p){ window.__openPlace(p.kind,p.slug,p.name); },
      goAll(ms){ const one=k=>ms.every(m=>m[k]!==undefined&&m[k]===ms[0][k]);
        if(one("app")&&S.app!==ms[0].app){ openApp(ms[0].app,true); return true; }
        if(one("reg")&&S.reg!==ms[0].reg){ openReg(ms[0].reg,true); return true; }
        return false; },
      fit(b){ return fitBox(b,.35); }, fly(v){ setVB(v,true); },
      css:ps=>ps.filter(p=>p.kind==="ch").map(p=>CH.findIndex(c=>c.n===p.name)).filter(i=>i>=0).map(i=>`#svgMap .chp[data-ch="${i}"]:not(.sel)`)
        .concat(ps.filter(p=>p.kind==="vs").map(p=>VS.findIndex(v=>v.n===p.name)).filter(i=>i>=0).map(i=>`#svgMap .vsm[data-vs="${i}"]:not(.sel)`)).join(",")+"{stroke:#D9A12B;stroke-width:1.8}",
      now(){ return S.vs!=null&&typeof infoVs==="function"?"vs~"+VS[S.vs].n:S.sel!==null?"ch~"+CH[S.sel].n:S.app!==null?"ap~"+APPS[S.app].k:S.reg?"rg~"+S.reg:"home"; },
      hook(){
        const wrap=(f,key)=>function(){ const r=f.apply(this,arguments); slot(mapInfo,key.apply(null,arguments)); return r; };
        infoCh=wrap(infoCh,ci=>"ch~"+CH[ci].n); infoApp=wrap(infoApp,ai=>"ap~"+APPS[ai].k); infoReg=wrap(infoReg,rk=>"rg~"+rk);
        if(typeof infoVs==="function") infoVs=wrap(infoVs,i=>"vs~"+VS[i].n);
        if(typeof infoHome==="function") infoHome=wrap(infoHome,()=>"home");
        slot(mapInfo,this.now()); } };
  }
  function burgundyPage(){
    const vi={}; mapSites.forEach((d,i)=>vi[d.s]=i);
    const box=rs=>{ const b=[1e9,1e9,-1e9,-1e9]; rs.forEach(r=>r.forEach(q=>{ b[0]=Math.min(b[0],q[0]); b[1]=Math.min(b[1],q[1]); b[2]=Math.max(b[2],q[0]); b[3]=Math.max(b[3],q[1]); })); return b; };
    const biggest=rs=>rs.reduce((a,r)=>{ const b=box([r]), s=(b[2]-b[0])*(b[3]-b[1]); return s>a[0]?[s,b]:a; },[-1,null])[1];
    return { tab:ATLAS_TAB, svg:svgMap, box:svgMap.parentElement,
      at(p){ if(p.kind==="d") return null; let b=null, v=vi[p.slug];   /* a grower with only regional wine has no spot on the map */
        if(p.kind==="c"){ const k=rfFor(p.slug,p.name); if(k>=0){ b=biggest(RF[k].rings); v=RF[k].v; } }
        else if(p.kind==="pl"){ const q=KP.find(x=>x.nm===p.name&&(x.app===p.slug||mapSites[x.v].s===p.slug)); if(q&&q.rings) b=biggest(q.rings); if(q) v=q.v; }
        if(v===undefined||!regOn(mapSites[v].c)) return null;   /* its region is switched off */
        if(!b){ if(!EXT[v].poly) return null; b=box([EXT[v].poly]); }
        const c=mid(b); return {x:c[0],y:c[1],app:v}; },
      go(p){ if(p.kind==="d") openDom(p.name); else window.__openPlace(p.kind,p.slug,p.name); },
      goAll(ms){ if(ms.every(m=>m.app===ms[0].app)&&mapView!==ms[0].app){ const d=mapSites[ms[0].app]; window.__openPlace("v",d.s,d.n); return true; } return false; },
      fit(b){ const r=(svgMap.clientWidth||620)/(svgMap.clientHeight||900); let w=Math.max(b[2]-b[0],4)*1.7, h=Math.max(b[3]-b[1],4)*1.7; if(w/h>r) h=w/r; else w=h*r; const c=mid(b); return [c[0]-w/2,c[1]-h/2,w,h]; },
      fly(v){ setVB(v,true); },
      css:ps=>ps.filter(p=>p.kind==="c").map(p=>rfFor(p.slug,p.name)).filter(k=>k>=0).map(k=>`#svgMap .cellg[data-ri="${k}"]:not(.sel):not(:hover) .outline`).join(",")+"{stroke:#D9A12B;stroke-width:calc(var(--mz,1)*2.2px)}",
      now(){ return pinned!==null&&RF[pinned]?"c~"+mapSites[RF[pinned].v].s+"~"+RF[pinned].nm:"home"; },
      hook(){
        const wrap=(f,el,key)=>function(){ const r=f.apply(this,arguments); try{ const k=key.apply(null,arguments); if(k) slot(typeof el==="string"?document.getElementById(el):el,k); }catch(e){} return r; };
        infoClimat0=wrap(infoClimat0,mapInfo,f=>"c~"+mapSites[f.v].s+"~"+f.nm);
        infoPlot0=wrap(infoPlot0,mapInfo,p=>"pl~"+(p.app||mapSites[p.v].s)+"~"+p.nm);
        infoVillage0=wrap(infoVillage0,mapInfo,d=>"v~"+d.s);
        infoDefault0=wrap(infoDefault0,mapInfo,force=>pinned!==null&&!force?"":"home");
        openDom=wrap(openDom,"dwBody",name=>"d~"+name);
        slot(mapInfo,this.now()); } };
  }
  function overviewPage(){ const O=window.__ow;
    return { tab:"oldworld", svg:O.svg, box:O.wrap, regions:true,
      at(p){ const c=O.centre(p.ow); return c?{x:c[0],y:c[1]}:null; },
      go(p){ O.select(p.ow,true); }, goAll(){ return false; }, fit(b){ return O.fit(b); }, fly(v){ O.fly(v); },
      css:()=>"", now(){ return ""; }, hook(){} };   /* its panel writes its own slot (page.js) */
  }
  const pg=typeof infoCh==="function"&&typeof APPS!=="undefined"&&typeof svgMap!=="undefined"?regionPage()
    :typeof infoClimat0==="function"&&typeof RF!=="undefined"&&typeof svgMap!=="undefined"?burgundyPage()
    :window.__ow?overviewPage():null;
  if(!pg) return;

  /* ---------- styles ---------- */
  const st=document.createElement("style");
  st.textContent=`.mc-layer{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden}
.mc-pin{position:absolute;left:0;top:0;pointer-events:auto;touch-action:none;display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px 0 5px;margin:0;border:1px solid #6B4A08;border-radius:11px;background:#EDBE55;color:#2B1C04;font:700 11.5px/1 var(--font-body,Inter,system-ui,sans-serif);font-variant-numeric:tabular-nums;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.35);white-space:nowrap;user-select:none;-webkit-user-select:none}
.mc-pin svg,.mc-tog svg{width:6px;height:13px;fill:currentColor;flex:none}
.mc-pin::after{content:"";position:absolute;left:50%;bottom:-5px;width:7px;height:7px;margin-left:-4px;background:#EDBE55;border:solid #6B4A08;border-width:0 1px 1px 0;transform:rotate(45deg)}
.mc-pin::before{content:"";position:absolute;inset:-5px -3px -7px}
.mc-pin.many{background:#F6DDA0}.mc-pin.many::after{background:#F6DDA0}
.mc-pin:hover{background:#FFD87A;z-index:2}.mc-pin:hover::after{background:#FFD87A}
.mc-pin:focus-visible,.mc-tog:focus-visible{outline:2px solid var(--accent-ink,var(--accent));outline-offset:2px;z-index:2}
.mc-tog{position:absolute;left:8px;top:8px;z-index:4;pointer-events:auto;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border:1px solid var(--line-2);border-radius:999px;background:var(--panel);color:var(--ink);font:600 12.5px/1 var(--font-body,Inter,system-ui,sans-serif);cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.mc-tog svg{color:#8A6414}
.mc-tog[aria-pressed="true"]{background:#EDBE55;border-color:#6B4A08;color:#2B1C04}.mc-tog[aria-pressed="true"] svg{color:inherit}
.body.nv-closed .mc-tog{top:52px;left:12px}
.mc-tip,.mc-pop{position:absolute;left:0;top:0;z-index:5;background:var(--panel);color:var(--ink);border:1px solid var(--line-2);border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,.2);font:500 12.5px/1.4 var(--font-body,Inter,system-ui,sans-serif);max-width:min(260px,80%)}
.mc-tip{padding:5px 9px;pointer-events:none}.mc-tip b,.mc-tip small{display:block}.mc-tip small{color:var(--ink-2);font-size:11.5px}
.mc-pop{pointer-events:auto;padding:4px;max-height:70%;overflow:auto}
.mc-tip[hidden],.mc-pop[hidden],.mc-tog[hidden]{display:none}
.mycel-slot:empty{display:none}
.mycel{margin:10px 0 12px;padding:9px 11px;border:1px solid var(--line-2);border-left:3px solid #D9A12B;border-radius:8px;background:var(--panel-2);color:var(--ink)}
.mycel-slot .mycel .mch{margin:0;max-width:none;font:600 13px/1.4 var(--font-body,Inter,system-ui,sans-serif);color:var(--ink);letter-spacing:0;text-transform:none}
.mycel summary.mch{cursor:pointer}
.mycel-slot .mycel ul{list-style:none;margin:6px 0 0;padding:0}
.mycel-slot .mycel li{margin:0;padding:0;border:0;display:block}
.mc-row{display:flex;gap:8px;align-items:baseline;width:100%;min-height:28px;margin:0;padding:4px 6px;border:0;border-radius:6px;background:none;color:var(--ink);font:500 13px/1.35 var(--font-body,Inter,system-ui,sans-serif);text-align:left;cursor:pointer}
.mc-row:hover{background:var(--panel);text-decoration:underline}
.mc-row:focus-visible{outline:2px solid var(--accent-ink,var(--accent));outline-offset:-1px}
.mc-row .y{flex:none;min-width:34px;font-variant-numeric:tabular-nums;font-weight:600}
.mc-row .t{flex:1;min-width:0;overflow-wrap:anywhere}
.mc-row .q{flex:none;color:var(--ink-2);font-size:12px;white-space:nowrap}
.mc-lnk{padding:0;border:0;background:none;font:inherit;color:var(--accent-ink,var(--accent));text-decoration:underline;cursor:pointer}
.mycel p:not(.mch){margin:6px 0 0;font-size:12px;line-height:1.45;color:var(--ink-2)}
@media (pointer:coarse){.mc-pin{height:26px;border-radius:13px;font-size:12.5px;padding:0 9px 0 7px}.mc-tog{height:36px}.mc-row{min-height:36px;align-items:center}}`;
  document.head.appendChild(st);
  const hl=document.createElement("style"); document.head.appendChild(hl);
  const BOT='<svg viewBox="0 0 8 16" aria-hidden="true"><path d="M3 0h2v4.4c0 .9 2.2 1.5 2.2 3.4V15a1 1 0 0 1-1 1H1.8a1 1 0 0 1-1-1V7.8C.8 5.9 3 5.3 3 4.4z"/></svg>';

  /* ---------- "In your cellar" in the panels: a slot says what it is about, fill() writes it ---------- */
  function slot(el,key){ if(!el) return; [...el.children].forEach(c=>{ if(c.classList.contains("mycel-slot")) c.remove(); });
    const s=document.createElement("div"); s.className="mycel-slot"; s.dataset.mc=key;
    let at=el.querySelector(":scope > .mi-head")||el.querySelector(":scope > .sub"); 
    if(!at&&el.firstElementChild&&el.firstElementChild.classList.contains("bk-btn")) at=el.firstElementChild;
    if(at&&at.nextElementSibling&&at.nextElementSibling.querySelector(":scope > .badge")) at=at.nextElementSibling;
    if(at) at.after(s); else el.prepend(s);
    s.innerHTML=html(key); }
  function fill(){ document.querySelectorAll(".mycel-slot").forEach(s=>{ const h=html(s.dataset.mc); if(s.innerHTML!==h) s.innerHTML=h; }); }
  const have=r=>{ const q=+r.qty||0, p=+r.pending||0; return [q?bottles(q):"",p?p+" on order":""].filter(Boolean).join(" + "); };
  const vint=r=>+r.vintage>1500?String(r.vintage):"NV";
  const after=(w,p)=>{ w=String(w||""); p=String(p||""); if(p&&w.toLowerCase().startsWith(p.toLowerCase())) w=w.slice(p.length).replace(/^[\s,\-–—:]+/,""); return w; };
  function rowsOf(items,by){ return "<ul>"+items.map(({r})=>{ const name=by==="producer"?after(r.wine,r.producer):by==="vineyard"?(r.producer||r.wine):r.wine;
      const q=r.wine+(vint(r)==="NV"?"":" "+r.vintage);
      return `<li><button type="button" class="mc-row" data-mcq="${esc(q)}" title="Show in My Cellar"><span class="y">${vint(r)}</span><span class="t">${esc(name||r.wine)}</span><span class="q">${have(r)}</span></button></li>`; }).join("")+"</ul>"; }
  function placesOf(items){ const m=new Map(); items.forEach(x=>{ const k=[x.p.tab,x.p.kind,x.p.kind==="ch"?"":x.p.slug,x.p.name].join("~"), g=m.get(k)||{p:x.p,n:0}; g.n+=x.n; m.set(k,g); });
    const L=[...m.values()].sort((a,b)=>b.n-a.n||a.p.label.localeCompare(b.p.label));
    return [L.length,"<ul>"+L.map(g=>`<li><button type="button" class="mc-row" data-mcp="${esc(JSON.stringify([g.p.tab,g.p.kind,g.p.slug,g.p.name]))}"><span class="t">${esc(g.p.label)}</span><span class="q">${bottles(g.n)}</span></button></li>`).join("")+"</ul>"]; }
  const sum=items=>items.reduce((s,x)=>s+x.n,0);
  const card=(items,body,open,note)=>open?`<section class="mycel" aria-label="In your cellar"><p class="mch">In your cellar: ${bottles(sum(items))}</p>${body}${note||""}</section>`
    :`<details class="mycel"><summary class="mch">In your cellar: ${bottles(sum(items))}</summary>${body}${note||""}</details>`;
  function html(key){
    if(!A||!key) return ""; const [kind,a,...rest]=key.split("~"), b=rest.join("~");
    const all=[]; groups.forEach(g=>all.push(...g.items)); if(!all.length&&kind!=="owhome") return "";
    const places=items=>{ if(!items.length) return ""; const [n,h]=placesOf(items); return card(items,h,n<=4); };
    if(kind==="home") return places(all);
    if(kind==="rg") return places(all.filter(x=>x.p.kind==="rg"?x.p.slug===a:APPS.some(q=>q.k===x.p.slug&&q.r===a)));
    if(kind==="ap"){ const ai=typeof UNDER!=="undefined"?APPS.findIndex(q=>q.k===a):-1, inA=k=>k===a||(ai>=0&&[...UNDER[ai]].some(i=>APPS[i].k===k));   /* California: an AVA holds the smaller ones inside it */
      const it=all.filter(x=>x.p.kind!=="rg"&&inA(x.p.slug)), here=it.filter(x=>x.p.kind==="ap"), pr=it.filter(x=>x.p.kind==="ch"||x.p.kind==="vs"); if(!it.length) return "";
      const [n,h]=pr.length?placesOf(pr):[0,""]; return card(it,h+(here.length?rowsOf(here):""),n+here.length<=4); }
    if(kind==="vs"){ const it=all.filter(x=>x.p.kind==="vs"&&x.p.name===a); return it.length?card(it,rowsOf(it),true):""; }
    if(kind==="ch"){ const it=all.filter(x=>x.p.kind==="ch"?x.p.name===a:x.p.kind==="vs"&&x.p.dom===a); return it.length?card(it,rowsOf(it,"producer"),true):""; }
    if(kind==="v"){ const it=all.filter(x=>x.p.slug===a), here=it.filter(x=>x.p.kind==="v"), pl=it.filter(x=>x.p.kind!=="v"); if(!it.length) return "";
      const [n,h]=pl.length?placesOf(pl):[0,""]; return card(it,h+(here.length?rowsOf(here):""),n+here.length<=4); }
    if(kind==="c"||kind==="pl"){ const it=all.filter(x=>x.p.kind===kind&&x.p.slug===a&&x.p.name===b); return it.length?card(it,rowsOf(it,"vineyard"),true):""; }
    if(kind==="d"){ const it=all.filter(x=>x.p.dom===a); return it.length?card(it,rowsOf(it,"producer"),true):""; }
    if(kind==="ow"){ const it=all.filter(x=>x.p.ow===a), here=it.filter(x=>x.p.tab==="oldworld"), els=it.filter(x=>x.p.tab!=="oldworld"); if(!it.length) return "";
      const [n,h]=els.length?placesOf(els):[0,""]; return card(it,h+(here.length?rowsOf(here):""),n+here.length<=6); }
    if(kind==="owhome"){ const s=A.summary(); if(!s.ready||!s.bottles) return ""; const m={}; all.forEach(x=>m[x.p.ow]=(m[x.p.ow]||0)+x.n);
      const L=Object.entries(m).sort((p,q)=>q[1]-p[1]), off=s.off.reduce((t,x)=>t+x[1],0);
      return card(all,"<ul>"+L.map(([k,n])=>`<li><button type="button" class="mc-row" data-mco="${esc(k)}"><span class="t">${esc(window.__ow.name(k))}</span><span class="q">${bottles(n)}</span></button></li>`).join("")+"</ul>",true,
        s.away.map(([t,tn,k])=>`<p>${k} more ${k===1?"is":"are"} in ${esc(tn)}, which has <button type="button" class="mc-lnk" data-mct="${esc(t)}">its own tab</button>.</p>`).join("")+(off?`<p>${off} more ${off===1?"is":"are"} from places with no map here: ${s.off.map(([k,n])=>esc(k)+" "+n).join(", ")}.</p>`:"")); }
    return ""; }
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-mcq],[data-mcp],[data-mco],[data-mct]"); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    if(b.dataset.mcq!==undefined){ A.goCellar(b.dataset.mcq); return; }
    if(b.dataset.mct!==undefined){ A.goTab(b.dataset.mct); return; }
    if(b.dataset.mco!==undefined){ window.__ow.select(b.dataset.mco,true); return; }
    const [tab,kind,slug,name]=JSON.parse(b.dataset.mcp); hidePop();
    if(tab!==pg.tab||tab==="oldworld"){ A.open({tab,kind,slug,name}); return; }
    ["closeDrawer","closeCd","closeDom"].forEach(f=>{ try{ if(typeof window[f]==="function") window[f](); }catch(x){} });
    pg.go({kind,slug,name}); },true);

  /* ---------- the markers ---------- */
  const layer=document.createElement("div"); layer.className="mc-layer";
  const tog=document.createElement("button"); tog.type="button"; tog.className="mc-tog"; tog.hidden=true;
  const tip=document.createElement("div"); tip.className="mc-tip"; tip.hidden=true;
  const pop=document.createElement("div"); pop.className="mc-pop"; pop.hidden=true;
  layer.append(tog,pop,tip); pg.box.appendChild(layer);
  let groups=[], pts=[], cl=[], W=0, H=0, clS=0;
  const NX=()=>matchMedia("(pointer:coarse)").matches?46:40, NY=()=>matchMedia("(pointer:coarse)").matches?32:27;
  function size(){ W=pg.svg.clientWidth||pg.box.clientWidth; H=pg.svg.clientHeight||pg.box.clientHeight; }
  function view(){ const v=(pg.svg.getAttribute("viewBox")||"").split(/[ ,]+/).map(Number); if(v.length!==4||!(v[2]>0)||!(v[3]>0)||W<=0||H<=0) return null;
    const s=Math.min(W/v[2],H/v[3]); return {s,ox:(W-v[2]*s)/2-v[0]*s,oy:(H-v[3]*s)/2-v[1]*s}; }
  function points(){
    let gs=groups; if(pg.regions){ const m=new Map(); groups.forEach(g=>{ const k=g.place.ow, q=m.get(k)||{place:{ow:k,label:window.__ow.name(k)},n:0}; q.n+=g.n; m.set(k,q); }); gs=[...m.values()].sort((a,b)=>b.n-a.n); }
    pts=gs.map((g,i)=>{ let q=null; try{ q=pg.at(g.place); }catch(e){} return q&&isFinite(q.x)&&isFinite(q.y)?Object.assign(q,{i,n:g.n,p:g.place}):null; }).filter(Boolean);
    hl.textContent=on&&pts.length?pg.css(pts.map(q=>q.p)):""; if(/^\{/.test(hl.textContent)) hl.textContent="";
    const n=pts.reduce((s,q)=>s+q.n,0); tog.hidden=!n; tog.innerHTML=BOT+"My bottles"; tog.setAttribute("aria-pressed",String(on)); tog.title=(on?"Hide":"Show")+" your "+bottles(n)+" on this map";
    clS=0; paint(); }
  function cluster(s){ clS=s; const nx=NX()/s, ny=NY()/s, C=[];
    pts.forEach(q=>{ const h=C.find(c=>Math.abs(c.x-q.x)<nx&&Math.abs(c.y-q.y)<ny); if(h){ h.ms.push(q); h.n+=q.n; } else C.push({x:q.x,y:q.y,n:q.n,ms:[q]}); });
    const old=new Map(cl.map(c=>[c.k,c.el])); cl=C;
    cl.forEach(c=>{ c.k=c.ms.map(m=>m.i).join(",")+":"+c.n; c.el=old.get(c.k); if(c.el) old.delete(c.k); else { c.el=document.createElement("button"); c.el.type="button"; c.el.className="mc-pin"; layer.insertBefore(c.el,tog); }
      c.el.classList.toggle("many",c.ms.length>1); c.el.innerHTML=BOT+c.n; c.el.setAttribute("aria-label",label(c)); c.el._c=c; });
    old.forEach(el=>el.remove()); }
  const label=c=>c.ms.length>1?bottles(c.n)+" from your cellar in "+c.ms.length+" places: "+c.ms.slice(0,6).map(m=>m.p.label).join(", ")+(c.ms.length>6?" and more":"")
    :c.ms[0].p.label+": "+bottles(c.n)+" in your cellar"+(c.ms[0].near?" (its vines are not on this map; shown in the middle of "+c.ms[0].near+")":"");
  function paint(){
    const v=on&&pts.length?view():null;
    if(!v){ cl.forEach(c=>c.el.remove()); cl=[]; clS=0; tip.hidden=true; hidePop(); return; }
    if(!clS||Math.abs(v.s/clS-1)>0.05){ cluster(v.s); hidePop(); }
    cl.forEach(c=>{ const x=c.x*v.s+v.ox, y=c.y*v.s+v.oy, out=x<-30||x>W+30||y<-10||y>H+40; c.px=x; c.py=y;
      c.el.style.display=out?"none":""; if(!out) c.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,calc(-100% - 14px))`; });
    if(!tip.hidden) tip.hidden=true; if(!pop.hidden&&pop._c) put(pop,pop._c); }
  function put(el,c){ el.hidden=false; const w=el.offsetWidth, h=el.offsetHeight, x=Math.max(6,Math.min(W-w-6,c.px-w/2)), up=c.py-40-h; el.style.transform=`translate(${x.toFixed(0)}px,${(up>6?up:Math.min(H-h-6,c.py+8)).toFixed(0)}px)`; }
  function hidePop(){ pop.hidden=true; pop._c=null; }
  function openPin(c){ tip.hidden=true;
    if(c.ms.length===1){ hidePop(); pg.go(c.ms[0].p); return; }
    if(pg.goAll(c.ms)){ hidePop(); return; }
    const b=c.ms.reduce((a,m)=>[Math.min(a[0],m.x),Math.min(a[1],m.y),Math.max(a[2],m.x),Math.max(a[3],m.y)],[1e9,1e9,-1e9,-1e9]), v=pg.fit(b), s=Math.min(W/v[2],H/v[3]);
    const apart=s>clS*1.05&&c.ms.some(p=>c.ms.some(q=>Math.abs(p.x-q.x)*s>=NX()||Math.abs(p.y-q.y)*s>=NY()));
    if(apart){ hidePop(); pg.fly(v); return; }
    /* too close to pull apart: list them */
    pop.innerHTML=c.ms.map(m=>`<button type="button" class="mc-row" data-mci="${m.i}"><span class="t">${esc(m.p.label)}</span><span class="q">${bottles(m.n)}</span></button>`).join("");
    pop._c=c; put(pop,c); const f=pop.querySelector("button"); if(f) f.focus({preventScroll:true}); }
  pop.addEventListener("click",e=>{ const b=e.target.closest("[data-mci]"); if(!b) return; const m=pts.find(q=>q.i===+b.dataset.mci); hidePop(); if(m) pg.go(m.p); });
  document.addEventListener("pointerdown",e=>{ if(!pop.hidden&&!pop.contains(e.target)) hidePop(); },true);
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&!pop.hidden){ e.stopPropagation(); hidePop(); } },true);
  tog.addEventListener("click",()=>{ on=!on; try{ localStorage.setItem(KEY,on?"1":"0"); }catch(e){} points(); });

  /* a click opens the marker; a drag that starts on it, or the wheel over it, belongs to the map underneath */
  let dn=null; const slop=e=>typeof MAPNAV!=="undefined"?MAPNAV.CLICK[e.pointerType]||6:6;   /* the maps' own click tolerance (mapnav.js) */
  layer.addEventListener("pointerdown",e=>{ e.stopPropagation(); layer._drag=false;   /* the Old World map would capture the pointer and swallow the click */
    const el=e.target.closest(".mc-pin"); dn=el&&(e.pointerType!=="mouse"||e.button===0)?{x:e.clientX,y:e.clientY,id:e.pointerId}:null; });
  layer.addEventListener("pointermove",e=>{ if(dn&&!e.buttons) dn=null; if(!dn||e.pointerId!==dn.id||Math.hypot(e.clientX-dn.x,e.clientY-dn.y)<=slop(e)) return; const d=dn; dn=null; tip.hidden=true;
    /* pass on the press, then this move, so the map sees a drag at once and never a click */
    const send=(t,x,y)=>pg.svg.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,composed:true,pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:e.isPrimary,button:t==="pointerdown"?0:-1,buttons:1,clientX:x,clientY:y}));
    send("pointerdown",d.x,d.y); send("pointermove",e.clientX,e.clientY); layer._drag=true; });
  ["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,()=>{ dn=null; },true));
  layer.addEventListener("click",e=>{ const el=e.target.closest(".mc-pin"); if(!el) return; e.stopPropagation(); if(layer._drag){ layer._drag=false; return; } if(typeof MAPNAV!=="undefined"&&MAPNAV.hold) MAPNAV.hold(); openPin(el._c); });
  layer.addEventListener("wheel",e=>{ if(e.target.closest(".mc-pop")) return; e.preventDefault(); e.stopPropagation();
    pg.svg.dispatchEvent(new WheelEvent("wheel",{bubbles:true,cancelable:true,composed:true,deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,ctrlKey:e.ctrlKey,clientX:e.clientX,clientY:e.clientY})); },{passive:false});
  layer.addEventListener("dblclick",e=>e.stopPropagation());
  const showTip=el=>{ const c=el._c, m=c.ms[0]; tip.innerHTML=c.ms.length>1?`<b>${bottles(c.n)} in ${c.ms.length} places</b>`+c.ms.slice(0,5).map(q=>`<small>${esc(q.p.label)}: ${q.n}</small>`).join("")+(c.ms.length>5?`<small>and ${c.ms.length-5} more</small>`:"")
      :`<b>${esc(m.p.label)}</b><small>${bottles(c.n)} in your cellar</small>`+(m.near?`<small>Its vines are not on this map, so it is shown in the middle of ${esc(m.near)}</small>`:""); put(tip,c); };
  layer.addEventListener("pointerover",e=>{ const el=e.target.closest(".mc-pin"); if(el&&e.pointerType==="mouse"&&!e.buttons&&pop.hidden) showTip(el); });
  layer.addEventListener("pointerout",e=>{ if(e.target.closest(".mc-pin")) tip.hidden=true; });
  layer.addEventListener("focusin",e=>{ const el=e.target.closest(".mc-pin"); if(el&&el.matches(":focus-visible")&&pop.hidden) showTip(el); });
  layer.addEventListener("focusout",()=>{ tip.hidden=true; });

  /* follow the map: its viewBox attribute says where it is, whoever moved it; Burgundy rebuilds its map when a region
     is switched off, so the places are looked up again then */
  let redo=0;
  const mo=new MutationObserver(L=>{ if(L.some(m=>m.type==="childList")){ clearTimeout(redo); redo=setTimeout(points,30); } paint(); });
  mo.observe(pg.svg,{attributes:true,attributeFilter:["viewBox"],childList:true});
  const ro=new ResizeObserver(()=>{ size(); if(W>0&&H>0){ clS=0; paint(); } }); ro.observe(pg.svg);
  const onStore=e=>{ if(e.key===KEY){ on=e.newValue!=="0"; points(); } }; window.addEventListener("storage",onStore);
  let off=null;
  /* bring the map into view, below the filter bar that sticks to the top (much taller on a phone) */
  const bar=()=>{ let e=document.elementFromPoint(innerWidth/2,4); while(e&&e!==document.body&&!/sticky|fixed/.test(getComputedStyle(e).position)) e=e.parentElement; return e&&e!==document.body?e.getBoundingClientRect().bottom:0; };
  const show=()=>{ if(pg.regions) return; const r=pg.box.getBoundingClientRect(); if(r.top>=bar()&&r.top<=innerHeight*.45) return;
    window.scrollBy(0,r.top-150); window.scrollBy(0,pg.box.getBoundingClientRect().top-bar()-10); };
  window.__cellarMap={fill,show,stats:()=>({on,groups:groups.length,points:pts.length,bottles:pts.reduce((s,q)=>s+q.n,0),pins:cl.map(c=>({n:c.n,places:c.ms.map(m=>m.p.label),x:c.px,y:c.py,near:c.ms.some(m=>m.near)})),unplaced:groups.filter(g=>!pg.regions&&!pts.some(q=>q.p===g.place)).map(g=>g.place.label)})};
  size(); pg.hook();
  if(A){ off=A.on(()=>{ try{ groups=A.forTab(pg.tab); }catch(e){ groups=[]; } points(); fill(); }); }
  window.addEventListener("pagehide",()=>{ if(off) off(); off=null; mo.disconnect(); ro.disconnect(); window.removeEventListener("storage",onStore); },{once:true});
})();
