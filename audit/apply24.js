/* The region chips used to dim the other regions on the map and leave them in the rail, the
   Côte d'Or scale and the village ranking. Now an unselected region is gone everywhere: map
   (outlines, climats, names, village plots, roads and towns of its village maps, the D974 and
   Dijon/Chagny when no Côte d'Or region is on), rail, scale lists and village groups; and the
   zoomed-out view fits the regions that remain. Runs after apply23.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }

/* region of each village-map line */
rep("const KP=[], KG={F:[],B:[],A:[],R:[],S:[],T:[],C:[]}, KN=[];",
    "const KP=[], KG={F:[],B:[],A:[],R:[],S:[],T:[],C:[]}, KGC={F:[],B:[],A:[],R:[],S:[],T:[],C:[]}, KN=[];\nconst KREG={}; DATA.forEach(d=>KREG[d.s]=d.c);");
rep(`    else if(p[0]==="N"){ const c=p[2].split(",").map(Number); KN.push({n:p[1],x:c[0],y:c[1]}); }
    else if(KG[p[0]]) KG[p[0]].push(`,
`    else if(p[0]==="N"){ const c=p[2].split(",").map(Number); KN.push({n:p[1],x:c[0],y:c[1],c:KREG[s]}); }
    else if(KG[p[0]] && KGC[p[0]].push(KREG[s])) KG[p[0]].push(`);

/* the filter itself */
rep("function applyMapDim(){",
`/* is this region on? (every region when the chips are at All) */
function regOn(c){ return !c || state.regions.size===ALLREG.length || state.regions.has(c); }
const kgj=k=>KG[k].filter((x,i)=>regOn(KGC[k][i])).join("");
/* the zoomed-out view: the whole atlas, or the box around the regions still on */
function regionHome(){
  const base=typeof HOME!=="undefined"?HOME:[0,0,VBW,VBH];
  if(state.regions.size===ALLREG.length) return base.slice();
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  mapSites.forEach((d,i)=>{ if(!regOn(d.c)) return; const e=EXT[i];
    (e.parts||(e.poly?[e.poly]:[])).forEach(r=>r.forEach(p=>{ x0=Math.min(x0,p[0]); y0=Math.min(y0,p[1]); x1=Math.max(x1,p[0]); y1=Math.max(y1,p[1]); })); });
  if(x0>x1) return base.slice();
  const pad=Math.max(x1-x0,y1-y0,8)*0.08; x0-=pad; x1+=pad; y0-=pad; y1+=pad*2.2;
  let w=x1-x0, hh=y1-y0; const ar=VBW/VBH;
  if(w/hh<ar) w=hh*ar; else hh=w/ar;
  const cx=(x0+x1)/2, cy=(y0+y1)/2; return [cx-w/2,cy-hh/2,w,hh];
}
function applyMapDim(){`);

/* map: skip what belongs to an unselected region */
rep(`    const e=EXT[i]; if(!e.poly||e.poly.length<3) return;
    h+=\`<path class="extent`,`    const e=EXT[i]; if(!e.poly||e.poly.length<3||!regOn(d.c)) return;
    h+=\`<path class="extent`);
rep(`    const f=RF[k];
    if(!state.crus.has(f.r)) return;       /* the cru chips thin the map, not just the cards */`,
`    const f=RF[k];
    if(!state.crus.has(f.r)) return;       /* the cru chips thin the map, not just the cards */
    if(!regOn(mapSites[f.v].c)) return;    /* and the region chips remove a region outright */`);
rep(`    const c=cen(e.poly);
    h+=\`<text class="mlab vlab" data-vi="\${i}"`,`    if(!regOn(d.c)) return;
    const c=cen(e.poly);
    h+=\`<text class="mlab vlab" data-vi="\${i}"`);
rep(`  mapSites.forEach((d,i)=>{ const e=EXT[i]; if(!e.poly||e.poly.length<3) return;
    (rpts[d.c]=rpts[d.c]||[]).push(cen(e.poly)); });`,`  mapSites.forEach((d,i)=>{ const e=EXT[i]; if(!e.poly||e.poly.length<3||!regOn(d.c)) return;
    (rpts[d.c]=rpts[d.c]||[]).push(cen(e.poly)); });`);
rep(`  RF.forEach((f,ri)=>{
    if(!state.crus.has(f.r)) return;
    const pts=[];`,`  RF.forEach((f,ri)=>{
    if(!state.crus.has(f.r)||!regOn(mapSites[f.v].c)) return;
    const pts=[];`);
/* village-map layers */
for(const k of ["F","A","B"]) rep('d="${KG.'+k+'.join("")}"','d="${kgj("'+k+'")}"');
rep('<path class="kroadc" d="${KG.R.join("")}"/><path class="kroad" d="${KG.R.join("")}"/>','<path class="kroadc" d="${kgj("R")}"/><path class="kroad" d="${kgj("R")}"/>');
for(const k of ["S","T","C"]) rep('d="${KG.'+k+'.join("")}"','d="${kgj("'+k+'")}"');
rep(`  if(state.crus.has("v")) KP.forEach((p,i)=>{`,`  if(state.crus.has("v")) KP.forEach((p,i)=>{ if(!regOn(mapSites[p.v].c)) return;`);
rep("  return KP.map((p,i)=>`<text class=\"mlab plab\"","  return KP.map((p,i)=>!regOn(mapSites[p.v].c)?\"\":`<text class=\"mlab plab\"");
rep("+KN.map(t=>`<circle class=\"ktdot\"","+KN.filter(t=>regOn(t.c)).map(t=>`<circle class=\"ktdot\"");
/* the D974 and Dijon/Chagny belong to the Côte d'Or */
rep("function basemap(){","function basemap(){ const coteOn=regOn(\"nuits\")||regOn(\"beaune\")||regOn(\"chalonnaise\");\n  return coteOn?basemap0():`<rect x=\"-2000\" y=\"-2000\" width=\"5000\" height=\"5000\" class=\"sky\"/>`; }\nfunction basemap0(){");

/* zooming out lands on what is left; a chip change refits an untouched view */
rep(`  setVB([0,0,VBW,VBH],true);
  infoDefault();`,`  setVB(regionHome(),true);
  infoDefault();`);
rep(`  paintRegions();
  stay(()=>{ render(); renderMap(); markSel(); }, true);`,`  paintRegions();
  stay(()=>{ render(); renderMap(); markSel(); buildRail(); buildScale(); buildVillageRank();
    /* a village of a region just removed cannot stay in view */
    if(mapView!==null&&!regOn(mapSites[mapView].c)) mapView=null;
    if(mapView===null){ pinned=null; $("#mapBack").hidden=true; setVB(regionHome(),true); infoDefault(); } }, true);`);

/* rail, scale and village groups list only the regions that are on */
rep("    h+=`<div class=\"rail-grp\">${label}</div>`;","    if(!regOn(key)) continue;\n    h+=`<div class=\"rail-grp\">${label}</div>`;");
rep(`  DATA.forEach(d=>{ const cl=CLIM[d.s]; if(!cl||!XVIL[d.s]) return;`,`  DATA.forEach(d=>{ const cl=CLIM[d.s]; if(!cl||!XVIL[d.s]||!regOn(d.c)) return;`);
rep(`  const rows=DATA.filter(d=>VGROUP[d.s]).map(d=>{`,`  const rows=DATA.filter(d=>VGROUP[d.s]&&regOn(d.c)).map(d=>{`);

/* the default panel counts only what is on */
rep("  const tHa=DATA.reduce((a,d)=>a+d.total,0), tPr=DATA.reduce((a,d)=>a+d.prod,0);",
    "  const DS=DATA.filter(d=>regOn(d.c));\n  const tHa=DS.reduce((a,d)=>a+d.total,0), tPr=DS.reduce((a,d)=>a+d.prod,0);");
rep(`   + row("Grand cru land", fmtInt(DATA.reduce((a,d)=>a+d.ha[2],0))+" ha")
   + row("Climats mapped", RF.length)
   + row("Village lieux-dits drawn", KP.length)
   + row("Growers mapped", Object.keys(REGBY).length>0?String(new Set(Object.values(CLIMOWN).flat().map(r=>r[0])).size):"—")`,
`   + row("Grand cru land", fmtInt(DS.reduce((a,d)=>a+d.ha[2],0))+" ha")
   + row("Climats mapped", RF.filter(f=>regOn(mapSites[f.v].c)).length)
   + row("Village lieux-dits drawn", KP.filter(q=>regOn(mapSites[q.v].c)).length)
   + row("Growers mapped", Object.keys(REGBY).length>0?String(new Set(Object.entries(CLIMOWN).filter(([k])=>regOn(KREG[k.split("|")[0]])).flatMap(([k,v])=>v).map(r=>r[0])).size):"—")`);
/* and its heading names the regions on */
rep("function infoDefault(force){",`function infoDefault(force){
  if(pinned!==null && !force) return;
  infoDefault0(force);
  if(state.regions.size===ALLREG.length) return;
  const DS=DATA.filter(d=>regOn(d.c)), h4=mapInfo.querySelector("h4"), sub=mapInfo.querySelector(".sub");
  if(h4) h4.textContent=ALLREG.filter(c=>state.regions.has(c)).map(c=>REGLABEL[c]).join(" · ");
  if(sub) sub.textContent=DS.length+" of "+DATA.length+" appellations";
}
function infoDefault0(force){`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply24 done");
