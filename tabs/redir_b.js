const {chromium}=require("playwright"),http=require("http"),fs=require("fs"),path=require("path");
const dir=process.env.OUTDIR||path.join(__dirname,"out");
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split("?")[0]); if(u==="/") u="/index.html"; fs.readFile(path.join(dir,u),(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{"content-type":"text/html"}); r.end(d); }); }).listen(8769);
(async()=>{ const b=await chromium.launch(); const p=await b.newPage();
 for(const u of ["/burgundy.html","/wines.html","/index.html#tab=chablis"]){ await p.goto("http://localhost:8769"+u); await p.waitForTimeout(2500);
  console.log(u,"->",p.url().replace("http://localhost:8769",""), await p.$$eval("nav [data-tab]",e=>e.map(x=>x.textContent+(x.getAttribute("aria-selected")==="true"?"*":"")).join(",")), p.frames().length); }
 await b.close(); srv.close(); })();
