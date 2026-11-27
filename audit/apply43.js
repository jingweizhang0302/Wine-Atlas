/* Basemap rings with holes: woods, water and buildings (and some roads and streams) store a ring
   as "outer;hole;hole", which was read as one run of numbers and gave NaN in the path, so the
   browser dropped the rest of that layer. Each part is now its own subpath, filled even-odd. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`KG[p[0]].push(p[1].split("|").map(r=>kpth(kobPts(r),"FBA".indexOf(p[0])>=0)).join(""));`,
    `KG[p[0]].push(p[1].split("|").filter(Boolean).map(r=>r.split(";").filter(q=>q.indexOf(",")>0).map(q=>kpth(kobPts(q),"FBA".indexOf(p[0])>=0)).join("")).join(""));`);
rep(".kwood{fill:var(--k-wood)}",".kgeo path{fill-rule:evenodd} .kwood{fill:var(--k-wood)}");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply43 done");
