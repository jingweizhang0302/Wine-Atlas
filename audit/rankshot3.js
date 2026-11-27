const {chromium}=require('playwright'), path=require('path'), fs=require('fs');
fs.writeFileSync('rankpreview.html','<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style></head><body>'+fs.readFileSync('cote-dor-atlas.html','utf8')+'</body></html>');
(async()=>{
  const b=await chromium.launch(); const F='file://'+path.resolve('rankpreview.html');
  const pg=await b.newPage({viewport:{width:1280,height:1000},deviceScaleFactor:1});
  await pg.goto(F); await pg.waitForTimeout(1300);
  for(const v of ['chablis','puligny-montrachet','mercurey','gevrey-chambertin']){
    await pg.mouse.move(30,600);
    await pg.evaluate(v=>{ resetMap(); zoomTo(SIDX[v]); document.getElementById('map').scrollIntoView({block:'start'}); },v);
    await pg.waitForTimeout(1000);
    await pg.locator('.maprow').screenshot({path:'audit/rank-map2-'+v+'.png'});
  }
  await b.close();
})();
