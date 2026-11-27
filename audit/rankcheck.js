const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
  await p.goto('file://'+process.cwd()+'/cote-dor-atlas.html'); await p.waitForTimeout(1000);
  const r=await p.evaluate(()=>{
    const out={};
    out.unmatched=RF.filter(f=>!climRow(f)).map(f=>mapSites[f.v].s+"|"+f.nm);
    const q={}; document.querySelectorAll('#svgMap g.cellg').forEach(g=>{ const c=(g.getAttribute('class').match(/q\d/)||['none'])[0]; q[c]=(q[c]||0)+1; });
    out.q=q;
    out.bez=(()=>{ const f=RF.find(f=>/Clos de B/.test(f.nm)); return climRow(f)[0]; })();
    out.cc=(()=>{ const f=RF.find(f=>f.nm==="Corton-Charlemagne"); return climRow(f)[0]; })();
    out.cards=document.querySelectorAll('.vcard').length;
    out.rk=document.querySelectorAll('.rk').length; out.lists=document.querySelectorAll('ul.clist').length; out.li=document.querySelectorAll('ul.clist li').length;
    out.gev=[...document.querySelectorAll('#gevrey-chambertin .rk, #gevrey-chambertin ul.clist')].map(n=>n.classList.contains('rk')?'['+n.textContent+']':[...n.querySelectorAll('.cn')].map(x=>x.textContent).join(', ')).join('\n   ');
    return out;
  });
  console.log(JSON.stringify(r,null,1).replace(/\\n/g,'\n')); console.log('errors:',errs.filter(e=>!/fonts|ERR_|net::/.test(e)));
  await b.close();
})();
