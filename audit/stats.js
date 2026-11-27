// one-off: numbers for the write-up, read from the built page
const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage();
  await p.goto('file://'+process.cwd()+'/'+(process.argv[2]||'cote-dor-atlas.html'));
  await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{
    const out={};
    out.producers=Object.keys(W).length;
    out.houses=typeof HOUSE!=="undefined"?Object.keys(HOUSE).length:0;
    out.apps=DATA.length;
    out.listings=DATA.reduce((s,d)=>s+d.p.length,0);
    out.byRegion={}; DATA.forEach(d=>{ out.byRegion[d.c]=(out.byRegion[d.c]||new Set()); d.p.forEach(x=>out.byRegion[d.c].add(x[0]||x.n||x)); });
    Object.keys(out.byRegion).forEach(k=>out.byRegion[k]=out.byRegion[k].size);
    out.regKeys=Object.keys(CLIMOWN).length;
    out.regRows=Object.values(CLIMOWN).reduce((s,a)=>s+a.length,0);
    out.regMax=Math.max(...Object.values(CLIMOWN).map(a=>a.length));
    out.climP=Object.values(CLIM).reduce((s,c)=>s+(c.p?c.p.length:0),0);
    out.climG=Object.values(CLIM).reduce((s,c)=>s+(c.g?c.g.length:0),0);
    out.mapped=typeof RF!=="undefined"?RF.length:null;
    out.tiers={}; const seen={}; DATA.forEach(d=>d.p.forEach(x=>{const n=x[0],t=x[1]; if(!seen[n]){seen[n]=t; out.tiers[t]=(out.tiers[t]||0)+1;}}));
    out.sampleP=JSON.stringify(DATA[0].p.slice(0,2));
    out.noWines=Object.keys(W).filter(k=>!W[k]||!W[k].length);
    return out;
  });
  console.log(JSON.stringify(r,null,1));
  await b.close();
})();
