/* ---------- village lieux-dits (see audit/apply19.js) ---------- */
/* the ground under the appellation tint: woods, water and the towns */
function kobGround(){
  return `<g class="kgeo"><path class="kwood" d="${KG.F.join("")}"/><path class="kwater" d="${KG.A.join("")}"/>`
    + `<path class="kbuild" d="${KG.B.join("")}"/></g>`;
}
/* over the tint and under the climats: the village plots, then roads, streams, railway and
   commune lines, as the village maps draw them */
function kobPlots(){
  let h=`<g class="kplots">`;
  /* one neutral stone colour for all village ground, so the lightest premier cru still reads
     as coloured against it */
  if(state.crus.has("v")) KP.forEach((p,i)=>{
    h+=`<path class="kplot${p.lvl==="c"?" kc":""}" data-pi="${i}" fill-rule="evenodd" d="${p.d}"/>`;
  });
  h+=`</g><g class="klines"><path class="kroadc" d="${KG.R.join("")}"/><path class="kroad" d="${KG.R.join("")}"/>`
    + `<path class="kstream" d="${KG.S.join("")}"/><path class="krail" d="${KG.T.join("")}"/></g>`
    + `<g class="kcomm"><path class="kcline" d="${KG.C.join("")}"/></g>`;
  return h;
}
function kobLabels(){
  if(!state.crus.has("v")) return "";
  return KP.map((p,i)=>`<text class="mlab plab" data-pi="${i}" text-anchor="middle" x="${p.lx.toFixed(2)}" y="${p.ly.toFixed(2)}">${esc(p.nm)}</text>`).join("");
}
/* the name of a hovered or opened plot, and its outline */
function showPlotLabel(i){
  svgMap.querySelectorAll(".plab.show,.kplot.sel").forEach(t=>t.classList.remove("show","sel"));
  if(i===null) return;
  const t=svgMap.querySelector('text.plab[data-pi="'+i+'"]'); if(t){ t.classList.add("show"); t.parentNode.appendChild(t); }
  const pp=svgMap.querySelector('path.kplot[data-pi="'+i+'"]'); if(pp) pp.classList.add("sel");
}
const kfold=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/\bsaints?\b/g,"saint").replace(/\bst\b/g,"saint").replace(/[^a-z]/g,"");
/* wines in the atlas bottled under this lieu-dit's name, at village level */
function plotWines(p){
  const d=DATA.find(x=>x.s===p.app)||mapSites[p.v];
  const key=kfold(p.nm), ap=kfold(d.n.replace(" & Flagey-Échezeaux",""));
  const out=[], seen={};
  Object.keys(W).forEach(n=>W[n].forEach(w=>{
    if(w[1]!=="v") return;
    const f=kfold(w[0]); if(f.indexOf(ap)!==0) return;
    const rest=f.slice(ap.length); if(rest.length<5) return;
    if((key.indexOf(rest)===0||rest.indexOf(key)===0) && !seen[n]){ seen[n]=1; out.push({n, w:w[0]}); }
  }));
  return out.sort((a,b)=>a.n.localeCompare(b.n));
}
function infoPlot(p,isPinned){
  const d=DATA.find(x=>x.s===p.app)||mapSites[p.v], an=esc(d.n.replace(" & Flagey-Échezeaux",""));
  const ws=plotWines(p);
  mapInfo.innerHTML=`<div class="mi-head"><div><h4>${esc(p.nm)}</h4>`
   + `<div class="sub">${p.lvl==="c"?"Marked premier cru on the source map":"Village vineyard"} · ${an}</div></div>`
   + (isPinned?`<button type="button" class="mi-unpin" data-unpin aria-label="Close this vineyard">✕</button>`:"")
   + `</div>`
   + row("Appellation", an+(p.lvl==="c"?"":" (village level)"))
   + row("Size, from the outline", "≈ "+(p.ha<1?p.ha.toFixed(2):p.ha.toFixed(1))+" ha")
   + (ws.length
      ? `<div class="mi-sec">Bottled under its name <span>${ws.length}</span></div><ul class="pmini">`
        + ws.map(x=>growerRow({n:x.n,ha:null,reg:true})).join("") + `</ul>`
        + `<p class="mi-hint">Producers in this atlas with a village wine named for this lieu-dit — click one to see their wines.</p>`
      : `<p class="mi-hint">None of the ${Object.keys(W).length} producers in this atlas lists a wine named for this lieu-dit. Most village-level fruit goes into wines labelled with the village name alone.</p>`)
   + (p.lvl==="c"?`<p class="mi-note">The Burgundy Report map colours this as premier cru, but the atlas has no premier cru of this name here, so it is drawn as a plain plot. The village card is the better guide.</p>`:"")
   + `<p class="mi-hint">A lieu-dit outside the premier and grands crus. Outline: the official lieu-dit (French cadastre, Etalab), cut to the vineyard area of the Burgundy Report village map, with the classified climats taken out — edges good to about 10–25 m.</p>`;
}
