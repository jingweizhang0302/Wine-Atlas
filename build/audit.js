const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:950}});
const out={};
for(const tab of ['burgundy','chablis']){
await p.goto('http://localhost:8765/index.html#tab='+tab);await p.waitForTimeout(7000);
const f=p.frames().find(fr=>fr.url().includes(tab+'.html'));
out[tab]=await f.evaluate(()=>{const A=window.__osAudit, res=[];
 RF.forEach((x,k)=>{ const vk=mapSites[x.v].s, m=climRow(x), lv=x.r==='g'?'g':'p', cl=CLIM[vk]||{}, rows=(lv==='g'?cl.g:cl.p)||[], row=m?rows.find(r=>r[0]===m[0]):null;
   const pub=(lv==='g'&&row&&typeof row[1]==='number')?row[1]:(cl.ph&&lv==='p'&&row&&typeof row[1]==='number')?row[1]:null;
   const S=A.stripsFor(x); const tot=S?S.total:0; const T=TER.rf[k]; const outHa=T&&T[0]===x.nm?T[1]:null;
   let cov=null,npieces=0,empty=0,err=null;
   try{ const l=growers(x), ar=A.areaFor(x), G=A.stripGeom(x,l,ar);
     if(G){ const s=G.pieces.reduce((t,q)=>t+A.mpArea(q.mp),0)+A.mpArea(G.rest); cov=s/tot; npieces=G.pieces.length; empty=l.filter(g=>g.src==='rec'&&g.ha>0).length-new Set(G.pieces.map(q=>q.i)).size; } }catch(e){ err=String(e).slice(0,80); }
   res.push({k,v:vk,nm:x.nm,r:x.r,pub,outHa,cov,npieces,empty,err,shared:sharedOutline(x).length,kob:!!x.kob,approx:!!x.approx});
 }); return res;});
}
require('fs').writeFileSync('audit.json',JSON.stringify(out));
for(const tab in out){ const r=out[tab];
 const bad=r.filter(x=>x.cov!==null&&Math.abs(x.cov-1)>0.01), emp=r.filter(x=>x.empty>0), errs=r.filter(x=>x.err);
 const mis=r.filter(x=>x.pub&&x.outHa&&!x.shared&&Math.abs(x.outHa/x.pub-1)>0.25);
 console.log(tab,'climats',r.length,'with strips',r.filter(x=>x.cov!==null).length,'coverage off',bad.length,'holders w/o strip',emp.length,'errors',errs.length,'area mismatch >25%',mis.length,'of',r.filter(x=>x.pub&&x.outHa).length);
 bad.slice(0,10).forEach(x=>console.log('  cov',x.v,x.nm,x.cov.toFixed(3)));
 emp.slice(0,10).forEach(x=>console.log('  empty',x.v,x.nm,x.empty));
 errs.slice(0,5).forEach(x=>console.log('  err',x.v,x.nm,x.err));
 mis.forEach(x=>console.log('  area',x.v,x.r,x.nm,'outline',x.outHa,'published',x.pub,x.kob?'kob':'',x.approx?'approx':''));
}
await b.close();})();
