/* Burgundy and Chablis: picking and moving on the map (CC-036). The gestures come from mapnav.js.
   build_rel.py takes the original page's own hover, wheel, drag and click listeners out, and this
   file, added after the add-ons, takes their place.

   Why: on the opening view a village is about ten pixels wide and is covered by its climats, which
   are one to three pixels each. A click aimed at Volnay picked some climat of it, or fell between
   two outlines and threw the view back to the whole region. So, while climats are too small to aim
   at, the whole village answers: hovering names it and lights it up, and a click anywhere on it, or
   a few pixels beside it, flies there. Once climats are big enough they answer for themselves. */
(function(){
  if(typeof MAPNAV==="undefined"||typeof svgMap==="undefined"||!svgMap) return;
  const box=svgMap.parentElement;
  const REACH=16, TINY=16;                       /* px: how far beside a village still counts; below what size a climat cannot be aimed at */
  const scale=()=>{ const r=svgMap.getBoundingClientRect(); return Math.min(r.width/vbCur[2],r.height/vbCur[3])||1; };
  const has=i=>{ const e=EXT[i]; return !!(e&&e.poly&&e.poly.length>=3&&regOn(mapSites[i].c)); };
  const rings=i=>EXT[i].parts||[EXT[i].poly];
  const BB=mapSites.map((d,i)=>{ const e=EXT[i]; if(!e||!e.poly||e.poly.length<3) return null;
    let b=[1e9,1e9,-1e9,-1e9]; rings(i).forEach(r=>{ const q=bbox(r); b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])]; }); return b; });
  const RB=[]; const climBox=k=>{ if(RB[k]) return RB[k]; let b=[1e9,1e9,-1e9,-1e9]; RF[k].rings.forEach(r=>{ const q=bbox(r); b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])]; }); return RB[k]=b; };

  /* distance from a point to a village's outline, 0 inside it (map units) */
  function dist(i,x,y){ let d=1e9, inside=false;
    rings(i).forEach(r=>{ for(let a=0,b=r.length-1;a<r.length;b=a++){ const p=r[a], q=r[b];
      if((p[1]>y)!==(q[1]>y)&&x<(q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0]) inside=!inside;
      const vx=q[0]-p[0], vy=q[1]-p[1], l=vx*vx+vy*vy, t=l?Math.max(0,Math.min(1,((x-p[0])*vx+(y-p[1])*vy)/l)):0;
      d=Math.min(d,Math.hypot(x-p[0]-t*vx,y-p[1]-t*vy)); } });
    return inside?0:d; }
  /* the village at a point on the screen, or the nearest within reach. An appellation that spans
     many villages (Mâcon-Villages) only gets what no village beside it claims */
  function villageAt(cx,cy,reach){ const [x,y,s]=NAV.toMap(cx,cy), R=(reach==null?REACH:reach)/s; let best=null, bc=1e9, ba=1e9;
    BB.forEach((b,i)=>{ if(!b||!has(i)||x<b[0]-R||x>b[2]+R||y<b[1]-R||y>b[3]+R) return;
      const d=dist(i,x,y); if(d>R) return;
      const w=(b[2]-b[0])*s, h=(b[3]-b[1])*s, c=d*s+(Math.max(w,h)>120?6:0), a=w*h;
      if(c<bc-.01||(Math.abs(c-bc)<=.01&&a<ba)){ best=i; bc=c; ba=a; } });
    return best; }
  /* above the zoom where climats get their names, villages are what one picks */
  const wide=()=>vbCur[2]>=VBW*ZM;
  function big(k){ const b=climBox(k), s=scale(); return Math.sqrt((b[2]-b[0])*(b[3]-b[1]))*s>=TINY; }

  /* what a hover or a click at (x,y) means: {ri} a climat, {pi} a village plot, {v} a village, {rg} a region name */
  function aim(t,x,y){
    const on=q=>q&&q.closest?q.closest("[data-ri],[data-pi],[data-vi],.rlab"):null;
    let g=on(t); const w=wide();
    if(g&&g.classList.contains("rlab")){
      /* a small village under the letters of its region's name comes first */
      const v=villageAt(x,y,6); if(v!==null){ const q=BB[v], s=scale(); if(Math.max(q[2]-q[0],q[3]-q[1])*s<=120) return {v}; }
      const k=Object.keys(REGLABEL).find(q=>REGLABEL[q]===g.textContent); return k?{rg:k}:null; }
    if(w){
      if(g&&g.dataset.ri!==undefined){ const k=+g.dataset.ri; return big(k)?{ri:k}:{v:RF[k].v}; }
      if(g&&g.dataset.pi!==undefined) return {v:KP[+g.dataset.pi].v};
      if(g&&g.classList.contains("vlab")) return {v:+g.dataset.vi};
      const v=villageAt(x,y); return v===null?null:{v}; }
    if(!g||g.dataset.vi!==undefined){ const n=MAPNAV.near(svgMap,x,y,6,q=>q.closest("[data-ri],[data-pi]")); if(n) g=n; }
    if(!g){ const v=villageAt(x,y,10); return v===null?null:{v}; }
    if(g.dataset.ri!==undefined) return {ri:+g.dataset.ri};
    if(g.dataset.pi!==undefined) return {pi:+g.dataset.pi};
    const v=villageAt(x,y,0); return {v:v===null?+g.dataset.vi:v}; }

  /* the view zoomTo(i) flies to, to tell a move in from a move out */
  const viewW=i=>{ const b=bbox(EXT[i].poly), w=Math.max(b[2]-b[0],14), h=Math.max(b[3]-b[1],14), p=Math.max(w,h)*.15; return Math.max(w+2*p,(h+2*p)*VBW/VBH); };
  const back=()=>{ $("#mapBack").hidden=false; };
  function openVillage(v){
    const w=viewW(v), here=v===mapView;
    pinned=null; plotPin=null; showPlotLabel(null); showLabel(null); markSel();
    /* already in this village: show its card and leave the camera, unless the view has since been zoomed out */
    if(here&&vbCur[2]<w*1.6){ vilPin=true; infoVillage(mapSites[v],true,true); return; }
    /* deep inside something far bigger: flying to all of it would be a zoom out */
    if(!here&&vbCur[2]<w*.35){ mapView=v; back(); vilPin=true; infoVillage(mapSites[v],true,true); return; }
    zoomTo(v,true); }
  function openRegion(k){ let b=[1e9,1e9,-1e9,-1e9]; BB.forEach((q,i)=>{ if(q&&mapSites[i].c===k) b=[Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])]; });
    if(b[0]>b[2]) return; const pad=Math.max(b[2]-b[0],b[3]-b[1])*.08; let w=b[2]-b[0]+2*pad, h=b[3]-b[1]+2*pad; if(w/h<VBW/VBH) w=h*VBW/VBH; else h=w*VBH/VBW;
    const cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2; back(); setVB([cx-w/2,cy-h/2,w,h],true); }

  function pick(t,x,y){ const a=aim(t,x,y); hideAim();
    /* bare ground lets go of what is open; the camera stays (it used to jump back to the whole map) */
    if(!a){ unpin(); return; }
    if(a.rg!==undefined){ openRegion(a.rg); return; }
    if(a.v!==undefined){ openVillage(a.v); return; }
    if(a.ri!==undefined){ const f=RF[a.ri];
      if(mapView===null&&vbCur[2]>=HOME[2]*0.98) zoomTo(f.v,true,true); else { mapView=f.v; back(); }
      plotPin=null; showPlotLabel(null); pinned=a.ri; markSel(); infoClimat(f); return; }
    const p=KP[a.pi];
    if(mapView===null&&vbCur[2]>=HOME[2]*0.98){ zoomTo(p.v,true); return; }
    mapView=p.v; back();
    pinned=null; markSel(); plotPin=a.pi; showLabel(null); showPlotLabel(a.pi); infoPlot(p,true); }

  /* ---- hover: a name by the pointer, the thing lit up, and its card once the pointer rests ---- */
  const tipN=document.createElement("div"); tipN.className="maptip"; tipN.hidden=true; box.appendChild(tipN);
  let key="", lit=[], cardT=null, frame=0, ev=null;
  const vn=d=>d.n.replace(" & Flagey-Échezeaux","");
  function light(els){ lit.forEach(e=>e.classList.remove("aim")); lit=els; lit.forEach(e=>e.classList.add("aim")); }
  function hideAim(){ clearTimeout(cardT); ev=null; if(!key) return; key=""; tipN.hidden=true; light([]); }
  function text(a){
    if(a.rg!==undefined) return [REGLABEL[a.rg],"click to zoom in"];
    if(a.v!==undefined) return [vn(mapSites[a.v]),a.v===mapView&&vbCur[2]<viewW(a.v)*1.6?"village":"click to open this village"];
    if(a.ri!==undefined){ const f=RF[a.ri]; return [f.nm,vn(mapSites[f.v])+" · "+(f.r==="g"?"grand cru":"premier cru")]; }
    const p=KP[a.pi]; return [p.nm,vn(mapSites[p.v])+" · village vineyard"]; }
  function hover(){ frame=0; const e=ev; if(!e||NAV.down()||drag||pinch) return;
    const a=aim(e.target,e.clientX,e.clientY), k=a?JSON.stringify(a):"";
    if(k!==key){ key=k; clearTimeout(cardT);
      if(!a){ tipN.hidden=true; light([]); }
      else { const [b,s]=text(a); tipN.innerHTML=`<b>${esc(b)}</b><small>${esc(s)}</small>`; tipN.hidden=false;
        light(a.v!==undefined?[...svgMap.querySelectorAll('.extent[data-vi="'+a.v+'"]')]:a.ri!==undefined?[...svgMap.querySelectorAll('g.cellg[data-ri="'+a.ri+'"]')]:[]);
        cardT=setTimeout(()=>card(a),110); } }
    if(a){ const r=box.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
      tipN.style.left=Math.max(6,Math.min(r.width-tipN.offsetWidth-6,x+14))+"px"; tipN.style.top=Math.max(6,y-tipN.offsetHeight-10)+"px"; } }
  /* the card in the side panel follows the hover only while nothing is open there */
  function card(a){ if(pinned!==null||plotPin!==null||vilPin||a.rg!==undefined) return;
    if(a.pi!==undefined){ showLabel(null); showPlotLabel(a.pi); infoPlot(KP[a.pi]); return; }
    showPlotLabel(null);
    if(a.ri!==undefined){ showLabel(a.ri); infoClimat(RF[a.ri]); } else { showLabel(null); infoVillage(mapSites[a.v],false); } }

  NAV=MAPNAV.attach(svgMap,{
    get:()=>vbCur, set:v=>setVB(v,false), min:()=>MINW, max:()=>MAXW, stop:()=>cancelAnimationFrame(vbAnim),
    busy:(d,p)=>{ drag=d||null; pinch=p||null; svgMap.classList.toggle("grabbing",d); hideAim(); },
    click:pick });
  svgMap.addEventListener("pointermove",e=>{ if(e.pointerType==="touch"||NAV.down()) return; ev=e; if(!frame) frame=requestAnimationFrame(hover); });
  svgMap.addEventListener("pointerleave",hideAim);
  /* keyboard: tabbing onto a climat shows its card */
  svgMap.addEventListener("focusin",e=>{ let kb=true; try{ kb=e.target.matches(":focus-visible"); }catch(_){} if(kb) mapHover(e); });

  /* zoom buttons on the map, as on the other region tabs */
  const mid=f=>{ const r=svgMap.getBoundingClientRect(), [px,py]=NAV.toMap(r.left+r.width/2,r.top+r.height/2), v=vbCur, w=Math.max(MINW,Math.min(MAXW,v[2]*f)), k=w/v[2];
    setVB([px-(px-v[0])*k,py-(py-v[1])*k,w,v[3]*k],true); };
  box.insertAdjacentHTML("beforeend",'<div class="zoombtns"><button type="button" id="zin" aria-label="Zoom in">+</button><button type="button" id="zout" aria-label="Zoom out">−</button><button type="button" id="zall" class="zall" aria-label="Show the whole map" title="Show the whole map">All</button></div>');
  $("#zin").onclick=()=>mid(.5); $("#zout").onclick=()=>mid(2); $("#zall").onclick=()=>resetMap();
  window.__villageAt=villageAt;
})();
