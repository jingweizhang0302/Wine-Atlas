/* v37 producers in several appellations (owner, 26 Nov: "If a single producer makes wine for multiple
   regions and are listed under multiple regions, their card should state as such and ... list the
   top wine by region; if they have multiple highly rated cuvees per region, also list them out").
   Shared by Bordeaux, Loire, Jura, Burgundy and Chablis; the Rhône pages carry the same code in their
   own page.js (ctxApp, plotBox, pin(ci,fly,ai), multiApp, topWines), so this file stands aside there.
   Appended after the page's own script and before backnav.js. The build puts MA_TOP (name -> [[app key,
   wine], ...]) and MA_NAMES (key -> [name, [app keys it covers]]) before it.
   - Bordeaux-family pages: a producer opened from an appellation it has vines in stays in that
     appellation (title line, "All of", the map flies to its plots there); its card lists every
     appellation it has vines in (li[data-pinapp], the current one .cur) and its top wines by
     appellation (dl.tw), the current appellation first.
   - Burgundy and Chablis: the producer drawer marks the village it was opened from, lists that first,
     and adds the top wines by appellation (dl.tw) from the atlas's own wine list. */
(function(){
  if(window.__multiApp) return; window.__multiApp=1;
  const TOP=(typeof MA_TOP!=="undefined"&&MA_TOP)||{}, NAMES=(typeof MA_NAMES!=="undefined"&&MA_NAMES)||{};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const st=document.createElement("style");
  st.textContent=`.ma-list li{cursor:pointer}
.ma-list li.cur .nm{font-weight:600}
.ma-list li small.ma-t{margin-left:.35em;padding:0 .45em;border:1px solid color-mix(in srgb,currentColor 30%,transparent);border-radius:999px;font-size:.78em;opacity:.8}
dl.tw{display:grid;grid-template-columns:minmax(6.5em,max-content) 1fr;gap:4px 12px;margin:6px 0 4px}
dl.tw dt{font-weight:600;margin:0}
dl.tw dd{margin:0}
dl.tw dd .tw-w{display:block}
dl.tw dd small{opacity:.7}
dl.tw dt.cur::after{content:" · " attr(data-cur);font-weight:400;font-size:.8em;opacity:.7}
.dw-vills button.cur{border-color:var(--accent);color:var(--accent-ink);font-weight:600}
.dw-body dl.tw{font-size:13px}`;
  document.head.appendChild(st);

  /* ---------- Bordeaux-family pages ---------- */
  if(typeof infoCh==="function"&&typeof infoApp==="function"&&typeof APPS!=="undefined"&&typeof CH!=="undefined"&&typeof mapInfo!=="undefined"&&typeof pin==="function"){
    if(typeof window.multiApp==="function"||typeof window.topWines==="function") return;   /* the Rhône pages have their own */
    const AK={}; APPS.forEach((a,i)=>AK[a.k]=i);
    const fmtH=v=>typeof fmt==="function"?fmt(v):String(v);
    const appsIn=c=>(c.apps||[]).filter(x=>x[0]>=0&&x[1]>0);
    const ctxApp=ci=>{ const c=CH[ci]; return (S.app!==null&&S.app!==undefined&&(c.apps||[]).some(x=>x[0]===S.app))?S.app:c.a; };
    window.ctxApp=ctxApp;
    function plotBox(ci,ai){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
      (typeof PL!=="undefined"?PL:[]).forEach(p=>{ if(p[0]!==ci||p[6]!==ai) return; for(const poly of String(p[4]).split(" ")){ const v=poly.split(";")[0].split(",").map(Number); let x=0,y=0;
        for(let i=0;i+1<v.length;i+=2){ x+=v[i]; y+=v[i+1]; const X=x/100,Y=y/100; if(X<x0)x0=X; if(X>x1)x1=X; if(Y<y0)y0=Y; if(Y>y1)y1=Y; } } });
      return x1>x0?[x0,y0,x1,y1]:null; }
    window.plotBox=plotBox;
    /* pin(ci,fly,ai): ai picks the appellation to show the producer in; otherwise the one being looked at */
    const oPin=pin;
    pin=function(ci,fly,ai){ const c=CH[ci]; if(!c) return oPin.apply(this,arguments);
      if(ai!==undefined&&ai!==null&&ai>=0&&(c.apps||[]).some(x=>x[0]===ai)){ S.app=ai; if(APPS[ai]) S.reg=APPS[ai].r; }
      const cx=ctxApp(ci);
      if(cx===c.a||!fly) return oPin.call(this,ci,fly);
      const r=oPin.call(this,ci,false), pb=plotBox(ci,cx);
      setVB(pb?fitBox(pb,.35):fitBox(appBox(cx),.06),true);
      return r; };
    window.pin=pin;
    /* the card */
    function multiApp(ci){ const c=CH[ci], cur=ctxApp(ci), ins=appsIn(c).slice().sort((p,q)=>(q[0]===cur)-(p[0]===cur)||(q[0]===c.a)-(p[0]===c.a)||q[1]-p[1]);
      if(ins.length<2) return "";
      return `<h5 class="ma-h">Vines in ${ins.length} appellations</h5><ul class="key ma-list">`
       +ins.map(([ai,ha])=>`<li data-pinapp="${ci}~${ai}"${ai===cur?' class="cur"':""} title="See ${esc(c.n)} in ${esc(APPS[ai].n)}"><span class="sw" style="background:var(--accent);opacity:${ai===cur?.85:.3}"></span><span class="nm">${esc(APPS[ai].n)}${ai===cur?'<small class="ma-t">shown</small>':""}${ai===c.a?'<small class="ma-t">home</small>':""}</span><span class="ha">${fmtH(ha)} ha</span></li>`).join("")
       +`</ul><p class="note">It is listed under each of these appellations. Hectares are its vines on record in each; click one to see the producer there.</p>`; }
    function topWines(ci){ const c=CH[ci], cur=ctxApp(ci), ins=appsIn(c); if(ins.length<2) return "";
      const L=TOP[c.n]||[], by={}; L.forEach(([k,w])=>(by[k]=by[k]||[]).push(w));
      if(!L.length&&c.w&&c.w.gv) by[APPS[c.a].k]=[c.w.gv];
      /* rows: each appellation it has vines in (a shared name such as "Côtes du Jura" stands for its sections) */
      const keyOf=ai=>{ const k=APPS[ai].k; for(const g in NAMES) if(NAMES[g][1].includes(k)&&by[g]) return g; return k; };
      const nameOf=k=>NAMES[k]?NAMES[k][0]:(AK[k]!==undefined?APPS[AK[k]].n:k);
      const rows=[], seen=new Set();
      ins.slice().sort((p,q)=>(q[0]===cur)-(p[0]===cur)||(q[0]===c.a)-(p[0]===c.a)||q[1]-p[1]).forEach(([ai])=>{ const k=keyOf(ai); if(seen.has(k)) return; seen.add(k); rows.push([k,ai===cur]); });
      Object.keys(by).forEach(k=>{ if(!seen.has(k)){ seen.add(k); rows.push([k,false]); } });
      return `<h5 class="tw-h">Top wines by appellation</h5><dl class="facts tw">`+rows.map(([k,isCur])=>`<dt${isCur?' class="cur" data-cur="shown"':""}>${esc(nameOf(k))}</dt><dd>${by[k]?by[k].map(w=>`<span class="tw-w">${esc(w)}</span>`).join(""):`<small>vines on record, but no wine sold under this name that we know of; the grapes most likely go into its other wines</small>`}</dd>`).join("")
       +`</dl><p class="note">The best-known wines in each appellation, our summary from general trade knowledge; not every cuvée.</p>`; }
    window.multiApp=multiApp; window.topWines=topWines;
    const oCh=infoCh;
    infoCh=function(ci){ const r=oCh.apply(this,arguments); const c=CH[ci]; if(!c) return r;
      const cx=ctxApp(ci);
      if(cx!==c.a&&APPS[cx]){
        /* the title line and the "All of" link follow the appellation being looked at */
        const sub=mapInfo.querySelector("p.sub"), hn=APPS[c.a].n;
        if(sub&&sub.textContent.startsWith(hn)) sub.textContent=APPS[cx].n+sub.textContent.slice(hn.length);
        mapInfo.querySelectorAll(`button.tlink[data-app="${c.a}"]`).forEach(b=>{ b.dataset.app=cx; b.textContent="All of "+APPS[cx].n; });
        mapInfo.querySelectorAll("button.tlink[data-fly]").forEach(b=>{ b.removeAttribute("data-fly"); b.dataset.flyapp=ci+"~"+cx; b.textContent="Zoom to its vines here"; });
      }
      const html=multiApp(ci)+topWines(ci);
      if(html){
        const at=[...mapInfo.querySelectorAll("h5")].find(h=>/^Ownership on record/.test(h.textContent));
        if(at) at.insertAdjacentHTML("beforebegin",html); else mapInfo.insertAdjacentHTML("beforeend",html);
        mapInfo.querySelectorAll("p.note").forEach(p=>{ if(/^By appellation:/.test(p.textContent)&&appsIn(c).length===(c.apps||[]).length) p.remove(); });
      }
      return r; };
    window.infoCh=infoCh;
    const go=(el,inDrawer)=>{ const pa=el.closest("[data-pinapp]"); if(pa){ const [ci,ai]=pa.dataset.pinapp.split("~").map(Number); pin(ci,true,ai);
        if(inDrawer){ const b=document.getElementById("dwBody"); if(b){ b.innerHTML=mapInfo.innerHTML; b.scrollTop=0; } } return true; }
      const fa=el.closest("[data-flyapp]"); if(fa){ const [ci,ai]=fa.dataset.flyapp.split("~").map(Number), pb=plotBox(ci,ai); if(pb) setVB(fitBox(pb,.35),true); return true; }
      return false; };
    mapInfo.addEventListener("click",e=>{ if(go(e.target,false)){ e.stopPropagation(); e.preventDefault(); } },true);
    const dw=document.getElementById("dwBody");
    if(dw) dw.addEventListener("click",e=>{ if(e.target.closest("[data-pinapp]")&&go(e.target,true)){ e.stopPropagation(); e.preventDefault(); } },true);
    /* a deep link to a producer opens it in the appellation the link names */
    if(typeof window.__openPlace==="function"){ const oP=window.__openPlace;
      window.__openPlace=function(kind,slug,name){ const r=oP.apply(this,arguments);
        if(kind==="ch"&&S.sel!==null&&AK[slug]!==undefined&&AK[slug]!==CH[S.sel].a&&(CH[S.sel].apps||[]).some(x=>x[0]===AK[slug])) pin(S.sel,true,AK[slug]);
        return r; }; }
    return;
  }

  /* ---------- Burgundy and Chablis ---------- */
  if(typeof openDom==="function"&&typeof DATA!=="undefined"&&typeof W!=="undefined"&&typeof domIndex!=="undefined"){
    const fold=s=>(typeof wfold==="function"?wfold(s):String(s).toLowerCase());
    const clean=w=>(typeof wclean==="function"?wclean(w):String(w).replace(/ M$/,""));
    const vname=d=>d.n.replace(" & Flagey-Échezeaux","");
    const CLI=typeof CLIM!=="undefined"?CLIM:{};
    /* every name a wine can start with, longest first: villages ("Gevrey-Chambertin ...") and grands crus ("Chambertin", "Corton-Charlemagne") */
    const PFX=[]; DATA.forEach(d=>{ PFX.push([fold(vname(d)),d.s]); ((CLI[d.s]||{}).g||[]).forEach(g=>PFX.push([fold(g[0]),d.s])); });
    PFX.sort((a,b)=>b[0].length-a[0].length);
    const villOf=w=>{ const k=fold(clean(w)); for(const [p,s] of PFX){ if(p&&(k===p||k.startsWith(p+" "))) return s; } return null; };
    const LV={g:"grand cru","1":"1er cru",v:"",r:""};
    /* the village the drawer was opened from */
    const byName=n=>{ if(!n) return null; const f=fold(n); const d=DATA.find(x=>fold(vname(x))===f||fold(x.n)===f); if(d) return d.s;
      const c=DATA.find(x=>{ const cl=CLI[x.s]||{}; return [...(cl.g||[]),...(cl.p||[])].some(g=>fold(g[0])===f); }); return c?c.s:null; };
    function ctxVill(name,origin){ const vs=(domIndex[name]||[]).map(d=>d.s), o=origin&&origin.closest?origin:null; let s=null;
      if(o&&o.closest("[data-village]")) s=o.closest("[data-village]").dataset.village;
      if(!s){ const cd=document.getElementById("cdrawer"), cdI=document.getElementById("cdInfo"), h=cdI&&cdI.querySelector("h4");
        if(cd&&cd.classList.contains("open")&&h) s=byName(h.textContent.trim()); }
      if(!s&&o&&typeof mapInfo!=="undefined"&&mapInfo.contains(o)){ if(typeof mapView!=="undefined"&&mapView!==null&&typeof mapSites!=="undefined"&&mapSites[mapView]) s=mapSites[mapView].s;
        else { const h=mapInfo.querySelector("h4"); s=byName(h&&h.textContent.trim()); } }
      return s&&vs.includes(s)?s:null; }
    const oD=openDom;
    openDom=function(name,origin){ const r=oD.apply(this,arguments);
      const body=document.getElementById("dwBody"), dr=document.getElementById("drawer");
      if(!body||(dr&&dr.dataset.mode!=="dom")) return r;
      const vills=domIndex[name]||[]; if(vills.length<2) return r;
      const cur=ctxVill(name,origin);
      /* "Listed under": say how many, put the one it was opened from first and mark it */
      const box=body.querySelector(".dw-vills");
      if(box){ const sec=box.previousElementSibling; if(sec&&sec.classList.contains("dw-sec")) sec.textContent=`Listed under ${vills.length} appellations`;
        if(cur){ const b=box.querySelector(`button[data-goto="${CSS.escape(cur)}"]`); if(b){ b.classList.add("cur"); b.title="Opened from here"; box.prepend(b); } } }
      /* the top wines by appellation, from the atlas's own list of its best-known bottlings */
      const by={}, order=[]; (W[name]||[]).forEach(w=>{ const s=villOf(w[0])||(w[1]==="r"?"~r":"~o"); if(!by[s]){ by[s]=[]; order.push(s); } by[s].push(w); });
      const vs=vills.map(d=>d.s), rows=[];
      if(cur) rows.push(cur);
      vs.forEach(s=>{ if(!rows.includes(s)) rows.push(s); });
      order.forEach(s=>{ if(!rows.includes(s)&&s[0]!=="~") rows.push(s); });
      ["~o","~r"].forEach(s=>{ if(by[s]) rows.push(s); });
      const dn=s=>s==="~r"?"Regional (Bourgogne and others)":s==="~o"?"Other":(()=>{ const d=DATA.find(x=>x.s===s); return d?vname(d):s; })();
      const wine=w=>{ const mono=/ M$/.test(w[0]), nm=mono?w[0].slice(0,-2):w[0]; return `<span class="tw-w">${esc(clean(nm))}${LV[w[1]]?` <small>${LV[w[1]]}</small>`:""}${mono?" <small>monopole</small>":""}</span>`; };
      const html=`<div class="dw-sec">Top wines by appellation</div><dl class="tw">`+rows.map(s=>`<dt${s===cur?' class="cur" data-cur="opened from"':""}>${esc(dn(s))}</dt><dd>${by[s]?by[s].map(wine).join(""):`<small>listed here, but none of its best-known bottlings carries this name</small>`}</dd>`).join("")+`</dl>`
        +`<p class="dw-note">Its best-known wines from each appellation it is listed under (grands crus under the village they lie in), ${cur?"the one you opened it from first":"in the atlas's order"}. The full list by level is below.</p>`;
      const anchor=[...body.querySelectorAll(".dw-sec")].find(x=>/^Best known for/.test(x.textContent));
      if(anchor) anchor.insertAdjacentHTML("beforebegin",html); else body.insertAdjacentHTML("beforeend",html);
      return r; };
    window.openDom=openDom;
  }
})();
