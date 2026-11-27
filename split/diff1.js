const {chromium}=require('playwright'), path=require('path');
(async()=>{ const b=await chromium.launch();
 const get=async(f,s,nm)=>{ const p=await b.newPage(); await p.goto('file://'+path.resolve(f)); await p.waitForTimeout(1500);
   const r=await p.evaluate(([s,nm])=>{ const f=RF.find(x=>mapSites[x.v].s===s&&x.nm===nm); infoClimat(f); return {panel:mapInfo.innerText, gr:growersFor(s,nm).map(g=>[g.n,g.ha,g.reg].join(":"))}; },[s,nm]); await p.close(); return r; };
 for(const [f2,s,nm] of [["split/out/chablis.html","chablis","Côte de Jouan"],["split/out/chablis.html","chablis","L'Homme Mort"]]){
  const a=await get("audit/atlas.full.html",s,nm), c=await get(f2,s,nm);
  const al=a.panel.split("\n"), cl=c.panel.split("\n");
  console.log("==",s,nm); al.forEach((l,i)=>{ if(l!==cl[i]) console.log(" FULL:",l,"\n SPLIT:",cl[i]); });
  if(a.gr.join()!==c.gr.join()) console.log(" growers", a.gr, c.gr);
 } await b.close(); })();
