/* Private GitHub Gist sync bar for Wines to Try (CC-021).
   Only activates when running under the GitHub Gist fallback (outside claude.ai). */
(function(){
  let G = null;
  try{ G = window.parent && window.parent.__gistDb; }catch(e){}
  if(!G) return;

  const st = document.createElement("style");
  st.textContent = [
    ".gs-wrap{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;gap:10px;font-size:13px}",
    ".gs-row{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between}",
    ".gs-info{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;color:var(--ink-2);min-width:0}",
    ".gs-dot{width:8px;height:8px;border-radius:50%;flex:none;background:var(--ink-3)}",
    ".gs-dot.ok{background:var(--ok)}",
    ".gs-dot.busy{background:var(--warn)}",
    ".gs-dot.err{background:var(--warn)}",
    ".gs-acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center}",
    ".gs-btn{background:none;color:var(--ink-2);border:1px solid var(--line-2);border-radius:7px;padding:5px 10px;font:inherit;font-size:12.5px;font-weight:500;cursor:pointer}",
    ".gs-btn:hover{border-color:var(--accent);color:var(--ink)}",
    ".gs-btn.pri{background:var(--accent);color:#fff;border-color:var(--accent)}",
    ":root[data-theme='dark'] .gs-btn.pri{color:#1b1215}",
    "@media (prefers-color-scheme: dark){:root:not([data-theme='light']) .gs-btn.pri{color:#1b1215}}",
    ".gs-btn:disabled{opacity:.5;cursor:default}",
    ".gs-link{color:var(--accent);text-decoration:none;font-weight:500}",
    ".gs-link:hover{text-decoration:underline}",
    ".gs-form{border-top:1px solid var(--line);padding-top:10px;display:flex;flex-direction:column;gap:9px}",
    ".gs-help{margin:0;color:var(--ink-2);line-height:1.45;font-size:12.5px}",
    ".gs-grid{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}",
    ".gs-grid label{display:flex;flex-direction:column;gap:4px;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);font-weight:600;flex:1 1 200px;min-width:0}",
    ".gs-grid input{font-size:13px;padding:7px 9px}",
    ".gs-err{margin:0;color:var(--warn);font-size:12.5px}"
  ].join("\n");
  document.head.appendChild(st);

  const addForm = document.getElementById("addForm");
  if(!addForm || !addForm.parentNode) return;

  const box = document.createElement("section");
  box.className = "gs-wrap";
  box.id = "gistSync";
  box.setAttribute("aria-label", "Private Gist sync");
  addForm.parentNode.insertBefore(box, addForm);

  let panelOpen = false;
  let busy = false;
  let formErr = "";

  const el = (t, c, txt) => {
    const e = document.createElement(t);
    if(c) e.className = c;
    if(txt !== undefined && txt !== null) e.textContent = txt;
    return e;
  };

  function fmtTime(iso){
    if(!iso) return "";
    try{
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }catch(e){ return ""; }
  }

  function render(s){
    const curTok = document.getElementById("gsTok")?.value || "";
    const curId  = document.getElementById("gsId")?.value || "";
    box.textContent = "";

    const row = el("div", "gs-row");
    const info = el("div", "gs-info");
    const dot = el("span", "gs-dot" + (s.status === "connected" ? " ok" : s.status === "syncing" || s.status === "connecting" ? " busy" : s.status === "error" ? " err" : ""));
    info.appendChild(dot);

    if(s.connected){
      const label = s.status === "syncing" ? "Syncing Private Gist…"
        : s.status === "error" ? "Sync error"
        : "Private Gist connected";
      info.appendChild(el("strong", null, label));
      if(s.login) info.appendChild(el("span", null, "@" + s.login));
      if(s.gistUrl){
        const a = el("a", "gs-link", "Open Gist ↗");
        a.href = s.gistUrl; a.target = "_blank"; a.rel = "noopener noreferrer";
        info.appendChild(a);
      }
      const tm = fmtTime(s.lastSync);
      if(tm && s.status === "connected") info.appendChild(el("span", null, "saved " + tm));
    } else {
      info.appendChild(el("strong", null, "Read-only preview"));
      info.appendChild(el("span", null, "Showing " + s.count + " preloaded wines · connect a Private Gist to add or edit"));
    }
    row.appendChild(info);

    const acts = el("div", "gs-acts");
    if(s.connected){
      const syncBtn = el("button", "gs-btn", s.status === "syncing" ? "Syncing…" : "Sync now");
      syncBtn.type = "button";
      syncBtn.disabled = busy || s.status === "syncing";
      syncBtn.addEventListener("click", () => { G.sync().catch(() => {}); });
      acts.appendChild(syncBtn);

      const disBtn = el("button", "gs-btn", "Disconnect");
      disBtn.type = "button";
      disBtn.disabled = busy;
      disBtn.addEventListener("click", () => {
        formErr = "";
        panelOpen = false;
        G.disconnect();
      });
      acts.appendChild(disBtn);
    } else {
      const btn = el("button", "gs-btn pri", panelOpen ? "Hide setup" : "Connect Private Gist");
      btn.type = "button";
      btn.addEventListener("click", () => {
        panelOpen = !panelOpen;
        formErr = "";
        render(G.getState());
        if(panelOpen) document.getElementById("gsTok")?.focus();
      });
      acts.appendChild(btn);
    }
    row.appendChild(acts);
    box.appendChild(row);

    if(s.error && !panelOpen){
      box.appendChild(el("p", "gs-err", s.error));
    }

    if(!s.connected && panelOpen){
      const fm = el("form", "gs-form");
      const help = el("p", "gs-help");
      help.appendChild(document.createTextNode("Create a GitHub token with only the "));
      help.appendChild(el("strong", null, "gist"));
      help.appendChild(document.createTextNode(" scope ("));
      const a = el("a", "gs-link", "generate token on GitHub ↗");
      a.href = "https://github.com/settings/tokens/new?scopes=gist&description=Wine+Atlas+Gist";
      a.target = "_blank"; a.rel = "noopener noreferrer";
      help.appendChild(a);
      help.appendChild(document.createTextNode(" — or use a fine-grained token with Account → Gists: Read and write). Leave Gist ID blank to auto-find your existing Wine Atlas Gist or create a new private Gist preloaded with the " + s.seedCount + " wines. Your token stays only in this browser's localStorage."));
      fm.appendChild(help);

      const grid = el("div", "gs-grid");
      const l1 = el("label", null, "GitHub Token (gist scope)");
      const i1 = el("input");
      i1.id = "gsTok"; i1.type = "password"; i1.autocomplete = "off"; i1.placeholder = "ghp_… or github_pat_…"; i1.value = curTok;
      l1.appendChild(i1); grid.appendChild(l1);

      const l2 = el("label", null, "Gist ID (optional)");
      const i2 = el("input");
      i2.id = "gsId"; i2.type = "text"; i2.autocomplete = "off"; i2.placeholder = "Auto-find or create private Gist"; i2.value = curId;
      l2.appendChild(i2); grid.appendChild(l2);

      const sub = el("button", "gs-btn pri", busy ? "Connecting…" : "Connect & preload");
      sub.type = "submit"; sub.disabled = busy;
      grid.appendChild(sub);
      fm.appendChild(grid);

      if(formErr || s.error){
        fm.appendChild(el("p", "gs-err", formErr || s.error));
      }

      fm.addEventListener("submit", async e => {
        e.preventDefault();
        const tok = i1.value.trim(), gid = i2.value.trim();
        if(!tok){ formErr = "Paste your GitHub token first."; render(G.getState()); i1.focus(); return; }
        busy = true; formErr = ""; render(G.getState());
        try{
          await G.connect(tok, gid);
          busy = false; panelOpen = false; formErr = "";
          render(G.getState());
        }catch(err){
          busy = false;
          formErr = (err && err.message) || "Could not connect. Check that your token has gist permission.";
          render(G.getState());
        }
      });

      box.appendChild(fm);
    }
  }

  /* If the user tries to add a wine before connecting, open the Connect panel cleanly */
  addForm.addEventListener("submit", e => {
    if(!G.getState().connected){
      e.preventDefault();
      e.stopImmediatePropagation();
      panelOpen = true;
      formErr = "Connect your Private Gist above to add and save wines.";
      render(G.getState());
      document.getElementById("gsTok")?.focus();
    }
  }, true);

  const unsub = G.onState(render);
  if(typeof unsub === "function") window.addEventListener("pagehide", () => { try{ unsub(); }catch(e){} }, { once: true });
})();
