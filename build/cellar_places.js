/* My Cellar on the maps (CC-037), part 1 of 2: which place on which map each cellar bottle belongs to.
   Runs in the shell page (index.html). It reads the `cellar` collection once, for every tab, and matches each
   row to a place by name against an index of the maps' own producers, appellations, vineyards and regions that
   build/xidx.py places_index() writes in at build time. Names must be equal once accents, "Château", "Domaine",
   articles and plurals are set aside: a near miss is never guessed, it falls back to the appellation, then to the
   region on the Old World map, then to no place at all. New bottles are matched the same way, with no list to keep.
   window.__cellarPlaces: match(row) -> place | null; forTab(tab) -> [{place,n,items:[{r:row,n:bottles,p:place}]}]; on(fn) -> unsubscribe;
   summary() -> {ready,bottles,off:[[label,bottles]],away:[[tab,tab name,bottles]]}; open(place); goCellar(query).
   A place: {tab,kind,slug,name,app,level,label,dom,ow}. level: vineyard | producer | appellation | region.
   California (CC-041) has its own tab and is not on the Old World map, so its places have no `ow`. */
(function(){
  const IX=/*@CELLAR_PLACES@*/{};
  const fold=s=>String(s==null?"":s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/œ/g,"oe").replace(/æ/g,"ae")
    .replace(/[’'`´.]/g," ").replace(/\b(st|ste|sainte)\b/g,"saint").replace(/[^a-z0-9]+/g," ").trim();
  const DROP=new Set("le la les l d de du des del della di aux au en et and e".split(" "));
  const HOUSE=new Set("chateau chateaux domaine domaines maison bodega bodegas cascina tenuta azienda agricola famille pere fils figlio figli cave caves winery vineyards vineyard".split(" "));
  const one=t=>t.length>3&&t.endsWith("s")?t.slice(0,-1):t;
  /* a producer's name as a set of words; one-letter initials are left out ("R. López de Heredia") */
  const pkey=s=>{ const w=fold(s).split(" ").filter(t=>t.length>1&&!DROP.has(t)); const x=w.filter(t=>!HOUSE.has(t)); return [...new Set(x.length?x:w)].sort().join(" "); };
  /* a vineyard or appellation name in order, articles and plurals set aside */
  const vkey=s=>fold(s).split(" ").filter(t=>!DROP.has(t)).map(one).join(" ");
  const appKey=s=>vkey(fold(s).replace(/\b(1er|premier|grand)s? crus?( classe)?\b/g," "));
  /* CellarTracker's name -> the map's name, where the words themselves differ */
  const SAME={"Château La Fleur de Gay":"Château Lafleur de Gay","Château Pichon-Longueville Baron":"Château Pichon Baron","Château Pichon Longueville Lalande":"Château Pichon Longueville Comtesse de Lalande","Château Pichon Longueville Comtesse de Lalande":"Château Pichon Longueville Comtesse de Lalande","Nickle & Nickle":"Nickel & Nickel"};
  const SAMEK={}; Object.keys(SAME).forEach(k=>SAMEK[pkey(k)]=pkey(SAME[k]));
  const names=p=>{ const s=String(p||""), out=[pkey(s)], bare=s.replace(/\([^)]*\)/g," "); if(bare.trim()&&bare!==s) out.push(pkey(bare)); return out.map(k=>SAMEK[k]||k).filter(Boolean); };

  /* lookups, per tab */
  const T={};
  Object.keys(IX.tabs||{}).forEach(tab=>{ const d=IX.tabs[tab], t=T[tab]={ch:{},ap:{},apn:{},rg:{},vs:d.vs||null};
    (d.rg||[]).forEach(([k,n])=>{ t.rg[appKey(n)]=[k,n]; });   /* Barolo is a region of the Piedmont map, its villages the appellations */
    (d.ap||[]).forEach(([k,n])=>{ t.ap[appKey(n)]=[k,n]; t.apn[k]=n; });
    (d.ap||[]).forEach(([k,n,al])=>(al||[]).forEach(x=>{ const q=appKey(x); if(!(q in t.ap)) t.ap[q]=[k,n]; }));   /* "Vin de Savoie Apremont" is Apremont */
    (d.ch||[]).forEach(([home,n,aka,apps])=>{ const e={home,n,apps}; [n].concat(aka||[]).forEach((x,i)=>names(x).forEach(k=>{ if(!i||!(k in t.ch)) t.ch[k]=e; })); }); });
  const V={};
  Object.keys(IX.vine||{}).forEach(tab=>{ const d=IX.vine[tab], t=V[tab]={v:{},c:{},all:{},d:{}};
    (d.v||[]).forEach(([s,n])=>{ t.v[vkey(n)]=[s,n]; String(n).split(" & ").forEach(x=>{ const k=vkey(x); if(!(k in t.v)) t.v[k]=[s,n]; }); });
    ["c","pl"].forEach(kind=>(d[kind]||[]).forEach(([s,n])=>{ const k=vkey(n), h=[kind,s,n], a=t.c[s]=t.c[s]||{}; (a[k]=a[k]||[]).push(h); if(kind==="c") (t.all[k]=t.all[k]||[]).push(h); }));
    (d.d||[]).forEach(n=>names(n).forEach(k=>{ if(!(k in t.d)) t.d[k]=n; })); });
  /* one vineyard for a name. Chambolle has both "Aux Combottes" and "Les Combottes": the exact name wins, crus come
     before lieux-dits of the same name, and where two are still possible neither is picked */
  function pick(list,name){ if(!list) return null; const f=fold(name), ex=list.filter(h=>fold(h[2])===f); if(ex.length) return ex.find(h=>h[0]==="c")||ex[0];
    const c=list.filter(h=>h[0]==="c"), l=c.length?c:list; return l.length===1?l[0]:null; }
  const OW={}, OWT={};
  (IX.ow||[]).forEach(([k,n,c,tab])=>{ OW[c+"|"+vkey(n)]=[k,n]; if(tab) OWT[tab]=[k,n]; });
  /* CellarTracker region (or sub-region) -> Old World map region, where the names differ */
  const RG={"france|southwest france":"southwest","france|languedoc":"languedoc","france|roussillon":"languedoc","france|loire":"loire","france|savoie bugey":"savoie","spain|rioja":"es_rioja","spain|baleare":"es_baleares","spain|mallorca":"es_baleares","italy|trentino":"it_trentino","italy|alto adige":"it_trentino","italy|apulia":"it_puglia","spain|andalusia":"es_andalucia","spain|catalonia":"es_cat","spain|castile and leon":"es_cyl"};
  const OWK={}; (IX.ow||[]).forEach(([k,n])=>OWK[k]=[k,n]);
  const TABS_FOR={bordeaux:["bordeaux"],rhone:["nrhone","srhone"],"loire valley":["loire"],jura:["jura"],piedmont:["piedmont"],rioja:["rioja"],savoie:["savoie"],"savoie bugey":["savoie"],burgundy:["burgundy","chablis"],california:["california"]};
  /* the appellation of a wine as the maps may spell it: CellarTracker writes "Paso Robles Adelaida District" and
     "San Benito County" for the Adelaida District and San Benito AVAs */
  const appKeys=(r,us)=>{ const k=appKey(r.appellation); if(!us) return [k]; const f=fold(r.appellation);
    return [...new Set([k,vkey(f.replace(/^paso robles (?=\w)/,"")),vkey(f.replace(/ county$/,""))])]; };
  /* California's famous vineyards: the wine has to carry the vineyard's name, and its producer has to be one the map
     lists as bottling it. "Rochioli Riverblock" and "Rochioli River Block" are the same, so long names are also
     compared without their spaces */
  const VEND=/ (vineyards?|ranch|estate)$/;
  function famous(vs,house,r){ let w=" "+fold(r.wine)+" "; const p=fold(r.producer); if(p&&w.startsWith(" "+p+" ")) w=w.slice(p.length+1);
    const sq=w.replace(/ /g,""); let best=null;
    vs.forEach(v=>{ if(!v[2].includes(house)) return; const k=fold(v[1]).replace(VEND,""); if(!(w.includes(" "+k+" ")||(k.length>=10&&sq.includes(k.replace(/ /g,""))))) return;
      if(!best||k.length>best[0]) best=[k.length,v]; });
    return best&&best[1]; }

  function owOf(r){ const c=fold(r.country); if(!["france","spain","italy"].includes(c)) return null;
    for(const s of [r.subRegion,r.region]){ const k=vkey(s); if(!k) continue; const h=OW[c+"|"+k]||OWK[RG[c+"|"+k]]; if(h) return h; }
    return null; }
  /* what is left of a Burgundy wine's name after its producer and appellation: the vineyard */
  function vineOf(r){ let w=" "+fold(r.wine)+" "; const p=fold(r.producer), a=fold(r.appellation);
    if(p&&w.startsWith(" "+p+" ")) w=w.slice(p.length+1);
    if(a&&w.includes(" "+a+" ")) w=w.slice(w.indexOf(" "+a+" ")+a.length+1);
    return w.replace(/\b(vieilles vignes|vv|monopole)\b/g," ").replace(/\s+/g," ").trim(); }
  function burgundy(r){
    const app=String(r.appellation||""), ak=appKey(app), rest=vineOf(r);
    for(const tab of (vkey(r.subRegion)==="chabli"||/chablis/i.test(app)?["chablis","burgundy"]:["burgundy","chablis"])){ const t=V[tab]; if(!t) continue;
      const vil=t.v[ak]||(/^macon /.test(fold(app))?t.v[vkey("Mâcon-Villages")]:null), dom=names(r.producer).map(k=>t.d[k]).find(Boolean)||"";
      const mk=(h,level)=>({tab,kind:h[0],slug:h[1],name:h[2],level,label:h[2],dom});
      if(vil){ const m=t.c[vil[0]]||{}, k=vkey(rest), k2=vkey(rest.replace(/\b(blanc|rouge|blanche)$/,""));
        const h=(k&&pick(m[k],rest))||(k2&&pick(m[k2],rest.replace(/\b(blanc|rouge|blanche)$/,"").trim())); if(h) return mk(h,"vineyard");
        return mk(["v",vil[0],vil[1]],"appellation"); }
      const g=pick(t.all[ak],app.replace(/\s*grand cru\s*$/i,"")); if(g) return mk(g,"vineyard");           /* a grand cru is its own appellation */
    }
    /* a regional wine (Bourgogne, Hautes-Côtes) has no place of its own: open its grower */
    for(const tab of ["burgundy","chablis"]){ const n=V[tab]&&names(r.producer).map(k=>V[tab].d[k]).find(Boolean); if(n) return {tab,kind:"d",slug:"",name:n,level:"grower",label:n,dom:n}; }
    return null; }
  /* Bordeaux châteaux share names across appellations (Lagrange in Saint-Julien and in Pomerol, Canon in
     Saint-Émilion and in Canon-Fronsac), so there the appellation has to agree too, or be a catch-all one */
  const WIDE=new Set(["","bordeaux","bordeaux superieur","bordeaux blanc","bordeaux rouge","medoc","haut medoc","grave","saint emilion"].map(vkey));
  const fits=(tab,e,ak,a)=>tab!=="bordeaux"||WIDE.has(ak)||(!!a&&(e.apps.includes(a[0])||(["sauternes","barsac"].includes(a[0])&&e.apps.some(k=>k==="sauternes"||k==="barsac"))));
  const TABN={bordeaux:"Bordeaux",nrhone:"Northern Rhône",srhone:"Southern Rhône",loire:"Loire",jura:"Jura",piedmont:"Piedmont",rioja:"Rioja",savoie:"Savoie",burgundy:"Burgundy",chablis:"Chablis",california:"California",oldworld:"Old World"};
  function match(r){ const p=match0(r); if(p) p.tabName=TABN[p.tab]||p.tab; return p; }
  function match0(r){
    if(!r) return null;
    const c=fold(r.country), rg=vkey(r.region)==="rioja"||(c==="spain"&&appKey(r.appellation)==="rioja")?"rioja":fold(r.region); let p=null;
    const us=c==="usa"&&rg==="california";
    if(us||["france","italy","spain"].includes(c)){
      if(rg==="burgundy"||rg==="chablis") p=burgundy(r);
      else { const tabs=TABS_FOR[rg]||[], ak=appKey(r.appellation), aks=appKeys(r,us), of=o=>aks.map(k=>o[k]).find(Boolean);
        const nk=names(r.producer);
        /* the tab that draws the wine's own appellation comes first: some houses are on both Rhône maps */
        const ord=tabs.slice().sort((a,b)=>((ak in (T[b]||{ap:{}}).ap)?1:0)-((ak in (T[a]||{ap:{}}).ap)?1:0));
        for(const tab of ord){ const t=T[tab]; if(!t) continue; const e=nk.map(k=>t.ch[k]).find(Boolean), a=of(t.ap); if(!e||!fits(tab,e,ak,a)) continue;
          const v=t.vs&&famous(t.vs,e.n,r); if(v){ p={tab,kind:"vs",slug:v[0],name:v[1],level:"vineyard",label:v[1],app:t.apn[v[0]]||"",dom:e.n}; break; }
          const slug=a&&e.apps.includes(a[0])?a[0]:e.home;
          p={tab,kind:"ch",slug,name:e.n,level:"producer",label:e.n,app:t.apn[slug]||""}; break; }
        if(!p) for(const tab of ord){ const a=T[tab]&&of(T[tab].ap); if(a){ p={tab,kind:"ap",slug:a[0],name:a[1],level:"appellation",label:a[1],app:a[1]}; break; } }
        if(!p) for(const tab of ord){ const a=T[tab]&&(of(T[tab].rg)||(us&&T[tab].rg[appKey(r.subRegion)])); if(a){ p={tab,kind:"rg",slug:a[0],name:a[1],level:"appellation",label:a[1],app:a[1]}; break; } } } }
    const o=(p&&OWT[p.tab])||owOf(r);
    if(p){ p.ow=o?o[0]:""; return p; }
    return o?{tab:"oldworld",kind:"rg",slug:o[0],name:o[1],level:"region",label:o[1],ow:o[0]}:null; }

  /* ---------- the cellar itself: one listener for all the maps, started by the first that asks ---------- */
  const num=r=>(+r.qty||0)+(+r.pending||0);
  let rows=[], ready=false, started=false, retry=0; const fns=new Set();
  const tell=()=>fns.forEach(f=>{ try{ f(); }catch(e){} });
  function start(){ if(started) return; started=true;
    const again=()=>{ if(retry++<5){ started=false; setTimeout(()=>{ if(fns.size) start(); },1500*retry); } };
    let u=null; try{ u=window.claude&&window.claude.use&&window.claude.use("db"); }catch(e){}
    Promise.resolve(u).then(db=>{ if(!db){ again(); return; }
      db.collection("cellar").onSnapshot(s=>{ if(s.metadata&&s.metadata.fromCache&&!s.docs.length) return;
        rows=s.docs.map(d=>Object.assign({id:d.id},d.data()||{})).filter(r=>num(r)>0).map(r=>({r,n:num(r),p:match(r)})); ready=true; tell(); },
        ()=>{ rows=[]; ready=false; tell(); });   /* signed out, or the Gist not connected: no markers */
    }).catch(again); }
  function group(list,key){ const m=new Map(); list.forEach(x=>{ const k=key(x.p); if(!k) return; let g=m.get(k); if(!g) m.set(k,g={place:x.p,items:[],n:0}); g.items.push(x); g.n+=x.n; });
    const vin=r=>+r.vintage>1500?+r.vintage:0;
    return [...m.values()].map(g=>{ g.items.sort((a,b)=>String(a.r.wine).localeCompare(String(b.r.wine))||vin(b.r)-vin(a.r)); return g; }).sort((a,b)=>b.n-a.n||a.place.label.localeCompare(b.place.label)); }
  function forTab(tab){ return tab==="oldworld"?group(rows.filter(x=>x.p&&x.p.ow),p=>[p.ow,p.tab,p.kind,p.slug,p.name].join("~"))
    :group(rows.filter(x=>x.p&&x.p.tab===tab),p=>[p.kind,p.kind==="ch"?"":p.slug,p.name].join("~")); }
  function summary(){ const off={}, away={}; let b=0; rows.forEach(x=>{ b+=x.n; if(x.p&&!x.p.ow) away[x.p.tab]=(away[x.p.tab]||0)+x.n; if(!x.p){ const k=x.r.country==="USA"?(x.r.region||"USA"):(x.r.country||"Elsewhere"); off[k]=(off[k]||0)+x.n; } });
    return {ready,bottles:b,off:Object.entries(off).sort((a,c)=>c[1]-a[1]),away:Object.entries(away).map(([t,n])=>[t,TABN[t]||t,n]).sort((a,c)=>c[2]-a[2])}; }
  function goTab(t){ if(window.__showTab) window.__showTab(t); }
  function goCellar(q){ const f=window.__showTab&&window.__showTab("cellar"); if(!f) return;
    const go=()=>{ try{ if(f.contentWindow.__openCellar){ f.contentWindow.__openCellar(q||""); return true; } }catch(e){} return false; };
    if(!go()){ let n=0; const t=setInterval(()=>{ if(go()||++n>100) clearInterval(t); },150); } }
  window.__cellarPlaces={match,forTab,summary,goCellar,goTab,num,
    /* go to a place and bring its map into view (the tab may still be loading) */
    open(p){ if(!p||!window.__goPlace) return; if(p.kind==="d"){ if(window.__goAtlas) window.__goAtlas(p.tab,p.name); return; } window.__goPlace(p.tab,p.kind,p.slug,p.name);
      let n=0; const f=document.getElementById("f-"+p.tab), t=setInterval(()=>{ let m=null; try{ m=f&&f.contentWindow.__cellarMap; }catch(e){}
        if(m||++n>100){ clearInterval(t); if(m) setTimeout(()=>{ try{ m.show(); }catch(e){} },350); } },150); },
    on(f){ fns.add(f); start(); if(ready) setTimeout(()=>{ if(fns.has(f)) f(); },0); return ()=>fns.delete(f); }};
})();
