const {chromium}=require('playwright'); const fs=require('fs');
const src=fs.readFileSync('audit/audittest.js','utf8');
const MICH=eval(src.match(/const MICH=(\[[\s\S]*?\]);/)[1]);
(async()=>{
  const b=await chromium.launch();
  async function load(f){ const p=await b.newPage(); await p.goto('file://'+process.cwd()+'/'+f); await p.waitForTimeout(700);
    const r=await p.evaluate(()=>({names:Object.keys(W), by:DATA.map(d=>[d.c,d.n,d.p.map(x=>x[0]+"·"+x[1])]), house:typeof HOUSE!=="undefined"?HOUSE:{}})); await p.close(); return r; }
  const o=await load('audit/atlas.v28.html'), n=await load('cote-dor-atlas.html');
  const miss=MICH.filter(m=>!o.names.some(x=>x.indexOf(m)>=0));
  console.log("MICHELIN missing in v28 ("+miss.length+"):", miss.join(", "));
  const os=new Set(o.names); const added=n.names.filter(x=>!os.has(x)); const ns=new Set(n.names); const gone=o.names.filter(x=>!ns.has(x));
  console.log("\nnames only in new:",added.length,"| names only in old:",gone.length, "\nGONE/RENAMED:", gone.join(" | "));
  const reg={}; n.by.forEach(([c,nm,p])=>{ p.forEach(s=>{ const name=s.split("·")[0]; if(!os.has(name)){ (reg[c]=reg[c]||new Set()).add(s+(n.house[name]?" ["+n.house[name]+"]":"")); } }); });
  Object.keys(reg).forEach(c=>console.log("\n== "+c+" ("+reg[c].size+")\n"+[...reg[c]].join(" | ")));
  console.log("\nHOUSE:",JSON.stringify(n.house));
  await b.close();
})();
