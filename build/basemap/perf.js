const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:900},deviceScaleFactor:2});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html#tab=burgundy');await p.waitForTimeout(7000);
const fr=p.frames().find(x=>x.url().includes('burgundy.html'));
console.log(await fr.evaluate(async()=>{
  const out={};
  const views={home:HOME.slice(),mid:[400,380,120,170],zoom:[455,430,40,55]};
  for(const k in views){ const v0=views[k]; vbCur=v0.slice(); applyVB(v0); await new Promise(r=>setTimeout(r,1200));
    const t0=performance.now(); const w=__osmRefresh; 
    let ts=[]; await new Promise(res=>{ let i=0; const f=t=>{ ts.push(t); const v=[v0[0]+i*v0[2]*0.004,v0[1]+i*v0[3]*0.003,v0[2],v0[3]]; vbCur=v; applyVB(v); if(++i<40) requestAnimationFrame(f); else requestAnimationFrame(t=>{ts.push(t);res();}); }; requestAnimationFrame(f); });
    const d=ts.slice(1).map((t,i)=>t-ts[i]).sort((a,b)=>a-b);
    let tz=[]; await new Promise(res=>{ let i=0; const f=t=>{ tz.push(t); const s=Math.pow(0.99,i); const v=[v0[0]+v0[2]*(1-s)/2,v0[1]+v0[3]*(1-s)/2,v0[2]*s,v0[3]*s]; vbCur=v; applyVB(v); if(++i<40) requestAnimationFrame(f); else requestAnimationFrame(t=>{tz.push(t);res();}); }; requestAnimationFrame(f); });
    const dz=tz.slice(1).map((t,i)=>t-tz[i]).sort((a,b)=>a-b);
    out[k]={pan_med:d[20].toFixed(1),pan_p90:d[36].toFixed(1),zoom_med:dz[20].toFixed(1),zoom_p90:dz[36].toFixed(1)};
  }
  return JSON.stringify(out)+' nodes '+document.querySelectorAll('#svgMap *').length+' img '+!!svgMap.querySelector('image.osmimg');
}));
console.log(errs);
await b.close();})();
