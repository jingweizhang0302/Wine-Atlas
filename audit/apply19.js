/* Village-level vineyards, the ground around them, and firmer borders.
   Source: the Burgundy Report village maps (Kobrand Education, drawn by Michael Juhn), 19 vector
   PDFs, fitted onto this map from their named plots and their own commune lines (median error
   5–25 m per village; kob/georef3.py). Plot shapes are the official cadastre lieux-dits
   (cadastre.data.gouv.fr, Etalab), cut to the vineyard area each PDF colours, with the surveyed
   premier/grand cru outlines taken out (kob/layers.py). Where a PDF colours a lieu-dit premier cru
   and the cards list that climat but the survey drew no outline, the piece becomes its outline.
   Commune lines: geo.api.gouv.fr. Data: audit/kobdata.json. Runs after apply18.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
function repAll(a,b,k){ const n=h.split(a).length-1; if(n!==k) throw new Error("anchor x"+n+" (want "+k+"): "+a.slice(0,100)); h=h.split(a).join(b); }
const KOB=JSON.parse(fs.readFileSync("audit/kobdata.json","utf8"));
const LS=String.fromCharCode(0x2028), PS=String.fromCharCode(0x2029);
const lit=JSON.stringify(KOB).split(LS).join("\\u2028").split(PS).join("\\u2029");
const PARSE=fs.readFileSync("audit/kob-parse.js","utf8"), UI=fs.readFileSync("audit/kob-ui.js","utf8");
/* the footer counts are about the Côte d'Or and Chalonnaise layer; Chablis and the Mâconnais have their own lines (apply23.js) */
const NONCOTE=new Set(["chablis","petit-chablis","irancy","saint-bris","pouilly-fuisse","pouilly-loche","pouilly-vinzelles","saint-veran","vire-clesse","macon-villages"]);
const KL=Object.entries(KOB).filter(([k])=>!NONCOTE.has(k)).flatMap(([,t])=>t.split("\n")).filter(l=>l.startsWith("K\t")).map(l=>l.split("\t"));
const WORD=["no","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen"];
const KN=KL.filter(k=>k[4]!=="m").length, KMW=WORD[KL.filter(k=>k[4]==="m").length]||String(KL.filter(k=>k[4]==="m").length);

/* data, and the new outlines join RF before anything indexes it */
rep("const RF=[];","const KOB="+lit+";\nconst RF=[];");
rep("const EXT=mapSites.map((d,i)=>{","kobTraced();\nconst EXT=mapSites.map((d,i)=>{");
rep(`Object.keys(APPROXCLIM).forEach(nm=>RF.push({v:SIDX["nuits-saint-georges"], r:"1", nm, rings:[APPROXCLIM[nm]], approx:true}));`,
    `Object.keys(APPROXCLIM).forEach(nm=>RF.push({v:SIDX["nuits-saint-georges"], r:"1", nm, rings:[APPROXCLIM[nm]], approx:true}));\n`+PARSE);

/* colours for the ground */
rep("--plain:#ECEFE6; --hill:#C7CFB6;","--plain:#ECEFE6; --hill:#C7CFB6;\n  --k-wood:#CFE2C3; --k-build:#C3CDD3; --k-water:#6FA8D6; --k-road:#FFFFFF; --k-roadc:#C2BDB3; --k-rail:#2E6F7C; --k-comm:#C2552E; --k-edge:rgba(36,40,36,.55); --k-vill:#E2DDCF; --k-vill2:#D6CDB8; --k-vill-h:#D2CAB5;");
repAll("--plain:#171B16; --hill:#242A22;","--plain:#171B16; --hill:#242A22;\n    --k-wood:#1F2E1E; --k-build:#2B3236; --k-water:#3D6E96; --k-road:#4B4A43; --k-roadc:#0C0E0B; --k-rail:#5FA3B0; --k-comm:#E07A55; --k-edge:rgba(233,236,229,.42); --k-vill:#2B2C26; --k-vill2:#36352C; --k-vill-h:#3D3C33;",2);

/* firmer borders on every plot, as the village maps draw them; the ground layers only once
   you are inside a stretch of villages, roads and names only inside one village */
rep(".outline{fill:none;stroke:var(--line-2);stroke-width:calc(var(--mz,1)*.5px);pointer-events:none}",
`.outline{fill:none;stroke:var(--k-edge);stroke-width:calc(var(--mz,1)*.7px);pointer-events:none}
.kgeo,.kplots,.klines,.kcomm{display:none}
#svgMap.midz .kgeo,#svgMap.zoomed .kgeo,#svgMap.midz .kplots,#svgMap.zoomed .kplots,#svgMap.midz .kcomm,#svgMap.zoomed .kcomm{display:inline}
#svgMap.zoomed .klines{display:inline}
.kgeo,.klines,.kcomm{pointer-events:none}
.kwood{fill:var(--k-wood)} .kbuild{fill:var(--k-build);fill-opacity:.8} .kwater{fill:var(--k-water)}
.kplot{fill:var(--k-vill);stroke:none;cursor:pointer;transition:fill .13s}
#svgMap.zoomed .kplot{stroke:var(--k-edge);stroke-width:calc(var(--mz,1)*.55px)}
.kplot.kc{fill:var(--k-vill2)}
.kplot:hover,.kplot.sel{fill:var(--k-vill-h)}
#svgMap.zoomed .kplot.sel{stroke:var(--accent-ink);stroke-width:calc(var(--mz,1)*1.8px)}
.kroadc,.kroad,.kstream,.krail,.kcline{fill:none;stroke-linecap:round;stroke-linejoin:round}
.kroadc{stroke:var(--k-roadc);stroke-width:calc(var(--mz,1)*2.6px)}
.kroad{stroke:var(--k-road);stroke-width:calc(var(--mz,1)*1.4px)}
.kstream{stroke:var(--k-water);stroke-width:calc(var(--mz,1)*1.5px)}
.krail{stroke:var(--k-rail);stroke-width:calc(var(--mz,1)*1.7px)}
.kcline{stroke:var(--k-comm);stroke-width:calc(var(--mz,1)*1.3px);stroke-dasharray:calc(var(--mz,1)*6px) calc(var(--mz,1)*3.5px)}
.plab{display:none}
.mlab.plab{font-size:calc(var(--mz,1)*var(--ts,1)*11px);font-style:italic;fill:var(--ink-2);cursor:pointer;pointer-events:auto}
#svgMap.zoomed .plab.fit{display:block}
.plab.show{display:block!important;font-weight:600;fill:var(--accent-ink)}
#svgMap.searching .kplots{opacity:.3}
.lgline{display:inline-block;width:18px;height:0;border-top:2px dashed var(--k-comm);vertical-align:middle;margin-right:6px}`);

/* drawing */
rep("function renderMap(){",UI+"function renderMap(){");
rep("  let h=basemap();","  let h=basemap()+kobGround();");
rep("  /* real climats, largest outline first so a small one is never buried under a large one */",
    "  h+=kobPlots();\n  /* real climats, largest outline first so a small one is never buried under a large one */");
rep("  /* climat labels, revealed once zoomed in */","  h+=kobLabels();\n  /* climat labels, revealed once zoomed in */");
rep("  svgMap.innerHTML=h;","  svgMap.innerHTML=h;\n  if(plotPin!==null) showPlotLabel(plotPin);");
rep("${f.approx?\" estim\":\"\"}","${f.approx||f.kobm?\" estim\":\"\"}");

/* names of village plots: in place only, where they fit, after every climat has had its turn */
rep("  /* leaders sit under the names, over the plots */",
`  /* village lieux-dits: named only where the name fits inside the plot and clears every
     climat name; the rest show theirs on hover */
  const plabs=[...svgMap.querySelectorAll("text.plab")]; plabs.forEach(t=>t.classList.remove("fit"));
  if(!MID) plabs.forEach(t=>{ const p=KP[+t.dataset.pi], x=p.lx, y=p.ly;
    if(x<v[0]||x>v[0]+v[2]||y<v[1]||y>v[1]+v[3]) return;
    const fs=mz*TS*11, nw=p.nm.length*fs*0.5;
    if(nw>p.lw*0.92||fs*1.2>p.lh) return;
    const b=[x-nw/2-fs*0.15,y-fs*0.55,x+nw/2+fs*0.15,y+fs*0.55]; if(hit(b)) return;
    boxes.push(b); t.setAttribute("y",(y+fs*0.35).toFixed(2)); t.classList.add("fit"); });
  /* leaders sit under the names, over the plots */`);

/* hovering, opening and releasing a plot */
rep("let pinned=null;","let pinned=null, plotPin=null;");
rep("function unpin(){\n  if(pinned===null) return;\n  pinned=null; markSel();",
    "function unpin(){\n  if(pinned===null&&plotPin===null) return;\n  pinned=null; plotPin=null; showPlotLabel(null); markSel();");
rep("  if(pinned!==null) return;\n  const g=e.target.closest(\"[data-ri],[data-vi]\"); if(!g) return;",
    "  if(pinned!==null||plotPin!==null) return;\n  const g=e.target.closest(\"[data-ri],[data-pi],[data-vi]\"); if(!g) return;\n"
  + "  if(g.dataset.pi!==undefined){ showLabel(null); showPlotLabel(+g.dataset.pi); infoPlot(KP[+g.dataset.pi]); return; }\n  showPlotLabel(null);");
rep("  const g=t.closest(\"[data-vi]\");",
`  const pp=t.closest("[data-pi]");
  if(pp){ const i=+pp.dataset.pi, p=KP[i];
         if(mapView===null && vbCur[2]>=HOME[2]*0.98){ zoomTo(p.v,true); return; }
         if(mapView===null){ mapView=p.v; $("#mapBack").hidden=false; }
         pinned=null; markSel(); plotPin=i; showLabel(null); showPlotLabel(i); infoPlot(p,true);
         return; }
  const g=t.closest("[data-vi]");`);
rep("         if(v===mapView){ if(pinned!==null) unpin(); return; }","         if(v===mapView){ if(pinned!==null||plotPin!==null) unpin(); return; }");
rep("  if(pinned!==null){ unpin(); return; }","  if(pinned!==null||plotPin!==null){ unpin(); return; }");
rep("if(e.key===\"Escape\"&&pinned!==null)","if(e.key===\"Escape\"&&(pinned!==null||plotPin!==null))");

/* what the panels say */
rep("   + (sharedOutline(f).length?",
    "   + (f.kob?`<p class=\"mi-note\">${f.kobm?\"Marsannay's premier crus were approved in June 2026 and the parcel map is not final, so this draws the whole vineyard of the lieu-dit (dashed); the premier cru will be part of it.\":\"The survey data has no outline for this climat, so it is drawn from the official lieu-dit (French cadastre), cut to the premier cru area of the Burgundy Report village map. Edges good to about 10–25 m.\"}</p>`:\"\")\n   + (sharedOutline(f).length?");
rep("   + row(\"Climats mapped\", RF.length)","   + row(\"Climats mapped\", RF.length)\n   + row(\"Village lieux-dits drawn\", KP.length)");
rep(`<li><span class="swatch" style="background:var(--mr-p);opacity:.35"></span>Appellation extent, tinted by what the village makes</li>`,
    `<li><span class="swatch" style="background:var(--mr-p);opacity:.35"></span>Appellation extent, tinted by what the village makes</li>
        <li><span class="swatch" style="background:var(--k-vill);outline:1px solid var(--k-edge)"></span>Village-level lieu-dit (zoom in)</li>
        <li><span class="lgline"></span>Commune boundary</li>`);
rep(`        <li><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>, ODbL.</li>`,
    `        <li><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>, ODbL.</li>
        <li><a href="https://www.burgundy-report.com/discover-burgundy/07-the-map-resource/">Burgundy Report's village maps</a> (Kobrand Education, drawn by Michael Juhn): which ground is planted and classified, and the roads, streams, woods and buildings around each village, for the nineteen villages it covers. Each map was fitted to this one from its named plots and its own commune line, to within about 5–25 m; the maps carry their author's warning that they contain errors.</li>
        <li>Village maps from Domaine Collotte (Fixin) and Domaine Jean-Michel Guillon &amp; Fils (Couchey, Chenôve), and Sylvain Pitiot and Jean-Charles Servant's <em>Les Vins de Bourgogne</em> (Prémeaux, Rully, Mercurey, Givry, Montagny): the same for villages the Burgundy Report does not map; Domaine de la Vougeraie's map of Prémeaux settles which of its village land is Nuits-Saint-Georges and which Côte de Nuits-Villages. These are pictures, read by colour and fitted from their place names and commune lines — to within about 10–25 m for the two domaine maps, 50–80 m for the smaller Côte Chalonnaise pages.</li>
        <li><a href="https://cadastre.data.gouv.fr/datasets/cadastre-etalab">French cadastre lieux-dits</a> (Etalab, Licence Ouverte): the shape and name of every village-level plot, of ${KN} premier crus the survey had no outline for, and of ${KMW} of Marsannay's new premier crus, drawn as their whole lieu-dit until the parcel map is final. <a href="https://geo.api.gouv.fr/">geo.api.gouv.fr</a>: commune boundaries.</li>`);
rep("Climat outlines from OpenStreetMap, three dashed Nuits ones placed from reference maps · village outlines traced around their climats",
    "Climat outlines from OpenStreetMap, dashed ones placed from reference maps · lieux-dits, roads and towns from published village maps and the French cadastre");
/* the lightest premier crus sat almost at the village plots' shade: lift the bottom of both
   gradients so every premier cru reads as coloured against the neutral village ground */
rep(".cellg.q0 .cellp{fill-opacity:.3}",".cellg.q0 .cellp{fill-opacity:.36}");
rep("#svgMap.xs .cellg.xo.q0 .cellp{fill-opacity:.3}","#svgMap.xs .cellg.xo.q0 .cellp{fill-opacity:.36}");
rep("#svgMap.xs .cellg.x3 .cellp{fill-opacity:.72}","#svgMap.xs .cellg.x3 .cellp{fill-opacity:.74}");
rep("#svgMap.xs .cellg.x4 .cellp{fill-opacity:.58}","#svgMap.xs .cellg.x4 .cellp{fill-opacity:.63}");
rep("#svgMap.xs .cellg.x5 .cellp{fill-opacity:.44}","#svgMap.xs .cellg.x5 .cellp{fill-opacity:.53}");
rep("#svgMap.xs .cellg.x6 .cellp{fill-opacity:.32}","#svgMap.xs .cellg.x6 .cellp{fill-opacity:.43}");
rep("#svgMap.xs .cellg.x7 .cellp{fill-opacity:.22}","#svgMap.xs .cellg.x7 .cellp{fill-opacity:.34}");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply19 done");
