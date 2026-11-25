const {chromium}=require('playwright');
const places=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:900},deviceScaleFactor:1});
let n=0;
for(const pl of places){ const [tab,vk,nm]=pl.split('~');
 await p.goto('http://localhost:8765/index.html#tab='+tab+'&place=c~'+encodeURIComponent(vk)+'~'+encodeURIComponent(nm));
 await p.waitForTimeout(8000);
 const f=p.frames().find(fr=>fr.url().includes(tab+'.html'));
 await f.evaluate(()=>{ const l=document.querySelector('g.oslayer'); const bb=l.getBBox(); const pad=Math.max(bb.width,bb.height)*0.15;
   svgMap.setAttribute('viewBox',[bb.x-pad,bb.y-pad,bb.width+2*pad,bb.height+2*pad].join(' ')); try{ mapStrips(); }catch(e){} });
 await p.waitForTimeout(800);
 const el=await f.evaluateHandle(()=>svgMap);
 await el.screenshot({path:'reg/zoom'+(n++)+'.png'});
}
await b.close();})();
