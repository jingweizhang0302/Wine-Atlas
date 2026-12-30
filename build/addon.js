/* ---------- additions, Nov 2026: terrain per vineyard, vintages, ownership confidence,
   search across both atlases, and links straight to a vineyard ----------
   Hooks the page's own functions by reassigning them, so everything above stays as it was. */
(function(){
const TAB=ATLAS_NAME==="Chablis Atlas"?"chablis":"burgundy";
const OTHER=TAB==="chablis"?"burgundy":"chablis";
const OTHER_NAME=OTHER==="chablis"?"Chablis Atlas":"Burgundy Atlas";
const par=()=>{ try{ return window.parent!==window?window.parent:null; }catch(e){ return null; } };
const H=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const F=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[’']/g," ").replace(/[-–]/g," ").replace(/\s+/g," ").trim();
const R=(k,v)=>`<div class="mi-row"><span>${k}</span><span>${v}</span></div>`;

/* ===== Vigne de l'Enfant Jésus redrawn from the land registry (Nov 2026) ===== */
(function(){ try{ if(typeof REGP==="undefined"||!REGP.pf) return;
  Object.keys(REGP.pf).forEach(k=>{ const p=PARC[k], q=REGP.pf[k]; if(!p||!q.ring) return;
    p.ring=q.ring; p.regHa=q.ha;
    p.src=`Outline from the land registry: the block registered to Vignoble des Cabottes, treated here as Bouchard's land company. It covers ${q.ha} ha, a little more than the ${p.ha} ha usually quoted, so it may take in neighbouring Bouchard vines.`; });
}catch(e){} })();
/* ===== outline fixes (Nov 2026 audit) =====
   The survey outline for Chambertin includes Chambertin-Clos de Bèze (28.2 ha against 12.9 ha
   delimited), and Clos de Vougeot's runs over four premier crus beyond the walls (67 ha against
   50.6 ha). Each loses the ground of the named neighbours. */
(function(){
  if(typeof polygonClipping==="undefined") return;
  const FIX={"gevrey-chambertin|Chambertin":["Chambertin-Clos de Bèze"],
             "vougeot|Clos de Vougeot":["Les Petits Vougeots","Les Cras","Le Clos Blanc","Clos de la Perrière"]};
  const close=r=>r.concat([r[0]]); let changed=false;
  Object.keys(FIX).forEach(key=>{ const [vk,nm]=key.split("|");
    const k=RF.findIndex(f=>mapSites[f.v].s===vk&&f.nm===nm); if(k<0) return;
    const cut=RF.filter(f=>mapSites[f.v].s===vk&&FIX[key].indexOf(f.nm)>=0); if(!cut.length) return;
    try{ const d=polygonClipping.difference(RF[k].rings.map(r=>[close(r)]), ...cut.map(f=>f.rings.map(r=>[close(r)])));
      const rings=d.map(poly=>poly[0].slice(0,-1)).filter(r=>r.length>=3);
      if(rings.length){ RF[k].rings=rings; RF[k].fixed=FIX[key]; changed=true; } }catch(e){}
  });
  if(changed){ try{ DRAW=null; }catch(e){} }
})();
/* ===== terrain ===== */
const COMPASS=["north","north-east","east","south-east","south","south-west","west","north-west"];
const SHORT=["N","NE","E","SE","S","SW","W","NW"];
const dir=a=>Math.round(a/45)%8;
function terOfFeat(f){ const k=RF.indexOf(f), t=k>=0?TER.rf[k]:0; return t&&t[0]===f.nm?t:null; }
function terOfPlot(p){ const k=KP.indexOf(p), t=k>=0?TER.kp[k]:0; return t&&t[0]===p.nm?t:null; }
function profileSVG(len,pts){
  /* Drawn to one scale for every vineyard: heights ×PROF_EX against distance, so the box is
     as tall as the slope is steep. A 1 m fall across a flat plot stays a thin strip, a steep
     Corton or Chablis grand cru stands tall. Labels sit outside the drawing so they keep their
     size whatever its shape. */
  const P=pts.split(",").map(s=>s.split(":").map(Number)); if(P.length<3||!len) return "";
  const PROF_EX=2, W=300, pad=2, zs=P.map(p=>p[1]), z0=Math.min(...zs), z1=Math.max(...zs), zr=Math.max(z1-z0,0.5);
  const iw=W-2*pad, kx=iw/len;
  let ih=zr*kx*PROF_EX, ex=PROF_EX;
  const MAXH=W*0.9, MINH=3;
  if(ih>MAXH){ ih=MAXH; ex=ih/(zr*kx); }            /* only the very steepest (over 45%) get squeezed */
  const Hh=Math.max(ih,MINH)+2*pad;
  const x=d=>pad+d*kx, y=z=>pad+(z1-z)/zr*ih;
  const line=P.map((p,i)=>(i?"L":"M")+x(p[0]).toFixed(1)+" "+y(p[1]).toFixed(1)).join("");
  const base=(Hh-pad).toFixed(1);
  const area=line+`L${x(P[P.length-1][0]).toFixed(1)} ${base}L${x(P[0][0]).toFixed(1)} ${base}Z`;
  const grade=Math.round(100*(z1-z0)/len);
  const exT=Math.abs(ex-PROF_EX)<0.05?`×${PROF_EX}, the same for every vineyard, so the shape shows how steep it really is`:`×${ex.toFixed(1)} (this one is too steep to fit at the usual ×${PROF_EX})`;
  /* the drop scale on the left: metres below the top of the line, at a round step */
  /* the chart is about 230 px wide in the side panel; keep labels at least 15 px apart there */
  const drop=z1-z0, pxPerM=(ih/W)*230/Math.max(drop,0.5), GAP=15;
  const step=[1,2,5,10,20,25,50,100,200].find(st=>st*pxPerM>=GAP)||200;
  let ticks="", grid="";
  const pct=z=>(y(z)/Hh*100).toFixed(2)+"%";
  if(drop*pxPerM<GAP){ ticks=`<span class="tp-y one" style="top:50%">−${Math.round(drop)} m</span>`; }
  else {
    for(let d=0; d<=drop+1e-6; d+=step){ const z=z1-d;
      ticks+=`<span class="tp-y" style="top:${pct(z)}">${d?"−"+d+" m":"0 m"}</span>`;
      if(d) grid+=`<line x1="${pad}" x2="${W-pad}" y1="${y(z).toFixed(1)}" y2="${y(z).toFixed(1)}" class="tp-g"/>`; }
    const last=Math.floor(drop/step+1e-6)*step;
    if((drop-last)*pxPerM>=GAP-2) ticks+=`<span class="tp-y end" style="top:${pct(z0)}">−${Math.round(drop)} m</span>`;
  }
  return `<figure class="tprof"><div class="tp-box"><div class="tp-ax" aria-hidden="true">${ticks}</div>`
    +`<svg viewBox="0 0 ${W} ${Hh.toFixed(1)}" role="img" aria-label="Elevation profile, ${z1} m down to ${z0} m over ${len} m">`
    +grid+`<path d="${area}" class="tp-a"/><path d="${line}" class="tp-l"/></svg></div>`
    +`<div class="tp-lab"><span>uphill · ${z1} m</span><span>${z0} m · downhill</span></div>`
    +`<figcaption>${Math.round(z1-z0)} m of fall over ${len} m (about ${grade}%) along a line through the middle of the outline, top to bottom. Heights drawn ${exT}.</figcaption></figure>`;
}
function terrainHTML(t,vname,full){
  if(!t) return "";
  const [nm,ha,z0,z1,zm,sl,smax,asp,pos,len,prof]=t;
  const rise=z1-z0, storeys=Math.round(rise/3);
  const where=pos<0?"":`higher than ${pos}% of ${H(vname)}'s mapped vineyards`;
  return `<div class="mi-sec">Terrain</div>`
    + R("Elevation", `${z0}–${z1} m`)
    + R("Slope", `${sl}° average · ${smax}° steepest`)
    + R("Faces", asp<0?"flat":`${SHORT[dir(asp)]} · ${asp}°`)
    + (where?R("On the hillside", where):"")
    + (rise>=6?`<p class="mi-note tline">Faces ${asp<0?"no clear way":COMPASS[dir(asp)]}, and climbs ${rise} m from bottom to top${storeys>=3?`, about as tall as a ${storeys}-storey building`:""}.</p>`:`<p class="mi-note tline">Close to level: under ${Math.max(rise,1)} m from one end to the other${asp<0?"":`, tilted ${COMPASS[dir(asp)]}`}.</p>`)
    + (full&&prof?profileSVG(len,prof):"")
    + `<p class="mi-hint">Terrain from the Copernicus 30 m elevation model (ESA, DLR and Airbus), sampled every 8 m inside the outline. The 30 m grid softens small, steep plots, and woods at a vineyard's edge can add a few metres at the top. "On the hillside" compares its average height with every vineyard mapped in the village.</p>`;
}

/* ===== vintages ===== */
const band=s=>{ if(s==null) return 0; const v=typeof s==="string"?parseInt(s,10):s; return v>=95?5:v>=90?4:v>=85?3:v>=80?2:1; };
const BANDN=["not yet scored","below 80, weak","80–84, good","85–89, very good","90–94, outstanding","95–100, classic"];
const ROWS=[["n","Côte de Nuits reds","nd"],["b","Côte de Beaune reds","bd"],["w","Whites, all Burgundy","wd"]];
const rowsHere=TAB==="chablis"?[ROWS[2],ROWS[0],ROWS[1]]:ROWS;
function cell(v,k,small){
  const s=v[k], b=band(s), lbl=s==null?"–":String(s).replace("-","–"), rng=typeof s==="string"&&s.indexOf("-")>0;
  return `<button type="button" class="vc vb${b}${small?" sm":""}${rng&&!small?" rng":""}" data-vy="${v.y}" title="${v.y}: ${s==null?"no score yet":lbl+" ("+BANDN[b]+")"}">${small?String(v.y).slice(2):lbl}</button>`;
}
function vintageChartFor(vk,nm,region){
  /* which published chart speaks for this climat */
  if(TAB==="chablis") return [["w","Whites"]];
  const c=colourOfClimat(vk,nm), red=region==="nuits"?"n":"b";
  const rl=region==="nuits"?"Reds (Côte de Nuits)":region==="beaune"?"Reds (Côte de Beaune)":"Reds (Côte de Beaune chart, the nearest)";
  if(c==="w") return [["w","Whites"]];
  if(c==="b") return [[red,rl],["w","Whites"]];
  return [[red,rl]];
}
function vintageMini(vk,nm,region){
  const rows=vintageChartFor(vk,nm,region), V=VINT.filter(v=>v.y<=2024&&v.y>=2013);
  return `<div class="mi-sec">Vintages</div>`
    + rows.map(r=>`<div class="vmini"><span class="vml">${r[1]}</span><div class="vmc">${V.map(v=>cell(v,r[0],true)).join("")}</div></div>`).join("")
    + `<button type="button" class="mi-go" data-vgoto="1">Every vintage since 1985, with notes <span aria-hidden="true">↓</span></button>`;
}
function vintageSection(){
  const sec=document.createElement("section");
  sec.className="panel"; sec.id="vintages"; sec.style.marginBottom="16px";
  sec.innerHTML=`<div class="panel-hd"><h2>Vintages</h2></div>`
    + `<p class="panel-note">How each year turned out, from 1985 to this year's harvest. Scores are Wine Spectator's region-wide vintage ratings out of 100, so they describe the year, not any one vineyard. The notes are this atlas's own short summaries of Wine Spectator's and Jancis Robinson's vintage reports${TAB==="chablis"?", with Chablis-specific notes where the sources single it out":""}. Click a year for the detail.</p>`
    + `<div class="vlegend">${[5,4,3,2,1,0].map(b=>`<span><i class="vc vb${b} sw"></i>${BANDN[b]}</span>`).join("")}</div>`
    + `<div class="vgrid" role="group" aria-label="Vintage scores by year"><div class="vtab" style="--vn:${VINT.length}">`
    + `<span class="vrl vhd"></span>${VINT.map(v=>`<span class="vy">${String(v.y).slice(2)}</span>`).join("")}`
    + rowsHere.map(r=>`<span class="vrl">${r[1]}</span>${VINT.map(v=>cell(v,r[0])).join("")}`).join("")
    + `</div></div><div class="vdet" id="vdet" aria-live="polite"></div>`
    + `<p class="mi-hint">Sources: Wine Spectator vintage charts for <a href="https://www.winespectator.com/vintage-charts/region/burgundy-cotes-de-nuits-reds">Côte de Nuits reds</a>, <a href="https://www.winespectator.com/vintage-charts/region/burgundy-cotes-de-beaune-reds">Côte de Beaune reds</a> and <a href="https://www.winespectator.com/vintage-charts/region/burgundy-white">Burgundy whites</a>; Jancis Robinson's vintage pages for <a href="https://www.jancisrobinson.com/learn/vintages/burgundy-red">red</a> and <a href="https://www.jancisrobinson.com/learn/vintages/burgundy-white">white</a> Burgundy; Decanter's <a href="https://www.decanter.com/premium/chablis-2024-vintage-report-the-must-buy-wines-from-classic-but-tiny-crop-571452/">Chablis 2024 report</a>. Wine Spectator has not yet scored the 2024 reds or anything from 2025 and 2026; a range such as 92–95 is a provisional score from barrel. Red scores start in 1995.</p>`;
  return sec;
}
function vdetail(y){
  const v=VINT.find(x=>x.y===+y); const el=document.getElementById("vdet"); if(!v||!el) return;
  document.querySelectorAll("#vintages .vc[data-vy]").forEach(b=>b.classList.toggle("on",+b.dataset.vy===v.y));
  const sc=(k,d)=>v[k]==null?`<span class="vnone">not yet scored</span>`:`<b>${String(v[k]).replace("-","–")}</b> · ${BANDN[band(v[k])].split(", ")[1]}${v[d]?` · ${H(v[d]).toLowerCase()}`:""}`;
  el.innerHTML=`<h3>${v.y}</h3><div class="vds">`
    + rowsHere.map(r=>`<div><span>${r[1]}</span>${sc(r[0],r[2])}</div>`).join("") + `</div>`
    + (TAB==="chablis"&&v.cn?`<p><b>Chablis.</b> ${H(v.cn)}</p>`:"")
    + (v.wn?`<p><b>Whites.</b> ${H(v.wn)}</p>`:"")
    + (v.rn?`<p><b>Reds.</b> ${H(v.rn)}</p>`:"")
    + (TAB!=="chablis"&&v.cn?`<p><b>Chablis.</b> ${H(v.cn)}</p>`:"")
    + (!v.wn&&!v.rn&&!v.cn?`<p class="vnone">No note for this year.</p>`:"")
    + `<p class="mi-hint">WS = Wine Spectator, JR = Jancis Robinson, DEC = Decanter.</p>`;
}

/* ===== ownership confidence ===== */
const SRC={rec:["On record","Named in the burgundy.travel climat register, with the area they hold"],
           recn:["On record","Named in the burgundy.travel climat register, but with no area given"],
           range:["In their range","One of this atlas's producers bottles a wine from this climat, but the register does not list their vines here: they may rent, buy fruit or be missing from it"],
           list:["Wine list","Named only by a published wine list, since the register omits this climat"]};
const tag=g=>g&&g.src&&SRC[g.src]?`<i class="psrc s-${g.src}" title="${H(SRC[g.src][1])}">${SRC[g.src][0]}</i>`:"";
const origGF=window.growersFor;
window.growersFor=function(vk,nm){
  const list=origGF.apply(this,arguments), key=n=>zName((REGOF.of&&REGOF.of(n,vk))||n);
  let own=(CLIMOWN[vk+"|"+nm]||[]).slice();
  if(!own.length) Object.keys(CKALIAS).forEach(k=>{ if(CKALIAS[k]===nm&&k.indexOf(vk+"|")===0) own=own.concat(CLIMOWN[k]||[]); });
  const O={}, L={}, P={};
  own.forEach(r=>O[key(r[0])]=1);
  (CLIMX[vk+"|"+nm]||[]).forEach(n=>L[key(n)]=1);
  (CLIMPROD[SIDX[vk]+"|"+nm]||[]).forEach(n=>P[key(n)]=1);
  list.forEach(g=>{ const k=zName(g.n); g.src=O[k]?(g.ha!=null?"rec":"recn"):P[k]?"range":L[k]?"list":""; });
  return list;
};
const origGR=window.growerRow;
window.growerRow=function(g,wine){
  const o=origGR.apply(this,arguments), t=tag(g); if(!t) return o;
  const i=o.indexOf('class="pn">'); if(i<0) return o; const j=o.indexOf("</span>",i);
  return j<0?o:o.slice(0,j)+t+o.slice(j);
};
function areaOf(vk,lv,nm,f){
  const cl=CLIM[vk]||{}, rows=(lv==="g"?cl.g:cl.p)||[], m=rows.find(x=>x[0]===nm);
  if(lv==="g"&&m&&typeof m[1]==="number") return {ha:m[1],src:"BIVB"};
  if(m&&cl.ph&&lv==="p"&&typeof m[1]==="number") return {ha:m[1],src:"listed"};
  const o=parseFloat(haOutline(vk,lv,nm)); if(o>0) return {ha:o,src:"outline"};
  const t=f?terOfFeat(f):null; return t?{ha:t[1],src:"outline"}:null;
}
function coverage(list,area){
  const rec=list.filter(g=>g.src==="rec"), ha=rec.reduce((s,g)=>s+(+g.ha||0),0);
  const n={rec:list.filter(g=>g.src==="rec"||g.src==="recn").length,range:list.filter(g=>g.src==="range").length,list:list.filter(g=>g.src==="list").length};
  const parts=[n.rec?`${n.rec} on record`:"",n.range?`${n.range} known only from their range`:"",n.list?`${n.list} from a wine list`:""].filter(Boolean).join(", ");
  let cov="";
  if(ha>0&&area&&area.ha>0){ const p=Math.round(100*ha/area.ha);
    cov=p>115?` Recorded holdings add up to ${ha.toFixed(1)} ha, more than the ${area.ha} ha ${area.src==="outline"?"its outline covers":"it is listed at"}, so the register counts some vines twice or the outline is tight.`
      :` Recorded holdings cover ${ha.toFixed(ha<10?2:1)} of ${area.ha} ha, so ${p>=97?"<b>nearly all</b>":"about <b>"+p+"%</b>"} of the climat has a named holder.`; }
  else if(n.rec===0) cov=" No holding here has an area on record, so there is no telling how much of it these producers cover.";
  return `<p class="mi-note cov">${parts?parts.charAt(0).toUpperCase()+parts.slice(1)+".":""}${cov}</p>`;
}
const origPB=window.prodBlock;
window.prodBlock=function(f,all){
  const h=origPB.apply(this,arguments), list=growers(f); if(!list.length) return h;
  const m=climRow(f), vk=mapSites[f.v].s, lv=f.r==="g"?"g":"p", nm=m?m[0]:f.nm;
  const i=h.indexOf("</div>"); if(i<0) return h;
  return h.slice(0,i+6)+coverage(list,areaOf(vk,lv,nm,f))+h.slice(i+6);
};
const origOCR=window.openClimRow;
window.openClimRow=function(btn){
  origOCR.apply(this,arguments);
  try{
    const vk=btn.closest("[data-village]").dataset.village, nm=btn.dataset.clim, li=btn.closest("li");
    const pan=li&&li.parentNode.querySelector("li.cpan"); if(!pan) return;
    const list=growersFor(vk,nm), by={}; list.forEach(g=>by[g.n]=g);
    pan.querySelectorAll(".cgrow ul > li").forEach(x=>{ const n=x.querySelector("button[data-dom],span"); if(!n) return;
      const g=by[n.textContent.trim()]; if(g&&g.src) n.insertAdjacentHTML("afterend",tag(g)); });
    const ghd=pan.querySelector(".ghd"), lv=(((CLIM[vk]||{}).g)||[]).some(x=>x[0]===nm)?"g":"p", k=rfFor(vk,nm), f=k>=0?RF[k]:null;
    if(ghd&&list.length) ghd.insertAdjacentHTML("afterend",coverage(list,areaOf(vk,lv,nm,f)));
    const t=f?terOfFeat(f):null;
    if(t){ const box=pan.querySelector(".cgrow");
      box.insertAdjacentHTML("beforeend",`<p class="tmini">Terrain: ${t[2]}–${t[3]} m · ${t[5]}° average slope · ${t[7]<0?"flat":"faces "+SHORT[dir(t[7])]} <button type="button" class="tlink" data-place="c~${H(vk)}~${H(f.nm)}">Open on the map</button></p>`); }
  }catch(e){}
};

/* ===== ownership strips (fallback where the land registry has nothing) =====
   Burgundy holdings run as long strips down the slope. The register gives each holder's area
   in a climat but not where the plot lies, so the strips are schematic: each is as wide as the
   holding's share, laid side by side across the slope in size order, and the ground with no
   recorded holder is left hatched. */
const OSN=8;
function mpArea(mp){ return mp.reduce((s,poly)=>s+poly.reduce((t,ring,ri)=>{ let a=0;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) a+=(ring[j][0]+ring[i][0])*(ring[j][1]-ring[i][1]);
  return t+(ri?-1:1)*Math.abs(a/2); },0),0); }
function stripsFor(f){
  if(typeof polygonClipping==="undefined") return null;
  const t=terOfFeat(f); const a=(t&&t[7]>=0?t[7]:135)*Math.PI/180;
  const u=[Math.sin(a),-Math.cos(a)], v=[Math.cos(a),Math.sin(a)];   /* u downslope, v along the contour */
  const close=r=>r.concat([r[0]]);
  let mp; try{ mp=polygonClipping.union(...f.rings.map(r=>[close(r)])); }catch(e){ return null; }
  const pts=[].concat(...f.rings), pv=pts.map(p=>p[0]*v[0]+p[1]*v[1]), pu=pts.map(p=>p[0]*u[0]+p[1]*u[1]);
  const v0=Math.min(...pv)-1, v1=Math.max(...pv)+1, u0=Math.min(...pu)-1, u1=Math.max(...pu)+1;
  const xy=(sv,su)=>[sv*v[0]+su*u[0], sv*v[1]+su*u[1]];
  const band=(a,b)=>[[xy(a,u0),xy(b,u0),xy(b,u1),xy(a,u1),xy(a,u0)]];
  const total=mpArea(mp); if(!(total>0)) return null;
  return {mp,total,v0,v1,band};
}
/* where a holding's real position is known (a named monopole parcel drawn in this atlas), it goes
   there; everything else is laid out in strips over what is left, and the remainder is unknown */
function stripGeom(f,list,area){
  const rec=list.filter(g=>g.src==="rec"&&g.ha>0).sort((a,b)=>b.ha-a.ha);
  if(!rec.length||!area||!(area.ha>0)) return null;
  const S=stripsFor(f); if(!S) return null;
  const I=(x,y)=>{ try{ return polygonClipping.intersection(x,y); }catch(e){ return []; } };
  const D=(x,y)=>{ try{ return polygonClipping.difference(x,y); }catch(e){ return x; } };
  const sum=rec.reduce((s,g)=>s+g.ha,0), scale=sum>area.ha?area.ha/sum:1, perHa=S.total/area.ha;
  const m=climRow(f), vk=mapSites[f.v].s, cn=m?m[0]:f.nm, key=n=>zName((REGOF.of&&REGOF.of(n,vk))||n);
  const pieces=[]; let R=S.mp;
  parcs().filter(p=>p.s===vk&&(p.climat===cn||p.climat===f.nm)&&p.ring&&p.ring.length>2).forEach(p=>{
    const i=rec.findIndex(g=>key(g.n)===key(p.owner)); if(i<0) return;
    const K=I(S.mp,[[...p.ring,p.ring[0]]]); if(!mpArea(K)) return;
    pieces.push({g:rec[i],i,mp:K,known:true,nm:p.nm,ha:Math.min(p.ha,rec[i].ha)}); R=D(R,K); });
  const targets=rec.map((g,i)=>{ const kn=pieces.filter(q=>q.i===i).reduce((t,q)=>t+q.ha,0); return Math.max(0,g.ha-kn)*scale*perHa; });
  const areaTo=x=>mpArea(I(R,S.band(S.v0,x)));
  const cut=goal=>{ let lo=S.v0,hi=S.v1; for(let k=0;k<30;k++){ const mm=(lo+hi)/2; if(areaTo(mm)<goal) lo=mm; else hi=mm; } return (lo+hi)/2; };
  const RA=mpArea(R); let acc=0, last=S.v0;
  rec.forEach((g,i)=>{ const t=targets[i]; if(t<=0) return; acc=Math.min(RA,acc+t);
    const b=acc>=RA*0.999?S.v1:cut(acc); const mp=I(R,S.band(last,b)); last=b;
    if(mpArea(mp)>0) pieces.push({g,i,mp,known:false}); });
  const rest=last<S.v1?I(R,S.band(last,S.v1)):[];
  return {S,pieces,rest,sum,over:sum>area.ha*1.15,known:pieces.filter(q=>q.known)};
}
const osCls=i=>i<OSN?"os"+(i+1):"os0";
function areaFor(f){ const m=climRow(f), vk=mapSites[f.v].s, lv=f.r==="g"?"g":"p"; return areaOf(vk,lv,m?m[0]:f.nm,f); }
/* ===== real plots from the land registry (Nov 2026) =====
   REGP comes from the Etalab cadastre (parcel shapes, Sept 2026) joined to the DGFiP file of land
   held by companies (Nov 2026), cut to each climat outline at build time. Individuals are not in
   that file, so their ground is left hatched. o: owner labels; c["village|climat"]=[outline in
   0.01 ha, [[owner, 0.01 ha, matched atlas holder or 0, geometry]...]] */
const REGC={};
function regFor(f){
  if(typeof REGP==="undefined") return null;
  let key=mapSites[f.v].s+"|"+f.nm; const nth=RF.slice(0,Math.max(0,RF.indexOf(f))).filter(x=>x.nm===f.nm&&mapSites[x.v].s===mapSites[f.v].s).length; if(nth) key+="#"+(nth+1); if(key in REGC) return REGC[key];
  const e=REGP.c[key]; if(!e||!e[1].length){ REGC[key]=null; return null; }
  const dec=s=>s.split("|").map(poly=>poly.split(";").map(r=>{ const v=r.split(",").map(Number), o=[]; let x=0,y=0;
    for(let i=0;i<v.length;i+=2){ x+=v[i]; y+=v[i+1]; o.push([x/1000,y/1000]); } return o; }));
  const items=e[1].map((it,i)=>({i,o:REGP.o[it[0]],ha:it[1]/100,m:it[2]||"",man:!!it[4],mp:dec(it[3])}));
  const ha=items.reduce((t,q)=>t+q.ha,0);
  return REGC[key]={outHa:e[0]/100,items,ha};
}
function regHTML(f,list,Rg){
  const D=Rg.outHa, rest=Math.max(0,D-Rg.ha), pc=x=>Math.max(1,Math.round(100*x/D));
  const li=q=>`<li><i class="osw ${osCls(q.i)}"></i><span>${q.man?`${H(q.m)}<em class="osm">registered as ${H(q.o)}</em>`:`${H(q.o)}${q.m?`<em class="osm" title="Linked by matching names">= ${H(q.m)}</em>`:""}`}</span><b>${q.ha.toFixed(2)} ha · ${pc(q.ha)}%</b></li>`;
  const head=Rg.items.slice(0,OSN), more=Rg.items.slice(OSN), mha=more.reduce((t,q)=>t+q.ha,0);
  const k=RF.indexOf(f), onMap=pinned!==null&&pinned===k&&!inCd;
  const linked={}; Rg.items.forEach(q=>{ if(q.m) linked[zName(q.m)]=1; });
  const unplaced=list.filter(g=>g.src==="rec"&&g.ha>0&&!linked[zName(g.n)]);
  return `<div class="mi-sec">Who owns which plot</div>`
    + (onMap?`<p class="mi-note osnote">Plots are drawn where they lie, on the map.</p>`
            :`<button type="button" class="mi-go" data-place="c~${H(mapSites[f.v].s)}~${H(f.nm)}">Show the plots on the map</button>`)
    + `<ul class="oslist">`+head.map(li).join("")
    + (more.length?`<li class="osmore"><details><summary><i class="osw os0"></i><span>${more.length} more company owners, drawn grey</span><b>${mha.toFixed(2)} ha · ${pc(mha)}%</b></summary><ul class="oslist">${more.map(li).join("")}</ul></details></li>`:"")
    + (rest>0.005?`<li><i class="osw osr-w"></i><span>Not in the company file, mostly land owned by individuals (hatched)</span><b>${rest.toFixed(2)} ha · ${Math.round(100*rest/D)}%</b></li>`:"")+`</ul>`
    + `<p class="mi-hint"><b>Real positions.</b> Each coloured plot is drawn where it lies, from the French land registry's parcel map (Etalab cadastre, Sept 2026) and the government file of land owned by companies (DGFiP, Nov 2026). That file leaves out land owned by private people, so that ground is hatched, not guessed. Names are the registered owner, often a family land company (GFA, GFV) rather than the domaine; "=" marks a domaine linked only by matching names${Rg.items.some(q=>q.man)?", and \"registered as\" a company you have identified":""}. Percentages are of the ${D.toFixed(2)} ha outline, and plot edges are as approximate as the outline.</p>`
    + (unplaced.length?`<p class="mi-hint">On the burgundy.travel register but with no plot under their name here: ${unplaced.slice(0,8).map(g=>`${H(g.n)} (${(+g.ha).toFixed(2)} ha)`).join(", ")}${unplaced.length>8?` and ${unplaced.length-8} more`:""}. Their vines are in the hatched ground or held through a company with another name.</p>`:"");
}
function stripsHTML(f,list,area){
  const Rg=regFor(f); if(Rg) return regHTML(f,list,Rg);
  const G=stripGeom(f,list,area); if(!G) return "";
  const {sum,over}=G, parts=[...new Map(G.pieces.map(q=>[q.i,{g:q.g,i:q.i}])).values()].sort((a,b)=>a.i-b.i), unknown=Math.max(0,area.ha-sum), others=list.filter(g=>g.src!=="rec");
  const D=Math.max(area.ha,sum), li=p=>`<li><i class="osw ${osCls(p.i)}"></i><span>${H(p.g.n)}</span><b>${(+p.g.ha).toFixed(2)} ha · ${Math.max(1,Math.round(100*p.g.ha/D))}%</b></li>`;
  const head=parts.slice(0,OSN), rest=parts.slice(OSN), rha=rest.reduce((t,p)=>t+p.g.ha,0);
  const k=RF.indexOf(f), onMap=pinned!==null&&pinned===k&&!inCd;
  return `<div class="mi-sec">Who holds which share</div>`
    + (onMap?`<p class="mi-note osnote">Drawn as strips inside the outline on the map.</p>`
            :`<button type="button" class="mi-go" data-place="c~${H(mapSites[f.v].s)}~${H(f.nm)}">Show the ownership strips on the map</button>`)
    + `<ul class="oslist">`+head.map(li).join("")
    + (rest.length?`<li class="osmore"><details><summary><i class="osw os0"></i><span>${rest.length} more holders, drawn grey</span><b>${rha.toFixed(2)} ha · ${Math.round(100*rha/D)}%</b></summary><ul class="oslist">${rest.map(li).join("")}</ul></details></li>`:"")
    + (unknown>0.005?`<li><i class="osw osr-w"></i><span>No recorded holder (hatched)</span><b>${unknown.toFixed(2)} ha · ${Math.round(100*unknown/area.ha)}%</b></li>`:"")+`</ul>`
    + (others.length?`<p class="mi-hint">Also here, with no area on record: ${others.slice(0,6).map(g=>H(g.n)).join(", ")}${others.length>6?` and ${others.length-6} more`:""}.</p>`:"")
    + `<p class="mi-hint"><b>Schematic, not real positions.</b> The land registry has no company-owned plots in this outline, so the strips stand in. Each strip is as wide as that holding's share of the climat, from the burgundy.travel register, and the strips run downhill as Burgundy plots usually do. Where each plot actually lies inside the climat is not in the data, so the order (largest first) and positions on the map are not real.${G.known.length?` The exception: ${G.known.map(q=>`${H(q.g.n)}'s ${H(q.nm)}`).join(", ")} is drawn where it really is, from the outline shown dashed on the map.`:""}${over?` The register's holdings add up to more than the climat's ${area.ha} ha, so the strips are scaled down to fit.`:""}</p>`;
}
/* the strips on the map itself, inside the pinned climat */
let osKey=null, osHTML="";
let inCd=false; if(typeof climCard==="function"){ const oc=window.climCard; window.climCard=function(){ inCd=true; try{ return oc.apply(this,arguments); } finally{ inCd=false; } }; }
function mapStrips(){
  const old=svgMap.querySelector("g.oslayer"); if(old) old.remove();
  if(pinned===null||!RF[pinned]) return;
  const g=svgMap.querySelector('g.cellg[data-ri="'+pinned+'"]'); if(!g) return;
  if(osKey!==pinned){ osKey=pinned; osHTML="";
    try{ const f=RF[pinned], Rg=regFor(f), G=Rg?null:stripGeom(f,growers(f),areaFor(f));
      const P0=mp=>mp.map(poly=>poly.map(r=>"M"+r.map(q=>q[0].toFixed(3)+" "+q[1].toFixed(3)).join("L")+"Z").join("")).join("");
      if(Rg){ const S=stripsFor(f);
        osHTML=(S?`<path class="osr" d="${P0(S.mp)}" fill="url(#oshatchm)"><title>Not in the company file</title></path>`:"")
          + Rg.items.map(q=>`<path class="osp reg ${osCls(q.i)}" d="${P0(q.mp)}"><title>${H(q.man?q.m:q.o)} · ${q.ha.toFixed(2)} ha (land registry)</title></path>`).join(""); }
      if(G){ const P=mp=>mp.map(poly=>poly.map(r=>"M"+r.map(q=>q[0].toFixed(3)+" "+q[1].toFixed(3)).join("L")+"Z").join("")).join("");
        osHTML=(G.rest.length?`<path class="osr" d="${P(G.rest)}" fill="url(#oshatchm)"><title>No recorded holder</title></path>`:"")
          + G.pieces.map(q=>`<path class="osp ${osCls(q.i)}${q.known?" known":""}" d="${P(q.mp)}"><title>${H(q.g.n)} · ${q.known?H(q.nm)+", "+q.ha+" ha (real position)":q.g.ha+" ha (schematic position)"}</title></path>`).join(""); } }
    catch(e){ osHTML=""; } }
  if(!osHTML) return;
  const lay=document.createElementNS("http://www.w3.org/2000/svg","g"); lay.setAttribute("class","oslayer");
  const vb=(svgMap.getAttribute("viewBox")||"0 0 620 900").split(/[ ,]+/).map(Number), upp=(vb[2]||620)/(svgMap.clientWidth||620), w=(6*upp).toFixed(4);
  lay.innerHTML=`<defs><pattern id="oshatchm" width="${w}" height="${w}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${w}" height="${w}" class="osh-b"/><line x1="0" y1="0" x2="0" y2="${w}" class="osh-l" style="stroke-width:${(1.6*upp).toFixed(4)}"/></pattern></defs>`+osHTML;
  const o=g.querySelector(".outline"); g.insertBefore(lay,o);
}
window.__osAudit={stripGeom,areaFor,mpArea,stripsFor,regFor};
const origMS=window.markSel; window.markSel=function(){ const r=origMS.apply(this,arguments); try{ mapStrips(); }catch(e){} return r; };
const origZT=window.zoomTo; if(typeof origZT==="function") window.zoomTo=function(){ const r=origZT.apply(this,arguments); setTimeout(()=>{ try{ mapStrips(); }catch(e){} },900); return r; };
const origRM=window.renderMap; window.renderMap=function(){ const r=origRM.apply(this,arguments); try{ mapStrips(); }catch(e){} return r; };
const origPB2=window.prodBlock;
window.prodBlock=function(f,all){
  const h=origPB2.apply(this,arguments);
  try{ const list=growers(f); if(!list.length) return h;
    const m=climRow(f), vk=mapSites[f.v].s, lv=f.r==="g"?"g":"p", nm=m?m[0]:f.nm;
    const s=stripsHTML(f,list,areaOf(vk,lv,nm,f)); if(!s) return h;
    const i=h.indexOf('<ul class="pmini">'); return i<0?h+s:h.slice(0,i)+s+h.slice(i);
  }catch(e){ return h; }
};

/* ===== the climat and lieu-dit cards ===== */
const origIC0=window.infoClimat0;
window.infoClimat0=function(f){
  origIC0.apply(this,arguments);
  try{
    const d=mapSites[f.v], m=climRow(f), vn=d.n.replace(" & Flagey-Échezeaux",""), t=terOfFeat(f);
    const html=terrainHTML(t,vn,true)+vintageMini(d.s,m?m[0]:f.nm,d.c);
    const sec=[...mapInfo.querySelectorAll(".mi-sec")].find(x=>/^Who bottles it/.test(x.textContent));
    if(sec) sec.insertAdjacentHTML("beforebegin",html); else mapInfo.insertAdjacentHTML("beforeend",html);
  }catch(e){}
};
const origIP0=window.infoPlot0;
window.infoPlot0=function(p,isPinned){
  origIP0.apply(this,arguments);
  try{
    const d=DATA.find(x=>x.s===p.app)||mapSites[p.v], t=terOfPlot(p);
    const hints=mapInfo.querySelectorAll(".mi-hint"), last=hints[hints.length-1];
    const html=terrainHTML(t,d.n.replace(" & Flagey-Échezeaux",""),false);
    if(last) last.insertAdjacentHTML("beforebegin",html); else mapInfo.insertAdjacentHTML("beforeend",html);
  }catch(e){}
};

/* ===== links straight to a vineyard ===== */
function placeNow(){
  if(pinned!==null&&RF[pinned]){ const f=RF[pinned]; return ["c",mapSites[f.v].s,f.nm]; }
  if(plotPin!==null&&KP[plotPin]){ const p=KP[plotPin]; return ["pl",p.app||mapSites[p.v].s,p.nm]; }
  return null;
}
function sync(){ const p=par(); try{ if(p&&p.__setPlace) p.__setPlace(TAB,placeNow()); }catch(e){} }
["infoClimat","infoPlot","unpin"].forEach(n=>{ const o=window[n]; if(typeof o!=="function") return;
  window[n]=function(){ const r=o.apply(this,arguments); setTimeout(sync,0); return r; }; });
window.__openPlace=(kind,slug,name)=>{ try{ return pinOnMap(kind,slug,name)!==false; }catch(e){ return false; } };
document.addEventListener("click",e=>{
  const pl=e.target.closest&&e.target.closest("[data-place]");
  if(pl){ e.preventDefault(); const [k,sl,...rest]=pl.dataset.place.split("~"); pinOnMap(k,sl,rest.join("~")); return; }
  const vg=e.target.closest&&e.target.closest("[data-vgoto]");
  if(vg){ e.preventDefault(); if(typeof closeCd==="function") try{ closeCd(); }catch(_){}
    const sec=document.getElementById("vintages"); if(sec) sec.scrollIntoView({behavior:"smooth",block:"start"}); return; }
  const vy=e.target.closest&&e.target.closest("[data-vy]");
  if(vy){ e.preventDefault(); const inSec=vy.closest("#vintages"); vdetail(vy.dataset.vy);
    if(!inSec){ if(typeof closeCd==="function") try{ closeCd(); }catch(_){}
      const sec=document.getElementById("vintages"); if(sec) sec.scrollIntoView({behavior:"smooth",block:"start"}); }
    return; }
  const xg=e.target.closest&&e.target.closest("[data-xgo]");
  if(xg){ e.preventDefault(); const p=par(), parts=String(xg.dataset.xgo).split("~");
    const [tab,x]=parts.length>1?(()=>{ const A=xAll()[+parts[0]], o=A&&A.list[+parts[1]]; return [A&&A.tab,o&&o.x]; })():[OTHER,XIDX[+xg.dataset.xgo]];
    if(!x||!tab) return;
    try{ if(x[0]==="d"){ if(p&&p.__goAtlas) p.__goAtlas(tab,x[2]); } else if(p&&p.__goPlace) p.__goPlace(tab,x[0],x[1],x[2]); }catch(err){} }
},true);

/* ===== search across all atlases ===== */
let XA=null;   /* folded for searching the first time someone searches (CC-044) */
const xAll=()=>XA||(XA=(typeof XIDXS!=="undefined"?XIDXS:[[OTHER,OTHER_NAME,XIDX]]).map(([tab,name,list])=>({tab,name,list:list.map(x=>({x,f:F(x[2])}))})));
const KORD={v:0,ap:0,rg:0,c:1,ch:2,d:2,pl:3}, KLAB={v:"village",c:"",d:"domaine",pl:"",ap:"appellation",rg:"region",ch:""};
const origSF=window.searchFeedback;
window.searchFeedback=function(){
  origSF.apply(this,arguments);
  try{
    const el=document.getElementById("results"); if(!el) return;
    const q=F(state.q); if(q.length<2) return;
    xAll().forEach((A,ai)=>{
      const hits=[]; A.list.forEach((o,j)=>{ if(o.f.indexOf(q)>=0) hits.push(j); });
      if(!hits.length) return;
      hits.sort((a,b)=>{ const oa=A.list[a], ob=A.list[b]; return (oa.f.indexOf(q)===0?0:1)-(ob.f.indexOf(q)===0?0:1)||(KORD[oa.x[0]]??3)-(KORD[ob.x[0]]??3)||oa.f.length-ob.f.length; });
      const top=hits.slice(0,8);
      el.hidden=false;
      el.insertAdjacentHTML("beforeend",`<div class="xatl"><span class="xl">Also in the ${H(A.name)}${hits.length>top.length?` (${hits.length}, best ${top.length} shown)`:""}:</span>`
        + top.map(j=>{ const x=A.list[j].x; return `<button type="button" data-xgo="${ai}~${j}">${H(x[2])}<small>${H(x[3]||KLAB[x[0]]||"")}</small></button>`; }).join("")+`</div>`);
    });
  }catch(e){}
};

/* ===== put the vintages panel on the page ===== */
const vill=document.getElementById("villages");
if(vill&&!document.getElementById("vintages")){ vill.parentNode.insertBefore(vintageSection(),vill); vdetail(2023); }
/* re-run whatever is on screen so the new parts show without a click */
try{ if(state.q) searchFeedback(); }catch(e){}
})();
