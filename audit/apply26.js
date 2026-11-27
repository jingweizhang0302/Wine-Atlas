/* Clicking a village on the map pins its card (until ✕, Esc or a click on the ground), and every
   pinned card — village, climat or village vineyard — carries a link down to that village's card
   in the list (opening the climat's row there for a climat). Runs after apply25.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
/* a village click pins its card */
rep("  if(!keepInfo){ vilPin=false; infoVillage(mapSites[i],true); }\n}","  if(!keepInfo){ vilPin=true; infoVillage(mapSites[i],true,true); }\n}");
/* the link to the list */
rep("function infoDefault(force){",`function goList(slug,clim){
  const card=jumpVillage(slug); if(!card||!clim) return;
  setTimeout(()=>{
    const t=Array.prototype.slice.call(card.querySelectorAll("[data-clim]")).filter(x=>x.dataset.clim===clim)[0];
    if(!t) return;
    if(!(climOpen&&climOpen.btn===t)) toggleClimRow(t);
    t.scrollIntoView({behavior:"smooth",block:"center"});
  },380);
}
function addGo(slug,clim,label){
  if(!slug||!document.getElementById(slug)) return;          /* filtered out of the list: nothing to go to */
  const d=DATA.find(x=>x.s===slug); if(!d) return;
  const vn=d.n.replace(" & Flagey-Échezeaux","");
  const txt=clim?(label||clim)+" in the "+vn+" list":vn+" in the list";
  const html='<button type="button" class="mi-go" data-golist="'+esc(slug)+'"'+(clim?' data-goclim="'+esc(clim)+'"':"")+'>'+esc(txt)+' <span aria-hidden="true">↓</span></button>';
  const head=mapInfo.querySelector(".mi-head")||mapInfo.querySelector(".sub");
  if(head) head.insertAdjacentHTML("afterend",html); else mapInfo.insertAdjacentHTML("afterbegin",html);
}
function infoDefault(force){`);
rep(`    mapInfo.insertAdjacentHTML("beforeend",'<p class="mi-hint">Pinned while you read it. Esc, ✕ or a click on the ground releases it — the map stays where it is.</p>'); }
}`,`    mapInfo.insertAdjacentHTML("beforeend",'<p class="mi-hint">Pinned while you read it. Esc, ✕ or a click on the ground releases it — the map stays where it is.</p>'); }
  addGo(d.s);
}`);
rep("function infoPlot(p,isPinned){\n  vilPin=false;","function infoPlot(p,isPinned){\n  vilPin=false; infoPlot0(p,isPinned);\n  if(isPinned){ const s=document.getElementById(p.app)?p.app:mapSites[p.v].s; addGo(s); }\n}\nfunction infoPlot0(p,isPinned){");
rep("function infoClimat(f,keepAll){\n  vilPin=false;","function infoClimat(f,keepAll){\n  vilPin=false; infoClimat0(f,keepAll);\n  if(pinned!==null){ const m=climRow(f); addGo(mapSites[f.v].s, m?m[0]:null, f.nm); }\n}\nfunction infoClimat0(f,keepAll){");
rep(`  if(e.target.closest("[data-unpin]")){ unpin(); return; }`,`  if(e.target.closest("[data-unpin]")){ unpin(); return; }
  const gl=e.target.closest("[data-golist]");
  if(gl){ goList(gl.dataset.golist, gl.dataset.goclim||null); return; }`);
rep(".mi-vlink{",`.mi-go{display:block;width:100%;text-align:left;margin:10px 0 2px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--accent);font:inherit;font-size:13px;cursor:pointer}
.mi-go:hover,.mi-go:focus-visible{border-color:var(--accent);background:var(--accent-wash)}
.mi-vlink{`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply26 done");
/* the village's own ground, clicked while one of its climats or vineyards is pinned, brings back
   the village's pinned card (with its link to the list); with the village already pinned it stays */
h=fs.readFileSync("cote-dor-atlas.html","utf8");
rep("         if(v===mapView){ if(pinned!==null||plotPin!==null||vilPin) unpin(); return; }",
    "         if(v===mapView){ if(pinned!==null||plotPin!==null||!vilPin){ pinned=null; plotPin=null; showPlotLabel(null); markSel(); vilPin=true; infoVillage(mapSites[v],true,true); } return; }");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply26b done");
