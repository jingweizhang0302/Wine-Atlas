const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync(process.argv[2]||'cote-dor-atlas.html','utf8').split('\n');
const a=src.findIndex(l=>l.startsWith('const TIERS')), b=src.findIndex(l=>l.startsWith('const fmtHa'));
let code=src.slice(a,b).join('\n').replace(/^const (TIERS|BANDS|DATA|W|LEVELS|GEO|CLIM)\b/gm,'var $1');
const ctx={}; vm.createContext(ctx); vm.runInContext(code,ctx);
const {DATA,W,CLIM,TIERS}=ctx;
module.exports={DATA,W,CLIM,TIERS};
if(require.main===module){
  let out='';
  const regs={};
  for(const d of DATA){
    const cl=CLIM[d.s]||{g:[],p:[]};
    out+=`\n## ${d.n} [${d.s}] (${d.c}) ha=${d.ha.join('/')} pc=${d.pc} gc=${d.gc}\n`;
    out+=`  GC(${(cl.g||[]).length}): ${(cl.g||[]).map(x=>x[0]).join('; ')}\n`;
    out+=`  1er(${(cl.p||[]).length}): ${(cl.p||[]).map(x=>x[0]).join('; ')}\n`;
    if(cl.pn) out+=`  pn: ${cl.pn}\n`;
    out+=`  PRODUCERS(${d.p.length}): ${d.p.map(x=>x[0]+' ['+x[1]+']').join('; ')}\n`;
  }
  fs.writeFileSync('audit/villages.txt',out);
  let w='';
  for(const [k,v] of Object.entries(W)) w+=`${k}: ${v.map(x=>x[0]+'('+x[1]+')').join(', ')}\n`;
  fs.writeFileSync('audit/W.txt',w);
  const listed=new Set(); DATA.forEach(d=>d.p.forEach(p=>listed.add(p[0])));
  console.log('appellations',DATA.length,'W',Object.keys(W).length,'listed producers',listed.size);
  console.log('in W not listed:',Object.keys(W).filter(k=>!listed.has(k)).length,' listed not in W:',[...listed].filter(k=>!W[k]).length);
  console.log([...listed].filter(k=>!W[k]).join(' | '));
}
