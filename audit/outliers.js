const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage();
 await pg.goto('file://'+path.resolve('cote-dor-atlas.html')); await pg.waitForTimeout(1000);
 const r=await pg.evaluate(()=>{
   const cen=f=>{ let x=0,y=0,n=0; f.rings.forEach(r=>r.forEach(p=>{x+=p[0];y+=p[1];n++;})); return [x/n,y/n]; };
   const C=RF.map(cen); const out=[];
   RF.forEach((f,k)=>{ const own=RF.map((o,m)=>m).filter(m=>m!==k&&RF[m].v===f.v);
     const d=own.map(m=>Math.hypot(C[m][0]-C[k][0],C[m][1]-C[k][1])).sort((a,b)=>a-b);
     // nearest climat of ANY other village
     const oth=RF.map((o,m)=>m).filter(m=>RF[m].v!==f.v).map(m=>[Math.hypot(C[m][0]-C[k][0],C[m][1]-C[k][1]),mapSites[RF[m].v].s]).sort((a,b)=>a[0]-b[0])[0];
     out.push([d[0]||0, mapSites[f.v].s+"|"+f.nm, d.length, oth]); });
   out.sort((a,b)=>b[0]-a[0]);
   // scale: distance between Gevrey and Nuits village centroids ~ 9 km
   const vc=s=>{ const fs=RF.filter(f=>mapSites[f.v].s===s).map(cen); return [fs.reduce((a,c)=>a+c[0],0)/fs.length, fs.reduce((a,c)=>a+c[1],0)/fs.length]; };
   const g=vc("gevrey-chambertin"), n=vc("nuits-saint-georges");
   return {top:out.slice(0,14).map(o=>o[0].toFixed(2)+"  "+o[1]+"  (village has "+(o[2]+1)+" outlines; nearest other-village climat "+o[3][0].toFixed(2)+" in "+o[3][1]+")"), scale:Math.hypot(g[0]-n[0],g[1]-n[1]).toFixed(1)};
 });
 console.log("Gevrey–Nuits centroid distance (≈ 9 km): "+r.scale+" map units"); console.log(r.top.join("\n"));
 await b.close();
})();
