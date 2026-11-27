/* A climat name in the Côte d'Or scale lists opens a side panel with the climat's card — the same
   card, with the same behaviour, as a pinned climat on the map (growers, Show all, wine links, the
   village link that flies the map there, and a button down to the list) — instead of jumping to
   the village card. Runs after apply29.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep('<aside class="drawer" id="drawer"',`<aside class="drawer cdrawer" id="cdrawer" role="dialog" aria-modal="true" aria-label="Climat" aria-hidden="true">
  <div class="dw-body"><div class="mapinfo cdinfo" id="cdInfo"></div></div>
</aside>
<aside class="drawer" id="drawer"`);
rep(".drawer.open{transform:none}",".drawer.open{transform:none}\n.cdrawer{z-index:51}\n#drawer{z-index:52}\n.cdinfo{border:0;padding:0;background:none}\n.cdinfo .mi-head h4{font-size:19px}");
rep("    if(b<=4) h+=`<ul class=\"xlist\">`+a.map(o=>`<li><a href=\"#${o.s}\">",
    "    if(b<=4) h+=`<ul class=\"xlist\">`+a.map(o=>`<li><a href=\"#${o.s}\" data-xs=\"${o.s}\" data-xclim=\"${esc(o.n)}\">");
rep('$("#scrim").addEventListener("click",closeDom);',`/* ---------- climat side panel (from the scale lists) ---------- */
const cdrawer=$("#cdrawer"), cdInfo=$("#cdInfo"); let cdK=null, cdFocus=null;
function rfFor(s,n){ return RF.findIndex(f=>mapSites[f.v].s===s&&(f.nm===n||((climRow(f)||[])[0]===n))); }
function climCard(k,all){
  /* draw the map card's own climat view, then hand its markup to the panel and put the map card back */
  const sv=[mapInfo.innerHTML,pinned,climCur,climAll,vilPin];
  pinned=k; infoClimat0(RF[k],all);
  const html=mapInfo.innerHTML;
  mapInfo.innerHTML=sv[0]; pinned=sv[1]; climCur=sv[2]; climAll=sv[3]; vilPin=sv[4];
  cdInfo.innerHTML=html;
  cdInfo.querySelectorAll(".mi-hint").forEach(p=>{ if(/^Pinned while you read it/.test(p.textContent)) p.remove(); });
  const x=cdInfo.querySelector("[data-unpin]"); if(x) x.setAttribute("aria-label","Close");
  const f=RF[k], s=mapSites[f.v].s, m=climRow(f), clim=m?m[0]:null;
  if(document.getElementById(s)){
    const vn=mapSites[f.v].n.replace(" & Flagey-Échezeaux","");
    const txt=clim?f.nm+" in the "+vn+" list":vn+" in the list";
    const head=cdInfo.querySelector(".mi-head");
    if(head) head.insertAdjacentHTML("afterend",'<button type="button" class="mi-go" data-golist="'+esc(s)+'"'+(clim?' data-goclim="'+esc(clim)+'"':"")+'>'+esc(txt)+' <span aria-hidden="true">↓</span></button>');
  }
  cdK=k;
}
function openCd(k,origin){
  cdFocus=origin||document.activeElement; climCard(k,false);
  cdrawer.querySelector(".dw-body").scrollTop=0;
  cdrawer.classList.add("open"); cdrawer.setAttribute("aria-hidden","false"); $("#scrim").classList.add("open");
  const x=cdInfo.querySelector("[data-unpin]"); if(x) x.focus({preventScroll:true});
}
function closeCd(){
  if(!cdrawer.classList.contains("open")) return;
  cdrawer.classList.remove("open"); cdrawer.setAttribute("aria-hidden","true"); cdK=null;
  if(!$("#drawer").classList.contains("open")) $("#scrim").classList.remove("open");
  if(cdFocus&&document.contains(cdFocus)) cdFocus.focus({preventScroll:true}); cdFocus=null;
}
/* the producer panel opens over it; closing that one comes back here */
closeDom=(f=>function(){ f.apply(this,arguments); if(cdrawer.classList.contains("open")) $("#scrim").classList.add("open"); })(closeDom);
$("#scrim").addEventListener("click",()=>{ if($("#drawer").classList.contains("open")) closeDom(); else closeCd(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&cdrawer.classList.contains("open")&&!$("#drawer").classList.contains("open")){ e.stopPropagation(); closeCd(); } },true);
const scB=$("#scaleBody"); if(scB) scB.addEventListener("click",e=>{
  const a=e.target.closest("[data-xclim]"); if(!a) return;
  const k=rfFor(a.dataset.xs,a.dataset.xclim); if(k<0) return;      /* no outline: the old jump to the card */
  e.preventDefault(); openCd(k,a);
});
cdInfo.addEventListener("click",e=>{
  if(e.target.closest("[data-unpin]")){ closeCd(); return; }
  if(e.target.closest("[data-more]")){ if(cdK!==null) climCard(cdK,true); return; }
  const gl=e.target.closest("[data-golist]");
  if(gl){ closeCd(); goList(gl.dataset.golist, gl.dataset.goclim||null); return; }
  const vg=e.target.closest("[data-vgo]");
  if(vg){ e.preventDefault(); const i=SIDX[vg.dataset.vgo]; closeCd(); if(i===undefined) return;
    svgMap.scrollIntoView({behavior:"smooth",block:"center"});
    pinned=null; plotPin=null; showPlotLabel(null); showLabel(null); markSel();
    zoomTo(i,true,true); vilPin=true; infoVillage(mapSites[i],true,true); return; }
  const b=e.target.closest("[data-dom]"); if(b) openDom(b.dataset.dom,b);
});`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply30 done");
