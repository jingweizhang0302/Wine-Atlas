/* Build the tabbed Wine Atlas: shell (index) + four full pages (burgundy, chablis, wines, cellar).  node tabs/build.js */
const fs=require("fs"), path=require("path"), cp=require("child_process");
const D=path.join(__dirname), OUT=path.join(D,"out"); fs.mkdirSync(OUT,{recursive:true});
process.chdir(path.join(D,".."));
/* --cellar: rebuild only the My Cellar page (no split of the full atlas needed), CC-006 */
const ONLY_CELLAR=process.argv.includes("--cellar");
if(!ONLY_CELLAR){
const HAK0=cp.execSync("node split/hak.js audit/atlas.full.html 2>/dev/null | tail -1").toString().trim();
cp.execSync(`node split/split.js audit/atlas.full.html tabs/split "#tab=chablis" "#tab=burgundy"`,{env:Object.assign({},process.env,{HAK0}),stdio:"inherit"});
}
const SHIM=`<script>
/* a tab's page opened on its own (outside the tab bar) goes back to the tabbed page on that tab */
(function(){ let inShell=false; try{ inShell=window.parent!==window&&!!window.parent.__showTab; }catch(e){}
  if(!inShell){ const n=(location.pathname.split("/").pop()||"").replace(/\\.html$/,""); location.replace("index.html#tab="+n); }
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
    const h=a.getAttribute("href"); let t=(h.match(/^#tab=(\\w+)/)||[])[1]; if(!t){ const m=h.match(/claude\\.ai\\/artifact\\/(\\w+)/); t=m&&TAB[m[1]]; }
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
</script>`;
const RESET=`<style>:root{box-sizing:border-box}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style>`;
const doc=body=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${RESET}${SHIM}</head><body>\n${body}\n</body></html>`;
if(!ONLY_CELLAR){
let b=fs.readFileSync("tabs/split/burgundy.html","utf8"), c=fs.readFileSync("tabs/split/chablis.html","utf8");
for(const [n,h] of [["burgundy",b],["chablis",c]]){ if(!h.includes("window.__cl||window.claude")) throw new Error(n+": no runtime hook"); fs.writeFileSync(path.join(OUT,n+".html"),doc(h)); }
fs.writeFileSync(path.join(OUT,"wines.html"),doc(fs.readFileSync("tabs/wines.src.html","utf8")));
}
/* My Cellar tab (CW-005). Critics' ratings (CC-006): tabs/cellar-critics.json goes into the page where
   the source has the marker, as JSON in a script block ("<" escaped so a note can't close the tag) */
let cel=fs.readFileSync("tabs/cellar.src.html","utf8");
const MARK='<script type="application/json" id="critics-data">null</script>';
if(cel.includes(MARK)&&fs.existsSync("tabs/cellar-critics.json")){
  const j=JSON.stringify(JSON.parse(fs.readFileSync("tabs/cellar-critics.json","utf8"))).replace(/</g,"\\u003c");
  cel=cel.replace(MARK,()=>'<script type="application/json" id="critics-data">'+j+'</script>'); }
/* grape blends (CC-008): tabs/cellar-blends.json the same way, into #blends-data */
const BMARK='<script type="application/json" id="blends-data">null</script>';
if(cel.includes(BMARK)&&fs.existsSync("tabs/cellar-blends.json")){
  const j=JSON.stringify(JSON.parse(fs.readFileSync("tabs/cellar-blends.json","utf8"))).replace(/</g,"\\u003c");
  cel=cel.replace(BMARK,()=>'<script type="application/json" id="blends-data">'+j+'</script>'); }
/* researched market prices (CC-007): data/cellar-market.json replaces the MARKET placeholder */
const MKT=fs.existsSync("data/cellar-market.json")?JSON.stringify(JSON.parse(fs.readFileSync("data/cellar-market.json","utf8"))).replace(/</g,"\\u003c"):"null";
cel=cel.replace("/*@CELLAR_MARKET@*/null",()=>MKT);
/* saved copy of the cellar (CW-007): data/cellar-export.json replaces the SNAP placeholder, so visitors
   who are signed out (or read nothing from the database) still see the whole cellar. Refresh that file
   whenever the cellar is refreshed from CellarTracker. */
if(fs.existsSync("data/cellar-export.json")){
  const X=JSON.parse(fs.readFileSync("data/cellar-export.json","utf8")).collections||{};
  const one=(k,id)=>((X[k]||[]).find(d=>d.id===id)||{}).data||{};
  const SN={rows:(X.cellar||[]).map(d=>Object.assign({},d.data,{id:d.id})),meta:one("cellarMeta","sync"),logs:(X.cellarLog||[]).map(d=>Object.assign({},d.data,{id:d.id}))};
  cel=cel.replace("/*@CELLAR_SNAP@*/null",()=>JSON.stringify(SN).replace(/</g,"\\u003c")); }
fs.writeFileSync(path.join(OUT,"cellar.html"),doc(cel));
if(!ONLY_CELLAR) fs.copyFileSync("tabs/shell.html",path.join(OUT,"index.html"));
console.log("built", fs.readdirSync(OUT).map(f=>f+" "+Math.round(fs.statSync(path.join(OUT,f)).size/1024)+"k").join(", "));
