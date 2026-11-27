/* Searching a place name lit every village with a climat of that name: "blagny" lit the whole of
   Meursault and Puligny, because Meursault-Blagny's premier crus are filed under them. Now a
   village lights up whole only when its own name matched, or a grower or domaine did; where only
   some of its climats matched, just those climats light up. Runs after apply20.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`  const keep=new Set(DATA.filter(matchesVillage).map(d=>SIDX[d.s]));
  svgMap.querySelectorAll("[data-vi]").forEach(n=>n.classList.toggle("hit",!active||keep.has(+n.dataset.vi)));
  svgMap.querySelectorAll("g.cellg").forEach(n=>n.classList.toggle("hit",!active||keep.has(RF[+n.dataset.ri].v)));`,
`  const q=state.q?fold(state.q):"", keep=new Set(), whole=new Set();
  DATA.filter(matchesVillage).forEach(d=>{ const i=SIDX[d.s]; if(i===undefined) return; keep.add(i);
    /* whole village: no query, its own name, or matched only through a grower or domaine */
    if(!q||fold(d.n).includes(q)||fold(d.s).includes(q)||!searchIndex(d).climats.some(n=>fold(n).includes(q))) whole.add(i); });
  const climHit=f=>{ if(!q) return false; if(fold(f.nm).includes(q)) return true; const r=climRow(f); return !!(r&&fold(r[0]).includes(q)); };
  svgMap.querySelectorAll("[data-vi]").forEach(n=>n.classList.toggle("hit",!active||whole.has(+n.dataset.vi)));
  svgMap.querySelectorAll("g.cellg").forEach(n=>{ const f=RF[+n.dataset.ri];
    n.classList.toggle("hit",!active||whole.has(f.v)||(keep.has(f.v)&&climHit(f))); });`);
/* village-level lieux-dits are vineyards too: findable by name, named in the card's Matches line,
   and lit on their own on the map */
rep(`  e={climats,growers,doms,
     blob:fold([d.n,d.s].concat(doms,climats,growers).join(" | "))};`,
`  const plots=KP.filter(x=>mapSites[x.v].s===d.s).map(x=>x.nm).filter((n,k,a)=>a.indexOf(n)===k);
  e={climats,growers,doms,plots,
     blob:fold([d.n,d.s].concat(doms,climats,growers,plots).join(" | "))};`);
rep(`  e.climats.filter(n=>fold(n).includes(q)).slice(0,4).forEach(n=>out.push([n,"climat"]));`,
`  e.climats.filter(n=>fold(n).includes(q)).slice(0,4).forEach(n=>out.push([n,"climat"]));
  e.plots.filter(n=>fold(n).includes(q)).slice(0,4).forEach(n=>out.push([n,"village vineyard"]));`);
rep(`(searchHits(d)||[]).forEach(x=>{ if(x[1]==="climat") climats++; else growers++; });`,
    `(searchHits(d)||[]).forEach(x=>{ if(x[1]!=="grower") climats++; else growers++; });`);
rep(`!searchIndex(d).climats.some(n=>fold(n).includes(q))) whole.add(i); });`,
    `(!searchIndex(d).climats.some(n=>fold(n).includes(q))&&!searchIndex(d).plots.some(n=>fold(n).includes(q)))) whole.add(i); });`);
rep(`    n.classList.toggle("hit",!active||whole.has(f.v)||(keep.has(f.v)&&climHit(f))); });`,
`    n.classList.toggle("hit",!active||whole.has(f.v)||(keep.has(f.v)&&climHit(f))); });
  svgMap.querySelectorAll("path.kplot").forEach(n=>{ const pl=KP[+n.dataset.pi];
    n.classList.toggle("hit",!active||whole.has(pl.v)||(keep.has(pl.v)&&!!q&&fold(pl.nm).includes(q))); });`);
rep("#svgMap.searching .kplots{opacity:.3}","#svgMap.searching .kplot:not(.hit){opacity:.25}");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply21 done");
