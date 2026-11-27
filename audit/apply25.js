/* The village name in a climat card or a village-vineyard card is a link: it flies the map to
   that village and pins the village's card, which stays (hovering does not replace it) until
   ✕, Esc or a click on the ground. Runs after apply24.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
/* links */
rep("   + `<div class=\"sub\">${f.r===\"g\"?\"Grand cru\":\"1er cru\"} · ${esc(d.n)}</div></div>`",
    "   + `<div class=\"sub\">${f.r===\"g\"?\"Grand cru\":\"1er cru\"} · <a class=\"mi-vlink\" href=\"#${d.s}\" data-vgo=\"${d.s}\">${esc(d.n)}</a></div></div>`");
rep("   + `<div class=\"sub\">${p.lvl===\"c\"?\"Marked premier cru on the source map\":\"Village vineyard\"} · ${an}</div></div>`",
    "   + `<div class=\"sub\">${p.lvl===\"c\"?\"Marked premier cru on the source map\":\"Village vineyard\"} · <a class=\"mi-vlink\" href=\"#${d.s}\" data-vgo=\"${d.s}\">${an}</a></div></div>`");
/* the village pin */
rep("let pinned=null, plotPin=null;","let pinned=null, plotPin=null, vilPin=false;");
rep(`  if(pinned===null&&plotPin===null) return;
  pinned=null; plotPin=null; showPlotLabel(null); markSel();`,`  if(pinned===null&&plotPin===null&&!vilPin) return;
  pinned=null; plotPin=null; vilPin=false; showPlotLabel(null); markSel();`);
rep(`function mapHover(e){
  if(pinned!==null||plotPin!==null) return;`,`function mapHover(e){
  if(pinned!==null||plotPin!==null||vilPin) return;`);
rep(`function infoVillage(d,zoomed,force){
  if(pinned!==null && !force) return;`,`function infoVillage(d,zoomed,force){
  if(pinned!==null && !force) return;
  infoVillage0(d,zoomed,force);
  if(!vilPin) return;
  /* pinned: a close button beside the name, and say how to let go */
  const h4=mapInfo.querySelector("h4"), sub=mapInfo.querySelector(".sub");
  if(h4&&sub){ const head=document.createElement("div"); head.className="mi-head"; const box=document.createElement("div");
    h4.before(head); box.append(h4,sub); head.append(box);
    head.insertAdjacentHTML("beforeend",'<button type="button" class="mi-unpin" data-unpin aria-label="Close this village">✕</button>');
    mapInfo.insertAdjacentHTML("beforeend",'<p class="mi-hint">Pinned while you read it. Esc, ✕ or a click on the ground releases it — the map stays where it is.</p>'); }
}
function infoVillage0(d,zoomed,force){`);
rep(`function infoDefault(force){
  if(pinned!==null && !force) return;`,`function infoDefault(force){
  if((pinned!==null||vilPin) && !force) return;`);
rep("function infoClimat(f,keepAll){","function infoClimat(f,keepAll){\n  vilPin=false;");
rep("function infoPlot(p,isPinned){","function infoPlot(p,isPinned){\n  vilPin=false;");
rep("  if(!keepInfo) infoVillage(mapSites[i],true);\n}","  if(!keepInfo){ vilPin=false; infoVillage(mapSites[i],true); }\n}");
rep("function resetMap(){\n  mapView=null; pinned=null;","function resetMap(){\n  mapView=null; pinned=null; vilPin=false;");
rep("    if(mapView===null){ pinned=null; $(\"#mapBack\").hidden=true;","    if(mapView===null){ pinned=null; vilPin=false; $(\"#mapBack\").hidden=true;");
rep("         if(v===mapView){ if(pinned!==null||plotPin!==null) unpin(); return; }","         if(v===mapView){ if(pinned!==null||plotPin!==null||vilPin) unpin(); return; }");
rep("  if(pinned!==null||plotPin!==null){ unpin(); return; }\n  if(mapView!==null","  if(pinned!==null||plotPin!==null||vilPin){ unpin(); return; }\n  if(mapView!==null");
rep(`if(e.key==="Escape"&&(pinned!==null||plotPin!==null)){`,`if(e.key==="Escape"&&(pinned!==null||plotPin!==null||vilPin)){`);
/* the link */
rep(`  if(e.target.closest("[data-unpin]")){ unpin(); return; }`,
`  if(e.target.closest("[data-unpin]")){ unpin(); return; }
  const vg=e.target.closest("[data-vgo]");
  if(vg){ e.preventDefault(); const i=SIDX[vg.dataset.vgo]; if(i===undefined) return;
    pinned=null; plotPin=null; showPlotLabel(null); showLabel(null); markSel();
    zoomTo(i,true,true); vilPin=true; infoVillage(mapSites[i],true,true);
    return; }`);
rep(".kgeo,.klines,.kcomm{pointer-events:none}",
`.kgeo,.klines,.kcomm{pointer-events:none}
.mi-vlink{color:inherit;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:2px;cursor:pointer}
.mi-vlink:hover,.mi-vlink:focus-visible{color:var(--accent);text-decoration-color:currentColor}`);

/* the village card gives the village's place in the village ranking, where it has one */
rep("function buildVillageRank(){",`/* where a village stands in the ranking: its group and its place in that group (all regions) */
function vrankOf(s){
  if(typeof VGROUP==="undefined"||!VGROUP[s]) return null;
  const gp=VGROUP[s];
  const sc=d=>{ const cl=CLIM[d.s]||{g:[],p:[]}; let top=0, four=0;
    ["g","p"].forEach(lv=>(cl[lv]||[]).forEach(x=>{ const b=xband(d.s,lv,x[0]); if(b&&b<=3) top++; else if(b===4) four++; }));
    return {d,g:(cl.g||[]).length,top,four}; };
  const a=DATA.filter(d=>VGROUP[d.s]===gp).map(sc).sort((x,y)=>(y.top*3+y.four+y.g)-(x.top*3+x.four+x.g)||y.d.ha[2]-x.d.ha[2]||y.d.ha[1]-x.d.ha[1]);
  return {gp, pos:a.findIndex(r=>r.d.s===s)+1, n:a.length, lab:VGLAB[gp]};
}
function buildVillageRank(){`);
rep('   + row("Climats drawn", n||"—")',
'   + row("Climats drawn", n||"—")\n   + (vrankOf(d.s)?(r=>row("Village ranking", `<a class="mi-vlink" href="#vrank" title="${esc(r.lab)}">Group ${r.gp} of 4</a> · ${r.pos} of ${r.n}`)+`<p class="mi-note" style="font-style:normal">${esc(r.lab)}.</p>`)(vrankOf(d.s)):"")');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply25 done");
