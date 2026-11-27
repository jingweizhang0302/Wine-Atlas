const {chromium}=require('playwright'), path=require('path');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:1100}});
 await p.goto('file://'+path.resolve('split/out/chablis.html')); await p.waitForTimeout(1800);
 await p.evaluate(()=>{ zoomTo(SIDX["chablis"],false); document.getElementById("svgMap").scrollIntoView({block:"center"}); }); await p.waitForTimeout(800);
 await (await p.$('.maprow')).screenshot({path:'split/out/ch-zoom.png'});
 await p.evaluate(()=>{ window.scrollTo(0,0); }); await p.waitForTimeout(300); await p.screenshot({path:'split/out/ch-top.png'});
 await b.close(); })();
