/* Chablis, the Auxerrois and the Mâconnais join the village-map layer (kob/chab_layers.py,
   kob/irsb_layers.py, kob/macon.py; data merged into audit/kobdata.json by kob/merge.py):
   - town names (KOB "N" lines), drawn once zoomed in;
   - premier cru ground beyond a surveyed outline (K lines flagged "x");
   - panel and footer wording per region: what each outline was drawn from and how good it is;
   - Pouilly-Fuissé's 2020 premier crus are now drawn (dashed, whole lieu-dit), so its texts change.
   Runs after apply22.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }

/* parse: towns, and the extension flag */
rep("const KP=[], KG={F:[],B:[],A:[],R:[],S:[],T:[],C:[]};","const KP=[], KG={F:[],B:[],A:[],R:[],S:[],T:[],C:[]}, KN=[];");
rep(`kob:true, kobm:p[4]==="m"}); }`,`kob:true, kobm:p[4]==="m", kobx:p[4]==="x"}); }`);
rep("    else if(KG[p[0]]) KG[p[0]].push(",
`    else if(p[0]==="N"){ const c=p[2].split(",").map(Number); KN.push({n:p[1],x:c[0],y:c[1]}); }
    else if(KG[p[0]]) KG[p[0]].push(`);

/* towns: a dot and a name, above the climats, once zoomed in */
rep("function kobLabels(){",
`function kobTowns(){
  return \`<g class="ktowns">\`+KN.map(t=>\`<circle class="ktdot" cx="\${t.x.toFixed(2)}" cy="\${t.y.toFixed(2)}" r="0.12"/>\`
    +\`<text class="ktown" x="\${t.x.toFixed(2)}" y="\${t.y.toFixed(2)}" dx="0.6em" dy="0.35em">\${esc(t.n)}</text>\`).join("")+\`</g>\`;
}
/* what a map-drawn climat outline rests on, by region */
function kobNote(f){
  const s=mapSites[f.v].s, c=mapSites[f.v].c;
  if(f.kobm&&(s==="pouilly-loche"||s==="pouilly-vinzelles")) return "This premier cru was approved in 2024 and its parcel lines are in no open data, so this draws the whole lieu-dit of the name from the French cadastre (dashed); the premier cru is the delimited part of it.";
  if(f.kobm&&s==="pouilly-fuisse") return "Pouilly-Fuissé's premier crus date from the 2020 vintage and their parcel lines are in no open data, so this draws the whole lieu-dit of the name from the French cadastre (dashed); the premier cru is the delimited part of it.";
  if(f.kobm) return "Marsannay's premier crus were approved in June 2026 and the parcel map is not final, so this draws the whole vineyard of the lieu-dit (dashed); the premier cru will be part of it.";
  if(f.kobx) return "Premier cru ground that the BIVB's official appellation map shows beyond this climat's surveyed outline, cut along the French cadastre lieux-dits. Edges good to about 5–15 m.";
  if(c==="chablis") return "The survey data has no outline for this climat, so it is drawn from the premier cru ground of the BIVB's official appellation map, cut along the French cadastre lieux-dits and named from them or from the BIVB's map of the forty-seven climats. Edges good to about 5–15 m.";
  return "The survey data has no outline for this climat, so it is drawn from the official lieu-dit (French cadastre), cut to the premier cru area of the Burgundy Report village map. Edges good to about 10–25 m.";
}
/* where a village plot's outline comes from, by appellation */
function kobPlotSrc(p){
  const s=p.app;
  if(s==="chablis"||s==="petit-chablis") return "the official lieu-dit (French cadastre, Etalab), cut to the appellation ground of the BIVB's Petit Chablis sheet (the INAO delimitation), with the classified climats taken out — edges good to about 10 m. Chablis and Petit Chablis are told apart with the BIVB's map of the forty-seven climats, which is drawn more broadly: the line between the two is good to about 100 m.";
  if(s==="saint-bris") return "the official lieu-dit (French cadastre, Etalab), cut to the appellation ground of the BIVB's Saint-Bris sheet — edges good to about 10 m.";
  if(s==="irancy") return "the official lieu-dit (French cadastre, Etalab), cut to the appellation ground of a detailed map of Irancy — edges good to about 30–50 m.";
  if(mapSites[p.v].c==="chalonnaise") return "the official lieu-dit (French cadastre, Etalab), cut to the vineyard area of Pitiot and Servant's village map, with the classified climats taken out — edges good to about 50–80 m.";
  return "the official lieu-dit (French cadastre, Etalab), cut to the vineyard area of the Burgundy Report village map, with the classified climats taken out — edges good to about 10–25 m.";
}
function kobLabels(){`);
rep("  h+=kobLabels();\n","  h+=kobLabels()+kobTowns();\n");
rep("   + (f.kob?`<p class=\\\"mi-note\\\">${f.kobm?\\\"Marsannay's premier crus were approved in June 2026 and the parcel map is not final, so this draws the whole vineyard of the lieu-dit (dashed); the premier cru will be part of it.\\\":\\\"The survey data has no outline for this climat, so it is drawn from the official lieu-dit (French cadastre), cut to the premier cru area of the Burgundy Report village map. Edges good to about 10–25 m.\\\"}</p>`:\\\"\\\")".replace(/\\"/g,'"'),
    "   + (f.kob?`<p class=\"mi-note\">${kobNote(f)}</p>`:\"\")");
rep("<p class=\"mi-hint\">A lieu-dit outside the premier and grands crus. Outline: the official lieu-dit (French cadastre, Etalab), cut to the vineyard area of the Burgundy Report village map, with the classified climats taken out — edges good to about 10–25 m.</p>",
    "<p class=\"mi-hint\">A lieu-dit outside the premier and grands crus. Outline: ${kobPlotSrc(p)}</p>");
/* styles */
rep(".kgeo,.klines,.kcomm{pointer-events:none}",
`.kgeo,.klines,.kcomm{pointer-events:none}
.ktowns{display:none;pointer-events:none}
#svgMap.midz .ktowns,#svgMap.zoomed .ktowns{display:inline}
.ktown{font-size:calc(var(--mz,1)*var(--ts,1)*10px);fill:var(--ink-3);letter-spacing:.03em;font-variant:small-caps;paint-order:stroke;stroke:var(--surface);stroke-width:calc(var(--mz,1)*2.5px);stroke-linejoin:round}
.ktdot{r:calc(var(--mz,1)*2.2px);fill:var(--ink-3);stroke:var(--surface);stroke-width:calc(var(--mz,1)*0.8px)}`);

/* sources: one line for the Chablis maps, one for the Mâconnais */
rep(`<a href="https://geo.api.gouv.fr/">geo.api.gouv.fr</a>: commune boundaries.</li>`,
`<a href="https://geo.api.gouv.fr/">geo.api.gouv.fr</a>: commune boundaries.</li>
        <li>The BIVB's appellation sheets for Petit Chablis (left bank) and Saint-Bris, from its online cartography of the INAO delimitations; its map <em>Vignoble de Chablis, ses 47 climats</em>; and a detailed map of Irancy: the appellation ground of Chablis, Petit Chablis, Irancy and Saint-Bris, which of it is Chablis and which Petit Chablis, and the premier crus the survey had no outline for, named from the cadastre lieux-dits and the map's labels. The two sheets were fitted to the commune lines to within about 5–10 m, the Irancy map to about 30–50 m; the forty-seven-climats map is drawn broadly, to about 50–100 m. Every plot is a <a href="https://cadastre.data.gouv.fr/datasets/cadastre-etalab">French cadastre lieu-dit</a> (Etalab, Licence Ouverte) cut to that ground; town positions are the mairies (<a href="https://geo.api.gouv.fr/">geo.api.gouv.fr</a>).</li>
        <li>The BIVB's map of the Mâconnais (Vins de Bourgogne): where the village appellations and the regional ground lie, the villages and the Saône. It is a small-scale map, fitted from its villages to their mairies, so its outlines are good to a few hundred metres. The village appellation ground is shared out by commune; Pouilly-Fuissé's twenty-one premier crus that are cadastre lieux-dits, and the four Pouilly-Loché and Pouilly-Vinzelles premier crus approved in 2024, are drawn as their whole lieu-dit (French cadastre, Etalab).</li>`);

/* Pouilly-Fuissé: the premier crus are drawn now */
rep("They are listed below but not drawn: the boundary data behind this map predates them, and so does the 2008 area table, which is why no premier cru hectares appear.",
    "They are drawn dashed, as the whole lieu-dit each is named for (Les Reisses is no cadastre lieu-dit, so it is listed but not drawn); their 158 ha is the premier cru area on the BIVB's current page, taken out of the 2008 total, so the village figure is approximate.");
rep("date from the 2020 vintage and are not drawn — the boundary data predates them. The commune is given beside each",
    "date from the 2020 vintage; each is drawn dashed as the whole lieu-dit it is named for. The commune is given beside each");
rep("Pouilly-Fuissé gained twenty-two premier crus in 2020 — too recent for the boundary data behind this map, so the Mâconnais appears as markers rather than mapped climats.",
    "Pouilly-Fuissé gained twenty-two premier crus in 2020, drawn here as the lieux-dits they are named for; the appellations themselves are traced from the BIVB's map of the region.");
/* outlines were drawn to 0.1 map units (about 20 m): fine for the survey's outlines, but the
   map-drawn ones have finer edges, which came out stepped once zoomed in */
rep(`const pth=p=>"M"+p.map(q=>q[0].toFixed(1)+","+q[1].toFixed(1)).join("L")+"Z";`,
    `const pth=p=>"M"+p.map(q=>q[0].toFixed(2)+","+q[1].toFixed(2)).join("L")+"Z";`);
/* the producers' own BIVB pages as a source for the wine lists */
rep(`        <li><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>, ODbL.</li>`,
`        <li><a href="https://www.bourgogne-wines.com/wine-and-terroir/bourgogne-and-its-appellations/bourgogne-an-ideal-location,2458,9253.html">bourgogne-wines.com</a> (BIVB): each matched producer's own page of the appellations it makes. Premier and grand cru wines named there and missing here were added (November 2026), and three entries it contradicted were corrected — Theulot-Juillot's Clos des Barraults and Clos Tonnerre are Michel Juillot's, Roland Lavantureux's grand cru is Vaudésir, and Michel Gros makes a Richebourg after all. Négociant houses were not extended this way. The BIVB's appellation pages also give the official premier cru lists, among them Pouilly-Loché's and Pouilly-Vinzelles's, approved in 2024.</li>
        <li><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>, ODbL.</li>`);
/* a dashed outline is the whole lieu-dit, not the premier cru inside it: no size from it */
rep(`  if(sharedOutline(RF[k]).length) return null;
  const a=featArea(RF[k])*HAK;`,`  if(sharedOutline(RF[k]).length) return null;
  if(RF[k].kobm) return null;
  const a=featArea(RF[k])*HAK;`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply23 done");
