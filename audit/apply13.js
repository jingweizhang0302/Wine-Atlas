/* The drawn terrain is gone. It shaded the Côte d'Or's hills dark and the Saône plain
   light, but only along the stretch it was surveyed for, so the shading stopped dead at
   Dijon and Chagny and read as a boundary. The map now sits on one plain ground; the
   D974, the towns, the scale and the north arrow stay. Runs after apply12.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`  let h=\`<rect x="-2000" y="-2000" width="5000" height="5000" class="sky"/>\`
   + \`<path class="plainfill" d="\${plainD}"/>\`;
  [2.2,3.6,5.2].forEach(k=>{ h+=\`<path class="contour" d="\${line(offs(SPINE,-KM*k))}"/>\`; });
  h+=\`<path class="road a31" d="\${line(offs(SPINE,KM*3.4))}"/>\`
   + \`<path class="road n74" d="\${line(offs(SPINE,KM*0.55))}"/>\`;`,
`  void plainD;
  let h=\`<rect x="-2000" y="-2000" width="5000" height="5000" class="sky"/>\`
   + \`<path class="road n74" d="\${line(offs(SPINE,KM*0.55))}"/>\`;`);
rep(`  h+=\`<text class="zlab" x="\${pl[0].toFixed(1)}" y="\${pl[1].toFixed(1)}" text-anchor="middle">Plaine de la Saône</text>\`
   + \`<text class="zlab" x="\${hc[0].toFixed(1)}" y="\${hc[1].toFixed(1)}">Hautes-Côtes</text>\`;`,
`  void pl; void hc;`);
rep('.sky{fill:var(--hill)}','.sky{fill:var(--plain)}');
rep(' · terrain drawn for the Côte d\'Or only','');
rep(`        <li><span class="swatch" style="background:var(--panel-2);border:1px solid var(--line-2)"></span>Plain &amp; hills</li>\n`,'');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply13 done");
