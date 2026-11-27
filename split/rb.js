const {chromium}=require('playwright'), path=require('path');
(async()=>{ const b=await chromium.launch(); 
 for(const f of process.argv.slice(2)){ const p=await b.newPage({viewport:{width:1300,height:1100}});
 await p.goto('file://'+path.resolve(f)); await p.waitForTimeout(1800);
 console.log(f, await p.evaluate(()=>{ const r=document.getElementById('results'); return {hidden:r.hidden, html:r.innerHTML.slice(0,200), disp:getComputedStyle(r).display, h:r.getBoundingClientRect().height}; })); await p.close(); }
 await b.close(); })();
