/* Shading fixes, after "why is Grands Échezeaux lighter than Clos de Vougeot?".
   1. A grand cru that is alone in its village's level (Clos de Vougeot, Criots-Bâtard-
      Montrachet) had no village rank, so it got no shade class and was drawn at full
      strength — darker than every ranked grand cru in its neighbours. It now takes the
      middle shade.
   2. The map opens on the Côte d'Or-wide shading, where Grands Échezeaux (band 2) is
      deeper than Clos de Vougeot (band 3) as it should be. "In its village" stays one click away.
   3. Off the Côte d'Or scale (Chablis, Chalonnaise, Mâconnais) the wide shading has no
      band to show, so those climats fall back to their village shade instead of fading out.
   Runs after apply16.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep('    h+=`<g class="cellg${rk?" q"+rk.t:""}${xb?" x"+xb:""}',
    '    const qc=rk?" q"+rk.t:(ranksApply(mapSites[f.v].s,f.r==="g"?"g":"p")?"":" q2 qsolo");\n    h+=`<g class="cellg${qc}${xb?" x"+xb:" xo"}');
rep('#svgMap.xs .cellg .cellp{fill-opacity:.14}',
`#svgMap.xs .cellg .cellp{fill-opacity:.14}
#svgMap.xs .cellg.xo .cellp{fill-opacity:1}
#svgMap.xs .cellg.xo.q2 .cellp{fill-opacity:.7}
#svgMap.xs .cellg.xo.q1 .cellp{fill-opacity:.46}
#svgMap.xs .cellg.xo.q0 .cellp{fill-opacity:.3}`);
rep('<button type="button" data-shade="v" aria-pressed="true">in its village</button><button type="button" data-shade="x" aria-pressed="false">across the Côte d\'Or</button>',
    '<button type="button" data-shade="x" aria-pressed="true">across the Côte d\'Or</button><button type="button" data-shade="v" aria-pressed="false">in its village</button>');
rep('<svg id="svgMap" viewBox="0 0 620 900"','<svg id="svgMap" class="xs" viewBox="0 0 620 900"');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply17 done");
