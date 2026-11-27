const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:950}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
for(const tab of ['burgundy','chablis']){
await p.goto('http://localhost:8765/index.html#tab='+tab);await p.waitForTimeout(7000);
const f=p.frames().find(fr=>fr.url().includes(tab+'.html'));
const r=await f.evaluate(()=>{const A=window.__osAudit; let reg=0,sch=0,none=0,err=[],over=[],cov=[],fail=0;
 RF.forEach((x,k)=>{ try{ const Rg=A.regFor(x); const h=prodBlock(x,true);
   if(Rg){ reg++; if(h.indexOf('Who owns which plot')<0 && growers(x).length) fail++; const S=A.stripsFor(x); const a=Rg.items.reduce((t,q)=>t+A.mpArea(q.mp),0);
     if(S){ const c=a/S.total; cov.push(c); if(c>1.02) over.push(x.nm+' '+c.toFixed(2)); } }
   else if(h.indexOf('Who holds which share')>=0) sch++; else none++;
 }catch(e){ err.push(x.nm+': '+String(e).slice(0,80)); } });
 cov.sort((a,b)=>a-b); return {n:RF.length,reg,sch,none,fail,err:err.slice(0,5),over:over.slice(0,8),med:cov[cov.length>>1]}; });
console.log(tab,JSON.stringify(r));
}
console.log('errors',errs);await b.close();})();
