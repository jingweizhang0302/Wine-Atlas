const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1300,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html#tab=burgundy');await p.waitForTimeout(7000);
const fr=p.frames().find(x=>x.url().includes('burgundy.html'));
for(const reg of ['beaune','all']){
 const res=await fr.evaluate(async reg=>{
  const cvs=[...document.querySelectorAll('.osmcv')];
  const rec=[]; let on=true; const t0=performance.now();
  const f=()=>{ const v=svgMap.getAttribute('viewBox').split(' ').map(Number);
    const r=svgMap.getBoundingClientRect(), q=svgMap.parentNode.getBoundingClientRect();
    const sc=Math.min(r.width/v[2],r.height/v[3]);
    // the canvas maps its painted area R: we find it via data attributes stored on __osmCur
    const c=window.__osmCur&&__osmCur(); let err=null;
    if(c){ const X=r.left-q.left-svgMap.parentNode.clientLeft+(r.width-v[2]*sc)/2+(c.R[0]-v[0])*sc;
      const m=c.cv.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\) scale\(([\d.]+)\)/);
      err=m?Math.abs(+m[1]-X)+Math.abs(+m[3]*c.sc-sc)*100:null; }
    rec.push([Math.round(performance.now()-t0),v[2].toFixed(1),err==null?null:+err.toFixed(1)]);
    if(on) requestAnimationFrame(f); };
  requestAnimationFrame(f);
  document.querySelector('[data-cote="'+reg+'"]').click();
  await new Promise(r=>setTimeout(r,1200)); on=false;
  return rec;
 },reg);
 console.log(reg, JSON.stringify(res.slice(0,14)));
}
console.log(errs); await b.close();})();
