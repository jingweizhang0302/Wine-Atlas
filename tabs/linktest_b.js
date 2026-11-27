const {chromium}=require("playwright"),http=require("http"),fs=require("fs"),path=require("path");
const dir=process.env.OUTDIR||path.join(__dirname,"out");
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split("?")[0]); if(u==="/") u="/index.html"; fs.readFile(path.join(dir,u),(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{"content-type":"text/html"}); r.end(d); }); }).listen(8770);
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1280,height:900}}); const p=await ctx.newPage(); let pops=0; ctx.on("page",()=>pops++);
 let navs=0; p.on("framenavigated",f=>{ if(f!==p.mainFrame()) navs++; });
 await p.goto("http://localhost:8770/#tab=burgundy"); await p.waitForTimeout(3000); const n0=navs;
 const bf=p.frame({url:/burgundy\.html/});
 // click a village link in a card, then a climat in the list, then a map climat
 const a=await bf.$('a[href^="#"]:not([href^="#tab"])'); await a.click(); await p.waitForTimeout(500);
 const c=await bf.$('#villages .clist button.cx'); await c.click(); await p.waitForTimeout(500);
 await bf.evaluate(()=>{ const i=RF.findIndex(f=>/Beaux Monts/.test(f.nm)); infoClimat(RF[i]); }); 
 const vl=await bf.$('.mi-vlink'); if(vl){ await vl.click(); await p.waitForTimeout(500); }
 // outside link still opens
 await bf.evaluate(()=>window.__openProducer("Domaine Georges Roumier")); await p.waitForTimeout(300);
 await bf.click("#dwBody .wl-ws"); await p.waitForTimeout(800);
 console.log("frame navs after load",navs-n0,"popups",pops); await b.close(); srv.close(); })();
