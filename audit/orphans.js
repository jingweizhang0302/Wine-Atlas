const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage();
  await p.goto('file://'+process.cwd()+'/cote-dor-atlas.html'); await p.waitForTimeout(900);
  const r=await p.evaluate(()=>{
    const out={orph:{}, empty:{}};
    const byV={}; Object.keys(CLIMOWN).forEach(k=>{ const i=k.indexOf("|"); (byV[k.slice(0,i)]=byV[k.slice(0,i)]||[]).push(k.slice(i+1)); });
    DATA.forEach(d=>{ const cl=CLIM[d.s]; if(!cl) return; const names=[].concat((cl.g||[]).map(x=>x[0]),(cl.p||[]).map(x=>x[0]));
      const keys=byV[d.s]||[];
      const orph=keys.filter(k=>!names.includes(k)).map(k=>k+" ("+CLIMOWN[d.s+"|"+k].length+")");
      const empty=names.filter(n=>!growersFor(d.s,n).length);
      if(orph.length) out.orph[d.s]=orph; if(empty.length) out.empty[d.s]=empty;
    });
    out.otherV=Object.keys(byV).filter(v=>!CLIM[v]);
    return out;
  });
  for(const v in r.orph) console.log("ORPHAN KEYS "+v+": "+r.orph[v].join(" | ")+"\n   EMPTY ROWS: "+(r.empty[v]||[]).join(" | "));
  console.log("\nvillages with empties but no orphans:"); for(const v in r.empty) if(!r.orph[v]) console.log("  "+v+": "+r.empty[v].length);
  console.log("keys under unknown villages:", r.otherV);
  await b.close();
})();
