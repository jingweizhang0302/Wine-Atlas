const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage();
  await p.goto('file://'+process.cwd()+'/'+(process.argv[2]||'cote-dor-atlas.html'));
  await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{
    const out={};
    const names=new Set(); Object.values(CLIMOWN).forEach(a=>a.forEach(x=>names.add(x[0]||x.n)));
    out.distinctRegisterNames=names.size;
    out.sampleRow=JSON.stringify(Object.values(CLIMOWN)[0][0]);
    out.wines=Object.values(W).reduce((s,a)=>s+(a?a.length:0),0);
    out.drop=typeof CLIMFIX_DROP!=="undefined"?(Array.isArray(CLIMFIX_DROP)?CLIMFIX_DROP.length:Object.keys(CLIMFIX_DROP).length):null;
    out.move=typeof CLIMFIX_MOVE!=="undefined"?(Array.isArray(CLIMFIX_MOVE)?CLIMFIX_MOVE.length:Object.keys(CLIMFIX_MOVE).length):null;
    out.alias=typeof ALIAS!=="undefined"?Object.keys(ALIAS).length:null;
    out.clim={}; ["chablis","rully","mercurey","givry","montagny","pouilly-fuisse"].forEach(k=>{ const c=CLIM[k]; out.clim[k]=c?[(c.g||[]).length,(c.p||[]).length]:null; });
    out.header=document.querySelector('.vcard')?null:null;
    // growers the search index knows
    out.pcTotal=DATA.reduce((s,d)=>s+(d.pc||0),0); out.gcTotal=DATA.reduce((s,d)=>s+(d.gc||0),0);
    return out;
  });
  console.log(JSON.stringify(r,null,1));
  await b.close();
})();
