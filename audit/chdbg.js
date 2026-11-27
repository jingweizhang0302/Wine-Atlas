const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1280,height:900}});
 await pg.goto('file://'+path.resolve('rankpreview.html')); await pg.waitForTimeout(1200);
 await pg.evaluate(()=>{ zoomTo(SIDX['gevrey-chambertin']); document.getElementById('map').scrollIntoView({block:'start'}); });
 await pg.waitForTimeout(900);
 const r=await pg.evaluate(()=>{
   const g=[...document.querySelectorAll('#svgMap g.cellg')].find(g=>RF[+g.dataset.ri].nm==="Charmes-Chambertin");
   const r0=g.getBoundingClientRect(); window.scrollBy({top:r0.top+r0.height/2-innerHeight*0.55,behavior:'instant'});
   const r=g.getBoundingClientRect(); const seen={};
   for(let i=1;i<12;i++) for(let j=1;j<12;j++){ const x=r.left+r.width*i/12, y=r.top+r.height*j/12; const e=document.elementFromPoint(x,y);
     const c=e&&e.closest('g.cellg'); const k=c?RF[+c.dataset.ri].nm:(e?e.tagName+'.'+(e.getAttribute('class')||''):'null'); seen[k]=(seen[k]||0)+1; }
   return {rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],vh:innerHeight,seen};
 });
 console.log(JSON.stringify(r));
 await b.close();
})();
