/* Alternative names for climats (audit/altdata.js): shown beside the official name in the
   village cards ("also Beaumonts") and in the map panel, and searched. The search also treats
   hyphens, apostrophes and full stops as spaces and "St"/"Ste" as "Saint"/"Sainte", so
   "Clos St-Jacques" or "Hauts Doix" find Clos Saint-Jacques and Les Hauts-Doix. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const A=require("./altdata.js").ALTN;
rep("function searchIndex(d){",`const ALTN=${JSON.stringify(A)};
const snorm=s=>fold(String(s||"")).replace(/[-\\u2013'\\u2019.]/g," ").replace(/\\bste\\b/g,"sainte").replace(/\\bst\\b/g,"saint").replace(/\\s+/g," ").trim();
/* outline names can differ from the card's by article or plural (Le Porusot / Porusot), so look up article- and plural-blind too */
const akey=s=>snorm(s).replace(/^(les|le|la|l|aux|au|en|es|sur) /,"").replace(/s\\b/g,"");
const ALTI={}; Object.keys(ALTN).forEach(k=>{ const i=k.indexOf("|"); ALTI[k.slice(0,i)+"|"+akey(k.slice(i+1))]=ALTN[k]; });
const altOf=(vk,n)=>ALTN[vk+"|"+n]||ALTI[vk+"|"+akey(n)]||[];
/* does a climat answer this (folded) query, by its own name or an alternative one? returns the name that matched */
function cHit(vk,n,q){ if(!q) return null; const qn=snorm(q); if(fold(n).includes(q)||snorm(n).includes(qn)) return n;
  return altOf(vk,n).find(a=>fold(a).includes(q)||snorm(a).includes(qn))||null; }
function searchIndex(d){`);
rep("     blob:fold([d.n,d.s].concat(doms,climats,growers,plots).join(\" | \"))};",
    "     blob:(t=>fold(t)+\" || \"+snorm(t))([d.n,d.s].concat(doms,climats,climats.flatMap(n=>altOf(d.s,n)),growers,plots).join(\" | \"))};");
rep("  return searchIndex(d).blob.includes(fold(state.q));",
    "  const q=fold(state.q), b=searchIndex(d).blob; return b.includes(q)||b.includes(snorm(q));");
rep(`  e.climats.filter(n=>fold(n).includes(q)).slice(0,4).forEach(n=>out.push([n,"climat"]));`,
    `  e.climats.filter(n=>cHit(d.s,n,q)).slice(0,4).forEach(n=>{ const m=cHit(d.s,n,q); out.push([m===n?n:n+" (also "+m+")","climat"]); });`);
rep("(!searchIndex(d).climats.some(n=>fold(n).includes(q))&&",
    "(!searchIndex(d).climats.some(n=>cHit(d.s,n,q))&&");
rep("  const climHit=f=>{ if(!q) return false; if(fold(f.nm).includes(q)) return true; const r=climRow(f); return !!(r&&fold(r[0]).includes(q)); };",
    "  const climHit=f=>{ if(!q) return false; if(fold(f.nm).includes(q)||snorm(f.nm).includes(snorm(q))) return true; const r=climRow(f); return !!(r&&cHit(mapSites[f.v].s,r[0],q)); };");
rep("    climats:e.climats.filter(n=>fold(n).includes(q)),","    climats:e.climats.filter(n=>cHit(d.s,n,q)),");
/* cards: "also …" after the name's note */
rep("  const why=(lv,nm)=>{ const t=RNOTE[d.s+\"|\"+lv+\"|\"+nm]; return t?`<span class=\"crk\">${esc(t)}.</span>`:\"\"; };",
    "  const why=(lv,nm)=>{ const t=RNOTE[d.s+\"|\"+lv+\"|\"+nm], al=altOf(d.s,nm); return (al.length?`<span class=\"calt\">also ${al.map(esc).join(\", \")}</span>`:\"\")+(t?`<span class=\"crk\">${esc(t)}.</span>`:\"\"); };");
/* map panel */
rep("   + (rk?row(\"Standing in \"+esc(d.n.replace(\" & Flagey-Échezeaux\",\"\")), RLAB[rk.t]+(rk.s?\" ★\":\"\")):\"\")",
    "   + (m&&altOf(d.s,m[0]).length?row(\"Also called\", altOf(d.s,m[0]).map(esc).join(\", \")):\"\")\n   + (rk?row(\"Standing in \"+esc(d.n.replace(\" & Flagey-Échezeaux\",\"\")), RLAB[rk.t]+(rk.s?\" ★\":\"\")):\"\")");
rep(".wl{display:inline-flex;",".calt{display:block;font-size:11.5px;font-style:italic;color:var(--ink-3);margin-top:1px}\n.wl{display:inline-flex;");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply44 done");
