/* In the search results, a village or a vineyard (climat or village lieu-dit) takes you to the map,
   flown to that village, with the card pinned — the village's, the climat's or the lieu-dit's —
   instead of to the list below. Producers still open their panel as before. Runs after apply33.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`$("#rmBody").addEventListener("click",e=>{`,`/* search result → the map, card pinned (runs ahead of the list-jump handler below) */
function showOnMap(){
  const sec=$("#map"); if(sec&&sec.classList.contains("folded")){ const f=sec.querySelector(".fold"); if(f) f.click(); }
  svgMap.scrollIntoView({behavior:"smooth",block:"center"});
}
function pinOnMap(kind,slug,name){
  const i=SIDX[slug]; if(i===undefined) return false;
  pinned=null; plotPin=null; showPlotLabel(null); showLabel(null); markSel();
  if(kind==="c"||kind==="pl"){
    const k=kind==="c"?rfFor(slug,name):-1;      /* "pl": a lieu-dit, even where a climat shares its name */
    if(k>=0){ showOnMap(); zoomTo(RF[k].v,true,true); pinned=k; markSel(); infoClimat(RF[k]); return true; }
    const pi=KP.findIndex(p=>p.nm===name&&(p.app===slug||mapSites[p.v].s===slug));
    if(pi>=0){ showOnMap(); zoomTo(KP[pi].v,true,true); plotPin=pi; showPlotLabel(pi); infoPlot(KP[pi],true); return true; }
  }
  showOnMap(); zoomTo(i,true,true); vilPin=true; infoVillage(mapSites[i],true,true); return true;
}
$("#rmBody").addEventListener("click",e=>{
  const b=e.target.closest("button[data-rm]"); if(!b) return;
  const kind=b.dataset.rm; if(kind!=="v"&&kind!=="c") return;
  if(!SIDX||SIDX[b.dataset.slug]===undefined) return;            /* not on the map: the old jump to the card */
  e.stopImmediatePropagation(); closeResults();
  pinOnMap(kind,b.dataset.slug,b.dataset.name);
},true);
$("#rmBody").addEventListener("click",e=>{`);
/* village lieux-dits that match get their own chips in the results too */
rep(`    growers:e.growers.filter(n=>fold(n).includes(q) && e.doms.indexOf(n)<0)
  };`,`    growers:e.growers.filter(n=>fold(n).includes(q) && e.doms.indexOf(n)<0),
    plots:(e.plots||[]).filter(n=>fold(n).includes(q))
  };`);
rep("  if(!state.q) return {nameHit:false,climats:[],doms:[],growers:[]};","  if(!state.q) return {nameHit:false,climats:[],doms:[],growers:[],plots:[]};");
rep(`    else if(!q){ const cr=crusAtLevel(d); if(cr.length) h+=\`<div class="rm-lab">Climats at this level</div>\`+rmChips(cr,"c",d.s); }`,
`    else if(!q){ const cr=crusAtLevel(d); if(cr.length) h+=\`<div class="rm-lab">Climats at this level</div>\`+rmChips(cr,"c",d.s); }
    if(b.plots&&b.plots.length) h+=\`<div class="rm-lab">Village vineyards matched</div>\`+rmChips(b.plots,"c",d.s);`);
/* Esc goes to whatever is on top first: the results, a side panel, then the map card */
rep(`if(e.key==="Escape"&&(pinned!==null||plotPin!==null||vilPin)){`,`if(e.key==="Escape"&&(pinned!==null||plotPin!==null||vilPin)&&!document.querySelector("#resModal.open,#drawer.open,#cdrawer.open")){`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply34 done");
