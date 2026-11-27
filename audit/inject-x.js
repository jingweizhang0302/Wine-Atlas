/* ---------- one scale for the whole Côte d'Or ----------
   The village ranks say nothing across villages: first rank in Monthélie is not first rank in
   Vosne. XBAND puts every Côte de Nuits and Côte de Beaune climat on one seven-band scale.
   Bands 1–3 are assigned by hand and rest on published opinion and on price (the grands crus,
   and the premier crus argued to deserve promotion). Bands 4–7 are derived, not judged one by
   one: a premier cru's rank in its village, shifted by how its village stands among the
   others (XVIL: 1 strongest). That part is this atlas's own reading. Reds and whites share
   the scale; it measures standing, not style. */
const XLAB={1:"Summit",2:"Leading grand cru",3:"Grand cru standard",4:"Leading premier cru",5:"Strong premier cru",6:"Sound premier cru",7:"Modest premier cru"};
const XGC={"Romanée-Conti":1,"La Tâche":1,"Musigny":1,"Chambertin":1,"Chambertin Clos de Bèze":1,"Montrachet":1,
  "Richebourg":2,"La Romanée":2,"Romanée-Saint-Vivant":2,"Chevalier-Montrachet":2,"Clos de la Roche":2,"Bonnes-Mares":2,
  "Clos de Tart":2,"Clos Saint-Denis":2,"Grands Échezeaux":2,"Mazis-Chambertin":2,"Ruchottes-Chambertin":2,"Griotte-Chambertin":2,
  "Bâtard-Montrachet":2,"Corton-Charlemagne":2,
  "Latricières-Chambertin":3,"Clos des Lambrays":3,"La Grande Rue":3,"Bienvenues-Bâtard-Montrachet":3,"Criots-Bâtard-Montrachet":3,
  "Chapelle-Chambertin":3,"Charmes-Chambertin":3,"Mazoyères-Chambertin":3,"Échezeaux":3,"Clos de Vougeot":3,"Corton":3};
const XVIL={"gevrey-chambertin":1,"chambolle-musigny":1,"vosne-romanee":1,"nuits-saint-georges":1,"pommard":1,"volnay":1,
  "meursault":1,"puligny-montrachet":1,"chassagne-montrachet":1,
  "morey-saint-denis":2,"vougeot":2,"fixin":2,"aloxe-corton":2,"pernand-vergelesses":2,"savigny-les-beaune":2,"beaune":2,
  "saint-aubin":2,"santenay":2,
  "marsannay":3,"ladoix":3,"monthelie":3,"auxey-duresses":3,"blagny":3,"maranges":3};
/* the few premier crus that stand above what their village's group would give them */
const XUP={"beaune|Les Grèves":4,"saint-aubin|En Remilly":4,"saint-aubin|Les Murgers des Dents de Chien":4};
function xband(vk,lv,nm){
  if(!XVIL[vk]) return null;                       /* not the Côte d'Or */
  if(lv==="g") return XGC[nm]||null;               /* Charlemagne is never declared: no band */
  const r=RK[vk+"|p|"+nm]; if(!r||r.t===0) return null;
  if(r.s) return 3;
  if(XUP[vk+"|"+nm]) return XUP[vk+"|"+nm];
  return Math.min(7, 3+XVIL[vk]+(3-r.t));
}
function featX(f){ const row=climRow(f); return row?xband(mapSites[f.v].s, f.r==="g"?"g":"p", row[0]):null; }
function buildScale(){
  const el=document.getElementById("scaleBody"); if(!el) return;
  const by={}; 
  DATA.forEach(d=>{ const cl=CLIM[d.s]; if(!cl||!XVIL[d.s]) return;
    ["g","p"].forEach(lv=>(cl[lv]||[]).forEach(x=>{ const b=xband(d.s,lv,x[0]); if(!b) return;
      const est=lv==="p"&&!(cl.ph&&typeof x[1]==="number")?haOutline(d.s,"p",x[0]):null;
      const ha=typeof x[1]==="number"&&(lv==="g"||cl.ph)?fmtHa(x[1])+" ha":est?"≈ "+est+" ha":"";
      (by[b]=by[b]||[]).push({n:x[0],v:d.n.replace(" & Flagey-Échezeaux",""),s:d.s,lv,ha,c:colourOfClimat(d.s,x[0]),i:(RK[d.s+"|"+lv+"|"+x[0]]||{i:0}).i}); })); });
  let h="";
  [1,2,3,4,5,6,7].forEach(b=>{ const a=by[b]||[];
    h+=`<div class="xrow"><div class="xhd"><span class="xn">${b}</span><span class="xl">${XLAB[b]}</span><span class="xc">${a.length}</span></div>`;
    if(b<=4) h+=`<ul class="xlist">`+a.map(o=>`<li><a href="#${o.s}">${esc(o.n)}</a><em>${o.lv==="g"?"grand cru":"1er cru"} · ${esc(o.v)}</em>`
      + `<em class="vtot">${o.c?`<span class="cdot c${o.c}"></span>`:""}${[o.ha,o.c?COLN[o.c]:""].filter(Boolean).join(" · ")}</em></li>`).join("")+`</ul>`;
    else { const vs={}; a.forEach(o=>vs[o.v]=(vs[o.v]||0)+1);
      h+=`<p class="xsum">${Object.keys(vs).map(v=>esc(v)+" "+vs[v]).join(" · ")}. Each climat's band is the small number beside its name in the village cards.</p>`; }
    h+=`</div>`; });
  el.innerHTML=h;
}
