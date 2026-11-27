const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const pats=process.argv.slice(2);
 const b=await chromium.launch(); const pg=await b.newPage();
 await pg.goto('file://'+path.resolve(process.env.F||'cote-dor-atlas.html')); await pg.waitForTimeout(700);
 const r=await pg.evaluate((pats)=>{
   const f=s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
   const by={};
   Object.keys(CLIMOWN).forEach(k=>{const [v,n]=k.split("|"); const cl=CLIM[v]||{g:[]}; const isG=(cl.g||[]).some(x=>x[0]===n);
     CLIMOWN[k].forEach(r=>{ (by[r[0]]=by[r[0]]||[]).push((isG?"GC ":"")+n+" ["+v.slice(0,6)+"]"+(r[1]!=null?" "+r[1]:"")); });});
   const out=[];
   pats.forEach(p=>{ const hits=Object.keys(by).filter(n=>f(n).indexOf(f(p))>=0);
     if(!hits.length) out.push("?? "+p+": not in register");
     hits.forEach(n=>out.push(n+": "+[...new Set(by[n])].join("; "))); });
   return out.join("\n");
 },pats);
 console.log(r); await b.close();
})();
