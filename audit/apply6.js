/* Near-grand-cru flag, colour, size, and the villages ranked. Runs after apply5.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep("function climatSection(d){", fs.readFileSync("audit/inject-6.js","utf8")+"\nfunction climatSection(d){");
/* cards: colour dot before the name, ☆ after it, size at the right */
rep('      + `<span class="cn">${esc(nm)}</span>`\n      + (r&&r.s?',
    '      + (colourOfClimat(d.s,nm)?`<span class="cdot c${colourOfClimat(d.s,nm)}" title="Known for ${COLN[colourOfClimat(d.s,nm)]}" aria-label="${COLN[colourOfClimat(d.s,nm)]}"></span>`:"")\n'
   +'      + `<span class="cn">${esc(nm)}</span>`\n'
   +'      + (lv==="p"&&NEAR[d.s+"|"+nm]&&!(r&&r.s)?`<span class="cstar near" title="Sometimes argued to be of grand cru standard" aria-label="sometimes argued to be of grand cru standard">☆</span>`:"")\n      + (r&&r.s?');
rep('        + (cl.ph&&typeof x[1]==="number"?`<span class="cm">${x[1]} ha</span>`:"")',
    '        + (cl.ph&&typeof x[1]==="number"?`<span class="cm">${x[1]} ha</span>`\n'
   +'           : haOutline(d.s,"p",x[0])?`<span class="cm" title="Measured from the map outline; can be a quarter out">≈ ${haOutline(d.s,"p",x[0])} ha</span>`:"")');
rep('      + (XVIL[d.s]?` The small number beside a name',
    '      + ` The dot shows what a climat is known for: <span class="cdot cr"></span> red, <span class="cdot cw"></span> white, <span class="cdot cb"></span> both. Premier cru sizes marked ≈ are measured from the map outline and can be a quarter out; where no size is shown there is no outline to measure.`\n'
   +'      + (cl.p.some(x=>NEAR[d.s+"|"+x[0]])?` <span class="cstar near">☆</span> marks one sometimes argued to be of grand cru standard.`:"")\n'
   +'      + (XVIL[d.s]?` The small number beside a name');
/* map panel */
rep('   + (featX(f)?row("Côte d\'Or scale"',
    '   + (m&&colourOfClimat(d.s,m[0])?row("Known for", COLN[colourOfClimat(d.s,m[0])]):"")\n'
   +'   + (m&&!ha&&!(cl.ph&&typeof m[1]==="number")&&haOutline(d.s,lv,m[0])?row("Size, from the outline","≈ "+haOutline(d.s,lv,m[0])+" ha"):"")\n'
   +'   + (m&&cl.ph&&lv==="p"&&typeof m[1]==="number"?row("Area", m[1]+" ha"):"")\n'
   +'   + (m&&lv==="p"&&NEAR[d.s+"|"+m[0]]&&!(rk&&rk.s)?`<p class="mi-note">☆ Sometimes argued to be of grand cru standard.</p>`:"")\n'
   +'   + (featX(f)?row("Côte d\'Or scale"');
rep('buildScale();\n','buildScale(); buildVillageRank();\n');
rep('    <section class="panel" id="scale" style="margin-bottom:16px">',
`    <section class="panel" id="vrank" style="margin-bottom:16px">
      <div class="panel-hd"><h2>The villages against each other</h2></div>
      <p class="panel-note">Ranked by what each village can show at the top — its grands crus, and how many of its climats stand in the upper bands of the Côte d'Or scale below. Four groups, and this atlas's own reading: no such ranking is official, and red and white villages are set side by side. Within a group the order runs from most to fewest climats in the upper bands. Villages with no premier or grand cru are left out.</p>
      <div id="vrankBody"></div>
    </section>
    <section class="panel" id="scale" style="margin-bottom:16px">`);
rep(`/* the Côte d'Or scale */`,
`.cdot{width:7px;height:7px;border-radius:50%;flex:none;display:inline-block;align-self:center;border:1px solid var(--line-2);box-sizing:border-box}
.cdot.cr{background:#7B1F2E;border-color:#7B1F2E}
.cdot.cw{background:#E9D98A;border-color:#B9A44A}
.cdot.cb{background:linear-gradient(90deg,#7B1F2E 50%,#E9D98A 50%);border-color:#9A7A4A}
.cstar.near{opacity:.85}
.xlist em.vtot{color:var(--ink-2);font-family:var(--font-data);font-size:11px;display:flex;align-items:center;gap:5px;margin-top:2px}
/* the Côte d'Or scale */`);
fs.writeFileSync("cote-dor-atlas.html",h);
console.log("apply6 done;",h.length);
