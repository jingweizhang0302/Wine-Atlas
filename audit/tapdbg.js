const {chromium,devices}=require('playwright'), path=require('path'), fs=require('fs');
(async()=>{
 const f=process.argv[2]; const body=fs.readFileSync(f,'utf8');
 fs.writeFileSync('audit/prev.html','<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style></head><body>'+body+'</body></html>');
 const b=await chromium.launch(); const ph=await b.newPage({...devices['Pixel 5']});
 await ph.goto('file://'+path.resolve('audit/prev.html')); await ph.waitForTimeout(1500);
 await ph.evaluate(()=>{ document.querySelector("#svgMap").scrollIntoView({block:"center"}); zoomTo(SIDX["gevrey-chambertin"],false); });
 await ph.waitForTimeout(800);
 const info=await ph.evaluate(()=>{
   const k=RF.findIndex(f=>mapSites[f.v].s==="gevrey-chambertin"&&f.nm==="Chambertin");
   const g=document.querySelector('g.cellg[data-ri="'+k+'"]'); const r=g.getBoundingClientRect();
   const cx=Math.round(r.left+r.width/2), cy=Math.round(r.top+r.height/2);
   const at=(x,y)=>{const el=document.elementFromPoint(x,y); const gg=el&&el.closest&&el.closest("[data-ri]"); return (el?el.tagName+"."+(el.getAttribute("class")||""):"null")+" -> "+(gg?RF[+gg.dataset.ri].nm:null);};
   window.__ev=[]; ["pointerdown","mouseover","click","focusin"].forEach(t=>document.querySelector("#svgMap").addEventListener(t,e=>{const gg=e.target.closest&&e.target.closest("[data-ri]"); window.__ev.push(t+": "+e.target.tagName+"."+(e.target.getAttribute("class")||"")+" -> "+(gg?RF[+gg.dataset.ri].nm:null));},true));
   return {cx,cy,rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],center:at(cx,cy), sy:Math.round(scrollY)};});
 console.log(f, JSON.stringify(info));
 await ph.touchscreen.tap(info.cx,info.cy); await ph.waitForTimeout(700);
 console.log(await ph.evaluate(()=>({ev:window.__ev, card:document.querySelector("#mapInfo h4").textContent, pinned:pinned!==null?RF[pinned].nm:null, sy:Math.round(scrollY)})));
 await b.close();
})();
