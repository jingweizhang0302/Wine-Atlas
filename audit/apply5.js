/* One scale across the Côte d'Or. Runs after apply4.js. Page code: audit/inject-x.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep("function climatSection(d){", fs.readFileSync("audit/inject-x.js","utf8")+"\nfunction climatSection(d){");

/* the band beside each name in the cards */
rep('      + `<span class="cgn${n?"":" zero"}">${n||"–"}</span></button>`;\n  };\n  const why=',
    '      + (xband(d.s,lv,nm)?`<span class="xb" title="Côte d\'Or scale: band ${xband(d.s,lv,nm)} of 7 — ${XLAB[xband(d.s,lv,nm)]}">${xband(d.s,lv,nm)}</span>`:"")\n'
   +'      + `<span class="cgn${n?"":" zero"}">${n||"–"}</span></button>`;\n  };\n  const why=');
rep('      + ` None of this is official — the law stops at premier cru and grand cru.',
    '      + (XVIL[d.s]?` The small number beside a name is its band on the Côte d\'Or scale, 1 the highest, which does compare across villages.`:"")\n'
   +'      + ` None of this is official — the law stops at premier cru and grand cru.');

/* the map: a second shading, and the panel row */
rep('h+=`<g class="cellg${rk?" q"+rk.t:""}" data-ri=', 'const xb=featX(f);\n    h+=`<g class="cellg${rk?" q"+rk.t:""}${xb?" x"+xb:""}" data-ri=');
rep('   + (ha?row("Area", fmtHa(ha)+" ha"):"")\n   + (hl?row("Production", fmtInt(hl)+" hl"):"")\n   + (hl?row("≈ Bottles"',
    '   + (featX(f)?row("Côte d\'Or scale", featX(f)+" · "+XLAB[featX(f)]):"")\n   + (ha?row("Area", fmtHa(ha)+" ha"):"")\n   + (hl?row("Production", fmtInt(hl)+" hl"):"")\n   + (hl?row("≈ Bottles"');
rep('        <li><span class="swatch ramp"></span>Deeper shade: higher standing in its village</li>',
    '        <li><span class="swatch ramp"></span>Deeper shade: higher standing <span class="shade" role="group" aria-label="What the shading compares"><button type="button" data-shade="v" aria-pressed="true">in its village</button><button type="button" data-shade="x" aria-pressed="false">across the Côte d\'Or</button></span></li>');
rep('$("#rmList").addEventListener("click"',
    'document.querySelectorAll("[data-shade]").forEach(b=>b.addEventListener("click",()=>{\n'
   +'  const x=b.dataset.shade==="x"; svgMap.classList.toggle("xs",x);\n'
   +'  document.querySelectorAll("[data-shade]").forEach(o=>o.setAttribute("aria-pressed",String(o===b)));\n}));\nbuildScale();\n'
   +'$("#rmList").addEventListener("click"');

/* the section */
rep('    <div id="villages"></div>',
`    <section class="panel" id="scale" style="margin-bottom:16px">
      <div class="panel-hd"><h2>The Côte d'Or on one scale</h2></div>
      <p class="panel-note">The ranks in the village cards compare a climat only with its neighbours. This puts every grand cru and premier cru of the Côte de Nuits and Côte de Beaune on one seven-band scale, so a Volnay can be set against a Gevrey. Bands 1 to 3 rest on published opinion and on what the wines sell for. Bands 4 to 7 are worked out, not judged one by one: a premier cru's rank in its village, shifted by how that village stands among the others — this atlas's own reading. Red and white share the scale; it measures standing, not style. Chablis, the Côte Chalonnaise and the Mâconnais are outside it. Sizes marked ≈ are measured from the map outline and can be a quarter out; the colour is what the climat is known for.</p>
      <div id="scaleBody"></div>
    </section>
    <div id="villages"></div>`);

rep(`.rkfoot .cstar{font-size:11.5px}`,
`.rkfoot .cstar{font-size:11.5px}
/* the Côte d'Or scale */
.xb{font-family:var(--font-data);font-size:9.5px;line-height:14px;min-width:14px;text-align:center;border-radius:3px;
  background:var(--panel-2);border:1px solid var(--line-2);color:var(--ink-2);flex:none}
.xrow{border-top:1px solid var(--line);padding:11px 0 9px}
.xhd{display:flex;align-items:baseline;gap:9px;margin-bottom:6px}
.xn{font-family:var(--font-data);font-size:12px;width:20px;height:20px;line-height:20px;text-align:center;border-radius:4px;
  background:var(--cru-3);color:var(--surface);flex:none}
.xl{font-size:13.5px;font-weight:600;color:var(--ink)}
.xc{font-family:var(--font-data);font-size:11px;color:var(--ink-3);margin-left:auto}
.xlist{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:1px 20px}
.xlist li{font-size:13px;padding:3px 0;min-width:0}
.xlist a{color:var(--ink);text-decoration:none;border-bottom:1px solid var(--line-2)}
.xlist a:hover{color:var(--accent-ink);border-color:var(--accent-ink)}
.xlist em{display:block;font-style:normal;font-size:10.5px;color:var(--ink-3)}
.xsum{font-size:12px;color:var(--ink-2);margin:0;line-height:1.5}
.shade{display:inline-flex;gap:4px;margin-left:4px}
.shade button{all:unset;cursor:pointer;font-size:11px;padding:1px 8px;border-radius:999px;border:1px solid var(--line-2);color:var(--ink-2)}
.shade button[aria-pressed="true"]{background:var(--accent-ink);border-color:var(--accent-ink);color:#fff}
.shade button:focus-visible{outline:2px solid var(--accent-ink);outline-offset:1px}
#svgMap.xs .cellg .cellp{fill-opacity:.14}
#svgMap.xs .cellg.x1 .cellp{fill-opacity:1}
#svgMap.xs .cellg.x2 .cellp{fill-opacity:.86}
#svgMap.xs .cellg.x3 .cellp{fill-opacity:.72}
#svgMap.xs .cellg.x4 .cellp{fill-opacity:.58}
#svgMap.xs .cellg.x5 .cellp{fill-opacity:.44}
#svgMap.xs .cellg.x6 .cellp{fill-opacity:.32}
#svgMap.xs .cellg.x7 .cellp{fill-opacity:.22}`);
fs.writeFileSync("cote-dor-atlas.html",h);
console.log("scale applied;",h.length,"chars");
