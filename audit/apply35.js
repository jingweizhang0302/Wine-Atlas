/* Three starred premier crus move up to band 2 of the Côte d'Or scale, beside the leading grands
   crus: Clos Saint-Jacques (commonly ranked behind only Chambertin and Clos de Bèze in Gevrey, and
   priced with Mazis and Ruchottes), Les Amoureuses (Musigny's neighbour, priced with or above
   Bonnes-Mares) and Meursault Perrières (the village's grand cru in all but name, set beside
   Bâtard and Corton-Charlemagne). And in the scale lists a premier cru in band 2 or 3 carries its
   ★ (widely held to be of grand cru standard) or ☆ (sometimes argued to be) before "1er cru".
   Runs after apply34.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`const XUP={"beaune|Les Grèves":4,"saint-aubin|En Remilly":4,"saint-aubin|Les Murgers des Dents de Chien":4};`,
    `const XUP={"beaune|Les Grèves":4,"saint-aubin|En Remilly":4,"saint-aubin|Les Murgers des Dents de Chien":4,
  /* starred premier crus set beside the leading grands crus */
  "gevrey-chambertin|Clos Saint-Jacques":2,"chambolle-musigny|Les Amoureuses":2,"meursault|Perrières":2};`);
rep(`  if(r.s) return 3;
  if(XUP[vk+"|"+nm]) return XUP[vk+"|"+nm];`,`  if(XUP[vk+"|"+nm]) return XUP[vk+"|"+nm];
  if(r.s) return 3;`);
rep("+a.map(o=>`<li><a href=\"#${o.s}\" data-xs=\"${o.s}\" data-xclim=\"${esc(o.n)}\">${esc(o.n)}</a>${monoTag(monoOf(o.s,o.lv,o.n))}<em>${o.lv===\"g\"?\"grand cru\":\"1er cru\"} · ${esc(o.v)}</em>`",
    "+a.map(o=>`<li><a href=\"#${o.s}\" data-xs=\"${o.s}\" data-xclim=\"${esc(o.n)}\">${esc(o.n)}</a>${monoTag(monoOf(o.s,o.lv,o.n))}<em>${o.lv===\"g\"?\"grand cru\":(b<=3?((RK[o.s+\"|p|\"+o.n]||{}).s?`<span class=\"xstar\" title=\"Widely held to be of grand cru standard\">★</span> `:NEAR[o.s+\"|\"+o.n]?`<span class=\"xstar near\" title=\"Sometimes argued to be of grand cru standard\">☆</span> `:\"\"):\"\")+\"1er cru\"} · ${esc(o.v)}</em>`");
rep(".mi-go{",".xstar{color:var(--cru-2);font-style:normal}\n.mi-go{");
/* the notes behind the move, shown with each climat */
rep("const XLAB={",`const XNOTE={"gevrey-chambertin|Clos Saint-Jacques":"Set in band 2 with the leading grands crus: commonly ranked behind only Chambertin and Clos de Bèze in Gevrey, and priced with Mazis- and Ruchottes-Chambertin.",
  "chambolle-musigny|Les Amoureuses":"Set in band 2 with the leading grands crus: it lies against Musigny and often sells at or above Bonnes-Mares.",
  "meursault|Perrières":"Set in band 2 with the leading grands crus: Meursault has no grand cru, and Perrières is treated as its equal, compared with Bâtard-Montrachet and Corton-Charlemagne."};
const XLAB={`);
rep(`   + (featX(f)?row("Côte d'Or scale", featX(f)+" · "+XLAB[featX(f)]):"")`,
`   + (featX(f)?row("Côte d'Or scale", featX(f)+" · "+XLAB[featX(f)]):"")
   + (m&&XNOTE[d.s+"|"+m[0]]?\`<p class="mi-note">\${esc(XNOTE[d.s+"|"+m[0]])}</p>\`:"")`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply35 done");
