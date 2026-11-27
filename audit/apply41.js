/* Named parcels inside a climat, drawn dashed with their name once zoomed in (they don't take the
   click: it goes to the climat they sit in, whose card names them). First: Bouchard Père & Fils's
   Vigne de l'Enfant Jésus in Beaune Les Grèves, from a Winehog aerial (2015) fitted to the
   Les Grèves outline (similarity fit, about 20 m median on the climat edge). Runs after apply40.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const ring=JSON.parse(fs.readFileSync(__dirname+"/../ej/simp.txt","utf8").trim().replace(/\s+[\d.]+$/,""));
const PARC=[{s:"beaune",climat:"Les Grèves",nm:"Vigne de l'Enfant Jésus",owner:"Bouchard Père & Fils",ha:3.92,ring,
  src:"Outline from a Winehog aerial photograph (2015), fitted to the surveyed Les Grèves outline — good to about 20–30 m."}];
rep("function kobTowns(){",`const PARC=${JSON.stringify(Object.fromEntries(PARC.map(p=>[p.s+"|"+p.climat+"|"+p.nm,p])))};
const parcs=()=>Object.values(PARC);
function parcLayer(){
  return \`<g class="parcs">\`+parcs().filter(p=>SIDX[p.s]!==undefined&&regOn(mapSites[SIDX[p.s]].c)).map(p=>{
    const c=p.ring.reduce((a,q)=>[a[0]+q[0]/p.ring.length,a[1]+q[1]/p.ring.length],[0,0]);
    return \`<path class="parc" d="M\${p.ring.map(q=>q[0].toFixed(3)+","+q[1].toFixed(3)).join("L")}Z"/>\`
      +\`<text class="parcl" x="\${c[0].toFixed(3)}" y="\${c[1].toFixed(3)}" text-anchor="middle">\${esc(p.nm)}</text>\`; }).join("")+\`</g>\`;
}
function kobTowns(){`);
rep("  h+=kobLabels()+kobTowns();\n","  h+=kobLabels()+kobTowns()+parcLayer();\n");
rep(".kgeo,.klines,.kcomm{pointer-events:none}",`.kgeo,.klines,.kcomm{pointer-events:none}
.parcs{display:none;pointer-events:none}
#svgMap.zoomed .parcs{display:inline}
.parc{fill:none;stroke:var(--ink);stroke-width:calc(var(--mz,1)*1.2px);stroke-dasharray:calc(var(--mz,1)*5px) calc(var(--mz,1)*3px);opacity:.8}
.parcl{font-size:calc(var(--mz,1)*var(--ts,1)*10.5px);font-style:italic;fill:var(--ink);paint-order:stroke;stroke:var(--surface);stroke-width:calc(var(--mz,1)*2.5px);stroke-linejoin:round}`);
/* the climat card names the parcels it holds */
rep(`   + (featX(f)?row("Côte d'Or scale", featX(f)+" · "+XLAB[featX(f)]):"")`,
`   + (featX(f)?row("Côte d'Or scale", featX(f)+" · "+XLAB[featX(f)]):"")
   + parcs().filter(p=>p.s===d.s&&m&&p.climat===m[0]).map(p=>\`<p class="mi-note" style="font-style:normal"><b>Within it:</b> \${esc(p.nm)} — \${esc(p.owner)}'s monopole, about \${p.ha} ha, outlined dashed. \${esc(p.src)}</p>\`).join("")`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply41 done");
