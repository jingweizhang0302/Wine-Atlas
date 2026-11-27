const {chromium,devices}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch();
 for(const [name,opt] of [['desk',{viewport:{width:1280,height:800},deviceScaleFactor:1}],['phone',{...devices['Pixel 5']}]]){
   const ctx=await b.newContext(opt); const pg=await ctx.newPage(); await pg.goto('file://'+path.resolve('staypreview.html')); await pg.waitForTimeout(1200);
   await pg.evaluate(()=>{const c=document.getElementById('vougeot'); window.scrollTo({top:scrollY+c.getBoundingClientRect().top-60,behavior:'instant'});}); await pg.waitForTimeout(300);
   if(opt.hasTouch) await pg.tap('#q'); else await pg.click('#q');
   await pg.keyboard.type('montmains',{delay:25}); await pg.waitForTimeout(500);
   await pg.screenshot({path:'audit/stay-'+name+'.png'});
   await ctx.close();
 }
 await b.close();
})();
