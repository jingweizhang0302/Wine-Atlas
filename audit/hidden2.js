const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1280,height:900}});
 await pg.goto('file://'+path.resolve('cote-dor-atlas.html')); await pg.waitForTimeout(1200);
 const r=await pg.evaluate(()=>{
   const pip=(pt,ring)=>{ let c=false; for(let i=0,j=ring.length-1;i<ring.length;j=i++){ const a=ring[i],b=ring[j];
     if(((a[1]>pt[1])!==(b[1]>pt[1])) && (pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; };
   const inF=(pt,f)=>f.rings.some(r=>pip(pt,r));
   const area=f=>f.rings.reduce((s,r)=>{ let a=0; for(let i=0,j=r.length-1;i<r.length;j=i++) a+=(r[j][0]+r[i][0])*(r[j][1]-r[i][1]); return s+Math.abs(a/2); },0);
   const A=RF.map(area), T=RF.map(f=>{const r=featRank(f); return r?r.t:3;}), I=RF.map(f=>{const r=featRank(f); return r?r.i:0;});
   const order=RF.map((f,k)=>k).sort((p,q)=> (Math.abs(A[q]-A[p])>1e-6 ? A[q]-A[p] : (T[p]-T[q]) || (I[q]-I[p]) || ((RF[p].r==="g")-(RF[q].r==="g")) || p-q));
   const pos={}; order.forEach((k,i)=>pos[k]=i);
   const out=[]; const same={};
   RF.forEach((f,k)=>{
     let xs=[],ys=[]; f.rings.forEach(r=>r.forEach(p=>{xs.push(p[0]);ys.push(p[1]);}));
     const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
     let inside=0, visible=0; const cover={};
     for(let i=0;i<24;i++) for(let j=0;j<24;j++){ const pt=[x0+(x1-x0)*(i+.5)/24, y0+(y1-y0)*(j+.5)/24]; if(!inF(pt,f)) continue; inside++;
       let top=null; RF.forEach((g,m)=>{ if(m!==k && pos[m]>pos[k] && inF(pt,g)) top=m; });
       if(top===null) visible++; else cover[RF[top].nm]=(cover[RF[top].nm]||0)+1; }
     if(inside && visible/inside<0.25) out.push({v:mapSites[f.v].s,nm:f.nm,r:f.r,t:T[k],vis:Math.round(100*visible/inside),area:+A[k].toFixed(3),by:Object.entries(cover).sort((a,b)=>b[1]-a[1]).slice(0,3).map(e=>e[0]+":"+e[1])});
   });
   return {out, keys:Object.keys(RF[0])};
 });
 console.log("feature keys:",r.keys.join(","));
 console.log("MOSTLY HIDDEN under area-desc order ("+r.out.length+"):"); r.out.forEach(o=>console.log(" ",o.v,"|",o.nm,o.r,"rank",o.t,"visible",o.vis+"%","area",o.area,"covered by",o.by.join(", ")));
 await b.close();
})();
