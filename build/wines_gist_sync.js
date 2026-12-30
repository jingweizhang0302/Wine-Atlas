/* Wines to Try: GitHub Gist sync bar inside claude.ai (CW-008). Shows the state kept by the tab
   shell's build/gist_sync.js (window.parent.__winesGist) to the atlas owner, and offers the choice
   when the atlas and GitHub lists differ. Hidden for everyone else and outside claude.ai. */
(function(){
  let G=null;
  try{ G=window.parent!==window&&window.parent.__winesGist; }catch(e){}
  if(!G) return;
  const addForm=document.getElementById("addForm");
  if(!addForm||!addForm.parentNode) return;

  const st=document.createElement("style");
  st.textContent=[
    ".gx-wrap{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;gap:8px;font-size:13px}",
    ".gx-wrap[hidden]{display:none!important}",
    ".gx-row{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between}",
    ".gx-info{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;color:var(--ink-2);min-width:0}",
    ".gx-dot{width:8px;height:8px;border-radius:50%;flex:none;background:var(--ink-3)}",
    ".gx-dot.ok{background:var(--ok)}.gx-dot.busy,.gx-dot.warn{background:var(--warn)}",
    ".gx-acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center}",
    ".gx-btn{background:none;color:var(--ink-2);border:1px solid var(--line-2);border-radius:7px;padding:5px 10px;font:inherit;font-size:12.5px;font-weight:500;cursor:pointer;min-height:32px}",
    ".gx-btn:hover{border-color:var(--accent);color:var(--ink)}",
    ".gx-btn.pri{background:var(--accent);color:#fff;border-color:var(--accent)}",
    ":root[data-theme='dark'] .gx-btn.pri{color:#1b1215}",
    "@media (prefers-color-scheme: dark){:root:not([data-theme='light']) .gx-btn.pri{color:#1b1215}}",
    ".gx-btn:disabled{opacity:.5;cursor:default}",
    ".gx-link{color:var(--accent);text-decoration:none;font-weight:500}.gx-link:hover{text-decoration:underline}",
    ".gx-diff{margin:0;padding-left:18px;color:var(--ink-2);font-size:12.5px;line-height:1.5}",
    ".gx-note{margin:0;color:var(--ink-2);font-size:12.5px;line-height:1.45}",
    ".gx-err{margin:0;color:var(--warn);font-size:12.5px}",
    /* CW-014: the differences in detail */
    ".gx-det{border-top:1px solid var(--line);padding-top:6px}",
    ".gx-det>summary{cursor:pointer;color:var(--ink-2);font-size:12.5px;font-weight:500}",
    ".gx-wines{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}",
    ".gx-wine{background:var(--panel-2);border-radius:8px;padding:7px 10px;font-size:12.5px;line-height:1.45;min-width:0}",
    ".gx-wine b{font-weight:600;color:var(--ink)}",
    ".gx-tag{display:inline-block;font-size:10.5px;font-weight:600;letter-spacing:.04em;border-radius:999px;padding:0 7px;margin-left:6px;border:1px solid var(--line-2);color:var(--ink-3);vertical-align:1px}",
    ".gx-f{display:grid;grid-template-columns:minmax(70px,auto) 1fr;gap:1px 10px;margin-top:4px}",
    ".gx-f .k{color:var(--ink-3)}",
    ".gx-f .v{min-width:0;overflow-wrap:anywhere;color:var(--ink-2)}",
    ".gx-f .v i{font-style:normal;color:var(--ink-3);margin-right:4px}"
  ].join("\n");
  document.head.appendChild(st);

  const box=document.createElement("section");
  box.className="gx-wrap"; box.id="gistSyncClaude"; box.setAttribute("aria-label","GitHub Gist sync"); box.hidden=true;
  addForm.parentNode.insertBefore(box,addForm);

  const el=(t,c,txt)=>{ const e=document.createElement(t); if(c) e.className=c; if(txt!=null) e.textContent=txt; return e; };
  const btn=(txt,fn,pri)=>{ const b=el("button","gx-btn"+(pri?" pri":""),txt); b.type="button"; b.addEventListener("click",fn); return b; };
  const ago=iso=>{ if(!iso) return ""; const s=Math.round((Date.now()-new Date(iso).getTime())/1000);
    if(!(s>=0)) return ""; if(s<60) return "just now"; if(s<3600) return Math.round(s/60)+" min ago";
    if(s<86400) return Math.round(s/3600)+" h ago"; return new Date(iso).toLocaleDateString(); };
  const list=(w,arr)=>arr.length?w+" "+arr.length+": "+arr.slice(0,4).join(", ")+(arr.length>4?" and "+(arr.length-4)+" more":""):"";
  let confirmFor="";
  /* CW-014: readable field names and values for the difference list */
  const FLD={name:"Name",category:"Type",status:"Status",producer:"Producer",appellation:"Appellation",region:"Region",grapes:"Grapes",
    grapesShort:"Grapes",priceUsd:"Price (US$)",price:"Price",myNote:"Your note",drink:"Drink",researched:"Researched",starred:"Starred",
    order:"Order",country:"Country",wineRegion:"Region",mainGrape:"Main grape",farming:"Farming",alcohol:"Alcohol",style:"Style",
    vinification:"Vinification",feedback:"Feedback",learn:"Points to learn",caveats:"Caveats",sources:"Sources",addedAt:"Added",
    source:"Atlas link",atlasLink:"Atlas link",age:"Ageing",wineSearcher:"Wine-Searcher words",appellationNote:"Appellation note",
    targetUsd:"Target price (US$)",targetBy:"Target set by",targetNote:"Target note",offers:"Offers",offersChecked:"Offers checked"};
  const fv=v=>{ if(v===undefined||v===null||v==="") return "(none)"; if(v===true) return "yes"; if(v===false) return "no";
    if(Array.isArray(v)) return v.length+(v.length===1?" item":" items");
    if(typeof v==="object") return v.wine||v.name||v.years||"(details)";
    const s=String(v); return s.length>90?s.slice(0,88)+"…":s; };
  function details(d){
    const rows=d.rows||[]; if(!rows.length) return null;
    const det=el("details","gx-det"); if(rows.length<=6) det.open=true;
    det.append(el("summary",null,"What differs ("+rows.length+(rows.length===1?" wine)":" wines)")));
    const ul=el("ul","gx-wines");
    rows.forEach(r=>{ const li=el("li","gx-wine"); li.append(el("b",null,r.name));
      li.append(el("span","gx-tag",r.kind==="github-only"?"only on GitHub":r.kind==="atlas-only"?"only in the atlas":"different"));
      if(r.fields&&r.fields.length){ const g=el("div","gx-f");
        r.fields.forEach(x=>{ g.append(el("span","k",FLD[x.f]||x.f)); const v=el("span","v");
          const a=el("span"); a.append(el("i",null,"Atlas"),fv(x.atlas)); const h=el("span"); h.append(el("i",null," · GitHub"),fv(x.github));
          v.append(a,h); g.append(v); });
        li.append(g); }
      ul.append(li); });
    det.append(ul); return det;
  }

  function render(s){
    box.textContent="";
    if(s.status==="off"||s.status==="starting"){ box.hidden=true; return; }
    box.hidden=false;
    const row=el("div","gx-row"), info=el("div","gx-info"), acts=el("div","gx-acts");
    const dot=el("span","gx-dot"); info.append(dot);
    const label=el("span"); info.append(label);
    row.append(info,acts); box.append(row);
    /* My Cellar in the same Gist (CW-010; the Gist is the master copy since CW-015) */
    const c=s.cellar||{}, cTxt={synced:c.how==="pulled"?"My Cellar brought in from the Gist ("+c.rows+" rows)":"My Cellar in sync with the Gist ("+c.rows+" rows)",
      pushing:"Copying My Cellar to the Gist…",pulling:"Bringing My Cellar in from the Gist…",waiting:"",starting:""}[c.status];
    const cel=()=>{ if(cTxt) info.append(el("span",null,"· "+cTxt)); if(c.status==="error") box.append(el("p","gx-err","My Cellar copy: "+c.error)); };
    const link=()=>{ if(s.gistUrl){ const a=el("a","gx-link","Open Gist"); a.href=s.gistUrl; a.target="_blank"; a.rel="noopener noreferrer"; info.append(a); } };

    if(s.status==="synced"){
      dot.classList.add("ok");
      label.textContent="GitHub Gist: in sync ("+s.count+" wines"+(s.lastSync?", "+ago(s.lastSync):"")+")";
      link(); cel(); acts.append(btn("Check GitHub",()=>G.check()));
    } else if(s.status==="checking"||s.status==="pushing"||s.status==="pulling"||s.status==="merging"){
      dot.classList.add("busy");
      label.textContent={checking:"Checking the GitHub Gist…",pushing:"Writing the atlas list to the GitHub Gist…",pulling:"Bringing the GitHub list into the atlas…",merging:"Merging the two lists…"}[s.status];
    } else if(s.status==="github-newer"||s.status==="differs"){
      dot.classList.add("warn");
      const d=s.diff||{add:[],remove:[],change:[]};
      label.textContent=s.status==="github-newer"?"The GitHub Gist has changes the atlas doesn't have.":"The atlas list and the GitHub Gist differ.";
      link();
      const ul=el("ul","gx-diff");
      [list("Only on GitHub",d.add),list("Only in the atlas",d.remove),list("Different",d.change)].filter(Boolean).forEach(t=>ul.append(el("li",null,t)));
      box.append(ul);
      const det=details(d); if(det) box.append(det);
      if(confirmFor){
        const m=d.merge||{kept:{atlas:[],github:[]},combined:[],both:[],count:0};
        const what=confirmFor==="github"
          ?"Make the atlas match GitHub: "+d.add.length+" added, "+d.change.length+" changed, "+d.remove.length+" removed from the atlas."
          :confirmFor==="merge"
          ?"Merge and keep both: "+[m.kept.github.length?m.kept.github.length+" kept from GitHub only":"",m.kept.atlas.length?m.kept.atlas.length+" kept from the atlas only":"",
             m.combined.length?m.combined.length+" combined change by change":"",
             m.both.length?m.both.length+" kept as two entries where both sides changed the same detail ("+m.both.map(x=>x.name+": "+x.fields.map(f=>FLD[f]||f).join(", ")).join("; ")+")":""].filter(Boolean).join(", ")
             +". Nothing is removed; the atlas and the Gist both end up with "+m.count+" wines."
          :"Make GitHub match the atlas: the Gist is overwritten with the atlas list ("+s.count+" wines).";
        box.append(el("p","gx-note",what));
        acts.append(btn("Cancel",()=>{ confirmFor=""; render(G.getState()); }),
          btn("Confirm",()=>{ const c=confirmFor; confirmFor=""; (c==="github"?G.useGitHub():c==="merge"?G.mergeBoth():G.useAtlas()); },true));
      } else {
        acts.append(btn("Use GitHub list",()=>{ confirmFor="github"; render(G.getState()); },false));
        acts.append(btn("Use atlas list",()=>{ confirmFor="atlas"; render(G.getState()); },false));
        if(typeof G.mergeBoth==="function") acts.append(btn("Merge and keep both",()=>{ confirmFor="merge"; render(G.getState()); },true));
      }
    } else if(s.status==="unavailable"){
      label.textContent="GitHub Gist sync is off: allow the GitHub Gists connector for this atlas (claude.ai asks the first time), or add it in Settings → Connectors.";
    } else if(s.status==="error"){
      dot.classList.add("warn");
      const c=s.errorCode;
      label.textContent=c==="needs_reauth"?"GitHub Gists needs reconnecting: claude.ai Settings → Connectors."
        :c==="server_not_connected"?"Add the GitHub Gists connector in claude.ai Settings → Connectors."
        :c==="not_in_manifest"||c==="approval_required"?"GitHub Gists isn't allowed for this atlas yet."
        :"GitHub Gist sync stopped.";
      if(s.error) box.append(el("p","gx-err",s.error));
      if(c!=="server_not_connected"&&c!=="needs_reauth") acts.append(btn("Try again",()=>G.check()));
    }
  }
  const unsub=G.onState(s=>{ if(s.status!=="github-newer"&&s.status!=="differs") confirmFor=""; render(s); });
  if(typeof unsub==="function") window.addEventListener("pagehide",()=>{ try{ unsub(); }catch(e){} },{once:true});
})();
