/* a tab's page opened on its own (outside the tab bar) goes back to the tabbed page on that tab */
(function(){ let inShell=false; try{ inShell=window.parent!==window&&!!window.parent.__showTab; }catch(e){}
  if(!inShell){ const n=(location.pathname.split("/").pop()||"").replace(/\.html$/,""); location.replace("index.html#tab="+n); }
  /* in the tab bar the shell page already keeps clear of the notch, but iOS still reports the
     safe-area insets to frames, so the page's own notch guard drew a blank bar over the top */
  else { const s=document.createElement("style"); s.textContent="body::before{display:none!important}.controls{top:0!important}.rail{top:58px!important}.drawer{padding-top:0!important}.rm{padding-top:22px!important}"; document.head.appendChild(s); } })();
/* borrow the tabbed page's runtime, and turn links to the other views into tab switches */
(function(){
  /* data handed to the parent's runtime must be plain JSON objects of the PARENT page: objects made in
     this frame are refused ("arguments must be plain JSON data"), so db calls are wrapped to rebuild
     their object arguments with the parent's JSON before passing them on */
  let CW=null; const unsubs=[];
  window.addEventListener("pagehide",()=>{ while(unsubs.length){ try{ unsubs.pop()(); }catch(e){} } });
  const wrapCl=pc=>{ const P=window.parent;
    const conv=x=>(x&&typeof x==="object")?P.JSON.parse(JSON.stringify(x)):x;
    const wrap=r=>new Proxy({},{get(_,k){ const v=r[k]; if(typeof v!=="function") return v;
      return (...a)=>{
        if(k==="onSnapshot"){ const u=v.apply(r,a); if(typeof u==="function") unsubs.push(u); return u; }
        const out=v.apply(r,a.map(conv)); return (out&&typeof out==="object"&&typeof out.then!=="function")?wrap(out):out; }; }});
    const memo={};
    return {use(n){ if(!memo[n]) memo[n]=Promise.resolve(pc.use(n)).then(ns=>n==="db"&&ns?wrap(ns):ns); return memo[n]; }}; };
  try{ Object.defineProperty(window,"__cl",{get(){ try{ const pc=window.parent!==window&&window.parent.claude; if(!pc) return null; if(!CW) CW=wrapCl(pc); return CW; }catch(e){ return null; } }}); }catch(e){}
  const TAB={"8eZ1U8fJPfyLVs4zmQpuVc":"burgundy","KFCUYhMYWP3xYMV8p2A7CQ":"chablis","RKTrsnC95NZGXUAPt13Jss":"wines"};
  document.addEventListener("click",e=>{ const a=e.target.closest&&e.target.closest("a[href]"); if(!a) return;
    const h=a.getAttribute("href"); let t=(h.match(/^#tab=(\w+)/)||[])[1]; if(!t){ const m=h.match(/claude\.ai\/artifact\/(\w+)/); t=m&&TAB[m[1]]; }
    if(!t){
      /* outside links (Wine-Searcher, CellarTracker, sources): the viewer only opens new windows for
         links in the top page, so hand the click to the parent page, which opens it from there */
      /* in-page anchors (#village) and this artifact's own pages stay here */
      if(h.charAt(0)==="#"||!/^https?:/i.test(a.href)||window.parent===window) return;
      try{ if(new URL(a.href).origin===location.origin) return; }catch(err){ return; }
      try{ const pd=window.parent.document, x=pd.createElement("a"); x.href=a.href; x.target="_blank"; x.rel="noopener noreferrer";
        x.style.display="none"; pd.body.appendChild(x); e.preventDefault(); x.click(); x.remove(); }catch(err){}
      return; }
    try{ if(window.parent!==window&&window.parent.__showTab){ e.preventDefault(); window.parent.__showTab(t); } }catch(err){} },true); })();
