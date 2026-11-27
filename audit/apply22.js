/* The cru chips decided whether a village "has" a level by its hectares at that level. The BIVB
   table gives the Côte Chalonnaise (and Chablis) one figure for village and premier cru land
   together, so with Village switched off those villages had no premier cru hectares, dropped out,
   and their premier crus went dark on the map. A level now counts when the village has
   hectares there or climats there; only the chart, which draws hectares, still leaves out a
   village with no figure for the selected levels, and the results bar says so. Runs after
   apply21.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`  if(state.crus.size<ALLCRU.length && !ALLCRU.some(c=>state.crus.has(c)&&d.ha[CRUHA[c]]>0)) return false;`,
    `  if(state.crus.size<ALLCRU.length && !ALLCRU.some(c=>state.crus.has(c)&&hasLevel(d,c))) return false;`);
rep(`function matchesVillage(d){`,
`/* a village has a cru level when it has hectares there or, where the BIVB lumps village and
   premier cru land together (or, like Marsannay's new premier crus, has none yet), climats there */
function hasLevel(d,c){ const cl=CLIM[d.s]||{};
  return d.ha[CRUHA[c]]>0||(c==="1"&&(d.pc>0||(cl.p||[]).length>0))||(c==="g"&&(d.gc>0||(cl.g||[]).length>0)); }
function matchesVillage(d){`);
rep(`  const a=DATA.filter(matchesVillage).slice();`,
    `  /* the chart draws hectares: a village with no figure for the selected levels has no bar */
  const a=DATA.filter(d=>matchesVillage(d)&&(state.crus.size===ALLCRU.length||cruHa(d)>0)).slice();`);
rep("— but the BIVB table gives them no separate hectare figure, so they cannot be drawn here</span>",
    "— they are in the cards and on the map, but the BIVB table gives them no separate hectare figure, so the chart has no bar for them</span>");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply22 done");
