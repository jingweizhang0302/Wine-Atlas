const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:950}});
await p.goto('http://localhost:8765/index.html#tab=burgundy');await p.waitForTimeout(7000);
const f=p.frames().find(fr=>fr.url().includes('burgundy.html'));
const r=await f.evaluate(()=>{const A=window.__osAudit, cl=r=>r.concat([r[0]]), mp=x=>polygonClipping.union(...x.rings.map(r=>[cl(r)]));
 const T=k=>TER.rf[k][1], out=[];
 // pairwise overlaps among all climats, report > 0.5 ha
 const M=RF.map(mp), H=RF.map((x,k)=>{const a=A.mpArea(M[k]);return a>0?T(k)/a:0;});
 const bb=M.map(m=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;m.forEach(p=>p[0].forEach(q=>{x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);}));return [x0,y0,x1,y1];});
 for(let i=0;i<RF.length;i++)for(let j=i+1;j<RF.length;j++){const a=bb[i],c=bb[j]; if(a[2]<c[0]||c[2]<a[0]||a[3]<c[1]||c[3]<a[1]) continue;
   if(sharedOutline(RF[i]).includes(RF[j].nm)) continue;
   let o=0; try{o=A.mpArea(polygonClipping.intersection(M[i],M[j]))*H[i];}catch(e){}
   if(o>0.3) out.push([mapSites[RF[i].v].s,RF[i].nm,RF[i].r,T(i),'∩',mapSites[RF[j].v].s,RF[j].nm,RF[j].r,T(j),+o.toFixed(2)]);}
 return out;});
r.sort((a,b)=>b[9]-a[9]); r.forEach(x=>console.log(x.join(' | '))); console.log('pairs',r.length);
await b.close();})();
