/* the ha-per-map-unit ratio the full build derives from its grands crus; the split atlases
   reuse it, because the Chablis atlas has no grand cru with its own published area to derive it from */
const {chromium}=require('playwright'), path=require('path');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage(); await p.goto('file://'+path.resolve(process.argv[2])); await p.waitForTimeout(1200);
  console.log(await p.evaluate(()=>{ haInit(); return HAK; })); await b.close(); })();
