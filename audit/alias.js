const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage(); const errs=[];
 pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file://'+path.resolve('cote-dor-atlas.html')); await pg.waitForTimeout(1200);
 const r=await pg.evaluate(()=>{
   const names=[...new Set(Object.values(CLIMOWN).flat().map(r=>r[0]))];
   const lens=Object.values(CLIMOWN).map(l=>l.length);
   const tok=x=>x.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9-]+/g," ").trim().split(/\s+/)
     .filter(t=>t&&!/^(domaine|domaines|maison|chateau|dom|pere|fils|et|fille|filles|freres|frere|soeur|de|du|des|la|le|les|d|l)$/.test(t));
   const wn=Object.keys(W).map(d=>({d,t:tok(d)}));
   const auto=[], cand=[];
   names.forEach(n=>{
     const r=REGOF.of(n);
     if(r){ if(zName(r)!==zName(n)) auto.push(n+"  =>  "+r); return; }
     const t=tok(n); if(!t.length) return;
     const last=t[t.length-1];
     const m=wn.filter(w=>{ const wl=w.t[w.t.length-1]; if(wl!==last) return false;
        const inter=t.filter(x=>w.t.indexOf(x)>=0).length; return inter>=Math.min(t.length,w.t.length); });
     if(m.length) cand.push(n+"  ??  "+m.map(x=>x.d).join(" | "));
   });
   return {rows:lens.reduce((a,b)=>a+b,0), keys:lens.length, max:Math.max(...lens), over10:lens.filter(x=>x>10).length, distinct:names.length, auto, cand};
 });
 console.log('errors:',errs); console.log(JSON.stringify({rows:r.rows,keys:r.keys,max:r.max,over10:r.over10,distinct:r.distinct}));
 console.log('\n== AUTO-MERGED ('+r.auto.length+') =='); console.log(r.auto.join('\n'));
 console.log('\n== UNRESOLVED BUT SIMILAR ('+r.cand.length+') =='); console.log(r.cand.join('\n'));
 await b.close();
})();
