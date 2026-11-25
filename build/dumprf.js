const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:950}});
const out={};
for(const tab of ['burgundy','chablis']){
await p.goto('http://localhost:8765/index.html#tab='+tab);await p.waitForTimeout(7000);
const f=p.frames().find(fr=>fr.url().includes(tab+'.html'));
out[tab]=await f.evaluate(()=>{ const res=[];
 RF.forEach((x,k)=>{ const vk=mapSites[x.v].s, m=climRow(x); let gl=[]; try{ gl=growers(x).map(g=>[g.n,g.ha==null?null:+g.ha,g.src||'']); }catch(e){}
   let ar=null; try{ ar=window.__osAudit.areaFor(x); }catch(e){}
   res.push({k,vk,nm:x.nm,cn:m?m[0]:x.nm,r:x.r,rings:x.rings,gl,area:ar}); });
 return {rf:res, P:Object.values(PARC).map(p=>({s:p.s,climat:p.climat,nm:p.nm,owner:p.owner,ha:p.ha}))}; });
}
require('fs').writeFileSync('reg/rfdump.json',JSON.stringify(out));
console.log(out.burgundy.rf.length,out.chablis.rf.length);
await b.close();})();
