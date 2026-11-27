/* Village plots the source map marks premier cru ("c") that carry the name of a premier or grand
   cru of the same village are the edge of that climat the surveyed outline missed (Volnay's Clos
   des Chênes, Beaune's À l'Écu, Nuits's Les Crots…): they are folded into the climat — one outline,
   found under one name — instead of standing as a separate village vineyard. The union is done in
   the page with polygon-clipping (MIT, inlined). Runs after apply36.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const lib=fs.readFileSync(__dirname+"/../vendor/polygon-clipping/dist/polygon-clipping.umd.min.js","utf8").replace(/\/\/# sourceMappingURL=.*$/m,"");
const i=h.indexOf("<script>"); if(i<0) throw new Error("no script");
h=h.slice(0,i+8)+"\n/* polygon-clipping 0.15.7, MIT licence (Mike Fogel) — used to fold leftover plots into their climat */\n"+lib+";\n"+h.slice(i+8);
rep("      KP.push({v:vi, nm:p[1], app:p[2], lvl:p[3], ha:+p[4], lx:lab[0], ly:lab[1], lw:lab[2], lh:lab[3],",
    "      KP.push({v:vi, nm:p[1], app:p[2], lvl:p[3], ha:+p[4], lx:lab[0], ly:lab[1], lw:lab[2], lh:lab[3], outer,");
rep(`  }); });
/* a village with only a generated shape gets one traced around its mapped vineyards (Marsannay);`,`  }); });
/* leftover premier-cru-coloured plots named for a climat of their village: folded into it */
{ const key=s=>s.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[’']/g," ").replace(/\\bsaints?\\b/g,"saint")
      .replace(/^(les|le|la|l|aux|au|a|en|clos de l|clos de la)\\s+/,"").replace(/[^a-z]/g,"");
  const close=r=>r.concat([r[0]]), keep=[];
  KP.forEach(q=>{
    if(q.lvl!=="c"||typeof polygonClipping==="undefined"){ keep.push(q); return; }
    const s=mapSites[q.v].s, ks=key(q.nm);
    const k=RF.findIndex(f=>mapSites[f.v].s===s&&!f.kobm&&(key(f.nm)===ks||key(((typeof climRow==="function"&&climRow(f))||[f.nm])[0])===ks));
    if(k<0){ keep.push(q); return; }
    try{ const f=RF[k], u=polygonClipping.union(f.rings.map(r=>[close(r)]), q.outer.map(r=>[close(r)]));
      f.rings=u.map(poly=>poly[0].slice(0,-1)); f.folded=(f.folded||[]).concat([q.nm]); }
    catch(e){ keep.push(q); }
  });
  KP.length=0; keep.forEach(q=>KP.push(q)); }
/* a village with only a generated shape gets one traced around its mapped vineyards (Marsannay);`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply37 done");
