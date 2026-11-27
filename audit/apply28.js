/* Wine-Searcher and CellarTracker links for each bottling: search links built from the producer
   and the wine name (nothing is fetched from either site). In the producer drawer for every wine,
   and beside a grower in a climat's or lieu-dit's list when that grower lists a wine of it.
   Runs after apply27.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep("const SHOWN=12;",`const SHOWN=12;
/* ---------- search links ---------- */
const asc=s=>s.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[Œœ]/g,"oe").replace(/[Ææ]/g,"ae");
const wclean=w=>w.replace(/ M$/,"").replace(/\\s*\\(.*?\\)\\s*/g," ").trim();
function wsURL(p,w){
  const q=asc(p.replace(/\\s*\\(.*?\\)/g,"")+" "+wclean(w)).toLowerCase().replace(/[^a-z0-9]+/g,"+").replace(/^\\+|\\+$/g,"");
  return "https://www.wine-searcher.com/find/"+q;
}
const CTSTOP=new Set(["domaine","domaines","maison","chateau","cave","caves","de","du","des","la","le","les","l","d","aux","au","en","et","sur","blanc","rouge","et","fils","pere","freres","soeur","soeurs","vins","sas","earl","gaec","sca"]);
function ctURL(p,w){
  const words=asc(p.replace(/\\s*\\(.*?\\)/g,"")+" "+wclean(w)).toLowerCase().replace(/[^a-z0-9]+/g," ").split(" ").filter(x=>x&&!CTSTOP.has(x));
  const seen=new Set(), q=words.filter(x=>!seen.has(x)&&seen.add(x));
  return "https://www.cellartracker.com/list.asp?fInStock=0&Table=List&iUserOverride=0&szSearch="+encodeURIComponent(q.join(" "));
}
function wineLinks(p,w){
  const nm=esc(wclean(w)), pn=esc(p);
  return \`<span class="wl"><a class="wl-ws" href="\${wsURL(p,w)}" target="_blank" rel="noopener noreferrer" title="Search Wine-Searcher for \${pn} \${nm}" aria-label="Wine-Searcher: \${pn} \${nm}">WS</a>\`
    +\`<a class="wl-ct" href="\${ctURL(p,w)}" target="_blank" rel="noopener noreferrer" title="Search CellarTracker for \${pn} \${nm}" aria-label="CellarTracker: \${pn} \${nm}">CT</a></span>\`;
}
/* the producer's wine of a climat: the climat's words stand whole in the wine name (hyphens kept,
   so Bâtard-Montrachet is not Montrachet), and no longer climat of the village fits it better
   (Chambertin Clos de Bèze is not Chambertin) */
const INCLIM=${JSON.stringify(require("./housedata.js").inClimat)};
const wfold=s=>asc(s).toLowerCase().replace(/\\bsaints\\b/g,"saint").replace(/[^a-z0-9-]+/g," ").trim();
const ART_RE=/^(les|le|la|l|aux|au|en|es|sur)\\s+/;
const reEsc=s=>s.replace(/[.*+?^\${}()|[\\]\\\\]/g,"\\\\$&");
const wHas=(k,c)=>c.length>2&&new RegExp("(^| )"+reEsc(c)+"s?(?= |$)").test(k);
function wineOf(p,vk,nm){
  const c=wfold(nm), c2=c.replace(ART_RE,"");
  const cl=CLIM[vk]||{}, others=[...(cl.g||[]),...(cl.p||[])].map(x=>wfold(x[0])).filter(o=>o!==c);
  const sp=t=>t.replace(/-/g," ");
  const inside=(INCLIM[vk+"|"+nm]||[]).map(wfold);
  return (W[p]||[]).map(w=>w[0]).find(w=>{
    const k=wfold(/ (blanc|rouge)$/.test(c)?wclean(w):wclean(w).replace(/ (Blanc|Rouge)$/,"")); /* Clos Blanc keeps its Blanc */
    if(inside.some(x=>wHas(k,x))) return true;
    if(!(wHas(k,c)||(c2.length>3&&wHas(k,c2)))) return false;
    /* a longer climat beats it only by its full name, or by its name less the article when that is still longer (Sur les Grèves is not Les Grèves; En Cailleret is not Cailleret) */
    return !others.some(o=>{ const o2=sp(o).replace(ART_RE,""); return o.length>c.length&&sp(o).includes(sp(c2))&&(wHas(sp(k),sp(o))||(o2.length>sp(c).length&&wHas(sp(k),o2))); });
  })||null;
}`);
/* drawer */
rep("            return `<li>${esc(nm)}${mono?`<span class=\"mono\">Monopole</span>`:\"\"}</li>`;",
    "            return `<li><span class=\"wn\">${esc(nm)}${mono?`<span class=\"mono\">Monopole</span>`:\"\"}</span>${wineLinks(name,w[0])}</li>`;");
/* climat and lieu-dit lists on the map */
rep("function growerRow(g){","function growerRow(g,wine){\n  const wl=g.reg&&wine?wineLinks(g.n,wine):\"\";");
rep("    + `<span class=\"ptier\">${meter(t)}<span class=\"pband\">${BANDS[t]||\"\"}</span></span></button></li>`;",
    "    + `<span class=\"ptier\">${meter(t)}<span class=\"pband\">${BANDS[t]||\"\"}</span></span></button>${wl}</li>`;");
rep("  return `<li><button type=\"button\" data-dom=\"${esc(g.n)}\" title=\"${TIERS[t]","  return `<li${wl?' class=\"haswl\"':''}><button type=\"button\" data-dom=\"${esc(g.n)}\" title=\"${TIERS[t]");
rep("    + `<ul class=\"pmini\">` + vis.map(growerRow).join(\"\") + `</ul>`",
    "    + `<ul class=\"pmini\">` + vis.map(g=>{ const m=climRow(f); return growerRow(g, g.reg?wineOf(g.n,mapSites[f.v].s,m?m[0]:f.nm):null); }).join(\"\") + `</ul>`");
rep("        + ws.map(x=>growerRow({n:x.n,ha:null,reg:true})).join(\"\") + `</ul>`",
    "        + ws.map(x=>growerRow({n:x.n,ha:null,reg:true},x.w)).join(\"\") + `</ul>`");
/* climat rows in the list */
rep("            ? `<button type=\"button\" data-dom=\"${esc(g.n)}\">${esc(g.n)}</button>`\n            : `<span>${esc(g.n)}</span>`)+ha+`</li>`;",
    "            ? `<button type=\"button\" data-dom=\"${esc(g.n)}\">${esc(g.n)}</button>`\n            : `<span>${esc(g.n)}</span>`)+ha+(g.reg&&wineOf(g.n,vk,nm)?wineLinks(g.n,wineOf(g.n,vk,nm)):\"\")+`</li>`;");
/* styles */
rep(".wlist{margin:0;padding:0;list-style:none}",`.wlist{margin:0;padding:0;list-style:none}
.wlist li{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.wlist .wn{min-width:0}
.wl{display:inline-flex;gap:4px;flex:none;white-space:nowrap}
.wl a{font-family:var(--font-data);font-size:9.5px;letter-spacing:.04em;line-height:1;padding:3px 5px;border:1px solid var(--line);border-radius:4px;color:var(--ink-3);text-decoration:none;background:var(--surface)}
.wl a:hover,.wl a:focus-visible{color:var(--accent);border-color:var(--accent)}
.pmini li.haswl{display:flex;align-items:center;gap:6px}
.pmini li.haswl>button{flex:1;min-width:0}
.cgrow li .wl{margin-left:6px}`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply28 done");
