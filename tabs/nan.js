const {chromium}=require("playwright"),http=require("http"),fs=require("fs"),path=require("path");
const dir=path.join(__dirname,"out");
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split("?")[0]); if(u==="/") u="/index.html"; fs.readFile(path.join(dir,u),(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{"content-type":"text/html"}); r.end(d); }); }).listen(8767);
(async()=>{ const b=await chromium.launch();
 for(const u of ["/burgundy.html","/index.html#tab=burgundy","/index.html#tab=wines"]){ const p=await b.newPage({viewport:{width:1200,height:850}}); const errs=[];
  p.on("console",m=>{ if(m.type()==="error"&&/NaN/.test(m.text())) errs.push(m.text().slice(0,60)); });
  await p.goto("http://localhost:8767"+u); await p.waitForTimeout(2500);
  if(u.endsWith("wines")){ await p.click("#t-burgundy"); await p.waitForTimeout(2500); }
  console.log(u,errs.length); await p.close(); }
 await b.close(); srv.close(); })();
