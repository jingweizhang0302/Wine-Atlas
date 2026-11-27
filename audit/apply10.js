/* Two Nuits premier crus the boundary source lacks, drawn as approximate outlines.
   Placed from the Pearl of Burgundy Nuits-Saint-Georges map (a drawing, not a survey):
   its outlines were fitted to this map by a least-squares affine transform on fifteen
   neighbouring climats both maps share (residuals 20–110 m), then clipped against the
   surveyed outlines so they fill only the gap between them. Runs after apply9.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const A=JSON.parse(fs.readFileSync(__dirname+"/approxdata.json","utf8"));
const MIS='for(let i=RF.length-1;i>=0;i--) if(MISFILED[mapSites[RF[i].v].s+"|"+RF[i].nm]) RF.splice(i,1);';
rep(MIS, MIS+`
/* drawn by hand from a reference map, fitted to the surveyed neighbours; see apply10.js */
const APPROXCLIM=${JSON.stringify(A)};
const APPROXNOTE={"Les Porrets-Saint-Georges":"Its northern end is Gouges' Clos des Porrets-Saint-Georges, drawn separately.",
  "Clos des Porrets-Saint-Georges":"Split from the northern end of Les Porrets, against Roncière, as Pitiot & Servant's map (Les Vins de Bourgogne) shows it; the line between the two is approximate."};
Object.keys(APPROXCLIM).forEach(nm=>RF.push({v:SIDX["nuits-saint-georges"], r:"1", nm, rings:[APPROXCLIM[nm]], approx:true}));`);
rep('    h+=`<g class="cellg${rk?" q"+rk.t:""}${xb?" x"+xb:""}" data-ri="${k}"',
    '    h+=`<g class="cellg${rk?" q"+rk.t:""}${xb?" x"+xb:""}${f.approx?" estim":""}" data-ri="${k}"');
rep('.outline{fill:none;stroke:var(--line-2);stroke-width:calc(var(--mz,1)*.5px);pointer-events:none}',
    '.outline{fill:none;stroke:var(--line-2);stroke-width:calc(var(--mz,1)*.5px);pointer-events:none}\n.cellg.estim .outline{stroke:var(--ink-2);stroke-dasharray:calc(var(--mz,1)*2px) calc(var(--mz,1)*1.5px)}');
rep('   + (sharedOutline(f).length?',
    '   + (f.approx?`<p class="mi-note">Approximate outline (dashed). The survey data has none for this climat, so it was placed from the Pearl of Burgundy village map, fitted to the surveyed outlines around it. Treat edges as within about 50–100 m.${APPROXNOTE[f.nm]?" "+APPROXNOTE[f.nm]:""}</p>`:"")\n   + (sharedOutline(f).length?');
rep('Climat outlines from OpenStreetMap · extents approximate','Climat outlines from OpenStreetMap, three dashed Nuits ones placed from reference maps · extents approximate');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply10 done");
