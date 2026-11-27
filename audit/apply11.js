/* Village outlines follow the classified climats instead of a convex hull pushed out by
   6 map units (about 1.1 km), which made neighbours overlap — Nuits ran over Vosne.
   audit/villagedata.json comes from refmaps/villages.py: each village's climat outlines
   grown by 1.4 units (about 260 m), with the ground between two villages split by
   nearest climat (a Voronoi partition), so neighbours meet at a line instead of
   overlapping. Runs after apply10.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const V=JSON.parse(fs.readFileSync(__dirname+"/villagedata.json","utf8"));
/* villages with no climat outlines keep their generated cell, cut back so it never covers a traced village */
const VC=JSON.parse(fs.readFileSync(__dirname+"/villagecells.json","utf8"));
rep(`/* appellation outline: hull of the real climats where we have them, else the generated cell */
const EXT=mapSites.map((d,i)=>{
  const ids=RBY[i];
  if(ids&&ids.length){`,
`/* village outlines traced around their climats (see audit/apply11.js) */
const VOUT=${JSON.stringify(V)};
const VCELL=${JSON.stringify(VC)};
/* appellation outline: the traced village outline where we have climats, else the generated cell */
const EXT=mapSites.map((d,i)=>{
  const ids=RBY[i];
  if(VOUT[d.s]&&VOUT[d.s].length){
    const pts=[]; VOUT[d.s].forEach(r=>r.forEach(p=>pts.push(p)));
    return {poly:hull(pts), parts:VOUT[d.s], real:true};
  }
  if(VCELL[d.s]){
    if(!VCELL[d.s].length) return {poly:null, real:false};
    const pts=[]; VCELL[d.s].forEach(r=>r.forEach(p=>pts.push(p)));
    return {poly:hull(pts), parts:VCELL[d.s], real:false};
  }
  if(ids&&ids.length){`);
rep('data-vi="${i}" d="${pth(e.poly)}" style=',
    'data-vi="${i}" d="${e.parts?e.parts.map(pth).join(""):pth(e.poly)}" style=');
rep('Climat outlines from OpenStreetMap, three dashed Nuits ones placed from reference maps · extents approximate',
    'Climat outlines from OpenStreetMap, three dashed Nuits ones placed from reference maps · village outlines traced around their climats');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply11 done");
