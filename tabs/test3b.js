const {chromium}=require("playwright"),http=require("http"),fs=require("fs"),path=require("path");
const dir=process.env.OUTDIR||path.join(__dirname,"out");
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split("?")[0]); if(u==="/") u="/index.html"; fs.readFile(path.join(dir,u),(e,d)=>{ if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{"content-type":"text/html; charset=utf-8"}); r.end(d); }); }).listen(8772);
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1200,height:850}}); const errs=[];
 p.on("console",m=>{ if(m.type()==="error"&&!/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(m.text()); }); p.on("pageerror",e=>errs.push("PE "+e.message));
 await p.addInitScript((SEED)=>{ if(window!==window.top) return; const store={}; const subs=[];
   const snap=()=>({docs:Object.entries(store).map(([id,d])=>({id,data:()=>JSON.parse(JSON.stringify(d))}))}); const fire=()=>setTimeout(()=>subs.forEach(f=>f(snap())),10);
   Object.assign(store,SEED);
   const db={collection:()=>({onSnapshot:f=>{subs.push(f);setTimeout(()=>f(snap()),20);return()=>{};},add:async d=>{store["x"]=d;fire();return{id:"x"};}}),
     doc:p=>{const id=p.split("/")[1];return{set:async d=>{store[id]=d;fire();},update:async d=>{Object.assign(store[id],d);fire();},delete:async()=>{delete store[id];fire();}};}};
   window.__store=store; window.claude={use:async k=>k==="db"?db:k==="user"?{canEdit:async()=>true,can:async()=>true}:null}; },JSON.parse(fs.readFileSync(path.join(__dirname,"seed.json"))));
 await p.goto("http://localhost:8772/#tab=burgundy"); await p.waitForTimeout(2500);
 const bf=p.frame({url:/burgundy\.html/});
 console.log("starN",await bf.$eval("#starN",e=>e.textContent));
 for(const n of ["Domaine Félettig","Domaine Hervé Sigaut","Joseph Drouhin","Domaine Castagnier"]){ await bf.evaluate(n=>window.__openProducer(n),n); await bf.waitForTimeout(300); console.log(n,await bf.$$eval("#dwBody .wstar.on",e=>e.map(x=>x.dataset.sw))); }
 await p.click("#t-wines"); await p.waitForTimeout(500);
 const wf=p.frame({url:/wines\.html/});
 console.log("pending",await wf.$$eval(".pill.wait",e=>e.length));
 console.log("tags",await wf.$$eval(".tags",e=>e.map(x=>x.textContent).join(" | ")));
 console.log("errs",errs); await b.close(); srv.close(); })();
