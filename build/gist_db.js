/* Private GitHub Gist database fallback for Wines to Try + atlas stars (CC-021).
   Only activates outside claude.ai (when window.claude is not already provided by the host).
   Preloads the 15 wines from tabs/seed.json in read-only mode, and syncs live to a private
   GitHub Gist (wine-atlas-wines.json) once the owner connects a GitHub token with gist scope. */
(function(){
  if(window.claude) return;

  const SEED = /*@WINES_SEED@*/{};
  const GIST_FILE = "wine-atlas-wines.json";
  const GIST_DESC = "Wine Atlas — Wines to Try";
  const K_TOK = "wine-atlas-gist-token";
  const K_ID  = "wine-atlas-gist-id";
  const K_CACHE = "wine-atlas-wines-cache";
  const K_LOGIN = "wine-atlas-gist-login";
  /* My Cellar (CW-010): read-only copy of the atlas's cellar collections, in a second file of the same
     Gist, written from claude.ai by build/gist_sync.js. Shown only once the Gist is connected. */
  const CELLAR_FILE = "wine-atlas-cellar.json";
  const CELLAR_COLS = ["cellar", "cellarMeta", "cellarLog"];
  const K_CCACHE = "wine-atlas-cellar-cache";
  const K_CAT = "wine-atlas-cellar-pulled-at";   /* when the cached cellar was last read from the Gist */

  const clone = x => JSON.parse(JSON.stringify(x));
  const lsGet = k => { try{ return localStorage.getItem(k) || ""; }catch(e){ return ""; } };
  const lsSet = (k,v) => { try{ if(v===null||v===undefined||v==="") localStorage.removeItem(k); else localStorage.setItem(k,String(v)); }catch(e){} };

  let token = lsGet(K_TOK).trim();
  let gistId = lsGet(K_ID).trim();
  let login = lsGet(K_LOGIN).trim();
  let docs = {};
  let cellar = {};
  try{ const cc = JSON.parse(lsGet(K_CCACHE) || "null"); if(cc && typeof cc === "object" && !Array.isArray(cc)) cellar = cc; }catch(e){}
  const cellarListeners = new Set();
  let cellarPulledAt = +(lsGet(K_CAT) || 0) || 0;
  try{
    const cached = JSON.parse(lsGet(K_CACHE) || "null");
    if(cached && typeof cached === "object" && !Array.isArray(cached) && Object.keys(cached).length) docs = cached;
    else docs = clone(SEED);
  }catch(e){ docs = clone(SEED); }

  let status = token && gistId ? "syncing" : "disconnected";
  let lastSync = null;
  let lastError = "";
  let saving = false;
  let writeChain = Promise.resolve();
  let lastPullAt = 0;

  const snapListeners = new Set();
  const stateListeners = new Set();

  function isConnected(){ return !!(token && gistId); }

  function getState(){
    return {
      connected: isConnected(),
      status,
      gistId: gistId || "",
      gistUrl: gistId ? "https://gist.github.com/" + gistId : "",
      login: login || "",
      lastSync,
      error: lastError,
      count: Object.keys(docs).length,
      seedCount: Object.keys(SEED).length
    };
  }

  function emitState(){
    const st = getState();
    stateListeners.forEach(fn => { try{ fn(st); }catch(e){} });
  }

  function makeSnap(map){
    return {
      docs: Object.entries(map).map(([id, data]) => ({
        id,
        data: () => clone(data)
      }))
    };
  }

  function emitDocs(){
    try{ lsSet(K_CACHE, JSON.stringify(docs)); }catch(e){}
    const snap = makeSnap(docs);
    snapListeners.forEach(fn => { try{ fn(snap); }catch(e){} });
    emitState();
  }

  async function ghFetch(path, opts){
    const o = Object.assign({ method: "GET", cache: "no-store" }, opts || {});
    const headers = Object.assign({
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + token
    }, o.headers || {});
    if(o.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
    o.headers = headers;
    const url = /^https?:/.test(path) ? path : "https://api.github.com" + path;
    const res = await fetch(url, o);
    if(!res.ok){
      let detail = "";
      try{ const j = await res.json(); detail = j && j.message ? j.message : ""; }catch(e){}
      const err = new Error("GitHub API " + res.status + (detail ? ": " + detail : ""));
      err.status = res.status;
      err.code = res.status === 401 || res.status === 403 ? "not_granted" : "io_error";
      throw err;
    }
    return res.json();
  }

  async function readGistDocs(g){
    const f = g && g.files && g.files[GIST_FILE];
    if(!f) return null;
    let raw = f.content || "";
    if(f.truncated && f.raw_url){
      const r = await fetch(f.raw_url, { cache: "no-store" });
      if(!r.ok) throw new Error("Could not read truncated gist file (" + r.status + ")");
      raw = await r.text();
    }
    const parsed = JSON.parse(raw || "{}");
    if(!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed;
  }

  async function readCellar(g){
    const f = g && g.files && g.files[CELLAR_FILE];
    if(!f) return { data: {}, present: false };
    try{
      let raw = f.content || "";
      if(f.truncated && f.raw_url){
        const r = await fetch(f.raw_url, { cache: "no-store" });
        if(!r.ok) return { data: {}, present: false };
        raw = await r.text();
      }
      const parsed = JSON.parse(raw || "{}");
      return { data: parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}, present: true };
    }catch(e){
      return { data: {}, present: false };
    }
  }

  function emitCellar(){
    try{ lsSet(K_CCACHE, isConnected() ? JSON.stringify(cellar) : ""); lsSet(K_CAT, isConnected() && cellarPulledAt ? String(cellarPulledAt) : ""); }catch(e){}
    cellarListeners.forEach(l => { try{ l(); }catch(e){} });
  }

  async function patchGist(map){
    const body = JSON.stringify({
      description: GIST_DESC,
      files: { [GIST_FILE]: { content: JSON.stringify(map, null, 2) } }
    });
    await ghFetch("/gists/" + encodeURIComponent(gistId), { method: "PATCH", body });
  }

  async function pull(){
    if(!isConnected()) return;
    status = "syncing"; lastError = ""; emitState();
    try{
      const g = await ghFetch("/gists/" + encodeURIComponent(gistId));
      const remote = await readGistDocs(g);
      if(remote === null){
        /* file missing inside the gist: initialize with current docs/seed */
        const init = Object.keys(docs).length ? docs : clone(SEED);
        await patchGist(init);
        docs = init;
      } else {
        docs = remote;
      }
      const cr = await readCellar(g);
      /* CW-017: note what changed since the copy this browser already had (none on a first connect) */
      const CC = window.__cellarChanges, prev = cellar;
      if(CC && cr.present && prev && prev.cellar && typeof prev.cellar === "object" && Object.keys(prev.cellar).length){
        try{ CC.record(CC.diff(prev, cr.data), "pulled", "GitHub Gist"); }catch(e){}
      }
      cellar = cr.data;
      lastPullAt = Date.now();
      cellarPulledAt = cr.present ? lastPullAt : 0;
      lastSync = new Date().toISOString();
      status = "connected"; lastError = "";
      emitDocs();
      emitCellar();
    }catch(e){
      status = "error";
      lastError = e && e.message ? e.message : "Could not load private Gist.";
      emitState();
      throw e;
    }
  }

  function mutate(fn){
    if(!isConnected()){
      const err = new Error("Connect your private Gist to save changes.");
      err.code = "not_granted";
      return Promise.reject(err);
    }
    const run = writeChain.then(async () => {
      const prev = clone(docs);
      const next = clone(docs);
      const res = fn(next);
      docs = next;
      saving = true; status = "syncing"; lastError = "";
      emitDocs();
      try{
        await patchGist(docs);
        lastSync = new Date().toISOString();
        status = "connected"; lastError = ""; saving = false;
        emitState();
        return res;
      }catch(e){
        docs = prev;
        status = "error";
        lastError = e && e.message ? e.message : "Could not save to private Gist.";
        saving = false;
        emitDocs();
        throw e;
      }
    });
    writeChain = run.catch(() => {});
    return run;
  }

  async function connect(rawToken, rawGistId){
    const t = String(rawToken || "").trim();
    const gid = String(rawGistId || "").trim().replace(/^https?:\/\/gist\.github\.com\/(?:[^/]+\/)?/, "").replace(/[/?#].*$/, "");
    if(!t) throw new Error("Paste a GitHub Personal Access Token with gist scope.");
    const prevTok = token, prevId = gistId, prevLogin = login;
    token = t; gistId = gid; login = "";
    status = "connecting"; lastError = ""; emitState();
    try{
      try{
        const u = await ghFetch("/user");
        if(u && u.login) login = u.login;
      }catch(e){}

      let target = null;
      if(gid){
        target = await ghFetch("/gists/" + encodeURIComponent(gid));
      } else {
        let found = null;
        for(let page = 1; page <= 5 && !found; page++){
          const list = await ghFetch("/gists?per_page=100&page=" + page);
          if(!Array.isArray(list) || !list.length) break;
          found = list.find(g => g && g.files && g.files[GIST_FILE]) || null;
          if(list.length < 100) break;
        }
        if(found){
          target = await ghFetch("/gists/" + encodeURIComponent(found.id));
        } else {
          const seedPayload = clone(SEED);
          target = await ghFetch("/gists", {
            method: "POST",
            body: JSON.stringify({
              description: GIST_DESC,
              public: false,
              files: { [GIST_FILE]: { content: JSON.stringify(seedPayload, null, 2) } }
            })
          });
        }
      }

      gistId = target.id;
      let loaded = await readGistDocs(target);
      if(!loaded || !Object.keys(loaded).length){
        loaded = clone(SEED);
        await patchGist(loaded);
      }
      docs = loaded;
      const cr = await readCellar(target);
      cellar = cr.data;
      lastPullAt = Date.now();
      cellarPulledAt = cr.present ? lastPullAt : 0;
      lsSet(K_TOK, token);
      lsSet(K_ID, gistId);
      lsSet(K_LOGIN, login);
      lastSync = new Date().toISOString();
      status = "connected"; lastError = "";
      emitDocs();
      emitCellar();
      return getState();
    }catch(e){
      token = prevTok; gistId = prevId; login = prevLogin;
      status = isConnected() ? "connected" : "disconnected";
      lastError = e && e.message ? e.message : "Could not connect to GitHub Gist.";
      emitState();
      throw e;
    }
  }

  function disconnect(){
    token = ""; gistId = ""; login = "";
    lsSet(K_TOK, ""); lsSet(K_ID, ""); lsSet(K_LOGIN, ""); lsSet(K_CACHE, "");
    docs = clone(SEED);
    cellar = {}; cellarPulledAt = 0; lsSet(K_CCACHE, ""); lsSet(K_CAT, "");
    status = "disconnected"; lastSync = null; lastError = "";
    emitDocs();
    emitCellar();
  }

  function newId(){
    return "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  const dbApi = {
    collection(name){
      if(CELLAR_COLS.includes(name)){
        /* read-only; refused until the Gist is connected, so the page can say how to see the cellar */
        return {
          onSnapshot(ok, bad){
            const l = () => {
              if(!isConnected()){ const err = new Error("Connect your private Gist to see the cellar."); err.code = "not_granted"; try{ bad && bad(err); }catch(e){} return; }
              try{ ok(makeSnap(cellar[name] || {})); }catch(e){}
            };
            cellarListeners.add(l); setTimeout(l, 0);
            return () => cellarListeners.delete(l);
          },
          add(){ const err = new Error("The cellar is read-only outside claude.ai"); err.code = "not_granted"; return Promise.reject(err); }
        };
      }
      if(name !== "wines"){
        return {
          onSnapshot(ok){ setTimeout(() => { try{ ok({ docs: [] }); }catch(e){} }, 0); return () => {}; },
          add(){ const err = new Error("Not available outside claude.ai"); err.code = "not_granted"; return Promise.reject(err); },
          doc(id){ return dbApi.doc(name + "/" + id); }
        };
      }
      return {
        onSnapshot(ok){
          snapListeners.add(ok);
          setTimeout(() => { try{ ok(makeSnap(docs)); }catch(e){} }, 0);
          return () => snapListeners.delete(ok);
        },
        add(obj){
          const id = newId();
          return mutate(m => { m[id] = clone(obj || {}); return { id }; });
        },
        doc(id){
          return dbApi.doc("wines/" + id);
        }
      };
    },
    doc(path){
      const parts = String(path || "").split("/");
      const col = parts[0], id = parts.slice(1).join("/");
      if(col !== "wines" || !id){
        const fail = () => { const err = new Error("Not available outside claude.ai"); err.code = "not_granted"; return Promise.reject(err); };
        return { set: fail, update: fail, delete: fail };
      }
      return {
        set(obj){ return mutate(m => { m[id] = clone(obj || {}); }); },
        update(patch){ return mutate(m => { m[id] = Object.assign({}, m[id] || {}, clone(patch || {})); }); },
        delete(){ return mutate(m => { delete m[id]; }); }
      };
    }
  };

  const userApi = {
    isOwner: async () => false,
    can: async perm => perm === "data.write" ? isConnected() : true,
    canEdit: async () => isConnected()
  };

  window.claude = {
    use(name){
      if(name === "db") return Promise.resolve(dbApi);
      if(name === "user") return Promise.resolve(userApi);
      return Promise.resolve(null);
    }
  };

  window.__gistDb = {
    getState,
    onState(fn){ stateListeners.add(fn); try{ fn(getState()); }catch(e){} return () => stateListeners.delete(fn); },
    connect,
    sync: pull,
    /* CW-011: where My Cellar came from and when it was read, for the note on the cellar page */
    cellarInfo(){ return { file: CELLAR_FILE, pulledAt: cellarPulledAt ? new Date(cellarPulledAt).toISOString() : "", rows: Object.keys(cellar.cellar || {}).length }; },
    onCellar(fn){ cellarListeners.add(fn); return () => cellarListeners.delete(fn); },
    disconnect
  };

  if(isConnected()){
    pull().catch(() => {});
  }

  const maybePull = () => {
    if(isConnected() && !saving && Date.now() - lastPullAt > 30000){
      pull().catch(() => {});
    }
  };
  window.addEventListener("focus", maybePull);
  document.addEventListener("visibilitychange", () => {
    if(document.visibilityState === "visible") maybePull();
  });
})();
