/* A pinned village keeps its outline lit as it is under the pointer. Runs after apply26.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(".extent:hover{fill-opacity:.3}",".extent:hover,#svgMap .extent.vpin,#svgMap .extent.vpin.approxpoly{fill-opacity:.3}");
/* one place decides it, run after anything that changes the pin or redraws the map */
rep("function goList(slug,clim){",`function markVil(){
  svgMap.querySelectorAll(".extent.vpin").forEach(e=>e.classList.remove("vpin"));
  if(vilPin&&mapView!==null) svgMap.querySelectorAll('.extent[data-vi="'+mapView+'"]').forEach(e=>e.classList.add("vpin"));
}
function goList(slug,clim){`);
rep("function infoDefault(force){",`renderMap=(f=>function(){ const r=f.apply(this,arguments); markVil(); return r; })(renderMap);
infoVillage=(f=>function(){ const r=f.apply(this,arguments); markVil(); return r; })(infoVillage);
infoClimat=(f=>function(){ const r=f.apply(this,arguments); markVil(); return r; })(infoClimat);
infoPlot=(f=>function(){ const r=f.apply(this,arguments); markVil(); return r; })(infoPlot);
unpin=(f=>function(){ const r=f.apply(this,arguments); markVil(); return r; })(unpin);
resetMap=(f=>function(){ const r=f.apply(this,arguments); markVil(); return r; })(resetMap);
zoomTo=(f=>function(){ const r=f.apply(this,arguments); markVil(); return r; })(zoomTo);
function infoDefault(force){`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply27 done");
