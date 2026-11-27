const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1280,height:800}});
 await pg.goto('file://'+path.resolve('cote-dor-atlas.html')); await pg.waitForTimeout(900);
 const pos=()=>pg.evaluate(()=>({y:Math.round(scrollY),vTop:Math.round(document.getElementById('villages').getBoundingClientRect().top),first:(c=>c?[c.id,Math.round(c.getBoundingClientRect().top)]:null)(document.querySelector('#villages .vcard')),docH:document.documentElement.scrollHeight, kids:[...document.getElementById('villages').children].slice(0,3).map(k=>k.tagName+'.'+k.className+':'+Math.round(k.getBoundingClientRect().height))}));
 await pg.evaluate(()=>{const c=document.getElementById('volnay'); window.scrollTo({top:scrollY+c.getBoundingClientRect().top+100,behavior:'instant'});});
 await pg.waitForTimeout(200); console.log('in volnay',JSON.stringify(await pos()));
 await pg.click('#q'); await pg.keyboard.type('pommard',{delay:25});
 console.log('typed, t+0',JSON.stringify(await pos())); await pg.waitForTimeout(500); console.log('typed, t+500',JSON.stringify(await pos()));
 await pg.click('#qclear');
 console.log('cleared, t+0',JSON.stringify(await pos())); await pg.waitForTimeout(100); console.log('cleared, t+100',JSON.stringify(await pos())); await pg.waitForTimeout(600); console.log('cleared, t+700',JSON.stringify(await pos()));
 await b.close();
})();
