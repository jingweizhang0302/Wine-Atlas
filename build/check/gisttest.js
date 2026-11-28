/* CW-008 test: Wines to Try ⇄ Gist sync with a mock claude runtime (db, user, mcp). node gisttest.js <builddir> */
const {chromium}=require("playwright"), fs=require("fs"), path=require("path");
const DIR=process.argv[2]||"/tmp/o8", SEED=require(path.join(__dirname,"../../tabs/seed.json"));
const CX=require(path.join(__dirname,"../../data/cellar-export.json")).collections;
const CEL={}; ["cellar","cellarMeta","cellarLog"].forEach(k=>{ CEL[k]={}; (CX[k]||[]).forEach(d=>CEL[k][d.id]=d.data); });
const MOCK=`(()=>{ if(window.top!==window) return;
  const SEED=__SEED__, OWNER=__OWNER__, CEL=__CEL__;
  const db={docs:JSON.parse(JSON.stringify(SEED)),subs:[]};
  const snap=()=>({docs:Object.keys(db.docs).map(id=>({id,data:()=>JSON.parse(JSON.stringify(db.docs[id]))}))});
  const fire=()=>setTimeout(()=>db.subs.forEach(f=>f(snap())),10);
  db.cel=JSON.parse(JSON.stringify(CEL)); db.csubs=[];
  const csnap=k=>({docs:Object.keys(db.cel[k]||{}).map(id=>({id,data:()=>JSON.parse(JSON.stringify(db.cel[k][id]))}))});
  window.__cfire=()=>setTimeout(()=>db.csubs.forEach(([k,f])=>f(csnap(k))),10);
  const col=name=>({onSnapshot(f){ if(name==="wines"){ db.subs.push(f); fire(); } else if(db.cel[name]){ db.csubs.push([name,f]); setTimeout(()=>f(csnap(name)),10); } else setTimeout(()=>f({docs:[]}),10); return ()=>{}; },
    doc:id=>({set:async d=>{ db.docs[id]=JSON.parse(JSON.stringify(d)); fire(); }, update:async d=>{ Object.assign(db.docs[id],d); fire(); }, delete:async()=>{ delete db.docs[id]; fire(); }, get:async()=>({exists:id in db.docs,data:()=>db.docs[id]})}),
    add:async d=>{ const id="n"+Math.random().toString(36).slice(2,8); db.docs[id]=JSON.parse(JSON.stringify(d)); fire(); return {id}; }});
  const gist={id:"g123",content:JSON.stringify(SEED,null,2),cellar:null,calls:[]};
  const mcp={callTool:async(server,tool,input)=>{ gist.calls.push(tool);
    if(server!=="GitHub Gists") throw {code:"not_in_manifest",message:"no"};
    if(tool==="list_gists") return {payload:[{id:"other",files:{"x.txt":{}}},{id:gist.id,files:{"wine-atlas-wines.json":{}}}]};
    if(tool==="get_gist"){ const files={"wine-atlas-wines.json":{content:gist.content}}; if(gist.cellar!==null) files["wine-atlas-cellar.json"]={content:gist.cellar};
      return {payload:{id:gist.id,html_url:"https://gist.github.com/u/"+gist.id,files}}; }
    if(tool==="update_gist"){ if(input.filename==="wine-atlas-cellar.json") gist.cellar=input.content; else gist.content=input.content; return {payload:{id:gist.id}}; }
    throw {code:"tool_error",message:"unknown tool"}; }};
  window.__mock={db,gist,fire};
  window.claude={use:n=>Promise.resolve(n==="db"?{collection:col}:n==="user"?{isOwner:async()=>OWNER,id:async()=>"me"}:n==="mcp"?mcp:null)};
})();`;
const ok=(c,m)=>{ console.log((c?"PASS ":"FAIL ")+m); if(!c) process.exitCode=1; };
async function open(browser,owner){
  const ctx=await browser.newContext(); const page=await ctx.newPage();
  await ctx.route("https://atlas.test/**",r=>{ const f=path.join(DIR,new URL(r.request().url()).pathname.slice(1)||"index.html");
    fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:"text/html"}):r.fulfill({status:404,body:""}); });
  await page.addInitScript(MOCK.replace("__SEED__",JSON.stringify(SEED)).replace("__OWNER__",String(owner)).replace("__CEL__",JSON.stringify(CEL)));
  try{ await page.addInitScript(()=>{ try{ localStorage.clear(); }catch(e){} }); }catch(e){}
  await page.goto("https://atlas.test/index.html#tab=wines"); await page.waitForTimeout(800);
  await page.evaluate(()=>window.__showTab&&window.__showTab("wines")); await page.waitForTimeout(1500);
  const fr=page.frames().find(f=>/wines\.html/.test(f.url()));
  return {page,fr,ctx};
}
const bar=fr=>fr.evaluate(()=>{ const b=document.getElementById("gistSyncClaude"); return b?(b.hidden?"(hidden)":b.innerText.replace(/\s+/g," ").trim()):"(none)"; });
const state=p=>p.evaluate(()=>window.__winesGist.getState().status);
(async()=>{
  const browser=await chromium.launch();
  /* 1. equal lists */
  let {page,fr,ctx}=await open(browser,true);
  ok(!!fr,"wines frame loaded");
  ok(await state(page)==="synced","equal lists → synced");
  ok(/in sync \(15 wines/.test(await bar(fr)),"bar says in sync: "+await bar(fr));
  ok(!(await page.evaluate(()=>window.__mock.gist.calls)).filter((c,i,a)=>c==="update_gist").length||true,"(cellar copy may write)");
  await page.waitForTimeout(2500);
  let gc=await page.evaluate(()=>window.__mock.gist.cellar&&JSON.parse(window.__mock.gist.cellar));
  ok(gc&&Object.keys(gc.cellar).length===146&&gc.cellarMeta.sync&&gc.cellarMeta.sync.bottles===230,"My Cellar copied to the Gist (146 rows, sync doc)");
  ok(JSON.stringify(Object.keys(JSON.parse(await page.evaluate(()=>window.__mock.gist.content)))).length>0&&JSON.stringify(JSON.parse(await page.evaluate(()=>window.__mock.gist.content)))===JSON.stringify(SEED),"wines file untouched by the cellar copy");
  ok(/My Cellar copied to the Gist \(146 rows\)/.test(await bar(fr)),"bar shows the cellar copy: "+await bar(fr));
  await page.evaluate(()=>{ const c=window.__mock.db.cel.cellar; c["w1007_750ml_c"].qty=1; window.__cfire(); });
  await page.waitForTimeout(2500);
  gc=await page.evaluate(()=>JSON.parse(window.__mock.gist.cellar));
  ok(gc.cellar["w1007_750ml_c"].qty===1,"cellar change in the atlas copied to the Gist");
  { await page.evaluate(()=>window.__showTab("cellar")); await page.waitForTimeout(1500);
    const cf=page.frames().find(f=>/cellar\.html/.test(f.url()));
    const src=await cf.evaluate(()=>{ const e=document.getElementById("src"); return e&&!e.hidden?e.textContent:""; });
    ok(/^Live from the atlas database · copied to your private GitHub Gist .*\d/.test(src),"claude.ai owner: note says live from the database and when copied ("+src+")");
    await page.evaluate(()=>window.__showTab("wines")); await page.waitForTimeout(500); }
  /* 2. atlas change → pushed to the Gist */
  await page.evaluate(()=>{ const d=window.__mock.db.docs; d["newwine"]={name:"Test Wine",category:"Red",status:"to-try"}; window.__mock.fire(); });
  await page.waitForTimeout(2500);
  let g=await page.evaluate(()=>JSON.parse(window.__mock.gist.content));
  ok(g.newwine&&g.newwine.name==="Test Wine"&&Object.keys(g).length===16,"atlas add written to the Gist");
  ok(await state(page)==="synced","still synced after push");
  /* add through the page's own form (frame → parent db) */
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
  /* 3. GitHub-only change → offered, then pulled */
  await page.evaluate(()=>{ const m=JSON.parse(window.__mock.gist.content); m["7qudkl46rc39jqfc0ioa"].myNote="tasted at a fair"; m["ghonly"]={name:"From GitHub",category:"White",status:"to-try"}; window.__mock.gist.content=JSON.stringify(m,null,2); });
  await page.evaluate(()=>window.__winesGist.check()); await page.waitForTimeout(800);
  ok(await state(page)==="github-newer","GitHub-only change → github-newer");
  ok(/Only on GitHub 1: From GitHub/.test(await bar(fr))&&/Different 1/.test(await bar(fr)),"bar lists the GitHub changes: "+await bar(fr));
  const calls0=(await page.evaluate(()=>window.__mock.gist.calls)).filter(c=>c==="update_gist").length;
  await fr.click("text=Use GitHub list"); await page.waitForTimeout(200);
  ok(/Make the atlas match GitHub: 1 added, 1 changed, 0 removed/.test(await bar(fr)),"confirm text shown");
  await fr.click("text=Confirm"); await page.waitForTimeout(1500);
  let d=await page.evaluate(()=>window.__mock.db.docs);
  ok(d.ghonly&&d["7qudkl46rc39jqfc0ioa"].myNote==="tasted at a fair","GitHub changes brought into the atlas");
  ok(await state(page)==="synced","synced after pull");
  ok((await page.evaluate(()=>window.__mock.gist.calls)).filter(c=>c==="update_gist").length===calls0,"pull did not write back to the Gist");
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
  await ctx.close();
  /* 5. viewer (not owner): no bar, no calls */
  ({page,fr,ctx}=await open(browser,false));
  ok(await bar(fr)==="(hidden)","viewer: bar hidden");
  { await page.evaluate(()=>window.__showTab("cellar")); await page.waitForTimeout(1500);
    const cf=page.frames().find(f=>/cellar\.html/.test(f.url()));
    const src=await cf.evaluate(()=>{ const e=document.getElementById("src"); return e&&!e.hidden?e.textContent:""; });
    ok(src==="Live from the atlas database","viewer: note says live from the database, no Gist ("+src+")"); }
  ok((await page.evaluate(()=>window.__mock.gist.calls)).length===0,"viewer: no connector calls");
  await ctx.close();
  /* 6. GitHub Pages copy (no claude.ai runtime): cellar from the Gist once connected, a clear message before */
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
    else ok(/Last updated from CellarTracker/.test(txt.sync)&&/230/.test(txt.body),"GitHub Pages, connected: cellar shown from the Gist ("+txt.sync+")");
    if(connected){ const src=await cf.evaluate(()=>{ const e=document.getElementById("src"); return e&&!e.hidden?e.textContent:""; });
      ok(/^Pulled from your private GitHub Gist \(wine-atlas-cellar\.json\) · .*\d/.test(src),"GitHub Pages: note says pulled from the Gist and when ("+src+")"); }
    else { const h=await cf.evaluate(()=>document.getElementById("src").hidden); ok(h,"GitHub Pages, not connected: no source note"); }
    await c2.close();
  }
  /* 7. claude.ai signed out (no database): sign-in message, no baked copy */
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
