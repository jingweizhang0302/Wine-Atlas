const fs=require("fs");
const VIS=['marsannay','fixin','gevrey-chambertin','morey-saint-denis','chambolle-musigny','vougeot','vosne-romanee',
 'nuits-saint-georges','cote-de-nuits-villages','ladoix','aloxe-corton','pernand-vergelesses','savigny-les-beaune',
 'chorey-les-beaune','beaune','cote-de-beaune','pommard','volnay','monthelie','auxey-duresses','saint-romain',
 'meursault','blagny','puligny-montrachet','chassagne-montrachet','saint-aubin','santenay','maranges'];
const COM={'fixin':['fixin'],'gevrey-chambertin':['gevrey-chambertin'],'morey-st-denis':['morey-saint-denis'],
 'chambolle-musigny':['chambolle-musigny'],'vougeot':['vougeot'],'vosne-romanee':['vosne-romanee'],
 'nuits-st-georges':['nuits-saint-georges'],'ladoix':['ladoix'],'aloxe-corton':['aloxe-corton'],
 'pernand-vergelesses':['pernand-vergelesses'],'savigny':['savigny-les-beaune'],'savigny-les-beaune':['savigny-les-beaune'],
 'beaune':['beaune'],'pommard':['pommard'],'volnay':['volnay'],'monthelie':['monthelie'],'auxey-duresses':['auxey-duresses'],
 'meursault':['meursault','blagny'],'saint-aubin':['saint-aubin'],'puligny-montrachet':['puligny-montrachet'],
 'chassagne-montrachet':['chassagne-montrachet'],'santenay':['santenay'],'maranges':['maranges']};
const V2C={}; Object.keys(COM).forEach(c=>COM[c].forEach(v=>{(V2C[v]=V2C[v]||[]).push(c);}));
const names=[], db={};
function parse(txt){ let cur=null;
  for(const ln of txt.replace(/\n$/,"").split("\n")){
    if(ln.startsWith("@")){ ln.replace(/^@+/,"").split("|").forEach(n=>names.push(n)); continue; }
    if(ln.startsWith("#")){ cur=ln.slice(1); db[cur]=db[cur]||{}; continue; }
    const p=ln.split("\t"); if(p.length!==2) continue;
    db[cur][p[0]]=p[1].split(",").map(t=>{const q=t.split(":");return [parseInt(q[0],36), q[1]?+q[1]:null];});
  } }
parse(fs.readFileSync("prod/raw.txt","utf8")); parse(fs.readFileSync("prod/c2.txt","utf8"));
const base=s=>s.replace(/^(les|le|la|aux|au|en|des|du|de)-/,"");
function slug(s){ return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")
  .replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
function variants(nm){ const s=slug(nm); const v=new Set([s]);
  v.add(s.split("-").map(t=>t==="saint"?"st":t).join("-"));
  v.add(s.split("-").map(t=>t==="st"?"saint":t).join("-"));
  return [...v]; }
function look(vkey,nm,isGC){
  const parts=String(nm).split(/\s[–—-]\s/).map(x=>x.trim()).filter(Boolean);
  const cands=[nm].concat(parts.length>1?parts:[]);
  const vs=[]; cands.forEach(c=>variants(c).forEach(v=>{ if(vs.indexOf(v)<0) vs.push(v); }));
  const pools=[]; if(isGC && db.GC) pools.push(db.GC);
  (V2C[vkey]||[]).forEach(c=>{ if(db[c]) pools.push(db[c]); });
  if(!isGC && db.GC) pools.push(db.GC);
  const flat=x=>x.replace(/-/g,"");
  /* 1 exact */
  for(const pool of pools) for(const s of vs) if(pool[s]){ LOG.push([1,vkey,nm,s,pool===db.GC&&!isGC]); return pool[s]; }
  /* 2 hyphen-insensitive */
  for(const pool of pools){ const fs_=vs.map(flat);
    const k=Object.keys(pool).find(k=>fs_.indexOf(flat(k))>=0); if(k){ LOG.push([2,vkey,nm,k,pool===db.GC&&!isGC]); return pool[k]; } }
  /* 3 de-articled, hyphen-insensitive */
  for(const pool of pools){ const bs=vs.map(v=>flat(base(v)));
    const k=Object.keys(pool).find(k=>bs.indexOf(flat(base(k)))>=0); if(k){ LOG.push([3,vkey,nm,k,pool===db.GC&&!isGC]); return pool[k]; } }
  /* 4 containment on de-articled stems (>=7 chars) */
  for(const pool of pools){
    const bs=vs.map(v=>flat(base(v))).filter(x=>x.length>=7);
    const k=Object.keys(pool).find(k=>{ const fk=flat(base(k)); if(fk.length<7) return false;
      return bs.some(b=>fk===b||fk.indexOf(b)===0||b.indexOf(fk)===0); });
    if(k){ LOG.push([4,vkey,nm,k,pool===db.GC&&!isGC]); return pool[k]; } }
  return null;
}
const LOG=[]; const OUT={}; const miss=[]; let n=0;
// 1) CLIM listed climats
const CLIM=JSON.parse(fs.readFileSync("prod/clim.json","utf8"));
Object.keys(CLIM).forEach(v=>{
  (CLIM[v].g||[]).forEach(e=>{ const r=look(v,e[0],true); const k=v+"|"+e[0];
    if(r&&!OUT[k]){OUT[k]=r;n++;} else if(!r) miss.push("gc  "+v+" | "+e[0]); });
  (CLIM[v].p||[]).forEach(e=>{ const r=look(v,e[0],false); const k=v+"|"+e[0];
    if(r&&!OUT[k]){OUT[k]=r;n++;} else if(!r) miss.push("1er "+v+" | "+e[0]); });
});
// 2) RF polygon names (may differ from CLIM spelling)
const tsv=fs.readFileSync("climats.tsv","utf8").replace(/\n$/,"").split("\n");
const seen=new Set();
for(const ln of tsv){ const p=ln.split("\t"); if(p.length!==4) continue;
  const v=VIS[+p[0]], nm=p[2], k=v+"|"+nm; if(seen.has(k)) continue; seen.add(k);
  if(OUT[k]) continue;
  const r=look(v,nm,p[1]==="g"); if(r){OUT[k]=r;n++;} else miss.push("poly"+p[1]+" "+v+" | "+nm);
}
const final={}; Object.keys(OUT).forEach(k=>final[k]=OUT[k].map(r=>[names[r[0]],r[1]]));
console.log("keys",Object.keys(final).length,"unmatched",miss.length);



const c=[0,0,0,0,0]; LOG.forEach(l=>c[l[0]]++); console.log('by rule',c.slice(1));
console.log('\n-- premier cru matched into the GRAND CRU pool --'); LOG.filter(l=>l[4]).forEach(l=>console.log(' rule',l[0],l[1],'|',l[2],'=>',l[3]));
console.log('\n-- rule 3 (de-articled) --'); LOG.filter(l=>l[0]===3&&!l[4]).forEach(l=>console.log(' ',l[1],'|',l[2],'=>',l[3]));
console.log('\n-- rule 4 (containment) --'); LOG.filter(l=>l[0]===4&&!l[4]).forEach(l=>console.log(' ',l[1],'|',l[2],'=>',l[3]));
