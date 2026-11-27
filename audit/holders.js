const {chromium}=require('playwright'), path=require('path'), fs=require('fs');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage();
 await pg.goto('file://'+path.resolve(process.argv[2]||'cote-dor-atlas.html')); await pg.waitForTimeout(900);
 const res=await pg.evaluate(()=>{
   const out={};
   DATA.forEach(d=>{
     const cl=CLIM[d.s]; if(!cl) return;
     const cur=new Set(d.p.map(x=>zName(x[0])));
     const m={};
     const add=(lv,c)=>growersFor(d.s,c[0]).forEach(g=>{
       const k=g.n; const e=m[k]=m[k]||{n:k,ha:0,gc:[],pc:[],reg:g.reg,listed:cur.has(zName(k))};
       e.ha+=g.ha||0; (lv==='g'?e.gc:e.pc).push(c[0]+(g.ha!=null?' '+g.ha:''));
     });
     (cl.g||[]).forEach(c=>add('g',c)); (cl.p||[]).forEach(c=>add('1',c));
     out[d.s]=Object.values(m);
   });
   return out;
 });
 let txt='';
 for(const [s,list] of Object.entries(res)){
   const miss=list.filter(e=>!e.listed).sort((a,b)=>(b.gc.length*3+b.ha)-(a.gc.length*3+a.ha));
   txt+=`\n## ${s}: ${list.length} holders, ${list.filter(e=>e.listed).length} curated-here, ${miss.length} not listed here\n`;
   miss.slice(0,28).forEach(e=>{ txt+=`  ${e.reg?'[W] ':'    '}${e.n} — ${e.ha.toFixed(2)} ha`+(e.gc.length?` | GC: ${e.gc.join('; ')}`:'')+(e.pc.length?` | 1er(${e.pc.length}): ${e.pc.slice(0,6).join('; ')}`:'')+'\n'; });
 }
 fs.writeFileSync('audit/holders.txt',txt); console.log(txt.length);
 await b.close();
})();
