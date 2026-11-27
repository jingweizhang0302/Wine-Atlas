const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage();
  await p.goto('file://'+process.cwd()+'/cote-dor-atlas.html'); await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{
    const out={gc:{}, unmatched:[], n:RF.length};
    RF.forEach(f=>{ const d=mapSites[f.v], cl=CLIM[d.s]||{g:[],p:[]};
      let m;
      if(f.r==="g"){ m=cl.g.find(x=>x[0]===f.nm||x[0].indexOf(f.nm)===0||f.nm.indexOf(x[0])===0); (out.gc[d.s]=out.gc[d.s]||[]).push(f.nm+(m?" → "+m[0]:" → ??")); }
      else { m=cl.p.find(x=>x[0]===f.nm); if(!m) out.unmatched.push(d.s+"|"+f.nm); }
    });
    return out;
  });
  console.log(r.n); for(const k in r.gc) console.log(k+": "+r.gc[k].join(" ; "));
  console.log("UNMATCHED 1er ("+r.unmatched.length+"): "+r.unmatched.join(" ; "));
  await b.close();
})();
