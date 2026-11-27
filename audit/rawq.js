const fs=require("fs");
const names=[], db={};
function parse(txt){ let cur=null;
  for(const ln of txt.replace(/\n$/,"").split("\n")){
    if(ln.startsWith("@")){ ln.replace(/^@+/,"").split("|").forEach(n=>names.push(n)); continue; }
    if(ln.startsWith("#")){ cur=ln.slice(1); db[cur]=db[cur]||{}; continue; }
    const p=ln.split("\t"); if(p.length!==2) continue;
    db[cur][p[0]]=p[1].split(",").map(t=>{const q=t.split(":");return [names[parseInt(q[0],36)], q[1]?+q[1]:null];});
  } }
parse(fs.readFileSync("prod/raw.txt","utf8")); parse(fs.readFileSync("prod/c2.txt","utf8"));
module.exports={db,names};
if(require.main===module){
  console.log('communes:',Object.keys(db).map(k=>k+'('+Object.keys(db[k]).length+')').join(' '));
  const want=process.argv.slice(2);
  for(const c of Object.keys(db)) for(const s of Object.keys(db[c])) if(want.some(w=>s.indexOf(w)>=0))
    console.log(`\n[${c}] ${s}: `+db[c][s].map(r=>r[0]+(r[1]!=null?' '+r[1]:'')).join('; '));
}
