// usage: node audit/q.js '<js expression evaluated in page>'
const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage();
 await pg.goto('file://'+path.resolve(process.env.F||'cote-dor-atlas.html')); await pg.waitForTimeout(700);
 const r=await pg.evaluate(process.argv[2]);
 console.log(typeof r==='string'?r:JSON.stringify(r,null,1));
 await b.close();
})();
