/* Split the full Burgundy Atlas build into two atlases: Chablis and the Auxerrois, and the rest.
     node split/split.js <full-build.html> <outdir> [chablisUrl] [burgundyUrl]
   writes <outdir>/burgundy.html, <outdir>/chablis.html and <outdir>/ledger.json.
   Every data declaration is filtered by appellation key from the parsed literal, never by
   text search, and every item is entered in the ledger with where it went. The map keeps the
   original projection, so every coordinate stored in map units stays valid; each atlas only
   gets its own home view. */
const fs=require("fs"), path=require("path");
const L=require("./lib.js"), S=require("./scope.js");
const [,,SRC,OUT,CHABLIS_URL="",BURGUNDY_URL="https://claude.ai/artifact/8eZ1U8fJPfyLVs4zmQpuVc"]=process.argv;
const ORIG=fs.readFileSync(SRC,"utf8");
const D=L.readDecls(ORIG);
const V=k=>D[k].value;
const DATA=V("DATA");
const regionOf={}; DATA.forEach(d=>regionOf[d.s]=d.c);
const ledger={source:path.basename(SRC),atlases:{},dropped:{}};

function build(name){
  const scope=S.SCOPES[name], keepReg=new Set(scope.regions);
  const keep=new Set(DATA.filter(d=>keepReg.has(d.c)).map(d=>d.s));
  const inK=k=>keep.has(k), pre=k=>keep.has(k.split("|")[0]);
  const C={};                 /* declaration name -> new initialiser text */
  const led={appellations:[...keep]};

  /* appellations, and the producers listed under them */
  const data=DATA.filter(d=>inK(d.s));
  C.DATA="[\n"+data.map(L.js).join(",\n")+"\n]";
  const listed=new Set(); data.forEach(d=>d.p.forEach(p=>listed.add(p[0])));
  const W={}; led.wines=[]; led.winesLeftOut=[];
  Object.keys(V("W")).forEach(p=>{ if(!listed.has(p)) return;
    W[p]=V("W")[p].filter(w=>{ const r=S.wineRegion(w[0],w[1]); const ok=S.atlasHasWineRegion(scope,r);
      (ok?led.wines:led.winesLeftOut).push([p,w[0],w[1],r]); return ok; }); });
  C.W="{\n"+Object.keys(W).map(k=>L.js(k)+":"+L.js(W[k])).join(",\n")+"\n}";
  led.producers=Object.keys(W);
  const pick=(obj,f)=>{ const o={}; Object.keys(obj).forEach(k=>{ if(f(k)) o[k]=obj[k]; }); return o; };
  C.HOUSE=L.js(pick(V("HOUSE"),k=>W[k]));

  /* everything keyed by appellation */
  for(const k of ["GEO","CLIM","RANKS","RCAVEAT","XVIL","VGROUP","COLV","VOUT","VCELL","KOB"]) C[k]=L.js(pick(V(k),inK));
  for(const k of ["RNOTE","MONO","CKALIAS","NEAR","COLX","MISFILED","UNDER","XUP","CLIMX","INCLIM","XNOTE","VPLUS","PARC","ALTN"]) C[k]=L.js(pick(V(k),pre));
  C.RSOFT=L.js(V("RSOFT").filter(inK));
  C.ALLREG=L.js(V("ALLREG").filter(r=>keepReg.has(r)));
  C.REGLABEL=L.js(pick(V("REGLABEL"),r=>keepReg.has(r)));
  /* the Côte d'Or scale only exists for the Côte d'Or */
  const cote=keepReg.has("nuits")||keepReg.has("beaune");
  const gcNames=new Set(data.flatMap(d=>((V("CLIM")[d.s]||{}).g||[]).map(x=>x[0])));
  C.XGC=L.js(cote?V("XGC"):{});
  if(keep.has("nuits-saint-georges")){ C.APPROXCLIM=L.js(V("APPROXCLIM")); C.APPROXNOTE=L.js(V("APPROXNOTE")); }
  else { C.APPROXCLIM="{}"; C.APPROXNOTE="{}"; }

  /* outlines: REALRAW indexes villages through VIS; REAL2 names them and may point "=N" at another row */
  const VIS=V("VIS"), newVIS=VIS.filter(inK), vmap={}; VIS.forEach((k,i)=>{ if(inK(k)) vmap[i]=newVIS.indexOf(k); });
  led.outlines=[]; led.outlinesDropped=[];
  const rr=V("REALRAW").split("\n").filter(ln=>{ const p=ln.split("\t"); if(p.length!==4) return false;
      const k=VIS[+p[0]]; (inK(k)?led.outlines:led.outlinesDropped).push([k,p[1],p[2]]); return inK(k); })
    .map(ln=>{ const p=ln.split("\t"); p[0]=String(vmap[+p[0]]); return p.join("\t"); });
  C.VIS=L.js(newVIS); C.REALRAW=L.js(rr.join("\n"));
  const rows=V("REAL2").split("\n").map(l=>l.split("\t")), kept=[], rmap={};
  rows.forEach((p,i)=>{ if(p.length!==4) return; (inK(p[0])?led.outlines:led.outlinesDropped).push([p[0],p[1],p[2]]); if(inK(p[0])){ rmap[i]=kept.length; kept.push(p.slice()); } });
  kept.forEach(p=>{ if(p[3].charAt(0)!=="=") return; const t=+p[3].slice(1);
    if(rmap[t]!==undefined) p[3]="="+rmap[t]; else { const g=rows[t][3]; if(g.charAt(0)==="=") throw new Error("chained ref"); p[3]=g; } });
  C.REAL2="`"+kept.map(p=>p.join("\t")).join("\n")+"`";
  if(C.REAL2.slice(1,-1).includes("`")||C.REAL2.includes("${")) throw new Error("REAL2 not template-safe");

  /* the grower register, re-encoded with only the names it still uses */
  led.register=[]; led.registerDropped=[];
  for(const k of ["OWNRAW","OWNRAW2","OWNRAW3"]){
    const secs=L.parseReg(V(k)), out=[];
    secs.forEach(s=>{ s.rows.forEach(r=>(inK(s.v)?led.register:led.registerDropped).push([k,s.v,r.nm,r.own.length])); if(inK(s.v)) out.push(s); });
    const enc=L.encodeReg(out); if(enc.includes("`")||enc.includes("${")) throw new Error(k+" not template-safe");
    C[k]="`"+enc+"`";
  }
  C.CLIMFIX_DROP=L.js(V("CLIMFIX_DROP").filter(f=>inK(f[0])));
  C.CLIMFIX_MOVE=L.js(V("CLIMFIX_MOVE").filter(f=>inK(f[0])&&inK(f[2])));
  if(keep.has("petit-chablis")&&V("VOUT").chablis){
    const F=V("FR"), KX=Math.cos(V("LAT0")*Math.PI/180), VBW=V("VBW"), VBH=V("VBH");
    const sx=(F.lo1-F.lo0)*KX, sy=F.la1-F.la0, SC=Math.min((VBW-24)/sx,(VBH-24)/sy), oX=(VBW-sx*SC)/2, oY=(VBH-sy*SC)/2;
    const g=V("GEO")["petit-chablis"], c=[(g[1]-F.lo0)*KX*SC+oX,(F.la1-g[0])*SC+oY];
    const d=DATA.find(x=>x.s==="petit-chablis"), total=d.ha.reduce((a,b)=>a+b,0);
    const rad=Math.max(5,Math.min(26,Math.sqrt(total)*0.7)), disc=[];
    for(let k=0;k<=24;k++){ const t=k/24*Math.PI*2; disc.push([c[0]+Math.cos(t)*rad,c[1]+Math.sin(t)*rad]); }
    const tmp=path.join(OUT,"_disc.json"), res=path.join(OUT,"_disc_out.json");
    fs.mkdirSync(OUT,{recursive:true}); fs.writeFileSync(tmp,JSON.stringify({disc,cut:V("VOUT").chablis}));
    require("child_process").execFileSync("python3",["-I",path.join(__dirname,"clipdisc.py"),tmp,res]);
    const r=JSON.parse(fs.readFileSync(res,"utf8"));
    const vc=pick(V("VCELL"),inK); vc["petit-chablis"]=r.parts; C.VCELL=L.js(vc);
    led.derived=[["VCELL","petit-chablis","disc cut around the Chablis outline",r.area_before,r.area_after]];
  }

  let html=L.writeDecls(ORIG,D,C);
  html=patchCode(html,name,scope,{cote,keep,gcNames});
  html=patchText(html,name,{data,keep});
  led.counts={appellations:data.length,producers:Object.keys(W).length,wines:led.wines.length,outlines:led.outlines.length,register:led.register.length};
  ledger.atlases[name]=led;
  return html;
}

/* exact replacements, each anchor must occur exactly the stated number of times */
function R(html,a,b,n=1){ const c=html.split(a).length-1; if(c!==n) throw new Error("anchor x"+c+" (want "+n+"): "+a.slice(0,90)); return html.split(a).join(b); }

function patchCode(h,name,scope,o){
  const multi=scope.regions.length>1;
  /* premier cru sizes: the same ha-per-map-unit ratio as the full build */
  const HAK0=+process.env.HAK0; if(!(HAK0>0)) throw new Error("HAK0 not set");
  h=R(h,"  ratios.sort((a,b)=>a-b); HAK=ratios.length?ratios[Math.floor(ratios.length/2)]:0;","  void ratios; HAK="+HAK0+";   /* fixed from the full build, see split/hak.js */");
  /* home view: the atlas's own villages (and towns), not the whole of Burgundy */
  h=R(h,"let vbCur=[0,0,VBW,VBH], vbAnim=null, mapView=null;",
`/* each atlas opens on its own ground: the box around its village outlines and towns */
const HOME=(function(){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  const add=p=>{ x0=Math.min(x0,p[0]); y0=Math.min(y0,p[1]); x1=Math.max(x1,p[0]); y1=Math.max(y1,p[1]); };
  EXT.forEach(e=>(e.parts||(e.poly?[e.poly]:[])).forEach(r=>r.forEach(add)));
  TOWNS.forEach(t=>add(toXY(t[0],t[1])));
  const pad=Math.max(x1-x0,y1-y0)*0.06; x0-=pad; x1+=pad; y0-=pad; y1+=pad*2.2;   /* the attribution strip covers the foot */
  let w=x1-x0, hh=y1-y0; const ar=VBW/VBH;
  if(w/hh<ar) w=hh*ar; else hh=w/ar;
  const cx=(x0+x1)/2, cy=(y0+y1)/2; return [cx-w/2,cy-hh/2,w,hh];
})();
let vbCur=HOME.slice(), vbAnim=null, mapView=null;`);
  h=R(h,"const mapSites=DATA.filter(d=>GEO[d.s]);",
`const mapSites=DATA.filter(d=>GEO[d.s]);
/* towns drawn for orientation, and whether the D974 along the Côte d'Or is in this atlas */
const TOWNS=${L.js(name==="chablis"?[]:[[47.3220,5.0415,"Dijon",1],[46.9094,4.7519,"Chagny",0]])};
const ROAD=${o.cote};
const MULTIREG=${multi};`);
  h=R(h,'  svgMap.classList.toggle("wide", v[2] >= VBW*0.42);','  svgMap.classList.toggle("wide", MULTIREG && v[2] >= HOME[2]*0.8);');
  /* resetMap already goes to regionHome(), which is HOME when every region is on (apply24.js) */
  h=R(h,"setVB([0,0,VBW,VBH],false);","setVB(HOME,false);");
  h=R(h,"const MINW=VBW/420, MAXW=VBW*1.25;","const MINW=VBW/420, MAXW=HOME[2]*1.4;");
  h=R(h,"vbCur[2]>=VBW*0.98","vbCur[2]>=HOME[2]*0.98",2);
  h=R(h,"vbCur[2]<VBW*0.98","vbCur[2]<HOME[2]*0.98");
  /* region labels and town labels placed against the home view rather than the full frame */
  h=R(h,"    const bx=Math.max(8,Math.min(VBW-8,x+26));\n    h+=`<text class=\"mlab rlab\" text-anchor=\"${bx>VBW*0.6?\"end\":\"start\"}\"",
         "    const bx=Math.max(HOME[0]+8,Math.min(HOME[0]+HOME[2]-8,x+26));\n    h+=`<text class=\"mlab rlab\" text-anchor=\"${bx>HOME[0]+HOME[2]*0.6?\"end\":\"start\"}\"");
  h=R(h,"  const REGN={chablis:\"Chablis\",nuits:\"Côte de Nuits\",beaune:\"Côte de Beaune\",\n              chalonnaise:\"Côte Chalonnaise\",maconnais:\"Mâconnais\"};",
         "  const REGN=REGLABEL;");
  h=R(h,"  let h=`<rect x=\"-2000\" y=\"-2000\" width=\"5000\" height=\"5000\" class=\"sky\"/>`\n   + `<path class=\"road n74\" d=\"${line(offs(SPINE,KM*0.55))}\"/>`;\n  const towns=[[47.3220,5.0415,\"Dijon\",1],[46.9094,4.7519,\"Chagny\",0]];",
         "  let h=`<rect x=\"-2000\" y=\"-2000\" width=\"5000\" height=\"5000\" class=\"sky\"/>`\n   + (ROAD?`<path class=\"road n74\" d=\"${line(offs(SPINE,KM*0.55))}\"/>`:\"\");\n  const towns=TOWNS;");
  h=R(h,"x=\"${(c[0]+(c[0]>VBW-90?-5:5)).toFixed(1)}\" y=\"${(c[1]+3).toFixed(1)}\"${c[0]>VBW-90?' text-anchor=\"end\"':\"\"}",
         "x=\"${(c[0]+(c[0]>HOME[0]+HOME[2]*0.85?-5:5)).toFixed(1)}\" y=\"${(c[1]+3).toFixed(1)}\"${c[0]>HOME[0]+HOME[2]*0.85?' text-anchor=\"end\"':\"\"}");
  /* scale bar bottom right and north arrow top left of the home view */
  h=R(h,"  const sb=toXY(46.902,4.928), L=10*KM;","  const SKM=HOME[2]>200?10:5, L=SKM*KM, sb=[HOME[0]+HOME[2]*0.94-L,HOME[1]+HOME[3]*0.9];");
  h=R(h,"text-anchor=\"middle\">10 km</text>`;","text-anchor=\"middle\">${SKM} km</text>`;");
  h=R(h,"  const na=toXY(47.312,4.690);","  const na=[HOME[0]+HOME[2]*0.08,HOME[1]+HOME[3]*0.07], U=HOME[2]/260;");
  h=R(h,"h+=`<path class=\"narrow\" d=\"M${na[0].toFixed(1)},${(na[1]+11).toFixed(1)}V${(na[1]-4).toFixed(1)}m-3.5,4.5l3.5,-4.5l3.5,4.5\"/>`\n   + `<text class=\"zlab\" x=\"${na[0].toFixed(1)}\" y=\"${(na[1]+20).toFixed(1)}\" text-anchor=\"middle\">N</text>`;",
         "h+=`<path class=\"narrow\" d=\"M${na[0].toFixed(1)},${(na[1]+11*U).toFixed(1)}V${(na[1]-4*U).toFixed(1)}m${-3.5*U},${4.5*U}l${3.5*U},${-4.5*U}l${3.5*U},${4.5*U}\"/>`\n   + `<text class=\"zlab\" x=\"${na[0].toFixed(1)}\" y=\"${(na[1]+20*U).toFixed(1)}\" text-anchor=\"middle\">N</text>`;");
  /* the rail lists only this atlas's regions */
  h=R(h,"      [\"chablis\",\"Chablis & the Auxerrois\"],[\"chalonnaise\",\"Côte Chalonnaise\"],[\"maconnais\",\"Mâconnais\"]]){",
         "      [\"chablis\",\"Chablis & the Auxerrois\"],[\"chalonnaise\",\"Côte Chalonnaise\"],[\"maconnais\",\"Mâconnais\"]].filter(r=>ALLREG.includes(r[0]))){");
  /* region intros in the card list: only this atlas's */
  if(name!=="burgundy") h=R(h,`    ["maconnais","Mâconnais","6 appellations · Chardonnay country",
     "Warmer, softer and almost entirely white. Pouilly-Fuissé gained twenty-two premier crus in 2020, drawn here as the lieux-dits they are named for; the appellations themselves are traced from the BIVB's map of the region."]]){`,
`    ]){`);
  if(name==="burgundy"){
    h=R(h,`    ["chablis","Chablis & the Auxerrois","4 appellations · 7 grands crus on one hill",
     "A hundred kilometres north-west of the Côte d'Or and closer to Champagne than to Beaune. Chardonnay on Kimmeridgian marl, picked at the edge of ripeness: taut, saline wine with little to hide behind. Frost is the recurring danger."],
`,"");
  } else {
    for(const blk of [/    \["nuits","Côte de Nuits",[\s\S]*?"\],\n/, /    \["beaune","Côte de Beaune",[\s\S]*?"\]\n  ,\n/, /    \["chalonnaise","Côte Chalonnaise","5 appellations[\s\S]*?"\],\n/]){
      const m=h.match(blk); if(!m||h.split(m[0]).length!==2) throw new Error("region intro block "+blk); h=h.replace(m[0],"");
    }
  }
  if(name==="chablis"){
    /* no Côte d'Or scale here: the map shades by standing in its own appellation */
    h=R(h,'<svg id="svgMap" class="xs" viewBox="0 0 620 900"','<svg id="svgMap" viewBox="0 0 620 900"');
    /* Chablis's climats spread over fifteen kilometres: names come in at a wider view than on the
       Côte, so a click on Chablis shows them; the opening view still shows appellation names only */
    h=R(h,"let ZC=0.045, ZM=0.11;","let ZC=0.115, ZM=0.15;");
    h=R(h,` <span class="shade" role="group" aria-label="What the shading compares"><button type="button" data-shade="x" aria-pressed="true">across the Côte d'Or</button><button type="button" data-shade="v" aria-pressed="false">in its village</button></span>`,` within its appellation`);
    const cut=(a,b)=>{ const i=h.indexOf(a), j=h.indexOf(b,i); if(i<0||j<0||h.indexOf(a,i+1)>=0) throw new Error("cut "+a); h=h.slice(0,i)+h.slice(j); };
    cut('    <section class="panel" id="vrank"','    <div id="villages">');
    /* one region: the region filter has nothing to choose between */
    cut('    <div class="chips" role="group" aria-label="Filter by region">','    <div class="chips" role="group" aria-label="Filter by wine colour">');
  }
  return h;
}

function patchText(h,name,o){
  const N=o.data.length, words=["zero","one","two","three","four","five","six","seven","eight","nine","ten"];
  const num=n=>n<=10?words[n]:String(n);
  if(name==="burgundy"){
    h=R(h,'<div class="kicker">Burgundy · Chablis to the Mâconnais</div>','<div class="kicker">Burgundy · the Côte d\'Or to the Mâconnais</div>');
    h=R(h,'<p class="sub">Forty-four appellations, from Chablis in the north to the Mâconnais in the south — ',
      `<p class="sub">Forty appellations, from Marsannay in the north to the Mâconnais in the south — `);
    h=R(h,'are listed too, marked as such.</p>',
      'are listed too, marked as such.'+(CHABLIS_URL?` Chablis has <a href="${CHABLIS_URL}" target="_blank" rel="noopener">its own atlas</a>.`:"")+'</p>');
    h=R(h,'      <button class="chip" type="button" data-cote="chablis" aria-pressed="false">Chablis</button>\n','');
    h=R(h,"Burgundy is long and thin: Chablis sits a hundred kilometres north-west of the Côte d'Or, and the Mâconnais as far again to the south, so at full extent the Côte d'Or is a narrow strip on the right. Zoom in and it opens up.",
          "The Côte d'Or runs fifty kilometres from Dijon to Santenay, with the Côte Chalonnaise and then the Mâconnais beyond it to the south, so at full extent it is a narrow strip. Zoom in and it opens up.");
    h=R(h,"where no climat data exists at all — the Mâconnais, Petit Chablis, Bouzeron — the appellation is a plain disc at its commune.",
          "where no climat data exists at all — Bouzeron — the appellation is a plain disc at its commune; the Mâconnais appellations are traced from the BIVB's map of the region.");
    h=R(h,"Chablis, the Côte Chalonnaise and the Mâconnais are outside it.","The Côte Chalonnaise and the Mâconnais are outside it.");
    h=R(h,` The Côte Chalonnaise lists were read against`,` The Côte Chalonnaise lists were read against`);
    h=R(h,`<li><a href="https://www.decanter.com/learn/a-guide-to-chablis-premier-cru-426909/">Decanter, a guide to Chablis premier cru</a>: the forty premier cru names and which of them may be sold under a larger neighbour's name. The Côte Chalonnaise lists were read against`,
          `<li>The Côte Chalonnaise lists were read against`);
    h=R(h,"Beaujolais is left out: it has its own trade body and is not part of the BIVB's Burgundy.",
          "Chablis has its own atlas; Beaujolais is left out: it has its own trade body and is not part of the BIVB's Burgundy.");
    h=R(h,"appellations across Burgundy","appellations from the Côte d'Or to the Mâconnais");
    /* the Chablis maps' source line belongs to the Chablis atlas */
    { const m=/        <li>The BIVB's appellation sheets for Petit Chablis[^\n]*\n/.exec(h); if(!m) throw new Error("chablis maps source"); h=R(h,m[0],""); }
  } else {
    h=R(h,"<title>Burgundy Atlas</title>","<title>Chablis Atlas</title>");
    h=R(h,'<div class="kicker">Burgundy · Chablis to the Mâconnais</div>','<div class="kicker">Burgundy · Chablis and the Auxerrois</div>');
    h=R(h,"<h1>Burgundy Atlas</h1>","<h1>Chablis Atlas</h1>");
    h=R(h,'<p class="sub">Forty-four appellations, from Chablis in the north to the Mâconnais in the south — ',
      `<p class="sub">${num(N).charAt(0).toUpperCase()+num(N).slice(1)} appellations around Chablis and Auxerre — Chablis with its seven grands crus and forty premier crus, Petit Chablis, Irancy and Saint-Bris — `);
    h=R(h,'are listed too, marked as such.</p>',`are listed too, marked as such. The Côte d'Or and the Côte Chalonnaise are in <a href="${BURGUNDY_URL}" target="_blank" rel="noopener">the Burgundy Atlas</a>.</p>`);
    h=R(h,"<h2>Burgundy, mapped</h2>","<h2>Chablis, mapped</h2>");
    h=R(h,'aria-label="Map of the Côte d\'Or vineyards"','aria-label="Map of the Chablis vineyards"');
    h=R(h,/<p class="panel-note">\d+ climats with their <em>real surveyed outlines<\/em>[^\n]*?Zoom in and it opens up\./.exec(h)[0],
      `<p class="panel-note">The grands crus and premier crus of Chablis with their <em>real surveyed outlines</em> — every one for which boundary data exists, in its true position and shape. The grands crus sit together on one south-west-facing slope above the town; the premier crus spread along the valleys on both sides of the Serein.`);
    h=R(h,"where no climat data exists at all — the Mâconnais, Petit Chablis, Bouzeron — the appellation is a plain disc at its commune.",
          "Petit Chablis, Irancy and Saint-Bris have no climats: their outlines are traced around their vineyards as the BIVB's appellation maps and a detailed map of Irancy show them.");
    h=R(h,"Climat outlines from OpenStreetMap, dashed ones placed from reference maps · lieux-dits, roads and towns from published village maps and the French cadastre","Climat outlines from OpenStreetMap, the rest from the BIVB's appellation maps · lieux-dits from the French cadastre");
    h=R(h,"<p class=\"panel-note\">Classified vineyard in each commune, split by level. Beaune and Saint-Aubin are mostly premier cru; Meursault and Gevrey are mostly village land. Click a bar to jump to that village.</p>",
          "<p class=\"panel-note\">Classified vineyard in each appellation, split by level. Chablis's premier cru area is the BIVB's current figure, taken out of the 2008 total for village and premier cru together. Click a bar to jump to that appellation.</p>");
    /* footnotes: drop the sources that are only about the Côte d'Or, the Chalonnaise or the Mâconnais */
    const drop=[/        <li><a href="https:\/\/www.inao.gouv.fr\/en\/cnaov[^\n]*\n/, /        <li><a href="https:\/\/www.inao.gouv.fr\/sites[^\n]*\n/,
      /        <li><a href="https:\/\/www.burgundy-report.com\/discover-burgundy\/9-an-a-z[^\n]*\n/, /        <li><a href="https:\/\/www.decanter.com\/wine-news\/new-pouilly-fuisse[^\n]*\n/,
      /        <li>Burgundy Report village profiles[^\n]*\n/, /        <li>Lavalle's 1855[^\n]*\n/, /        <li><a href="https:\/\/www.idealwine.info[^\n]*\n/,
      /* the village maps and lieux-dits layer exists only in the Burgundy atlas */
      /        <li><a href="https:\/\/www.burgundy-report.com\/discover-burgundy\/07-the-map-resource[^\n]*\n/, /        <li>Village maps from Domaine Collotte[^\n]*\n/,
      /        <li><a href="https:\/\/cadastre.data.gouv.fr[^\n]*\n/, /        <li>The BIVB's map of the Mâconnais[^\n]*\n/];
    drop.forEach(re=>{ const m=re.exec(h); if(!m) throw new Error("footnote "+re); h=R(h,m[0],""); });
    /* the BIVB producer-pages line, with only what concerns Chablis */
    { const m=/        <li><a href="https:\/\/www.bourgogne-wines.com[^\n]*\n/.exec(h); if(!m) throw new Error("bivb footnote");
      h=R(h,m[0],`        <li><a href="https://www.bourgogne-wines.com/wine-and-terroir/bourgogne-and-its-appellations/bourgogne-an-ideal-location,2458,9253.html">bourgogne-wines.com</a> (BIVB): each matched producer's own page of the appellations it makes. Premier and grand cru wines named there and missing here were added (November 2026), and Roland Lavantureux's grand cru, which that page gives as Vaudésir, was corrected. Négociant houses were not extended this way.</li>\n`); }
    h=R(h,` The Côte Chalonnaise lists were read against Wikipedia's pages for <a href="https://en.wikipedia.org/wiki/Rully_AOC">Rully</a>, <a href="https://en.wikipedia.org/wiki/Mercurey_AOC">Mercurey</a>, <a href="https://en.wikipedia.org/wiki/Givry_AOC">Givry</a> and <a href="https://en.wikipedia.org/wiki/Montagny_AOC">Montagny</a>.`,"");
    h=R(h,`, the <a href="https://www.decanter.com/features/cote-chalonnaise-5-great-value-communes-273127/3">Côte Chalonnaise by Clive Coates MW</a> and <a href="https://www.decanter.com/features/chalonnaise-getting-better-249152/">James Lawther MW</a>, and <a href="https://decanterchina.com/en/news/Decanter%20Features/beaune-heartland-of-value-burgundy">Beaune</a>.`,`.`);
    h=R(h,`, <a href="https://www.bbr.com/articles/guides/rediscovering-beaune">Beaune</a> and <a href="https://www.bbr.com/articles/guides/rediscovering-volnay">Volnay</a>.`,`.`);
    h=R(h,"the vineyard boundary polygons, 412 of which fall in the Côte d'Or.","the vineyard boundary polygons.");
    h=R(h,"Grand cru hectares are listed against the commune that holds most of the vineyard; where a grand cru straddles a border — Bonnes-Mares, Montrachet, Bâtard-Montrachet, the whole Corton hill — the note on that village says so, and the figure is not double-counted in the chart.",
          "The BIVB gives one figure for all seven Chablis grands crus together, so no per-climat grand cru area is shown.");
    h=R(h,"Domaine Leflaive's Puligny premier crus and Bonneau du Martray's red Corton are two cases where published sources disagree about the current line-up.","holdings listed here follow what each domaine is best known for.");
    h=R(h,`<h4>Burgundy</h4><div class="sub">\${DATA.length} appellations across Burgundy</div>`,`<h4>Chablis and the Auxerrois</h4><div class="sub">\${DATA.length} appellations</div>`);
    h=R(h,"Côte de Beaune-Villages is a blending appellation drawn from fourteen communes, so it has no place on the map. Beaujolais is left out: it has its own trade body and is not part of the BIVB's Burgundy.",
          "The Côte d'Or and the Côte Chalonnaise are in the Burgundy Atlas.");
  }
  return h;
}

fs.mkdirSync(OUT,{recursive:true});
const out={}; for(const n of Object.keys(S.SCOPES)) out[n]=build(n);
/* what was dropped with the Mâconnais */
const dropKeys=new Set(DATA.filter(d=>S.DROPPED.includes(d.c)).map(d=>d.s));
ledger.dropped.appellations=[...dropKeys];
const kept=new Set(Object.values(ledger.atlases).flatMap(a=>a.producers));
ledger.dropped.producers=Object.keys(V("W")).filter(p=>!kept.has(p));
for(const [n,h] of Object.entries(out)) fs.writeFileSync(path.join(OUT,n+".html"),h);
fs.writeFileSync(path.join(OUT,"ledger.json"),JSON.stringify(ledger,null,1));
console.log(Object.entries(ledger.atlases).map(([n,a])=>n+" "+JSON.stringify(a.counts)).join("\n"));
console.log("dropped",ledger.dropped.appellations.length,"appellations,",ledger.dropped.producers.length,"producers");
