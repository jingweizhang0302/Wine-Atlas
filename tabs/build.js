/* Build the tabbed Wine Atlas: shell (index) + four full pages (burgundy, chablis, wines, cellar).  node tabs/build.js */
const fs=require("fs"), path=require("path"), cp=require("child_process");
const D=path.join(__dirname), OUT=path.join(D,"out"); fs.mkdirSync(OUT,{recursive:true});
process.chdir(path.join(D,".."));
/* --cellar: rebuild only the My Cellar page (no split of the full atlas needed), CC-006 */
const ONLY_WINES=process.argv.includes("--wines");   /* CC-040: rebuild only Wines to Try, the same way */
const ONLY_CELLAR=process.argv.includes("--cellar")||ONLY_WINES;
if(!ONLY_CELLAR){
const HAK0=cp.execSync("node split/hak.js audit/atlas.full.html 2>/dev/null | tail -1").toString().trim();
cp.execSync(`node split/split.js audit/atlas.full.html tabs/split "#tab=chablis" "#tab=burgundy"`,{env:Object.assign({},process.env,{HAK0}),stdio:"inherit"});
}
const SHIM=`<script>\n${fs.readFileSync("tabs/shim.js","utf8")}</script>`;
const SHARED_CSS=fs.readFileSync("tabs/shared.css","utf8");
const inlineSharedCss=(src,name)=>{ if(!src.includes("/*@SHARED_TAB_CSS@*/")) throw new Error(name+": missing /*@SHARED_TAB_CSS@*/"); return src.replace("/*@SHARED_TAB_CSS@*/",()=>SHARED_CSS); };
const PRECONNECT=`<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`;
const RESET=`<style>:root{box-sizing:border-box}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style>`;
const doc=body=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${PRECONNECT}${RESET}${SHIM}</head><body>\n${body}\n</body></html>`;
const buildWines=()=>fs.writeFileSync(path.join(OUT,"wines.html"),doc(inlineSharedCss(fs.readFileSync("tabs/wines.src.html","utf8"),"wines.src.html")));
if(ONLY_WINES){ buildWines(); console.log("built wines.html"); process.exit(0); }
if(!ONLY_CELLAR){
let b=fs.readFileSync("tabs/split/burgundy.html","utf8"), c=fs.readFileSync("tabs/split/chablis.html","utf8");
for(const [n,h] of [["burgundy",b],["chablis",c]]){ if(!h.includes("window.__cl||window.claude")) throw new Error(n+": no runtime hook"); fs.writeFileSync(path.join(OUT,n+".html"),doc(h)); }
buildWines();
}
/* My Cellar tab (CW-005). Critics' ratings (CC-006): tabs/cellar-critics.json goes into the page where
   the source has the marker, as JSON in a script block ("<" escaped so a note can't close the tag) */
let cel=inlineSharedCss(fs.readFileSync("tabs/cellar.src.html","utf8"),"cellar.src.html");
const MARK='<script type="application/json" id="critics-data">null</script>';
if(cel.includes(MARK)&&fs.existsSync("tabs/cellar-critics.json")){
  const j=JSON.stringify(JSON.parse(fs.readFileSync("tabs/cellar-critics.json","utf8"))).replace(/</g,"\\u003c");
  cel=cel.replace(MARK,()=>'<script type="application/json" id="critics-data">'+j+'</script>'); }
/* grape blends (CC-008): tabs/cellar-blends.json the same way, into #blends-data */
const BMARK='<script type="application/json" id="blends-data">null</script>';
if(cel.includes(BMARK)&&fs.existsSync("tabs/cellar-blends.json")){
  const j=JSON.stringify(JSON.parse(fs.readFileSync("tabs/cellar-blends.json","utf8"))).replace(/</g,"\\u003c");
  cel=cel.replace(BMARK,()=>'<script type="application/json" id="blends-data">'+j+'</script>'); }
/* drinking windows (CC-038): tabs/cellar-windows.json the same way, into #windows-data */
const WMARK='<script type="application/json" id="windows-data">null</script>';
if(!cel.includes(WMARK)) throw new Error("cellar.src.html: missing #windows-data marker");
{ const j=JSON.stringify(JSON.parse(fs.readFileSync("tabs/cellar-windows.json","utf8"))).replace(/</g,"\\u003c");
  cel=cel.replace(WMARK,()=>'<script type="application/json" id="windows-data">'+j+'</script>'); }
/* researched market prices (CC-007): data/cellar-market.json replaces the MARKET placeholder */
const MKT=fs.existsSync("data/cellar-market.json")?JSON.stringify(JSON.parse(fs.readFileSync("data/cellar-market.json","utf8"))).replace(/</g,"\\u003c"):"null";
cel=cel.replace("/*@CELLAR_MARKET@*/null",()=>MKT);
/* CW-010: no saved copy of the cellar is baked in any more (was CW-007); it comes from the live database or the Gist */
fs.writeFileSync(path.join(OUT,"cellar.html"),doc(cel));
if(!ONLY_CELLAR) fs.copyFileSync("tabs/shell.html",path.join(OUT,"index.html"));
console.log("built", fs.readdirSync(OUT).map(f=>f+" "+Math.round(fs.statSync(path.join(OUT,f)).size/1024)+"k").join(", "));
