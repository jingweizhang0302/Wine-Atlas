/* CW-008 test: Wines to Try ⇄ Gist sync with a mock claude runtime (db, user, mcp). node gisttest.js <builddir> */
const {chromium}=require("playwright"), fs=require("fs"), path=require("path");
const DIR=process.argv[2]||"/tmp/o8", SEED=require(path.join(__dirname,"../../tabs/seed.json"));
const MOCK=`(()=>{ if(window.top!==window) return;
  const SEED=__SEED__, OWNER=__OWNER__;
  const db={docs:JSON.parse(JSON.stringify(SEED)),subs:[]};
  const snap=()=>({docs:Object.keys(db.docs).map(id=>({id,data:()=>JSON.parse(JSON.stringify(db.docs[id]))}))});
  const fire=()=>setTimeout(()=>db.subs.forEach(f=>f(snap())),10);
  const col=name=>({onSnapshot(f){ if(name==="wines"){ db.subs.push(f); fire(); } else setTimeout(()=>f({docs:[]}),10); return ()=>{}; },
    doc:id=>({set:async d=>{ db.docs[id]=JSON.parse(JSON.stringify(d)); fire(); }, update:async d=>{ Object.assign(db.docs[id],d); fire(); }, delete:async()=>{ delete db.docs[id]; fire(); }, get:async()=>({exists:id in db.docs,data:()=>db.docs[id]})}),
    add:async d=>{ const id="n"+Math.random().toString(36).slice(2,8); db.docs[id]=JSON.parse(JSON.stringify(d)); fire(); return {id}; }});
  const gist={id:"g123",content:JSON.stringify(SEED,null,2),calls:[]};
  const mcp={callTool:async(server,tool,input)=>{ gist.calls.push(tool);
    if(server!=="GitHub Gists") throw {code:"not_in_manifest",message:"no"};
    if(tool==="list_gists") return {payload:[{id:"other",files:{"x.txt":{}}},{id:gist.id,files:{"wine-atlas-wines.json":{}}}]};
    if(tool==="get_gist") return {payload:{id:gist.id,html_url:"https://gist.github.com/u/"+gist.id,files:{"wine-atlas-wines.json":{content:gist.content}}}};
    if(tool==="update_gist"){ gist.content=input.content; return {payload:{id:gist.id}}; }
    throw {code:"tool_error",message:"unknown tool"}; }};
  window.__mock={db,gist,fire};
  window.claude={use:n=>Promise.resolve(n==="db"?{collection:col}:n==="user"?{isOwner:async()=>OWNER,id:async()=>"me"}:n==="mcp"?mcp:null)};
})();`;
const ok=(c,m)=>{ console.log((c?"PASS ":"FAIL ")+m); if(!c) process.exitCode=1; };
async function open(browser,owner){
  const ctx=await browser.newContext(); const page=await ctx.newPage();
  await ctx.route("https://atlas.test/**",r=>{ const f=path.join(DIR,new URL(r.request().url()).pathname.slice(1)||"index.html");
    fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:"text/html"}):r.fulfill({status:404,body:""}); });
  await page.addInitScript(MOCK.replace("__SEED__",JSON.stringify(SEED)).replace("__OWNER__",String(owner)));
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
  ok(!(await page.evaluate(()=>window.__mock.gist.calls)).includes("update_gist"),"no write when already equal");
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
  ok((await page.evaluate(()=>window.__mock.gist.calls)).length===0,"viewer: no connector calls");
  await ctx.close(); await browser.close();
})().catch(e=>{ console.error(e); process.exit(1); });
