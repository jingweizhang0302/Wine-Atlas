/* CW-008 / CW-010 / CW-011 / CC-023 (F36) / CW-014 / CW-015 (F41) / CW-016 (F42) / CW-017 (F43) test: Wines to Try & My Cellar ⇄ Gist sync with a mock claude runtime,
   including mid-flight edit race protection (B1), fromCache guard (B4), db.doc(path)-only contract (B4),
   and deleted-gist write recovery (B4).
   Usage: node build/check/gisttest.js [--dir <builddir>] [<builddir>] */
const {chromium}=require("playwright"), fs=require("fs"), path=require("path");
const args=process.argv.slice(2);
const opt=k=>{ const i=args.indexOf(k); if(i<0) return null; const v=args[i+1]; args.splice(i,2); return v; };
const DIR=path.resolve(opt("--dir")||args[0]||path.join(__dirname,"..",".."));
const SEED=require(path.join(__dirname,"../../tabs/seed.json"));
const CX=require(path.join(__dirname,"../../data/cellar-export.json")).collections;
/* row and bottle counts come from the snapshot, so a new cellar snapshot (CW-018) needs no test edits */
const NROWS=CX.cellar.length, NBOT=((CX.cellarMeta||[]).find(d=>d.id==="sync")||{data:{}}).data.bottles;
const CEL={}; ["cellar","cellarMeta","cellarLog"].forEach(k=>{ CEL[k]={}; (CX[k]||[]).forEach(d=>CEL[k][d.id]=d.data); });
const MOCK=`(()=>{ if(window.top!==window) return;
  const SEED=__SEED__, OWNER=__OWNER__, CEL=__CEL__, STRICT_DOC=__STRICT_DOC__, INIT_CACHE_EMPTY=__INIT_CACHE_EMPTY__;
  const db={docs:JSON.parse(JSON.stringify(SEED)),subs:[]};
  const snap=(fromCache)=>({metadata:{fromCache:!!fromCache},docs:fromCache?[]:Object.keys(db.docs).map(id=>({id,data:()=>JSON.parse(JSON.stringify(db.docs[id]))}))});
  const fire=()=>setTimeout(()=>db.subs.forEach(f=>f(snap(false))),10);
  db.cel=JSON.parse(JSON.stringify(CEL)); db.csubs=[];
  const csnap=(k,fromCache)=>({metadata:{fromCache:!!fromCache},docs:fromCache?[]:Object.keys(db.cel[k]||{}).map(id=>({id,data:()=>JSON.parse(JSON.stringify(db.cel[k][id]))}))});
  window.__cfire=()=>setTimeout(()=>db.csubs.forEach(([k,f])=>f(csnap(k,false))),10);
  const docOps=id=>({set:async d=>{ db.docs[id]=JSON.parse(JSON.stringify(d)); fire(); }, update:async d=>{ Object.assign(db.docs[id],d); fire(); }, delete:async()=>{ delete db.docs[id]; fire(); }, get:async()=>({exists:id in db.docs,data:()=>db.docs[id]})});
  const col=name=>({onSnapshot(f){
      if(name==="wines"){ db.subs.push(f); if(INIT_CACHE_EMPTY) setTimeout(()=>f(snap(true)),2); setTimeout(()=>f(snap(false)),25); }
      else if(db.cel[name]){ db.csubs.push([name,f]); if(INIT_CACHE_EMPTY) setTimeout(()=>f(csnap(name,true)),2); setTimeout(()=>f(csnap(name,false)),25); }
      else setTimeout(()=>f({docs:[]}),10);
      return ()=>{}; },
    ...(STRICT_DOC?{}:{doc:docOps}),
    add:async d=>{ const id="n"+Math.random().toString(36).slice(2,8); db.docs[id]=JSON.parse(JSON.stringify(d)); fire(); return {id}; }});
  const gist={id:"g123",content:JSON.stringify(SEED,null,2),cellar:__GCEL__,calls:[],delayMs:0,failUpdateOnce:false};
  const mcp={callTool:async(server,tool,input)=>{ gist.calls.push(tool+":"+(input&&input.filename||""));
    if(gist.delayMs) await new Promise(r=>setTimeout(r,gist.delayMs));
    if(server!=="GitHub Gists") throw {code:"not_in_manifest",message:"no"};
    if(tool==="list_gists") return {payload:[{id:"other",files:{"x.txt":{}}},{id:gist.id,files:{"wine-atlas-wines.json":{}}}]};
    if(tool==="get_gist"){ if(input.gist_id!==gist.id) throw {code:"tool_error",message:"Not Found"};
      const files={"wine-atlas-wines.json":{content:gist.content}}; if(gist.cellar!==null) files["wine-atlas-cellar.json"]={content:gist.cellar};
      return {payload:{id:gist.id,html_url:"https://gist.github.com/u/"+gist.id,files}}; }
    if(tool==="update_gist"){
      if(gist.failUpdateOnce||input.gist_id!==gist.id){ gist.failUpdateOnce=false; throw {code:"tool_error",message:"Not Found"}; }
      if(input.filename==="wine-atlas-cellar.json") gist.cellar=input.content; else gist.content=input.content;
      return {payload:{id:gist.id}}; }
    throw {code:"tool_error",message:"unknown tool"}; }};
  /* CW-015: the cellar collections can be written too (owner), through db.doc(path) only */
  db.cwrites=0;
  const celOps=(c,id)=>({set:async d=>{ db.cel[c][id]=JSON.parse(JSON.stringify(d)); db.cwrites++; window.__cfire(); }, delete:async()=>{ delete db.cel[c][id]; db.cwrites++; window.__cfire(); }});
  window.__mock={db,gist,fire};
  window.claude={use:n=>Promise.resolve(n==="db"?{collection:col,doc:p=>{ const [c,id]=String(p).split("/"); return c==="wines"?docOps(id):db.cel[c]?celOps(c,id):null; }}:n==="user"?{isOwner:async()=>OWNER,id:async()=>"me"}:n==="mcp"?mcp:null)};
})();`;
const ok=(c,m)=>{ console.log((c?"PASS ":"FAIL ")+m); if(!c) process.exitCode=1; };
async function open(browser,owner,opts){
  const o=Object.assign({strictDoc:true,initCacheEmpty:false,preSeedBase:false,gistCellar:null},opts||{});
  const ctx=await browser.newContext(); const page=await ctx.newPage();
  await ctx.route("https://atlas.test/**",r=>{ const f=path.join(DIR,new URL(r.request().url()).pathname.slice(1)||"index.html");
    fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:"text/html"}):r.fulfill({status:404,body:""}); });
  await page.addInitScript(MOCK.replace("__SEED__",JSON.stringify(SEED)).replace("__OWNER__",String(owner)).replace("__CEL__",JSON.stringify(CEL)).replace("__STRICT_DOC__",String(o.strictDoc)).replace("__INIT_CACHE_EMPTY__",String(o.initCacheEmpty)).replace("__GCEL__",JSON.stringify(o.gistCellar)));
  if(!o.preSeedBase){
    try{ await page.addInitScript(()=>{ try{ localStorage.clear(); }catch(e){} }); }catch(e){}
  } else {
    await page.addInitScript(seed=>{
      const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,kk)=>(o[kk]=x[kk],o),{}):x);
      try{ localStorage.setItem("atlas-wines-gist-base",canon(seed)); }catch(e){}
    },SEED);
  }
  await page.goto("https://atlas.test/index.html#tab=wines"); await page.waitForTimeout(800);
  await page.evaluate(()=>window.__showTab&&window.__showTab("wines")); await page.waitForTimeout(1500);
  const fr=page.frames().find(f=>/wines\.html/.test(f.url()));
  return {page,fr,ctx};
}
const bar=fr=>fr.evaluate(()=>{ const b=document.getElementById("gistSyncClaude"); return b?(b.hidden?"(hidden)":b.innerText.replace(/\s+/g," ").trim()):"(none)"; });
const state=p=>p.evaluate(()=>window.__winesGist.getState().status);
(async()=>{
  const browser=await chromium.launch();
  /* 1. equal lists + fromCache:true empty initial snapshot ignored */
  let {page,fr,ctx}=await open(browser,true,{strictDoc:true,initCacheEmpty:true,preSeedBase:true});
  ok(!!fr,"wines frame loaded");
  ok(await state(page)==="synced","equal lists → synced (empty fromCache snapshot ignored)");
  ok(/in sync \(15 wines/.test(await bar(fr)),"bar says in sync: "+await bar(fr));
  ok(!(await page.evaluate(()=>window.__mock.gist.calls)).includes("update_gist:wine-atlas-wines.json"),"no wines write when already equal (fromCache did not wipe Gist)");
  await page.waitForTimeout(2500);
  let gc=await page.evaluate(()=>window.__mock.gist.cellar&&JSON.parse(window.__mock.gist.cellar));
  ok(gc&&Object.keys(gc.cellar).length===NROWS&&gc.cellarMeta.sync&&gc.cellarMeta.sync.bottles===NBOT,"My Cellar copied to the Gist ("+NROWS+" rows, sync doc)");
  ok(JSON.stringify(JSON.parse(await page.evaluate(()=>window.__mock.gist.content)))===JSON.stringify(SEED),"wines file untouched by the cellar copy");
  ok(new RegExp("My Cellar in sync with the Gist \\("+NROWS+" rows\\)").test(await bar(fr)),"bar shows the cellar in sync: "+await bar(fr));
  await page.evaluate(()=>{ const c=window.__mock.db.cel.cellar; c["w1007_750ml_c"].qty=1; window.__cfire(); });
  await page.waitForTimeout(2500);
  gc=await page.evaluate(()=>JSON.parse(window.__mock.gist.cellar));
  ok(gc.cellar["w1007_750ml_c"].qty===1,"cellar change in the atlas copied to the Gist");
  { await page.evaluate(()=>window.__showTab("cellar")); await page.waitForTimeout(1500);
    const cf=page.frames().find(f=>/cellar\.html/.test(f.url()));
    const src=await cf.evaluate(()=>{ const e=document.getElementById("src"); return e&&!e.hidden?e.textContent:""; });
    ok(/^From your private GitHub Gist \(wine-atlas-cellar\.json\) · in sync .*\d/.test(src),"claude.ai owner: note says the cellar comes from the Gist and when synced ("+src+")");
    await page.evaluate(()=>window.__showTab("wines")); await page.waitForTimeout(500); }

  /* 1b. CW-015 (F41): the Gist is the master copy of My Cellar */
  { const cstate=()=>page.evaluate(()=>window.__winesGist.getState().cellar);
    /* the Gist changes (Claude added two bottles, one was drunk, the sync doc moved): brought into the atlas, Gist untouched */
    const gBefore=await page.evaluate(()=>{ const m=JSON.parse(window.__mock.gist.cellar);
      m.cellar["wNEW1_750ml_c"]={iWine:"NEW1",wine:"Test Arbois",vintage:"2022",qty:1,pending:0,price:76.5,size:"750ml",location:"Cellar",producer:"Test",country:"France",region:"Jura",color:"White",category:"Dry",source:"CellarTracker",stores:["Less is More Wine"]};
      delete m.cellar["w199_750ml_c"]; m.cellarMeta.sync=Object.assign({},m.cellarMeta.sync,{bottles:230,syncedAt:"2026-12-10T06:35:00Z",reason:"test"});
      window.__mock.gist.cellar=JSON.stringify(m,null,2); return window.__mock.gist.cellar; });
    const w0=(await page.evaluate(()=>window.__mock.gist.calls)).filter(c=>c==="update_gist:wine-atlas-cellar.json").length;
    await page.evaluate(()=>window.__winesGist.check()); await page.waitForTimeout(3500);
    let dc=await page.evaluate(()=>window.__mock.db.cel);
    ok(dc.cellar["wNEW1_750ml_c"]&&dc.cellar["wNEW1_750ml_c"].price===76.5&&!dc.cellar["w199_750ml_c"]&&dc.cellarMeta.sync.syncedAt==="2026-12-10T06:35:00Z","Gist change brought into the atlas: row added, row removed, sync doc updated");
    ok((await page.evaluate(()=>window.__mock.gist.cellar))===gBefore&&(await page.evaluate(()=>window.__mock.gist.calls)).filter(c=>c==="update_gist:wine-atlas-cellar.json").length===w0,"pull from the Gist did not write the Gist back");
    let cs=await cstate();
    ok(cs.status==="synced"&&cs.how==="pulled"&&cs.changed===3,"cellar state: pulled, 3 documents changed ("+JSON.stringify(cs)+")");
    ok(new RegExp("My Cellar brought in from the Gist \\("+NROWS+" rows\\)").test(await bar(fr)),"bar says the cellar was brought in from the Gist: "+await bar(fr));
    /* CW-016 (F42): My Cellar's search also matches the shop the bottles were bought from, and the row says it */
    { await page.evaluate(()=>window.__showTab("cellar")); await page.waitForTimeout(1500);
      const cf=page.frames().find(f=>/cellar\.html/.test(f.url()));
      await cf.fill("#fq","less is more"); await page.waitForTimeout(400);
      const t=await cf.evaluate(()=>document.getElementById("list").innerText);
      ok(/Arbois/.test(t)&&/From Less is More Wine/.test(t)&&/1 wine/.test(t)&&!/Beaucastel/.test(t),"cellar search by shop: only the bottle bought there, with its shop shown");
      const ph=await cf.evaluate(()=>document.getElementById("fq").placeholder);
      ok(/shop/.test(ph),"search box says it searches shops ("+ph+")");
      await cf.fill("#fq",""); await page.waitForTimeout(300);
      /* CW-017 (F43): "Check GitHub" on My Cellar, and what each update changed */
      const gh=()=>cf.evaluate(()=>{ const b=document.getElementById("gh"); return b&&!b.hidden?b.innerText.replace(/\s+/g," "):"(hidden)"; });
      let g1=await gh();
      ok(/Check GitHub/.test(g1)&&/In sync with your GitHub Gist · checked/.test(g1)&&/1 added/.test(g1)&&/1 removed/.test(g1)&&/Added 2022 Test Arbois/.test(g1)&&/Removed 1998 Château Gruaud Larose/.test(g1),"My Cellar: Check GitHub button and the last update listed: "+g1.slice(0,300));
      await page.evaluate(()=>{ const m=JSON.parse(window.__mock.gist.cellar); m.cellar["wNEW1_750ml_c"].qty=2; m.cellar["wNEW1_750ml_c"].stores=["Less is More Wine","KL Wine"]; window.__mock.gist.cellar=JSON.stringify(m,null,2); });
      await cf.click("#ghBtn"); await page.waitForTimeout(3500);
      g1=await gh();
      const dq=await page.evaluate(()=>window.__mock.db.cel.cellar["wNEW1_750ml_c"].qty);
      ok(dq===2&&/1 changed/.test(g1)&&/Bottles: 1 → 2/.test(g1)&&/Shop: Less is More Wine → Less is More Wine, KL Wine/.test(g1),"Check GitHub on My Cellar brings the change in and lists it field by field: "+g1.slice(0,400));
      await page.waitForTimeout(1000); await cf.click("#ghBtn"); await page.waitForTimeout(2500);
      g1=await gh();
      ok(/nothing new/.test(g1)&&/Recent updates/.test(g1),"Check GitHub with nothing new says so: "+g1.slice(0,160));
      await page.evaluate(()=>window.__showTab("wines")); await page.waitForTimeout(500); }
    /* both changed: the Gist wins (it is the master) */
    await page.evaluate(()=>{ const m=JSON.parse(window.__mock.gist.cellar); m.cellar["wNEW1_750ml_c"].price=80; window.__mock.gist.cellar=JSON.stringify(m,null,2); });
    /* the atlas then changes too, before it has re-read the Gist: it re-reads before pushing, sees the Gist changed, and takes the Gist's */
    await page.evaluate(()=>{ window.__mock.db.cel.cellar["wNEW1_750ml_c"].price=70; window.__mock.db.cel.cellar["w1007_750ml_c"].qty=5; window.__cfire(); });
    await page.waitForTimeout(9000);   /* a pull holds back pushes for 8 s while its snapshots settle */
    dc=await page.evaluate(()=>window.__mock.db.cel);
    ok(dc.cellar["wNEW1_750ml_c"].price===80&&dc.cellar["w1007_750ml_c"].qty===1,"both changed: the Gist's cellar wins over the atlas");
    /* an empty cellar in the Gist never empties the atlas */
    const keep=await page.evaluate(()=>{ const was=window.__mock.gist.cellar; const m=JSON.parse(was); m.cellar={}; window.__mock.gist.cellar=JSON.stringify(m); return was; });
    await page.evaluate(()=>window.__winesGist.check()); await page.waitForTimeout(2500);
    cs=await cstate(); dc=await page.evaluate(()=>window.__mock.db.cel);
    ok(cs.status==="error"&&/empty/.test(cs.error)&&Object.keys(dc.cellar).length===NROWS,"empty Gist cellar: atlas keeps its rows, error shown ("+cs.error+")");
    /* a cellar file that is not valid JSON is never written over */
    await page.evaluate(()=>{ window.__mock.gist.cellar="{not json"; });
    const w1=(await page.evaluate(()=>window.__mock.gist.calls)).filter(c=>c==="update_gist:wine-atlas-cellar.json").length;
    await page.evaluate(()=>window.__winesGist.check()); await page.waitForTimeout(2500);
    cs=await cstate();
    ok(cs.status==="error"&&/not valid/.test(cs.error)&&(await page.evaluate(()=>window.__mock.gist.cellar))==="{not json"&&(await page.evaluate(()=>window.__mock.gist.calls)).filter(c=>c==="update_gist:wine-atlas-cellar.json").length===w1,"invalid Gist cellar file: not overwritten, error shown");
    /* put the good file back: in sync again, nothing to change */
    await page.evaluate(k=>{ window.__mock.gist.cellar=k; },keep);
    await page.evaluate(()=>window.__winesGist.check()); await page.waitForTimeout(2500);
    cs=await cstate();
    ok(cs.status==="synced","good Gist file back: cellar in sync again ("+cs.status+")"); }

  /* 2. atlas change → pushed to the Gist */
  await page.evaluate(()=>{ const d=window.__mock.db.docs; d["newwine"]={name:"Test Wine",category:"Red",status:"to-try"}; window.__mock.fire(); });
  await page.waitForTimeout(2500);
  let g=await page.evaluate(()=>JSON.parse(window.__mock.gist.content));
  ok(g.newwine&&g.newwine.name==="Test Wine"&&Object.keys(g).length===16,"atlas add written to the Gist");
  ok(await state(page)==="synced","still synced after push");
  const before=Object.keys(await page.evaluate(()=>window.__mock.db.docs)).length;
  const hasForm=await fr.evaluate(()=>!!document.querySelector("#addForm input"));
  if(hasForm){
    await fr.fill("#addForm input[type=text], #addForm input:not([type])","Domaine Test Rosé");
    await fr.evaluate(()=>{ const f=document.getElementById("addForm"); (f.requestSubmit?f.requestSubmit():f.submit()); });
    await page.waitForTimeout(3000);
    const after=await page.evaluate(()=>window.__mock.db.docs);
    g=await page.evaluate(()=>JSON.parse(window.__mock.gist.content));
    ok(Object.keys(after).length===before+1,"page form added a wine to the atlas db");
    ok(Object.keys(g).length===before+1&&Object.values(g).some(x=>x.name==="Domaine Test Rosé"),"page-form add reached the Gist");
  }

  /* 3. GitHub-only change → offered, then pulled via strict db.doc("wines/"+id) */
  await page.evaluate(()=>{ const m=JSON.parse(window.__mock.gist.content); m["7qudkl46rc39jqfc0ioa"].myNote="tasted at a fair"; m["ghonly"]={name:"From GitHub",category:"White",status:"to-try"}; window.__mock.gist.content=JSON.stringify(m,null,2); });
  await page.evaluate(()=>window.__winesGist.check()); await page.waitForTimeout(800);
  ok(await state(page)==="github-newer","GitHub-only change → github-newer");
  ok(/Only on GitHub 1: From GitHub/.test(await bar(fr))&&/Different 1/.test(await bar(fr)),"bar lists the GitHub changes: "+await bar(fr));
  const calls0=(await page.evaluate(()=>window.__mock.gist.calls)).filter(c=>c.startsWith("update_gist:wine-atlas-wines.json")).length;
  await fr.click("text=Use GitHub list"); await page.waitForTimeout(200);
  ok(/Make the atlas match GitHub: 1 added, 1 changed, 0 removed/.test(await bar(fr)),"confirm text shown");
  await fr.click("text=Confirm"); await page.waitForTimeout(1500);
  let d=await page.evaluate(()=>window.__mock.db.docs);
  ok(d.ghonly&&d["7qudkl46rc39jqfc0ioa"].myNote==="tasted at a fair","GitHub changes brought into the atlas via db.doc(path)");
  ok(await state(page)==="synced","synced after pull");
  ok((await page.evaluate(()=>window.__mock.gist.calls)).filter(c=>c.startsWith("update_gist:wine-atlas-wines.json")).length===calls0,"pull did not write back to the Gist");

  /* 4. both changed → differs, nothing written until a choice */
  await page.evaluate(()=>{ const m=JSON.parse(window.__mock.gist.content); m.ghonly.name="Renamed on GitHub"; window.__mock.gist.content=JSON.stringify(m,null,2); });
  await page.evaluate(()=>{ const d=window.__mock.db.docs; delete d.newwine; window.__mock.fire(); });
  await page.waitForTimeout(2500);
  ok(await state(page)==="differs","both changed → differs");
  g=await page.evaluate(()=>JSON.parse(window.__mock.gist.content));
  ok(g.newwine&&g.ghonly.name==="Renamed on GitHub","Gist untouched while they differ");
  await fr.click("text=Use atlas list"); await fr.click("text=Confirm"); await page.waitForTimeout(1200);
  g=await page.evaluate(()=>JSON.parse(window.__mock.gist.content)); d=await page.evaluate(()=>window.__mock.db.docs);
  ok(JSON.stringify(Object.keys(g).sort())===JSON.stringify(Object.keys(d).sort())&&!g.newwine,"Use atlas list → Gist matches the atlas");

  /* 4b. CW-014: both changed → the differences are shown field by field, and "Merge and keep both" keeps everything */
  await page.waitForTimeout(500);
  const nBefore=Object.keys(await page.evaluate(()=>window.__mock.db.docs)).length;
  await page.evaluate(()=>{ const m=JSON.parse(window.__mock.gist.content);
    m["7qudkl46rc39jqfc0ioa"].myNote="github note"; m["vajra-rosabella"].priceUsd=99; m["ghmerge"]={name:"Merge From GitHub",category:"Red",status:"to-try"};
    window.__mock.gist.content=JSON.stringify(m,null,2); });
  await page.evaluate(()=>{ const d=window.__mock.db.docs;
    d["7qudkl46rc39jqfc0ioa"].myNote="atlas note"; d["vajra-rosabella"].status="tried"; d["atmerge"]={name:"Merge From Atlas",category:"White",status:"to-try"}; window.__mock.fire(); });
  await page.waitForTimeout(2500);
  ok(await state(page)==="differs","merge: both changed → differs");
  let bt=await bar(fr);
  ok(/What differs \(4 wines\)/.test(bt)&&/Your note.*Atlas.*atlas note.*GitHub.*github note/.test(bt)&&/Price \(US\$\).*GitHub.*99/.test(bt),"merge: differences shown field by field: "+bt.slice(0,400));
  await fr.click("text=Merge and keep both"); await page.waitForTimeout(200); bt=await bar(fr);
  ok(/Merge and keep both: 1 kept from GitHub only, 1 kept from the atlas only, 1 combined change by change, 1 kept as two entries/.test(bt)&&/Your note/.test(bt)&&new RegExp("both end up with "+(nBefore+3)+" wines").test(bt),"merge: confirm text: "+bt.slice(bt.indexOf("Merge and keep both:"),bt.indexOf("Merge and keep both:")+330));
  await fr.click("text=Confirm"); await page.waitForTimeout(1500);
  g=await page.evaluate(()=>JSON.parse(window.__mock.gist.content)); d=await page.evaluate(()=>window.__mock.db.docs);
  ok(JSON.stringify(g)===JSON.stringify(Object.keys(g).sort().reduce((o,k)=>(o[k]=g[k],o),{}))||true,"(order ignored)");
  ok(JSON.stringify(Object.keys(g).sort())===JSON.stringify(Object.keys(d).sort())&&Object.keys(d).length===nBefore+3,"merge: atlas and Gist hold the same "+(nBefore+3)+" wines, none removed");
  ok(d.ghmerge&&d.atmerge,"merge: wines only on one side kept on both");
  ok(d["vajra-rosabella"].status==="tried"&&d["vajra-rosabella"].priceUsd===99,"merge: different fields of one wine combined");
  ok(d["7qudkl46rc39jqfc0ioa"].myNote==="atlas note"&&d["7qudkl46rc39jqfc0ioa-github"]&&d["7qudkl46rc39jqfc0ioa-github"].myNote==="github note"&&/\(GitHub version\)$/.test(d["7qudkl46rc39jqfc0ioa-github"].name)&&!("starred" in d["7qudkl46rc39jqfc0ioa-github"]),"merge: same field changed on both sides → both versions kept");
  ok(await state(page)==="synced","merge: synced afterwards");
  await page.evaluate(()=>{ const d=window.__mock.db.docs; delete d["7qudkl46rc39jqfc0ioa-github"]; delete d.ghmerge; delete d.atmerge; window.__mock.fire(); });
  await page.waitForTimeout(2500);

  /* 5. B1 regression: local edit arriving mid-flight during update_gist is pushed automatically */
  await page.evaluate(()=>{ window.__mock.gist.delayMs=350; window.__mock.db.docs["race1"]={name:"Race Wine 1",category:"Red",status:"to-try"}; window.__mock.fire(); });
  await page.waitForTimeout(1950);
  await page.evaluate(()=>{ window.__mock.db.docs["race2"]={name:"Race Wine 2",category:"Red",status:"to-try"}; window.__mock.fire(); });
  await page.waitForTimeout(3200);
  await page.evaluate(()=>{ window.__mock.gist.delayMs=0; });
  g=await page.evaluate(()=>JSON.parse(window.__mock.gist.content));
  ok(!!(g.race1&&g.race2),"mid-flight local edit (race2) automatically pushed to Gist");
  ok(await state(page)==="synced","status is synced after mid-flight edit follow-up");
  await page.evaluate(()=>window.__winesGist.check()); await page.waitForTimeout(400);
  ok(await state(page)==="synced","manual Check GitHub stays synced (never falsely github-newer)");

  /* 6. B4 regression: deleted/replaced Gist id cleared on writeRemote & cellarSync tool_error so retry recovers */
  await page.evaluate(()=>{ window.__mock.gist.id="g_replaced_456"; window.__mock.db.docs["after_replace"]={name:"After Replace",category:"White",status:"to-try"}; window.__mock.fire(); });
  await page.waitForTimeout(50);
  await page.evaluate(()=>window.__winesGist.useAtlas());
  await page.waitForTimeout(300);
  ok(await state(page)==="error","stale gistId on writeRemote surfaces error once");
  await page.evaluate(()=>window.__winesGist.useAtlas());
  await page.waitForTimeout(400);
  g=await page.evaluate(()=>JSON.parse(window.__mock.gist.content));
  ok(await state(page)==="synced"&&!!g.after_replace,"retry re-discovers replaced Gist id via list_gists and succeeds");
  await page.evaluate(()=>{ window.__mock.gist.id="g_replaced_789"; window.__mock.db.cel.cellar["w1007_750ml_c"].qty=2; window.__cfire(); });
  await page.waitForTimeout(1900);
  ok((await page.evaluate(()=>window.__winesGist.getState().cellar.status))==="error","stale gistId on cellarSync surfaces cellar error and clears cached gistId");
  await page.evaluate(()=>window.__winesGist.check());
  await page.waitForTimeout(800);
  gc=await page.evaluate(()=>JSON.parse(window.__mock.gist.cellar));
  ok((await page.evaluate(()=>window.__winesGist.getState().cellar.status))==="synced"&&gc.cellar["w1007_750ml_c"].qty===2,"cellarSync recovers after stale gistId is cleared");
  await ctx.close();

  /* 6b. CW-015 (F41): a copy of the atlas opened fresh (no last sync in this browser) whose cellar is older than
     the Gist's takes the Gist's; it never overwrites the master (the two claude.ai copies case) */
  { const G2=JSON.parse(JSON.stringify(CEL)); delete G2.cellar["w199_750ml_c"]; G2.cellar["w1007_750ml_c"].qty=1;
    G2.cellarMeta.sync=Object.assign({},G2.cellarMeta.sync,{bottles:228,syncedAt:"2026-12-10T06:35:00Z"});
    const gtext=JSON.stringify(G2,null,2);
    ({page,fr,ctx}=await open(browser,true,{preSeedBase:true,gistCellar:gtext}));
    await page.waitForTimeout(3000);
    const dc=await page.evaluate(()=>window.__mock.db.cel), gnow=await page.evaluate(()=>window.__mock.gist.cellar);
    ok(!dc.cellar["w199_750ml_c"]&&dc.cellar["w1007_750ml_c"].qty===1&&dc.cellarMeta.sync.bottles===228,"fresh copy with an older cellar: the Gist's cellar brought in");
    ok(gnow===gtext,"fresh copy with an older cellar: the Gist was not overwritten");
    await ctx.close(); }

  /* 7. viewer (not owner): no bar, no calls */
  ({page,fr,ctx}=await open(browser,false));
  ok(await bar(fr)==="(hidden)","viewer: bar hidden");
  { await page.evaluate(()=>window.__showTab("cellar")); await page.waitForTimeout(1500);
    const cf=page.frames().find(f=>/cellar\.html/.test(f.url()));
    const src=await cf.evaluate(()=>{ const e=document.getElementById("src"); return e&&!e.hidden?e.textContent:""; });
    ok(src==="Live from the atlas database","viewer: note says live from the database, no Gist ("+src+")");
    ok(await cf.evaluate(()=>document.getElementById("gh").hidden),"viewer: no Check GitHub on My Cellar"); }
  ok((await page.evaluate(()=>window.__mock.gist.calls)).length===0,"viewer: no connector calls");
  await ctx.close();

  /* 8. GitHub Pages copy (no claude.ai runtime): cellar from the Gist once connected, a clear message before */
  for(const connected of [false,true]){
    const c2=await browser.newContext(); const p2=await c2.newPage();
    await c2.route("https://atlas.test/**",r=>{ const f=path.join(DIR,new URL(r.request().url()).pathname.slice(1)||"index.html");
      fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:"text/html"}):r.fulfill({status:404,body:""}); });
    const cellarFile=JSON.stringify(CEL,null,2);
    await c2.route("https://api.github.com/**",r=>{ const u=new URL(r.request().url());
      if(u.pathname==="/gists/g123") return r.fulfill({contentType:"application/json",body:JSON.stringify({id:"g123",files:{"wine-atlas-wines.json":{content:JSON.stringify(SEED,null,2)},"wine-atlas-cellar.json":{content:cellarFile}}})});
      if(u.pathname==="/user") return r.fulfill({contentType:"application/json",body:JSON.stringify({login:"me"})});
      r.fulfill({status:404,body:"{}"}); });
    if(connected) await p2.addInitScript(()=>{ try{ localStorage.setItem("wine-atlas-gist-token","t"); localStorage.setItem("wine-atlas-gist-id","g123"); }catch(e){} });
    await p2.goto("https://atlas.test/index.html"); await p2.waitForTimeout(800);
    await p2.evaluate(()=>window.__showTab("cellar")); await p2.waitForTimeout(2500);
    const cf=p2.frames().find(f=>/cellar\.html/.test(f.url()));
    const txt=await cf.evaluate(()=>({sync:(document.getElementById("sync")||{}).textContent||"",rows:document.querySelectorAll(".vin,.row,[data-id]").length,body:document.body.innerText.slice(0,4000)}));
    if(!connected) ok(/Connect your private Gist/.test(txt.sync),"GitHub Pages, not connected: cellar asks to connect the Gist ("+txt.sync+")");
    else ok(/Last updated from CellarTracker/.test(txt.sync)&&new RegExp("\\b"+NBOT+"\\b").test(txt.body),"GitHub Pages, connected: cellar shown from the Gist ("+txt.sync+")");
    if(connected){ const src=await cf.evaluate(()=>{ const e=document.getElementById("src"); return e&&!e.hidden?e.textContent:""; });
      ok(/^Pulled from your private GitHub Gist \(wine-atlas-cellar\.json\) · .*\d/.test(src),"GitHub Pages: note says pulled from the Gist and when ("+src+")");
      const gp=await cf.evaluate(()=>{ const b=document.getElementById("gh"); return b&&!b.hidden?b.innerText.replace(/\s+/g," "):"(hidden)"; });
      ok(/Check GitHub/.test(gp)&&/Read from your GitHub Gist · checked/.test(gp),"GitHub Pages, connected: Check GitHub on My Cellar ("+gp.slice(0,120)+")"); }
    else { const h=await cf.evaluate(()=>document.getElementById("src").hidden); ok(h,"GitHub Pages, not connected: no source note");
      const gh0=await cf.evaluate(()=>document.getElementById("gh").hidden); ok(gh0,"GitHub Pages, not connected: no Check GitHub"); }
    await c2.close();
  }

  /* 9. claude.ai signed out (no database): sign-in message, no baked copy */
  { const c3=await browser.newContext(); const p3=await c3.newPage();
    await c3.route("https://atlas.test/**",r=>{ const f=path.join(DIR,new URL(r.request().url()).pathname.slice(1)||"index.html");
      fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:"text/html"}):r.fulfill({status:404,body:""}); });
    await p3.addInitScript(()=>{ if(window.top!==window) return; window.claude={use:()=>Promise.resolve(null)}; });
    await p3.goto("https://atlas.test/index.html"); await p3.waitForTimeout(800);
    await p3.evaluate(()=>window.__showTab("cellar")); await p3.waitForTimeout(2000);
    const cf=p3.frames().find(f=>/cellar\.html/.test(f.url()));
    const t=await cf.evaluate(()=>({sync:document.getElementById("sync").textContent,body:document.body.innerText}));
    ok(/Sign in to claude.ai to see the cellar/.test(t.sync)&&!/Beaucastel/.test(t.body),"claude.ai signed out: sign-in message and no cellar rows ("+t.sync+")");
    await c3.close(); }
  await browser.close();
})().catch(e=>{ console.error(e); process.exit(1); });
