/* v36 back buttons (shared by every region tab).
   A producer's panel gets "← Back to <its appellation>"; an appellation's panel gets
   "← Back to <the larger appellation it sits in>", or to its region where there is none.
   Appended after the page's own script. Two adapters:
   - Bordeaux-family pages (Bordeaux, Rhône, Loire, Jura): wraps infoCh / infoApp.
   - Burgundy and Chablis (imported originals): wraps infoClimat0 / infoPlot0 / openDom. */
(function(){
  if(window.__bkNav) return; window.__bkNav=1;
  const st=document.createElement("style");
  st.textContent=`.bk-btn{display:inline-flex;align-items:center;gap:.4em;max-width:100%;margin:0 0 8px;padding:3px 11px 3px 9px;
  font:inherit;font-size:12.5px;line-height:1.35;color:inherit;background:transparent;border:1px solid color-mix(in srgb,currentColor 30%,transparent);
  border-radius:999px;cursor:pointer;opacity:.82;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bk-btn:hover,.bk-btn:focus-visible{opacity:1;border-color:currentColor}
.bk-btn .bk-ar{font-size:1.05em;line-height:1}
.dw-body>.bk-btn{margin-top:2px}`;
  document.head.appendChild(st);
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const btn=(name,attrs)=>`<button type="button" class="bk-btn" ${attrs} title="Back to ${esc(name)}"><span class="bk-ar" aria-hidden="true">←</span><span>Back to ${esc(name)}</span></button>`;
  const put=(el,html)=>{ if(el) el.insertAdjacentHTML("afterbegin",html); };
  window.ATLAS_BACK={btn,esc};

  /* ---------- Bordeaux-family pages ---------- */
  if(typeof infoCh==="function"&&typeof infoApp==="function"&&typeof APPS!=="undefined"&&typeof CH!=="undefined"&&typeof mapInfo!=="undefined"){
    /* appellations that sit inside a larger one in this atlas (by app key) */
    const PARENT={"barsac":"sauternes","chateau-grillet":"condrieu",
      "roche-aux-moines":"savennieres","coulee-de-serrant":"savennieres","quarts-de-chaume":"layon","bonnezeaux":"layon","saumur-champigny":"saumur",
      "pupillin":"arbois"};
    const AK={}; APPS.forEach((a,i)=>AK[a.k]=i);
    const nReg=typeof REG!=="undefined"?REG.length:0;
    const regName=rk=>{ const r=(REG||[]).find(x=>x[0]===rk); return r?r[1]:rk; };
    /* the appellation a producer's panel goes back to: the one being looked at, if the producer has vines in it */
    const appOf=ci=>{ const c=CH[ci]; return (S.app!==null&&S.app!==undefined&&c.apps&&c.apps.some(x=>x[0]===S.app))?S.app:c.a; };
    const oCh=infoCh;
    infoCh=function(ci){ const r=oCh.apply(this,arguments); const ai=appOf(ci); if(ai>=0&&APPS[ai]) put(mapInfo,btn(APPS[ai].n,`data-app="${ai}"`)); return r; };
    const oApp=infoApp;
    infoApp=function(ai){ const r=oApp.apply(this,arguments); const a=APPS[ai]; if(!a) return r;
      const p=a.pa!=null?a.pa:AK[PARENT[a.k]];   /* California's data says which AVA an AVA sits in */
      if(p!==undefined&&p!==ai) put(mapInfo,btn(APPS[p].n,`data-app="${p}"`));
      else if(nReg>1&&a.r) put(mapInfo,btn(regName(a.r),`data-reg="${esc(a.r)}"`));
      return r; };
    /* the château/domaine drawer is a copy of the panel: there the button closes it and goes back on the map */
    const dw=document.getElementById("dwBody");
    if(dw) dw.addEventListener("click",e=>{ const b=e.target.closest(".bk-btn"); if(!b) return; e.preventDefault();
      if(typeof closeDrawer==="function") closeDrawer();
      if(b.dataset.app!==undefined) openApp(+b.dataset.app,true); else if(b.dataset.reg) openReg(b.dataset.reg,true);
      const m=document.getElementById("map"); if(m) m.scrollIntoView({behavior:"smooth",block:"start"}); });
    return;
  }

  /* ---------- Burgundy and Chablis ---------- */
  if(typeof infoClimat0==="function"&&typeof openDom==="function"&&typeof mapSites!=="undefined"){
    const vname=d=>d.n.replace(" & Flagey-Échezeaux","");
    /* a pinned climat (on the map or in its card) goes back to its village appellation */
    const oC=infoClimat0;
    infoClimat0=function(f){ const r=oC.apply(this,arguments);
      if(pinned!==null){ const d=mapSites[f.v]; if(d&&SIDX[d.s]!==undefined) put(mapInfo,btn(vname(d),`data-vgo="${esc(d.s)}"`)); }
      return r; };
    window.infoClimat0=infoClimat0;
    /* a pinned village lieu-dit likewise */
    const oP=infoPlot0;
    infoPlot0=function(p,isPinned){ const r=oP.apply(this,arguments);
      if(isPinned){ const d=DATA.find(x=>x.s===p.app)||mapSites[p.v]; if(d&&SIDX[d.s]!==undefined) put(mapInfo,btn(vname(d),`data-vgo="${esc(d.s)}"`)); }
      return r; };
    window.infoPlot0=infoPlot0;
    /* the producer drawer goes back to the appellation it was opened from: the climat card or
       map panel underneath (just close the drawer), the village card it was opened in, or
       else the producer's first village, pinned on the map */
    let bkAct=null;
    const headName=el=>{ const h=el&&el.querySelector("h4"); return h?h.textContent.trim():""; };
    const oD=openDom;
    openDom=function(name,origin){ const r=oD.apply(this,arguments);
      bkAct=null; const body=document.getElementById("dwBody"); if(!body) return r;
      const cd=document.getElementById("cdrawer"), cdI=document.getElementById("cdInfo");
      const o=origin&&origin.closest?origin:null;
      let label="", go=null;
      if(cd&&cd.classList.contains("open")&&headName(cdI)){ label=headName(cdI); }
      else if(o&&mapInfo.contains(o)&&(pinned!==null||plotPin!==null||vilPin)&&headName(mapInfo)){ label=headName(mapInfo); }
      else if(o&&o.closest("[data-village]")){
        const pan=o.closest("li.cpan"), vk=o.closest("[data-village]").dataset.village, d=DATA.find(x=>x.s===vk);
        label=pan&&typeof climOpen!=="undefined"&&climOpen&&climOpen.btn?climOpen.btn.dataset.clim:(d?vname(d):"");
      } else {
        const v=(domIndex[name]||[]).find(d=>SIDX[d.s]!==undefined);
        if(v){ label=vname(v); go=()=>{ if(typeof pinOnMap==="function") pinOnMap("v",v.s,v.n); }; }
      }
      if(label){ bkAct=go||(()=>{}); put(body,btn(label,"data-bk-dom")); }
      return r; };
    window.openDom=openDom;
    const body=document.getElementById("dwBody");
    if(body) body.addEventListener("click",e=>{ const b=e.target.closest(".bk-btn[data-bk-dom]"); if(!b) return; e.preventDefault(); e.stopPropagation();
      const go=bkAct; closeDom(); if(go) go(); },true);
  }
})();
