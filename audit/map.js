/* Rebuild the atlas-key -> source-id mapping, then attach the entries the first relay
   truncated (the source shows ten owners and hides the rest behind "Show more"). */
const fs=require("fs");
const COM={'fixin':['fixin'],'gevrey-chambertin':['gevrey-chambertin'],'morey-st-denis':['morey-saint-denis'],
 'chambolle-musigny':['chambolle-musigny'],'vougeot':['vougeot'],'vosne-romanee':['vosne-romanee'],
 'nuits-st-georges':['nuits-saint-georges'],'ladoix':['ladoix'],'aloxe-corton':['aloxe-corton'],
 'pernand-vergelesses':['pernand-vergelesses'],'savigny':['savigny-les-beaune'],'savigny-les-beaune':['savigny-les-beaune'],
 'beaune':['beaune'],'pommard':['pommard'],'volnay':['volnay'],'monthelie':['monthelie'],'auxey-duresses':['auxey-duresses'],
 'meursault':['meursault','blagny'],'saint-aubin':['saint-aubin'],'puligny-montrachet':['puligny-montrachet'],
 'chassagne-montrachet':['chassagne-montrachet'],'santenay':['santenay'],'maranges':['maranges']};
const V2C={}; Object.keys(COM).forEach(c=>COM[c].forEach(v=>{(V2C[v]=V2C[v]||[]).push(c);}));
const db={};
function parse(txt){ let cur=null;
  for(const ln of txt.replace(/\n$/,"").split("\n")){
    if(ln.startsWith("@")) continue;
    if(ln.startsWith("#")){ cur=ln.slice(1); db[cur]=db[cur]||{}; continue; }
    const p=ln.split("\t"); if(p.length!==2) continue; db[cur][p[0]]=1; } }
parse(fs.readFileSync("prod/raw.txt","utf8")); parse(fs.readFileSync("prod/c2.txt","utf8"));
const base=s=>s.replace(/^(les|le|la|aux|au|en|des|du|de)-/,"");
function slug(s){ return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")
  .replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
function variants(nm){ const s=slug(nm); const v=new Set([s]);
  v.add(s.split("-").map(t=>t==="saint"?"st":t).join("-")); v.add(s.split("-").map(t=>t==="st"?"saint":t).join("-")); return [...v]; }
function look(vkey,nm,isGC){
  const parts=String(nm).split(/\s[–—-]\s/).map(x=>x.trim()).filter(Boolean);
  const cands=[nm].concat(parts.length>1?parts:[]);
  const vs=[]; cands.forEach(c=>variants(c).forEach(v=>{ if(vs.indexOf(v)<0) vs.push(v); }));
  const pools=[]; if(isGC && db.GC) pools.push(["GC",db.GC]);
  (V2C[vkey]||[]).forEach(c=>{ if(db[c]) pools.push([c,db[c]]); });
  /* NOTE: the first build also fell back to the grand cru pool for premier crus, which let
     "La Chapelle" in Auxey and Chassagne inherit Chapelle-Chambertin's owners. Not here. */
  const flat=x=>x.replace(/-/g,"");
  for(const [pn,pool] of pools) for(const s of vs) if(pool[s]) return [pn,s];
  for(const [pn,pool] of pools){ const fs_=vs.map(flat); const k=Object.keys(pool).find(k=>fs_.indexOf(flat(k))>=0); if(k) return [pn,k]; }
  for(const [pn,pool] of pools){ const bs=vs.map(v=>flat(base(v))); const k=Object.keys(pool).find(k=>bs.indexOf(flat(base(k)))>=0); if(k) return [pn,k]; }
  for(const [pn,pool] of pools){ const bs=vs.map(v=>flat(base(v))).filter(x=>x.length>=7);
    const k=Object.keys(pool).find(k=>{ const fk=flat(base(k)); if(fk.length<7) return false; return bs.some(b=>fk===b||fk.indexOf(b)===0||b.indexOf(fk)===0); });
    if(k) return [pn,k]; }
  return null;
}
const VIS=['marsannay','fixin','gevrey-chambertin','morey-saint-denis','chambolle-musigny','vougeot','vosne-romanee',
 'nuits-saint-georges','cote-de-nuits-villages','ladoix','aloxe-corton','pernand-vergelesses','savigny-les-beaune',
 'chorey-les-beaune','beaune','cote-de-beaune','pommard','volnay','monthelie','auxey-duresses','saint-romain',
 'meursault','blagny','puligny-montrachet','chassagne-montrachet','saint-aubin','santenay','maranges'];
const CLIM=JSON.parse(fs.readFileSync("prod/clim.json","utf8"));
const K2ID={};   /* atlas key -> source id */
const put=(k,r)=>{ if(r && !K2ID[k]) K2ID[k]= r[0]==="GC" ? r[1] : r[1]+"-"+r[0]; };
Object.keys(CLIM).forEach(v=>{
  (CLIM[v].g||[]).forEach(e=>put(v+"|"+e[0],look(v,e[0],true)));
  (CLIM[v].p||[]).forEach(e=>put(v+"|"+e[0],look(v,e[0],false))); });
for(const ln of fs.readFileSync("climats.tsv","utf8").replace(/\n$/,"").split("\n")){ const p=ln.split("\t"); if(p.length!==4) continue;
  put(VIS[+p[0]]+"|"+p[2], look(VIS[+p[0]],p[2],p[1]==="g")); }
/* the newer regions were keyed by display name; their source id is slug(name)-section */
let sec=null; for(const ln of fs.readFileSync("prod/bg-growers.txt","utf8").split("\n")){
  if(ln[0]==="@") continue; if(ln[0]==="#"){ sec=ln.slice(1); continue; }
  const t=ln.indexOf("\t"); if(t<0) continue; const nm=ln.slice(0,t); K2ID[sec+"|"+nm]=slug(nm)+"-"+sec; }
/* tails */
const T=fs.readFileSync("prod/tails.txt","utf8").split("\n"); const tnames=T[0].slice(1).split("|");
const tails={}; T.slice(1).forEach(l=>{ const [id,e]=l.split("\t"); tails[id]=e; });
const byId={}; Object.keys(K2ID).forEach(k=>{ (byId[K2ID[k]]=byId[K2ID[k]]||[]).push(k); });
const unmatched=Object.keys(tails).filter(id=>!byId[id]);
console.log("atlas keys mapped:",Object.keys(K2ID).length,"| tail ids:",Object.keys(tails).length,"| unmatched tail ids:",unmatched.length, unmatched.join(", "));
module.exports={K2ID,byId,tails,tnames};
if(require.main===module){
  /* OWNRAW3: same format as the other raw blocks, keyed by atlas village and climat name */
  const bySec={}; Object.keys(tails).forEach(id=>(byId[id]||[]).forEach(k=>{ const [v,n]=k.split("|"); (bySec[v]=bySec[v]||[]).push(n+"\t"+tails[id]); }));
  let out="@"+tnames.join("|"); Object.keys(bySec).forEach(v=>{ out+="\n#"+v+"\n"+bySec[v].join("\n"); });
  fs.writeFileSync("prod/own3.enc",out);
  console.log("own3.enc",out.length,"chars; sections",Object.keys(bySec).length,"; keys",Object.values(bySec).reduce((a,b)=>a+b.length,0));
  fs.writeFileSync("prod/k2id.json",JSON.stringify(K2ID));
}
