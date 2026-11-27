const {chromium,devices}=require('playwright'), fs=require('fs'), path=require('path');
fs.writeFileSync('rankpreview.html','<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style></head><body>'+fs.readFileSync('cote-dor-atlas.html','utf8')+'</body></html>');
(async()=>{
  const b=await chromium.launch(); const F='file://'+path.resolve('rankpreview.html');
  const theme=process.argv[2]||'light';
  let pg=await b.newPage({viewport:{width:1280,height:900},colorScheme:theme});
  await pg.goto(F); await pg.waitForTimeout(1300);
  for(const v of (process.argv[3]||'gevrey-chambertin,vosne-romanee').split(',')){
    await pg.evaluate(v=>{ zoomTo(SIDX[v]); document.getElementById('map').scrollIntoView({block:'start'}); window.scrollBy(0,-110); },v);
    await pg.waitForTimeout(900);
    await pg.screenshot({path:'audit/rank-map-'+v+'-'+theme+'.png'});
    await pg.evaluate(v=>{ const c=document.getElementById(v); window.scrollTo({top:scrollY+c.getBoundingClientRect().top-110,behavior:'instant'}); },v);
    await pg.waitForTimeout(400);
    await pg.screenshot({path:'audit/rank-card-'+v+'-'+theme+'.png'});
  }
  await pg.close();
  const ctx=await b.newContext({...devices['Pixel 5'],colorScheme:theme}); pg=await ctx.newPage(); await pg.goto(F); await pg.waitForTimeout(1300);
  await pg.evaluate(()=>{ const c=document.querySelector('#gevrey-chambertin .clim'); window.scrollTo({top:scrollY+c.getBoundingClientRect().top-220,behavior:'instant'}); });
  await pg.waitForTimeout(400); await pg.screenshot({path:'audit/rank-phone-'+theme+'.png'});
  await b.close();
})();
