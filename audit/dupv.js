const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage();
 await pg.goto('file://'+path.resolve('cote-dor-atlas.html')); await pg.waitForTimeout(1000);
 const r=await pg.evaluate(()=>{
   const cen=f=>{ let x=0,y=0,n=0; f.rings.forEach(r=>r.forEach(p=>{x+=p[0];y+=p[1];n++;})); return [x/n,y/n]; };
   const A=RF.map(featArea);
   const key=k=>A[k].toFixed(6)+"|"+RF[k].rings[0][0].join(",");
   const by={}; RF.forEach((f,k)=>{ (by[key(k)]=by[key(k)]||[]).push(k); });
   const out=[];
   Object.values(by).forEach(g=>{ const vs=new Set(g.map(k=>RF[k].v)); if(vs.size<2) return;
     g.forEach(k=>{ const f=RF[k], c=cen(f);
       const others=RF.filter((o,m)=>o.v===f.v && !g.includes(m)).map(cen);
       const d=others.map(o=>Math.hypot(o[0]-c[0],o[1]-c[1])).sort((a,b)=>a-b);
       out.push(mapSites[f.v].s+"|"+f.nm+"  nearest own-village climat: "+(d[0]||0).toFixed(2)+", median: "+(d[Math.floor(d.length/2)]||0).toFixed(2)+" (map units)"); });
     out.push("--"); });
   return out;
 });
 console.log(r.join("\n"));
 await b.close();
})();
