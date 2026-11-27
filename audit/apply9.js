/* The map is coloured by wine — red, white, or both — with the standing gradient kept
   within each colour. Runs after apply8.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b,all){ const n=h.split(a).length-1; if(all?n<1:n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=all?h.split(a).join(b):h.replace(a,()=>b); }
const LIGHT='--cru-1:#D4AE57; --cru-2:#B0801F; --cru-3:#6E4A12;';
const DARK='--cru-1:#6B4A14; --cru-2:#C08A26; --cru-3:#F0D79C;';
/* g = grand cru (deeper), p = premier cru; rank is carried by fill-opacity on top */
rep(LIGHT, LIGHT+'\n  --mr-g:#5E0F1F; --mr-p:#A3233D; --mw-g:#A57A00; --mw-p:#D9A815; --mb-g:#3F2368; --mb-p:#7C52B8;');
rep(DARK, DARK+'\n    --mr-g:#F07A8E; --mr-p:#C9455E; --mw-g:#FFE07A; --mw-p:#D1A21C; --mb-g:#C9AEF2; --mb-p:#8F68CF;', true);
/* the cells */
rep('     + f.rings.map(r=>`<path class="cellp" d="${pth(r)}" fill="${CRU[f.r]}"/>`).join("")',
    '     + f.rings.map(r=>`<path class="cellp" d="${pth(r)}" fill="var(--m${featCol(f)}-${f.r==="g"?"g":"p"})"/>`).join("")');
rep('function renderMap(){',
`/* red, white or both, for the map: the climat's own colour where it has a row in the
   card lists, the village's otherwise */
function featCol(f){
  const vk=mapSites[f.v].s, row=climRow(f);
  return (row?colourOfClimat(vk,row[0]):COLV[vk])||"r";
}
function renderMap(){`);
/* appellation extents tinted by what the village makes */
rep('    h+=`<path class="extent${e.real?"":" approxpoly"}" data-vi="${i}" d="${pth(e.poly)}"/>`;',
    '    h+=`<path class="extent${e.real?"":" approxpoly"}" data-vi="${i}" d="${pth(e.poly)}" style="fill:var(--m${d.hl?vcol(d)[0]:(COLV[d.s]||"r")}-p)"/>`;');
rep('.extent{fill:var(--cru-1);fill-opacity:.28;', '.extent{fill:var(--cru-1);fill-opacity:.08;');
rep('.extent:hover{fill-opacity:.44}','.extent:hover{fill-opacity:.3}');
rep('stroke-dasharray:calc(var(--mz,1)*4px) calc(var(--mz,1)*3px);fill-opacity:.16}','stroke-dasharray:calc(var(--mz,1)*4px) calc(var(--mz,1)*3px);fill-opacity:.09}');
/* legend */
rep(`        <li><span class="swatch" style="background:var(--cru-3)"></span>Grand cru</li>
        <li><span class="swatch" style="background:var(--cru-2)"></span>Premier cru</li>`,
`        <li class="lgcol"><span class="swatch" style="background:var(--mr-g)"></span><span class="swatch" style="background:var(--mr-p)"></span>Red</li>
        <li class="lgcol"><span class="swatch" style="background:var(--mw-g)"></span><span class="swatch" style="background:var(--mw-p)"></span>White</li>
        <li class="lgcol"><span class="swatch" style="background:var(--mb-g)"></span><span class="swatch" style="background:var(--mb-p)"></span>Red and white</li>
        <li class="lgnote">darker swatch: grand cru · lighter: premier cru</li>`);
rep('.mapleg .ramp{background:linear-gradient(90deg,color-mix(in srgb,var(--cru-2) 30%,transparent),var(--cru-2))}',
    '.mapleg .ramp{background:linear-gradient(90deg,color-mix(in srgb,var(--ink-2) 25%,transparent),var(--ink-2))}\n.mapleg .lgcol{gap:3px}\n.mapleg .lgcol .swatch+.swatch{margin-right:4px}\n.mapleg .lgnote{color:var(--ink-3);font-style:italic}');
rep('<li><span class="swatch" style="background:var(--cru-1);opacity:.45"></span>Appellation extent (approximate)</li>',
    '<li><span class="swatch" style="background:var(--mr-p);opacity:.35"></span>Appellation extent, tinted by what the village makes</li>');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply9 done");
