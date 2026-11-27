const {chromium}=require('playwright'), path=require('path');
const D=require('./newdata.js');
(async()=>{
 const b=await chromium.launch(); const pg=await b.newPage();
 await pg.goto('file://'+path.resolve('cote-dor-atlas.html')); await pg.waitForTimeout(1000);
 const touched=Object.keys(D.wNew).concat(Object.keys(D.wEdit));
 const r=await pg.evaluate((touched)=>{
   const nr=x=>x.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g," ").trim();
   const strip=x=>nr(x).replace(/^(les|le|la|aux|au|en|des|du|de|ez|es|sur|l) /,"").replace(/s\b/g,"");
   const own={}; Object.keys(CLIMOWN).forEach(k=>{ const v=k.split("|")[0]; own[k]=new Set(CLIMOWN[k].map(r=>zName(REGOF.of(r[0],v)||r[0]))); });
   const gcKeys={}; Object.keys(CLIMOWN).forEach(k=>{const [v,n]=k.split("|"); const cl=CLIM[v]; if(cl&&cl.g.some(x=>x[0]===n)) gcKeys[strip(n)]=k;});
   const vill=DATA.map(d=>[nr(d.n.replace(" & Flagey-Échezeaux","")),d.s]).sort((a,b)=>b[0].length-a[0].length);
   const conf=[],unconf=[],noreg=[];
   touched.forEach(dom=>(W[dom]||[]).forEach(w=>{
     if(w[1]!=="g"&&w[1]!=="1") return;
     const name=String(w[0]).replace(/ M$/,"").replace(/ M \(/," ("); const z=zName(dom);
     let k=null;
     if(w[1]==="g"){
       let s=strip(name); if(s.indexOf("chabli ")===0) s=strip(s.slice(7));
       k=gcKeys[s]; if(!k){ const kk=Object.keys(gcKeys).filter(g=>s.indexOf(g)===0).sort((a,b)=>b.length-a.length)[0]; if(kk) k=gcKeys[kk]; }
       if(!k && /^(le )?corton|^chateau corton/.test(nr(name))) k="aloxe-corton|Corton";
     } else {
       const nn=nr(name); const v=vill.find(x=>nn.indexOf(x[0])===0);
       if(v){ const tail=strip(nn.slice(v[0].length).trim()); const keys=Object.keys(CLIMOWN).filter(k=>k.split("|")[0]===v[1]);
         k=keys.find(k=>strip(k.split("|")[1])===tail) || keys.find(k=>{const c=strip(k.split("|")[1]); return c.length>=5&&(tail.indexOf(c)>=0||c.indexOf(tail)>=0);}); }
     }
     if(!k){ noreg.push(dom+" :: "+w[0]); return; }
     (own[k].has(z)?conf:unconf).push(dom+" :: "+w[0]+"  ["+k+"]");
   }));
   return {conf:conf.length,unconf,noreg};
 },touched);
 console.log("confirmed by the register:",r.conf,"\nUNCONFIRMED ("+r.unconf.length+"):\n"+r.unconf.join("\n")+"\n\nNO REGISTER ENTRY FOR THAT CLIMAT ("+r.noreg.length+"):\n"+r.noreg.join("\n"));
 await b.close();
})();
