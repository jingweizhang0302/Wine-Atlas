/* Wines to Try ⇄ private GitHub Gist sync inside claude.ai (CW-008).
   Runs in the tab shell (index.html), next to the database. Only for the atlas owner, and only when
   the "GitHub Gists" connector is granted to this artifact (capability mcp). Keeps the artifact's
   `wines` collection and the Gist file wine-atlas-wines.json (the same file the GitHub Pages copy
   reads, see build/gist_db.js, CC-021) the same:
   - on load, compares the two;
   - when the atlas list changes and GitHub has not changed since the last sync, writes the whole
     list to the Gist (debounced);
   - when only GitHub changed, or both changed, it does nothing on its own and offers a choice
     (bring GitHub's list into the atlas, or send the atlas list to GitHub) through
     window.__winesGist, which the Wines to Try page shows (build/wines_gist_sync.js).
   My Cellar (CW-010): the atlas's cellar, cellarMeta and cellarLog collections are copied one way into
   a second file of the same Gist, wine-atlas-cellar.json ({cellar:{id:data}, cellarMeta:{...},
   cellarLog:{...}}), whenever they differ from it. The atlas is the cellar's only source (Claude
   refreshes it from CellarTracker); the GitHub Pages copy only reads it.
   The Gist id is found at run time with list_gists, never written in this file (the atlas link is
   shared, and a private Gist is readable by anyone who has its address). */
(function(){
  if(window.__gistDb) return;                       /* GitHub Pages copy: build/gist_db.js is in charge */
  if(!window.claude || typeof window.claude.use!=="function") return;

  const SERVER="GitHub Gists", FILE="wine-atlas-wines.json", COLL="wines";
  const CFILE="wine-atlas-cellar.json", CCOLS=["cellar","cellarMeta","cellarLog"];
  const K_ID="atlas-wines-gist-id", K_BASE="atlas-wines-gist-base", K_AT="atlas-wines-gist-at";
  const ls={get(k){ try{ return localStorage.getItem(k)||""; }catch(e){ return ""; } },
            set(k,v){ try{ if(v) localStorage.setItem(k,v); else localStorage.removeItem(k); }catch(e){} }};

  /* canonical form: object keys sorted at every level, so key order never counts as a change */
  const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,kk)=>(o[kk]=x[kk],o),{}):x);
  const same=(a,b)=>canon(a)===canon(b);

  const S={status:"starting",error:"",errorCode:"",lastSync:ls.get(K_AT)||null,gistUrl:"",diff:null,count:0,
    cellar:{status:"starting",rows:0,error:""}};
  const subs=new Set();
  const emit=()=>{ const s=JSON.parse(JSON.stringify(S)); subs.forEach(f=>{ try{ f(s); }catch(e){} }); };
  const set=o=>{ Object.assign(S,o); emit(); };

  let db=null, mcp=null, local=null, remote=null, gistId=ls.get(K_ID), base=ls.get(K_BASE)||null;
  let timer=null, busy=false;
  const cel={cellar:null,cellarMeta:null,cellarLog:null};   /* atlas cellar collections, null until first snapshot */
  let celRemote=undefined, celTimer=null, celBusy=false;    /* canon of the Gist's cellar file; undefined = not read yet */

  function diffOf(a,b){            /* what b has that a lacks, and so on, by wine id */
    const add=[],remove=[],change=[]; const nm=(m,id)=>(m[id]&&m[id].name)||id;
    Object.keys(b).forEach(id=>{ if(!(id in a)) add.push(nm(b,id)); else if(!same(a[id],b[id])) change.push(nm(b,id)); });
    Object.keys(a).forEach(id=>{ if(!(id in b)) remove.push(nm(a,id)); });
    return {add,remove,change};
  }
  function fail(e,what){
    const code=(e&&e.code)||"upstream_error";
    set({status:"error",errorCode:code,error:(what?what+": ":"")+((e&&e.message)||String(e||"unknown error"))});
  }
  async function call(tool,input){ const r=await mcp.callTool(SERVER,tool,input,{cache:false}); return r?r.payload:null; }

  async function findGist(){
    if(gistId) return gistId;
    for(let page=1;page<=5;page++){
      const list=await call("list_gists",{perPage:100,page});
      const arr=Array.isArray(list)?list:(list&&Array.isArray(list.items)?list.items:[]);
      const g=arr.find(x=>x&&x.files&&x.files[FILE]);
      if(g){ gistId=String(g.id); ls.set(K_ID,gistId); return gistId; }
      if(arr.length<100) break;
    }
    return "";
  }
  async function readRemote(){
    const id=await findGist();
    if(!id){ const e=new Error("No Gist holding "+FILE+" was found in this GitHub account. Open the GitHub Pages copy once and connect it, or ask Claude to create it."); e.code="no_gist"; throw e; }
    let g;
    try{ g=await call("get_gist",{gist_id:id}); }
    catch(e){ if(e&&e.code==="tool_error"){ gistId=""; ls.set(K_ID,""); } throw e; }   /* deleted or replaced Gist: look it up again next time */
    const f=g&&g.files&&g.files[FILE];
    if(!f||typeof f.content!=="string"||f.truncated){ const e=new Error("Could not read "+FILE+" from the Gist."); e.code="tool_error"; throw e; }
    S.gistUrl=g.html_url&&/^https:\/\//.test(g.html_url)?g.html_url:"";
    const cf=g.files[CFILE];
    try{ celRemote=cf&&typeof cf.content==="string"&&!cf.truncated?canon(JSON.parse(cf.content||"{}")):null; }catch(e){ celRemote=null; }
    const m=JSON.parse(f.content||"{}");
    return m&&typeof m==="object"&&!Array.isArray(m)?m:{};
  }
  async function writeRemote(map){
    const id=await findGist();
    if(!id){ const e=new Error("No Gist to write to."); e.code="no_gist"; throw e; }
    try{ await call("update_gist",{gist_id:id,filename:FILE,content:JSON.stringify(map,null,2)}); }
    catch(e){ if(e&&e.code==="tool_error"){ gistId=""; ls.set(K_ID,""); } throw e; }
  }
  function scheduleIfDirty(){
    if(S.status==="synced"&&base&&local&&canon(local)!==base){ clearTimeout(timer); timer=setTimeout(check,1500); }
  }
  function markSynced(map){
    base=canon(map); ls.set(K_BASE,base);
    S.lastSync=new Date().toISOString(); ls.set(K_AT,S.lastSync);
    set({status:"synced",error:"",errorCode:"",diff:null,count:Object.keys(local||map).length});
  }

  /* My Cellar: one way, atlas → Gist */
  const celReady=()=>CCOLS.every(k=>cel[k]!==null);
  const setCel=o=>{ Object.assign(S.cellar,o); emit(); };
  async function cellarSync(){
    if(celBusy||!celReady()||!mcp) return;
    const val=JSON.parse(JSON.stringify({cellar:cel.cellar,cellarMeta:cel.cellarMeta,cellarLog:cel.cellarLog})), c=canon(val);
    S.cellar.rows=Object.keys(val.cellar).length;
    if(celRemote===undefined){ setCel({status:"waiting"}); return; }      /* the Gist is read by check() first */
    if(c===celRemote){ setCel({status:"synced",error:"",at:new Date().toISOString()}); return; }
    if(!Object.keys(val.cellar).length){ setCel({status:"synced",error:""}); return; }   /* never blank the Gist from an empty view */
    celBusy=true; setCel({status:"pushing"});
    try{
      const id=await findGist(); if(!id){ const e=new Error("No Gist to write to."); e.code="no_gist"; throw e; }
      await call("update_gist",{gist_id:id,filename:CFILE,content:JSON.stringify(val,null,2)});
      celRemote=c; setCel({status:"synced",error:"",at:new Date().toISOString()});
    }catch(e){
      if(e&&e.code==="tool_error"){ gistId=""; ls.set(K_ID,""); }
      setCel({status:"error",error:(e&&e.message)||String(e)});
    }
    celBusy=false;
    if(celReady()&&canon({cellar:cel.cellar,cellarMeta:cel.cellarMeta,cellarLog:cel.cellarLog})!==celRemote&&S.cellar.status==="synced") cellarSync();
  }
  function onCellar(k,map){ cel[k]=map; clearTimeout(celTimer); celTimer=setTimeout(cellarSync,1500); }

  /* compare atlas (local), GitHub (remote) and the last synced list (base) */
  async function check(){
    if(busy||!local) return; busy=true; clearTimeout(timer); set({status:"checking"});
    try{
      remote=await readRemote();
      const snap=JSON.parse(JSON.stringify(local)), L=canon(snap), R=canon(remote);
      if(L===R){ markSynced(snap); }
      else if(base&&R===base){ await writeRemote(snap); remote=snap; markSynced(snap); } /* only the atlas changed */
      else if(base&&L===base){ set({status:"github-newer",diff:diffOf(local,remote)}); } /* only GitHub changed */
      else set({status:"differs",diff:diffOf(local,remote)});                             /* both changed, or never synced here */
    }catch(e){ fail(e,"Checking the Gist"); }
    finally{ busy=false; scheduleIfDirty(); cellarSync(); }
  }
  function onLocal(map){
    local=map; S.count=Object.keys(map).length;
    if(S.status==="starting"){ check(); return; }
    if(S.status==="synced"&&base&&canon(map)!==base){ scheduleIfDirty(); }                /* check() pushes if GitHub is unchanged */
    else if(S.status==="github-newer"||S.status==="differs") set({diff:remote?diffOf(local,remote):S.diff});
    else emit();
  }

  /* the two choices offered when the lists differ */
  async function useAtlas(){
    if(busy||!local) return; busy=true; clearTimeout(timer); set({status:"pushing"});
    try{
      const snap=JSON.parse(JSON.stringify(local));
      await writeRemote(snap); remote=snap; markSynced(snap);
    }catch(e){ fail(e,"Writing the atlas list to the Gist"); }
    finally{ busy=false; scheduleIfDirty(); }
  }
  async function useGitHub(){
    if(busy||!local) return; busy=true; clearTimeout(timer); set({status:"pulling"});
    try{
      const r=await readRemote(), col=db.collection(COLL);
      const docRef=id=>typeof db.doc==="function"?db.doc(COLL+"/"+id):col.doc(id);
      for(const id of Object.keys(r)) if(!(id in local)||!same(local[id],r[id])) await docRef(id).set(JSON.parse(JSON.stringify(r[id])));
      for(const id of Object.keys(local)) if(!(id in r)) await docRef(id).delete();
      local=JSON.parse(JSON.stringify(r)); S.count=Object.keys(local).length;
      remote=r; markSynced(r);
    }catch(e){ fail(e,"Bringing the GitHub list into the atlas"); }
    finally{ busy=false; scheduleIfDirty(); }
  }

  window.__winesGist={
    getState:()=>JSON.parse(JSON.stringify(S)),
    onState(fn){ subs.add(fn); try{ fn(JSON.parse(JSON.stringify(S))); }catch(e){} return ()=>subs.delete(fn); },
    check:()=>check(), useAtlas:()=>useAtlas(), useGitHub:()=>useGitHub()
  };

  (async()=>{
    try{
      const user=await window.claude.use("user");
      const owner=user&&typeof user.isOwner==="function"?await user.isOwner():false;
      if(!owner){ set({status:"off"}); return; }                 /* viewers: nothing to show, nothing to call */
      mcp=await window.claude.use("mcp");
      if(!mcp){ set({status:"unavailable",errorCode:"not_granted"}); return; }
      db=await window.claude.use("db");
      if(!db){ set({status:"unavailable",errorCode:"no_db"}); return; }
      db.collection(COLL).onSnapshot(s=>{
        if(s&&s.metadata&&s.metadata.fromCache) return;
        const m={}; s.docs.forEach(d=>{ m[d.id]=d.data()||{}; }); onLocal(m);
      }, e=>fail(e,"Reading the atlas list"));
      CCOLS.forEach(k=>db.collection(k).onSnapshot(s=>{
        if(s&&s.metadata&&s.metadata.fromCache) return;
        const m={}; s.docs.forEach(d=>{ m[d.id]=d.data()||{}; }); onCellar(k,m);
      }, e=>setCel({status:"error",error:"Reading "+k+": "+((e&&e.message)||e)})));
    }catch(e){ fail(e,"Starting the Gist sync"); }
  })();
})();
