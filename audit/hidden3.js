// which outlines can actually be clicked, measured in the real page with elementFromPoint
const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1400,height:1000}});
 const errs=[]; pg.on('pageerror',e=>errs.push(String(e)));
 await pg.goto('file://'+path.resolve(process.argv[2]||'cote-dor-atlas.html')); await pg.waitForTimeout(1200);
 const r=await pg.evaluate(()=>{
   const pip=(pt,ring)=>{ let c=false; for(let i=0,j=ring.length-1;i<ring.length;j=i++){ const a=ring[i],b=ring[j];
     if(((a[1]>pt[1])!==(b[1]>pt[1])) && (pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; };
   const inF=(pt,f)=>f.rings.some(r=>pip(pt,r));
   const order=[...document.querySelectorAll('#svgMap g.cellg')].map(g=>+g.dataset.ri); const pos={}; order.forEach((k,i)=>pos[k]=i);
   const out=[];
   RF.forEach((f,k)=>{
     let xs=[],ys=[]; f.rings.forEach(r=>r.forEach(p=>{xs.push(p[0]);ys.push(p[1]);}));
     const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
     let inside=0, visible=0; const cover={};
     for(let i=0;i<24;i++) for(let j=0;j<24;j++){ const pt=[x0+(x1-x0)*(i+.5)/24, y0+(y1-y0)*(j+.5)/24]; if(!inF(pt,f)) continue; inside++;
       let top=null; RF.forEach((g,m)=>{ if(m!==k && pos[m]>pos[k] && inF(pt,g)) top=m; });
       if(top===null) visible++; else cover[RF[top].nm]=(cover[RF[top].nm]||0)+1; }
     if(inside && visible/inside<0.25) out.push(mapSites[f.v].s+"|"+f.nm+" ("+Math.round(100*visible/inside)+"% visible; under "+Object.entries(cover).sort((a,b)=>b[1]-a[1]).slice(0,2).map(e=>e[0]).join(", ")+")"+(typeof sharedOutline==="function"&&sharedOutline(f).length?" [shared outline]":""));
   });
   return out;
 });
 console.log("mostly hidden: "+r.length); r.forEach(x=>console.log("  "+x)); console.log("errors:",errs);
 await b.close();
})();
