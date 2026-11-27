/* The village card's Climats section gains the two levels below premier cru: Village+ (one entry
   per climat name, with its reason, size and how many atlas producers bottle it) and Village (the
   village lieux-dits, folded away). Both open on the map, card pinned. The one-line Village+ note
   goes. Runs after apply39.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const AL={"meursault|Le Tesson":"Les Tessons","meursault|Les Narvaux-Dessous":"Les Narvaux","meursault|Les Narvaux Dessus":"Les Narvaux",
 "meursault|Les Vireuils Dessus":"Les Vireuils","meursault|Les Vireuils Dessous":"Les Vireuils"};
rep("    ${climatSection(d)}${vplusLine(d)}","    ${climatSection(d)}");
rep(`function climatSection(d){
  const cl=CLIM[d.s]||{g:[],p:[]};
  if(!cl.g.length && !cl.p.length && !cl.com && !cl.gn) return "";`,`/* the levels under premier cru, from the village map's lieux-dits: [name, ha, plot index, wines, note] */
function lowerLevels(d){
  const AL=${JSON.stringify(AL)}, vp={}, v={};
  KP.forEach((q,i)=>{ if(q.app!==d.s) return;
    if(q.lvl==="vp"){ const n=AL[d.s+"|"+q.nm]||q.nm; const o=vp[n]=vp[n]||{n,ha:0,i,note:VPLUS[d.s+"|"+q.nm]}; o.ha+=q.ha; }
    else if(q.lvl==="v"){ const o=v[q.nm]=v[q.nm]||{n:q.nm,ha:0,i}; o.ha+=q.ha; } });
  const fin=o=>{ o.ha=o.ha>=10?Math.round(o.ha):Math.round(o.ha*10)/10; o.w=plotWines(KP[o.i]).length; return o; };
  return {vp:Object.values(vp).map(fin).sort((a,b)=>b.ha-a.ha), v:Object.values(v).map(fin).sort((a,b)=>a.n.localeCompare(b.n))};
}
function climatSection(d){
  const cl=CLIM[d.s]||{g:[],p:[]};
  const LL=lowerLevels(d);
  if(!cl.g.length && !cl.p.length && !cl.com && !cl.gn && !LL.vp.length && !LL.v.length) return "";`);
rep(`             cl.p.length?cl.p.length+" premier cru"+(cl.p.length>1?"s":""):""].filter(Boolean).join(" · ")`,
    `             cl.p.length?cl.p.length+" premier cru"+(cl.p.length>1?"s":""):"",
             LL.vp.length?LL.vp.length+" Village+":""].filter(Boolean).join(" · ")`);
rep(`  h+=\`<p class="cfoot">Click any climat for the growers who hold vines in it.</p>\`;`,
`  const col=COLV[d.s]==="b"?"b":(COLV[d.s]||"r");
  const lbtn=(o,vpl)=>\`<button class="cx lx" type="button" data-lgo="\${esc(KP[o.i].nm)}" data-lgs="\${d.s}" title="Show on the map">\`
      + (vpl?\`<span class="cdot c\${col}"></span>\`:"")
      + \`<span class="cn">\${esc(o.n)}</span><span class="cgn\${o.w?"":" zero"}" title="\${o.w?o.w+" producer"+(o.w>1?"s":"")+" in this atlas bottle it":"No producer in this atlas lists it"}">\${o.w||"–"}</span></button>\`;
  if(LL.vp.length) h+=\`<div class="csub">Village+ <em>— village lieux-dits of premier cru standard</em></div><ul class="clist lvl vpl">\`
      + LL.vp.map(o=>\`<li>\${lbtn(o,true)}<span class="cm" title="Measured from the map outline">≈ \${o.ha} ha</span>\${o.note?\`<span class="cnote">\${esc(o.note.replace(/^[^:]+:\\s*/,""))}</span>\`:""}</li>\`).join("")+\`</ul>\`;
  if(LL.v.length) h+=\`<details class="vlist"><summary><span class="csub">Village</span> <em>\${LL.v.length} lieux-dit\${LL.v.length>1?"s":""} drawn on the map</em></summary><ul class="clist lvl">\`
      + LL.v.map(o=>\`<li>\${lbtn(o,false)}<span class="cm" title="Measured from the map outline">≈ \${o.ha} ha</span></li>\`).join("")+\`</ul></details>\`;
  h+=\`<p class="cfoot">Click any climat for the growers who hold vines in it\${LL.vp.length||LL.v.length?"; a Village+ or village lieu-dit opens on the map, with the producers who bottle it (the small count)":""}.</p>\`;`);
rep(`villagesEl.addEventListener("click",e=>{`,`villagesEl.addEventListener("click",e=>{
  const lg=e.target.closest("[data-lgo]");
  if(lg){ if(typeof pinOnMap==="function"){ e.stopPropagation(); pinOnMap("pl",lg.dataset.lgs,lg.dataset.lgo); } return; }`);
rep(".kgeo,.klines,.kcomm{pointer-events:none}",`.kgeo,.klines,.kcomm{pointer-events:none}
.vlist{margin-top:10px}
.clim .vlist>summary{cursor:pointer;list-style:none;display:flex;align-items:baseline;justify-content:flex-start;gap:8px;padding:0;border:0;margin:14px 0 5px}
.clim .vlist>summary::-webkit-details-marker{display:none}
.clim .vlist>summary::before{content:"▸";font-size:11px;color:var(--ink-3)}
.clim .vlist[open]>summary::before{content:"▾"}
.clim .vlist>summary em{font-size:12px;color:var(--ink-3);font-style:normal}
.clim .vlist>summary .csub{margin:0;flex:none;text-align:left}
.clim .vlist>summary em{flex:none;margin:0}`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply40 done");
