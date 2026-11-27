const {chromium}=require('playwright'), path=require('path');
(async()=>{
  const b=await chromium.launch(); const F='file://'+path.resolve('rankpreview.html');
  for(const theme of ['light','dark']){
    const pg=await b.newPage({viewport:{width:1280,height:1000},colorScheme:theme,deviceScaleFactor:1});
    await pg.goto(F); await pg.waitForTimeout(1300);
    await pg.evaluate(()=>{ zoomTo(SIDX['vosne-romanee']); document.getElementById('map').scrollIntoView({block:'start'}); });
    await pg.waitForTimeout(900);
    // zoom in further with the wheel over the climats
    const box=await pg.locator('#svgMap').boundingBox();
    await pg.mouse.move(box.x+box.width*0.5, box.y+box.height*0.5);
    for(let i=0;i<3;i++){ await pg.mouse.wheel(0,-300); await pg.waitForTimeout(150); }
    await pg.waitForTimeout(700);
    await pg.locator('.maprow').screenshot({path:'audit/rank-mapzoom-'+theme+'.png'});
    if(theme==='light'){
      await pg.evaluate(()=>{ const c=document.querySelector('#chassagne-montrachet .clim'); window.scrollTo({top:scrollY+c.getBoundingClientRect().top-110,behavior:'instant'}); });
      await pg.waitForTimeout(300); await pg.screenshot({path:'audit/rank-card-chassagne.png',fullPage:false});
      await pg.evaluate(()=>{ const c=document.querySelector('#chassagne-montrachet .rkfoot'); window.scrollTo({top:scrollY+c.getBoundingClientRect().top-700,behavior:'instant'}); });
      await pg.waitForTimeout(300); await pg.screenshot({path:'audit/rank-card-chassagne-foot.png',fullPage:false});
    }
    await pg.close();
  }
  await b.close();
})();
