/* Standing of each climat within its village. Runs after apply3.js.
   Data: audit/rankdata.js. Page code: audit/inject-rank.js (kept as a file so it needs no escaping). */
const fs=require("fs"), vm=require("vm");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const {RANK,RNOTE,RCAVEAT,RSOFT}=require("./rankdata.js");

/* ---- refuse to build on a name that does not match the card lists ---- */
(function(){
  const src=h.split("\n");
  const a=src.findIndex(l=>l.startsWith("const TIERS")), b=src.findIndex(l=>l.startsWith("const fmtHa"));
  const code=src.slice(a,b).join("\n").replace(/^const (TIERS|BANDS|DATA|W|LEVELS|GEO|CLIM)\b/gm,"var $1");
  const ctx={}; vm.createContext(ctx); vm.runInContext(code,ctx);
  const CLIM=ctx.CLIM, bad=[];
  for(const v of Object.keys(CLIM)) for(const lv of ["g","p"]){
    const names=(CLIM[v][lv]||[]).map(x=>x[0]); if(!names.length) continue;
    const r=(RANK[v]||{})[lv]; if(!r){ bad.push("no ranks for "+v+" "+lv); continue; }
    const listed=[].concat(...Object.values(r)).map(s=>s.replace(/\*$/,""));
    names.filter(n=>!listed.includes(n)).forEach(n=>bad.push(v+" "+lv+" not ranked: "+n));
    listed.filter(n=>!names.includes(n)).forEach(n=>bad.push(v+" "+lv+" not a climat: "+n));
    listed.filter((n,i)=>listed.indexOf(n)!==i).forEach(n=>bad.push(v+" "+lv+" listed twice: "+n));
  }
  for(const v of Object.keys(RANK)) if(!CLIM[v]) bad.push("ranks for unknown village "+v);
  for(const k of Object.keys(RNOTE)){ const [v,lv,n]=k.split("|");
    if(!CLIM[v]||!(CLIM[v][lv]||[]).some(x=>x[0]===n)) bad.push("note for unknown climat "+k); }
  for(const v of Object.keys(RCAVEAT)) if(!RANK[v]) bad.push("caveat for unranked village "+v);
  if(bad.length) throw new Error("rank data does not match the climat lists:\n  "+bad.join("\n  "));
})();

/* ---- 1. data, helpers and the regrouped climat section ---- */
let code=fs.readFileSync("audit/inject-rank.js","utf8")
  .replace("/*RANKS*/",JSON.stringify(RANK))
  .replace("/*RNOTE*/",JSON.stringify(RNOTE))
  .replace("/*RCAVEAT*/",JSON.stringify(RCAVEAT))
  .replace("/*RSOFT*/",JSON.stringify(RSOFT));
RSOFT.forEach(v=>{ if(!RANK[v]) throw new Error("soft flag for unranked village "+v); });
if(/\/\*R[A-Z]+\*\//.test(code)) throw new Error("placeholder left in inject-rank.js");
(function(){
  const a=h.indexOf("function climatSection(d){"), b=h.indexOf("\nfunction villageCard(d){");
  if(a<0||b<0||b<a||h.indexOf("function climatSection(d){",a+1)>=0) throw new Error("climatSection anchors");
  h=h.slice(0,a)+code.trimEnd()+h.slice(b);
})();

/* ---- 2. styles ---- */
rep(`.cgn.zero{opacity:.55}`,
`.cgn.zero{opacity:.55}
/* standing within the village */
.rk{display:flex;align-items:center;gap:7px;margin:11px 0 1px;font-size:10px;letter-spacing:.09em;
  text-transform:uppercase;font-weight:600;color:var(--ink-2)}
.csub + .rk{margin-top:4px}
.rk em{font-style:normal;text-transform:none;letter-spacing:0;font-weight:400;color:var(--ink-3);font-size:11px}
.rk .pips{display:inline-flex;gap:2px}
.rk .pips i{width:7px;height:7px;border-radius:2px;border:1px solid var(--cru-2);box-sizing:border-box}
.rk.rkg .pips i{border-color:var(--cru-3)}
.rk3 .pips i,.rk2 .pips i:nth-child(-n+2),.rk1 .pips i:first-child{background:var(--cru-2)}
.rk3.rkg .pips i,.rk2.rkg .pips i:nth-child(-n+2),.rk1.rkg .pips i:first-child{background:var(--cru-3)}
.rk0{color:var(--ink-3)}
.cstar{color:var(--cru-2);font-size:11px;line-height:1;flex:none}
.crk{flex:1 0 100%;font-size:11.5px;color:var(--ink-2);line-height:1.35;margin-top:1px}
.rkfoot{color:var(--ink-3)}
.rkfoot .cstar{font-size:11.5px}`);
rep(`.cellg.sel .outline{stroke:var(--accent-ink);stroke-width:calc(var(--mz,1)*2px)}`,
`.cellg.sel .outline{stroke:var(--accent-ink);stroke-width:calc(var(--mz,1)*2px)}
/* standing within the village: the deeper the fill, the higher the rank */
.cellg.q2 .cellp{fill-opacity:.7}
.cellg.q1 .cellp{fill-opacity:.46}
.cellg.q0 .cellp{fill-opacity:.3}
.mapleg .ramp{background:linear-gradient(90deg,color-mix(in srgb,var(--cru-2) 30%,transparent),var(--cru-2))}`);

/* ---- 3. the map ---- */
/* Shading by rank, and a draw order that hides nothing it need not. The climats were drawn
   premier crus first and grands crus on top, each in source order. Where the source's
   outlines overlap, that buried the smaller one: Vougeot's four premier crus lay under the
   Clos de Vougeot outline, Clos de Tavannes under Les Gravières, Grandes Ruchottes under La
   Grande Montagne, Corton-Charlemagne under Charlemagne — none of them could be clicked. */
rep(`  /* real climats: premier cru first, grand cru on top */
  ["1","g"].forEach(rank=>{
    if(!state.crus.has(rank)) return;      /* the cru chips thin the map, not just the cards */
    RF.forEach((f,k)=>{
      if(f.r!==rank) return;
      h+=\`<g class="cellg" data-ri="\${k}" tabindex="0" role="button" aria-label="\${esc(f.nm)}">\`
       + f.rings.map(r=>\`<path class="cellp" d="\${pth(r)}" fill="\${CRU[f.r]}"/>\`).join("")
       + f.rings.map(r=>\`<path class="outline" d="\${pth(r)}"/>\`).join("") + \`</g>\`;
    });
  });`,
`  /* real climats, largest outline first so a small one is never buried under a large one */
  drawOrder().forEach(k=>{
    const f=RF[k];
    if(!state.crus.has(f.r)) return;       /* the cru chips thin the map, not just the cards */
    const rk=featRank(f);
    h+=\`<g class="cellg\${rk?" q"+rk.t:""}" data-ri="\${k}" tabindex="0" role="button" aria-label="\${esc(f.nm)}">\`
     + f.rings.map(r=>\`<path class="cellp" d="\${pth(r)}" fill="\${CRU[f.r]}"/>\`).join("")
     + f.rings.map(r=>\`<path class="outline" d="\${pth(r)}"/>\`).join("") + \`</g>\`;
  });`);
rep(`        <li><span class="swatch" style="background:var(--cru-2)"></span>Premier cru</li>`,
`        <li><span class="swatch" style="background:var(--cru-2)"></span>Premier cru</li>
        <li><span class="swatch ramp"></span>Deeper shade: higher standing in its village</li>`);

/* ---- 4. the map's side panel ---- */
rep(`  let ha=null,hl=null,note=null;
  if(f.r==="g"){ const m=cl.g.find(x=>x[0]===f.nm||x[0].indexOf(f.nm)===0||f.nm.indexOf(x[0])===0);
                 if(m){ha=m[1];hl=m[2];note=m[3];} }
  else { const m=cl.p.find(x=>x[0]===f.nm);
         if(m) note=(typeof m[1]==="string"?m[1]:(typeof m[2]==="string"?m[2]:null)); }`,
`  let ha=null,hl=null,note=null;
  const m=climRow(f), lv=f.r==="g"?"g":"p", rk=featRank(f);
  if(m && f.r==="g"){ ha=m[1]; hl=m[2]; note=m[3]; }
  else if(m) note=(typeof m[1]==="string"?m[1]:(typeof m[2]==="string"?m[2]:null));
  const why=m?RNOTE[d.s+"|"+lv+"|"+m[0]]:null;`);
rep(`   + (ha?row("Area", fmtHa(ha)+" ha"):"")
   + (hl?row("Production", fmtInt(hl)+" hl"):"")
   + (hl?row("≈ Bottles", fmtInt(hl*BOTTLES_PER_HL/1000)+"k"):"")
   + (note?\`<p class="mi-note">\${esc(note)}.</p>\`:"")`,
`   + (rk?row("Standing in "+esc(d.n.replace(" & Flagey-Échezeaux","")), RLAB[rk.t]+(rk.s?" ★":"")):"")
   + (ha?row("Area", fmtHa(ha)+" ha"):"")
   + (hl?row("Production", fmtInt(hl)+" hl"):"")
   + (hl?row("≈ Bottles", fmtInt(hl*BOTTLES_PER_HL/1000)+"k"):"")
   + (why?\`<p class="mi-note">\${esc(why)}.</p>\`:"")
   + (rk&&rk.s?\`<p class="mi-note">★ Widely held to be of grand cru standard.</p>\`:"")
   + (rk&&rk.t===0?\`<p class="mi-note">Too little is published about this climat to rank it.</p>\`:"")
   + (sharedOutline(f).length?\`<p class="mi-note">The boundary data draws a single outline for this and \${sharedOutline(f).map(esc).join(", ")}, so one click stands for all of them here. Each has its own row in the village card.</p>\`:"")
   + (note?\`<p class="mi-note">\${esc(note)}.</p>\`:"")`);
/* the village panel names its first rank */
rep(`   + row("Climats drawn", n||"—")`,
`   + row("Climats drawn", n||"—")
   + ["g","p"].map(lv=>{
       if(!ranksApply(d.s,lv)) return "";
       const top=rankGroups(d.s,lv,cl[lv]).filter(g=>g[0]===3)[0]; if(!top) return "";
       return \`<p class="mi-note" style="font-style:normal"><b>First-rank \${lv==="g"?"grands crus":"premier crus"}:</b> \${top[1].map(x=>esc(x[0])).join(", ")}.</p>\`;
     }).join("")`);

/* ---- 5. copy ---- */
rep(`how much land each one has, how much wine it makes, who holds vines in each climat, and the producers worth knowing.`,
    `how much land each one has, how much wine it makes, how its climats rank against one another, who holds vines in each, and the producers worth knowing.`);
rep(`      <p>The producer selections, the availability tiers and the flagship bottlings`,
`      <p><strong>How the climats are ranked.</strong> Premier cru and grand cru are the only official levels; inside each, the order is opinion. In the villages that are written about, the first rank follows what critics and merchants have published — which premier crus are argued to deserve promotion, which grands crus lead and which lag — and the 1855 classification of Jules Lavalle where it is on record. Below the first rank very little is published anywhere, so the second and third ranks are this atlas's own reading of reputation: which sites good growers bottle on their own and what those wines are known for. In the quieter villages nothing is published at all, and each card says so. Treat a first rank with published support as well founded and everything else as a guide. A climat is left unranked when too little is published about it to place it — usually because its wine is sold under a larger neighbour’s name.</p>
      <ul>
        <li>Decanter: <a href="https://www.decanter.com/premium/burgundy-premier-cru-wines-status-grand-cru-quality-409693">Stephen Brook on premier crus of grand cru quality</a>, <a href="https://www.decanter.com/premium/identifying-the-best-burgundy-vineyards-426364">Andy Howard MW on the best vineyards</a>, <a href="https://www.decanter.com/premium/the-classification-system-in-burgundy-246336">Benjamin Lewin MW on the classification</a>, <a href="https://www.decanter.com/premium/uncovering-burgundys-underrated-premier-cru-vineyards-552157">Charles Curtis MW on underrated premier crus</a>, the <a href="https://www.decanter.com/features/cote-chalonnaise-5-great-value-communes-273127/3">Côte Chalonnaise by Clive Coates MW</a> and <a href="https://www.decanter.com/features/chalonnaise-getting-better-249152/">James Lawther MW</a>, and <a href="https://decanterchina.com/en/news/Decanter%20Features/beaune-heartland-of-value-burgundy">Beaune</a>.</li>
        <li>Berry Bros &amp; Rudd: <a href="https://www.bbr.com/articles/wine/brief-guide-to-white-burgundy-appellations">a brief guide to white Burgundy appellations</a>, <a href="https://www.bbr.com/articles/guides/rediscovering-beaune">Beaune</a> and <a href="https://www.bbr.com/articles/guides/rediscovering-volnay">Volnay</a>.</li>
        <li>Burgundy Report village profiles: <a href="https://www.burgundy-report.com/burgundy-report-extra/07-2008/morey-saint-denis-village-profile/">Morey-Saint-Denis</a>, <a href="https://www.burgundy-report.com/burgundy-report-extra/07-2012/nuits-saint-georges-village-profile/">Nuits-Saint-Georges</a> and <a href="https://www.burgundy-report.com/?p=16336">Chassagne-Montrachet</a>.</li>
        <li>Lavalle's 1855 classification, as reported by <a href="https://grandcrudirect.com/?p=92976">Grand Cru Direct</a> (<a href="https://grandcrudirect.com/?p=93005">part two</a>) and <a href="https://winehog.org/?p=23413">Winehog</a>; the book itself was not consulted.</li>
        <li><a href="https://www.idealwine.info/burgundy-the-finest-terroirs-of-the-cote-dor/">iDealwine on the Côte d'Or</a> and <a href="https://www.idealwine.info/?p=18733">the Côte Chalonnaise</a>; <a href="https://www.decanter.com/premium/pouilly-fuisse-regional-profile-plus-20-top-wines-462931">Decanter's Pouilly-Fuissé profile</a>, which notes that no settled order of its premier crus exists yet.</li>
      </ul>
      <p>The producer selections, the availability tiers and the flagship bottlings`);

/* ---- 6. a card row with no growers under its own spelling tries the map's spelling ----
   "Clos Arlot" in the card is "Clos de l'Arlot" in the register, so the card showed nobody. */
rep(`  (CLIMPROD[SIDX[vk]+"|"+nm]||[]).forEach(d=>add(d,null,true));`,
`  (CLIMPROD[SIDX[vk]+"|"+nm]||[]).forEach(d=>add(d,null,true));
  if(!out.length) Object.keys(CKALIAS).forEach(k=>{
    if(CKALIAS[k]===nm && k.indexOf(vk+"|")===0) (CLIMOWN[k]||[]).forEach(r=>add(r[0],r[1],false));
  });`);

/* ---- 7. three outlines the source files under a second village as well ----
   Found while checking which outlines were buried. Each is the same polygon as a climat in
   the next village, filed again under a namesake: Mercurey's "Clos de Paradis" is Givry's Le
   Paradis, drawn 4 km from the nearest Mercurey vineyard and dragging Mercurey's extent down
   to Givry; Volnay's "Les Grands Champs" is Auxey-Duresses's; Pernand's "Les Basses
   Vergelesses" is Savigny's (1.4 ha on the map — Pernand's own Vergelesses is 18). The
   climats stay in their village cards; only the borrowed outlines go. */
rep(`const RBY={};
RF.forEach((f,i)=>{ (RBY[f.v]=RBY[f.v]||[]).push(i); });`,
`const MISFILED={"mercurey|Clos de Paradis":1,"volnay|Les Grands Champs":1,"pernand-vergelesses|Les Basses Vergelesses":1};
for(let i=RF.length-1;i>=0;i--) if(MISFILED[mapSites[RF[i].v].s+"|"+RF[i].nm]) RF.splice(i,1);
const RBY={};
RF.forEach((f,i)=>{ (RBY[f.v]=RBY[f.v]||[]).push(i); });`);
rep(`<p class="panel-note">565 climats with their`,`<p class="panel-note">562 climats with their`);

fs.writeFileSync("cote-dor-atlas.html",h);
console.log("ranks applied;",h.length,"chars;",Object.keys(RANK).length,"villages");
