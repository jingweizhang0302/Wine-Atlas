const {chromium}=require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch();
for(const f of process.argv.slice(2)){ const p=await b.newPage({viewport:{width:1300,height:1000}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_/.test(m.text())) errs.push('console: '+m.text());});
 await p.goto('file://'+path.resolve(f)); await p.waitForTimeout(2000);
 const r=await p.evaluate(()=>({data:DATA.length, rf:RF.length, home:HOME.map(x=>+x.toFixed(1)), cards:document.querySelectorAll('.vcard').length, chips:[...document.querySelectorAll('[data-cote]')].map(c=>c.dataset.cote), title:document.title, h1:document.querySelector('h1').textContent}));
 console.log(f, JSON.stringify(r), errs.slice(0,5));
 await (await p.$('#svgMap')).screenshot({path:f.replace('.html','-map.png')}); await p.close(); }
await b.close();})();
