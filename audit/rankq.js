const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage();
  await p.goto('file://'+process.cwd()+'/cote-dor-atlas.html'); await p.waitForTimeout(900);
  const r=await p.evaluate(()=>{
    const out={zeroWithGrowers:[], topNoGrowers:[], counts:{}};
    DATA.forEach(d=>{ const cl=CLIM[d.s]; if(!cl) return; ["g","p"].forEach(lv=>{ (cl[lv]||[]).forEach(x=>{
      const rk=rankOf(d.s,lv,x[0]); if(!rk) return; const n=growersFor(d.s,x[0]).length;
      out.counts[rk.t]=(out.counts[rk.t]||0)+1;
      if(rk.t===0&&n>=2) out.zeroWithGrowers.push(d.s+"|"+x[0]+" ("+n+")");
      if(rk.t===1&&n>=12) out.zeroWithGrowers.push("T1 "+d.s+"|"+x[0]+" ("+n+")");
      if(rk.t>=2&&n===0) out.topNoGrowers.push(d.s+"|"+x[0]+" r"+rk.t);
    }); }); });
    return out;
  });
  console.log(JSON.stringify(r.counts)); console.log("UNRANKED/3rd WITH GROWERS:\n "+r.zeroWithGrowers.join("\n ")); console.log("RANK 2-3 WITH NO GROWER ("+r.topNoGrowers.length+"):\n "+r.topNoGrowers.join("; "));
  await b.close();
})();
