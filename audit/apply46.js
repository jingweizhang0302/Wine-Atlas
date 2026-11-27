/* "The Côte d'Or on one scale" follows the filters: region (already), wine colour, cru level
   (grand cru / premier cru) and the search, so the bands list only what the rest of the page
   shows. A line above the bands says what is filtered and how many climats are left.
   Runs after apply45.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`function buildScale(){
  const el=document.getElementById("scaleBody"); if(!el) return;
  const by={}; `,`/* does a climat on the scale pass the colour, cru and search filters? */
function scaleKeep(d,lv,nm){
  if(!state.crus.has(lv==="g"?"g":"1")) return false;
  if(state.colours.size<2){ const c=colourOfClimat(d.s,nm); if(c&&c!=="b"&&!state.colours.has(c)) return false; }
  const q=state.q?fold(state.q):""; if(!q) return true;
  if(cHit(d.s,nm,q)||fold(d.n).includes(q)||snorm(d.n).includes(snorm(q))) return true;
  return growersFor(d.s,nm).some(g=>fold(g.n).includes(q));
}
function buildScale(){
  const el=document.getElementById("scaleBody"); if(!el) return;
  const by={}; let kept=0;
  /* every climat on the scale, whatever the filters, for the "Showing n of N" line */
  const all=DATA.reduce((t,d)=>{ const cl=CLIM[d.s]; if(!cl||!XVIL[d.s]) return t; return t+["g","p"].reduce((u,lv)=>u+(cl[lv]||[]).filter(x=>xband(d.s,lv,x[0])).length,0); },0); `);
rep(`    ["g","p"].forEach(lv=>(cl[lv]||[]).forEach(x=>{ const b=xband(d.s,lv,x[0]); if(!b) return;
      const est=`,`    ["g","p"].forEach(lv=>(cl[lv]||[]).forEach(x=>{ const b=xband(d.s,lv,x[0]); if(!b) return;
      if(!scaleKeep(d,lv,x[0])) return; kept++;
      const est=`);
rep(`  let h="";
  [1,2,3,4,5,6,7].forEach(b=>{ const a=by[b]||[];`,`  let h="";
  { const w=[]; if(state.regions.size<ALLREG.length) w.push([...state.regions].map(r=>REGLABEL[r]||r).join(" + "));
    if(state.colours.size<2) w.push(state.colours.has("r")?"red":state.colours.has("w")?"white":"no colour");
    if(!state.crus.has("g")||!state.crus.has("1")) w.push(state.crus.has("g")?"grand cru only":state.crus.has("1")?"premier cru only":"no grand or premier cru");
    if(state.q) w.push("“"+state.q+"”");
    if(w.length) h+=\`<p class="xfilt">Showing <b>\${kept}</b> of \${all} climats · \${w.map(esc).join(" · ")}</p>\`; }
  [1,2,3,4,5,6,7].forEach(b=>{ const a=by[b]||[];`);
rep("    if(b<=4) h+=`<ul class=\"xlist\">`","    if(!a.length) h+=`<p class=\"xsum xnone\">None with the current filters.</p>`;\n    else if(b<=4) h+=`<ul class=\"xlist\">`");
rep("function render(){ buildLegend(); buildChart(); buildVillages(); searchFeedback(); }","function render(){ buildLegend(); buildChart(); buildVillages(); searchFeedback(); buildScale(); }");
rep(".wl{display:inline-flex;",".xfilt{margin:0 0 10px;font-size:13px;color:var(--ink-2)} .xnone{font-style:italic;color:var(--ink-3)} .xrow:has(.xnone) .xhd{opacity:.55}\n.wl{display:inline-flex;");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply46 done");
