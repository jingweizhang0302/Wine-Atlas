/* "Village+": village-level lieux-dits widely held to be of premier cru standard (and often
   priced like one) — Meursault's hillside lieux-dits, Puligny's Les Enseignères under Bâtard,
   and the upper slopes above Clos de Tart / Bonnes-Mares. A level of their own on the map
   (a warmer ground), in the plot card, in search and as a line in the village card. They stay
   village appellation wines; the Village chip still governs them. Runs after apply37.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const VP={
 "meursault|Le Tesson":"Les Tessons: high on the slope north of the village; Roulot's and others' Tessons sell with many premier crus.",
 "meursault|Les Narvaux-Dessous":"Les Narvaux: upper-slope Meursault of grip and length, above Genevrières.",
 "meursault|Les Narvaux Dessus":"Les Narvaux: upper-slope Meursault of grip and length, above Genevrières.",
 "meursault|Le Limozin":"Le Limozin: lower slope beside Charmes; a long-noted village site.",
 "meursault|Les Chevalières":"Les Chevalières: north of the village, below Les Tessons; often named among Meursault's best village sites.",
 "meursault|Les Luchets":"Les Luchets: slope site north of the village; Roulot's bottling is among the best-known village Meursaults.",
 "meursault|Les Vireuils Dessus":"Les Vireuils: high slope west of the village, near Les Luchets and Les Tessons.",
 "meursault|Les Vireuils Dessous":"Les Vireuils: high slope west of the village, near Les Luchets and Les Tessons.",
 "puligny-montrachet|Les Enseignères":"Les Enseignères: directly below Bâtard-Montrachet across the lane; Coche-Dury's bottling is famous.",
 "morey-saint-denis|En la Rue de Vergy":"En la Rue de Vergy: the upper slope above Clos de Tart and Bonnes-Mares; long thought too cool, much finer in today's warmer vintages.",
 "chambolle-musigny|Les Véroilles":"Les Véroilles (village part): the upper slope above Bonnes-Mares; the lower part is a premier cru."
};
/* mark them when the plots are read */
rep(`/* leftover premier-cru-coloured plots named for a climat of their village: folded into it */`,
`/* village lieux-dits of premier cru standard ("Village+"), with the reason */
const VPLUS=${JSON.stringify(VP)};
function vpOf(p){ return p&&p.lvl==="vp"?VPLUS[mapSites[p.v].s+"|"+p.nm]||"":null; }
KP.forEach(q=>{ if(q.lvl==="v"&&VPLUS[mapSites[q.v].s+"|"+q.nm]) q.lvl="vp"; });
/* leftover premier-cru-coloured plots named for a climat of their village: folded into it */`);
rep("    h+=`<path class=\"kplot${p.lvl===\"c\"?\" kc\":\"\"}\"","    h+=`<path class=\"kplot${p.lvl===\"c\"?\" kc\":p.lvl===\"vp\"?\" kvp\":\"\"}\"");
rep(".kplot.kc{fill:var(--k-vill2)}",".kplot.kc{fill:var(--k-vill2)}\n.kplot.kvp{fill:var(--k-vplus)}");
h=h.split("--k-vill:#E2DDCF;").join("--k-vill:#E2DDCF; --k-vplus:#E3CF9C;");
h=h.split("--k-vill:#2B2C26;").join("--k-vill:#2B2C26; --k-vplus:#4A4128;");
rep(`<li><span class="swatch" style="background:var(--k-vill);outline:1px solid var(--k-edge)"></span>Village-level lieu-dit (zoom in)</li>`,
`<li><span class="swatch" style="background:var(--k-vill);outline:1px solid var(--k-edge)"></span>Village-level lieu-dit (zoom in)</li>
        <li><span class="swatch" style="background:var(--k-vplus);outline:1px solid var(--k-edge)"></span>Village+: a village lieu-dit of premier cru standard</li>`);
/* plot card */
rep("   + `<div class=\"sub\">${p.lvl===\"c\"?\"Marked premier cru on the source map\":\"Village vineyard\"}",
    "   + `<div class=\"sub\">${p.lvl===\"c\"?\"Marked premier cru on the source map\":p.lvl===\"vp\"?\"Village+\":\"Village vineyard\"}");
rep(`   + row("Appellation", an+(p.lvl==="c"?"":" (village level)"))`,
    `   + row("Appellation", an+(p.lvl==="c"?"":" (village level)"))
   + (p.lvl==="vp"?row("Standing","Village+")+\`<p class="mi-note">\${esc(vpOf(p))} A village appellation wine, but widely held to be of premier cru standard.</p>\`:"")`);
/* search: say which plots are Village+ */
rep(`  e.plots.filter(n=>fold(n).includes(q)).slice(0,4).forEach(n=>out.push([n,"village vineyard"]));`,
    `  e.plots.filter(n=>fold(n).includes(q)).slice(0,4).forEach(n=>out.push([n,VPLUS[d.s+"|"+n]?"Village+ vineyard":"village vineyard"]));`);
/* village card: a Village+ line under the climats */
rep("    ${climatSection(d)}","    ${climatSection(d)}${vplusLine(d)}");
rep("function climatSection(d){",`function vplusLine(d){
  const AL=${JSON.stringify({"meursault|Le Tesson":"Les Tessons","meursault|Les Narvaux-Dessous":"Les Narvaux","meursault|Les Narvaux Dessus":"Les Narvaux","meursault|Les Vireuils Dessus":"Les Vireuils","meursault|Les Vireuils Dessous":"Les Vireuils"})};
  const a=[...new Set(Object.keys(VPLUS).filter(k=>k.split("|")[0]===d.s).map(k=>AL[k]||k.split("|")[1]))];
  if(!a.length) return "";
  return \`<p class="vpline"><span class="vptag">Village+</span> \${a.map(esc).join(" · ")} — village lieux-dits widely held to be of premier cru standard. Click one on the map for why.</p>\`;
}
function climatSection(d){`);
rep(".kgeo,.klines,.kcomm{pointer-events:none}",`.kgeo,.klines,.kcomm{pointer-events:none}
.vpline{font-size:12.5px;color:var(--ink-2);line-height:1.5;margin:10px 0 0}
.vptag{display:inline-block;font-size:10px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;padding:1px 6px;border-radius:4px;background:var(--k-vplus);color:var(--ink);margin-right:4px}`);
/* the wines are labelled with the climat's usual name (Les Tessons, Les Narvaux, Les Vireuils), not
   the cadastre's (Le Tesson, Les Narvaux-Dessous): let a plot find them under that name too */
const VPW={"meursault|Le Tesson":"Les Tessons","meursault|Les Narvaux-Dessous":"Les Narvaux","meursault|Les Narvaux Dessus":"Les Narvaux",
 "meursault|Les Vireuils Dessus":"Les Vireuils","meursault|Les Vireuils Dessous":"Les Vireuils"};
rep("  const key=kfold(p.nm), ap=kfold(d.n.replace(\" & Flagey-Échezeaux\",\"\"));",
    "  const VPW="+JSON.stringify(VPW)+", alias=VPW[mapSites[p.v].s+\"|\"+p.nm];\n  const key=kfold(alias||p.nm), ap=kfold(d.n.replace(\" & Flagey-Échezeaux\",\"\"));");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply38 done");
