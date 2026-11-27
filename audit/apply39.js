/* Village+ becomes a cru level of its own, treated like premier cru: a chip in the Cru filter,
   its own hectares (measured from the lieux-dit outlines and taken out of the village figure),
   its own segment in the chart, card and table, its own row in the map panels, and on the map the
   wine colour at the lightest standing (below every premier cru band) instead of village stone.
   Runs after apply38.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
/* level plumbing */
rep(`colours:new Set(["r","w"]), crus:new Set(["v","1","g"]), sort:"area", table:false};
const ALLCRU=["v","1","g"];
const CRUHA={v:0,"1":1,g:2};          /* cru level -> index into d.ha */
const CRULABEL={v:"village",1:"1er cru",g:"grand cru"};`,`colours:new Set(["r","w"]), crus:new Set(["v","vp","1","g"]), sort:"area", table:false};
const ALLCRU=["v","vp","1","g"];
const CRUHA={v:0,vp:3,"1":1,g:2};     /* cru level -> index into d.ha (Village+ is d.ha[3]) */
const CRULABEL={v:"village",vp:"Village+",1:"1er cru",g:"grand cru"};`);
rep(`  d.total = d.ha[0]+d.ha[1]+d.ha[2];`,`  if(d.ha.length<4) d.ha.push(0);
  d.total = d.ha[0]+d.ha[1]+d.ha[2]+d.ha[3];`);
rep(`      <button class="chip" type="button" data-cru="v" aria-pressed="true">Village</button>`,
    `      <button class="chip" type="button" data-cru="v" aria-pressed="true">Village</button>
      <button class="chip" type="button" data-cru="vp" aria-pressed="true" title="Village lieux-dits widely held to be of premier cru standard">Village+</button>`);
h=h.split("--cru-1:#D4AE57; --cru-2:#B0801F;").join("--cru-1:#D4AE57; --cru-vp:#C49736; --cru-2:#B0801F;");
h=h.split("--cru-1:#6B4A14; --cru-2:#C08A26;").join("--cru-1:#6B4A14; --cru-vp:#94691D; --cru-2:#C08A26;");
/* Village+ hectares: the outlines of its lieux-dits, out of the village figure */
rep(`KP.forEach(q=>{ if(q.lvl==="v"&&VPLUS[mapSites[q.v].s+"|"+q.nm]) q.lvl="vp"; });`,
`KP.forEach(q=>{ if(q.lvl==="v"&&VPLUS[mapSites[q.v].s+"|"+q.nm]) q.lvl="vp"; });
DATA.forEach(d=>{ const a=KP.filter(q=>q.lvl==="vp"&&(q.app===d.s)).reduce((s,q)=>s+q.ha,0); if(!a) return;
  const v=Math.round(Math.min(a,d.ha[0])*100)/100; d.ha[3]=v; d.ha[0]=Math.round((d.ha[0]-v)*100)/100; d.vpEst=true; });
/* an atlas with no Village+ ground (Chablis) has no such chip */
if(!DATA.some(d=>d.ha[3]>0)){ const i=ALLCRU.indexOf("vp"); if(i>=0) ALLCRU.splice(i,1); state.crus.delete("vp");
  const c=document.querySelector('[data-cru="vp"]'); if(c) c.remove(); }`);
rep(`function hasLevel(d,c){ const cl=CLIM[d.s]||{};`,`function hasLevel(d,c){ const cl=CLIM[d.s]||{}; if(c==="vp") return d.ha[3]>0;`);
/* chart, legend */
rep(`  const names={v:["Village","--cru-1"],1:["Premier cru","--cru-2"],g:["Grand cru","--cru-3"]};`,`  const names={v:["Village","--cru-1"],vp:["Village+","--cru-vp"],1:["Premier cru","--cru-2"],g:["Grand cru","--cru-3"]};`);
rep(`  const COL={v:"var(--cru-1)","1":"var(--cru-2)",g:"var(--cru-3)"};`,`  const COL={v:"var(--cru-1)",vp:"var(--cru-vp)","1":"var(--cru-2)",g:"var(--cru-3)"};`);
/* table */
rep(`<th class="n">Village ha</th><th class="n">1er cru ha</th>`,`<th class="n">Village ha</th><th class="n">Village+ ha</th><th class="n">1er cru ha</th>`);
rep("    <td class=\"n\">${fmtHa(d.ha[0])}</td><td class=\"n\">${d.ha[1]?fmtHa(d.ha[1]):\"—\"}</td>",
    "    <td class=\"n\">${fmtHa(d.ha[0])}</td><td class=\"n\">${d.ha[3]?\"≈ \"+fmtHa(d.ha[3]):\"—\"}</td><td class=\"n\">${d.ha[1]?fmtHa(d.ha[1]):\"—\"}</td>");
/* village card */
rep(`  const mini = [["cru-1",d.ha[0]],["cru-2",d.ha[1]],["cru-3",d.ha[2]]]`,`  const mini = [["cru-1",d.ha[0]],["cru-vp",d.ha[3]],["cru-2",d.ha[1]],["cru-3",d.ha[2]]]`);
rep(`      \${statCell("Premier cru", d.ha[1]?fmtHa(d.ha[1]):"—", d.ha[1]?"ha":"", !d.ha[1])}`,
    `      \${d.ha[3]?statCell("Village+","≈ "+fmtHa(d.ha[3]),"ha"):""}
      \${statCell("Premier cru", d.ha[1]?fmtHa(d.ha[1]):"—", d.ha[1]?"ha":"", !d.ha[1])}`);
/* map panels */
rep(`    + row("Village", fmtHa(d.ha[0])+" ha")
    + (d.ha[1]?row("Premier cru", fmtHa(d.ha[1])+" ha"):"")`,`    + row("Village", fmtHa(d.ha[0])+" ha")
    + (d.ha[3]?row("Village+", "≈ "+fmtHa(d.ha[3])+" ha"):"")
    + (d.ha[1]?row("Premier cru", fmtHa(d.ha[1])+" ha"):"")`);
rep(`   + row("Village", fmtHa(d.ha[0])+" ha")
   + row("Premier cru", d.ha[1]?fmtHa(d.ha[1])+" ha":"—")`,`   + row("Village", fmtHa(d.ha[0])+" ha")
   + (d.ha[3]?row("Village+", "≈ "+fmtHa(d.ha[3])+" ha"):"")
   + row("Premier cru", d.ha[1]?fmtHa(d.ha[1])+" ha":"—")`);
/* results with only filters: Village+ names too */
rep(`  if(state.crus.has("1")) out=out.concat((cl.p||[]).map(x=>x[0]));
  return out;`,`  if(state.crus.has("1")) out=out.concat((cl.p||[]).map(x=>x[0]));
  if(state.crus.has("vp")) out=out.concat(KP.filter(q=>q.lvl==="vp"&&q.app===d.s).map(q=>q.nm));
  return out;`);
/* map: Village+ plots follow their own chip, and wear the wine colour */
rep(`  if(state.crus.has("v")) KP.forEach((p,i)=>{ if(!regOn(mapSites[p.v].c)) return;
    h+=\`<path class="kplot\${p.lvl==="c"?" kc":p.lvl==="vp"?" kvp":""}" data-pi="\${i}" fill-rule="evenodd" d="\${p.d}"/>\`;`,
`  KP.forEach((p,i)=>{ if(!regOn(mapSites[p.v].c)) return; if(!state.crus.has(p.lvl==="vp"?"vp":"v")) return;
    h+=\`<path class="kplot\${p.lvl==="c"?" kc":p.lvl==="vp"?" kvp":""}" data-pi="\${i}" fill-rule="evenodd" d="\${p.d}"\${p.lvl==="vp"?\` data-tok="var(--m\${(COLV[p.app]||"r")==="b"?"b":(COLV[p.app]||"r")}-p)"\`:""}/>\`;`);
rep(`function kobLabels(){
  if(!state.crus.has("v")) return "";
  return KP.map((p,i)=>!regOn(mapSites[p.v].c)?"":`,`function kobLabels(){
  return KP.map((p,i)=>!regOn(mapSites[p.v].c)||!state.crus.has(p.lvl==="vp"?"vp":"v")?"":`);
/* shading: the lightest standing, below every premier cru band */
rep(`  svgMap.querySelectorAll("g.cellg").forEach(g=>{
    const cl=g.classList; let s=null;`,`  svgMap.querySelectorAll("path.kplot.kvp").forEach(p=>{ const c=tokRGB(p.dataset.tok); if(!c) return;
    const m=over(c,G,solve(c,.26*K)).map(v=>Math.round(v)); p.style.fill="rgb("+m.join(",")+")"; });
  svgMap.querySelectorAll("g.cellg").forEach(g=>{
    const cl=g.classList; let s=null;`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply39 done");
