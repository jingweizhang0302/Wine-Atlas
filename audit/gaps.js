const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const opt of [{viewport:{width:1280,height:900}},{...devices['Pixel 5']}]){const c=await b.newContext(opt);const p=await c.newPage();
await p.goto('file://'+process.cwd()+'/foldpreview.html');await p.waitForTimeout(1500);
for(const fold of [false,true]){ if(fold) await p.evaluate(()=>document.querySelectorAll('.fold').forEach(b=>b.click()));
console.log(JSON.stringify(await p.evaluate(()=>{const k=[...document.querySelector('main').children].filter(e=>e.getBoundingClientRect().height>0);
 const out=k.map((e,i)=>(e.id||e.className||e.tagName)+(i?":gap "+Math.round(e.getBoundingClientRect().top-k[i-1].getBoundingClientRect().bottom):"")+" pad "+getComputedStyle(e).paddingTop+"/"+getComputedStyle(e).paddingBottom);
 const v=[...document.querySelectorAll('#villages > *')].slice(0,6).map((e,i,a)=>e.className+(i?":gap "+Math.round(e.getBoundingClientRect().top-a[i-1].getBoundingClientRect().bottom):""));
 const cards=[...document.querySelectorAll('#villages .villages')][0]; const cs=[...cards.children].slice(0,3).map((e,i,a)=>i?Math.round(e.getBoundingClientRect().top-a[i-1].getBoundingClientRect().bottom):0);
 return {out,v,cs};})));}
await c.close();}
await b.close();})();
