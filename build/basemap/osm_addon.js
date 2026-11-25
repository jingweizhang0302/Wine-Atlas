/* ===== the wider base map (Nov 2026) =====
   Roads, towns, woods, water, railways and the vineyards beyond the atlas, from OpenStreetMap
   as packaged by the Overture Maps release of 18 Nov 2026, so the map carries on past the
   mapped villages instead of stopping at a blank plain. OSMB.L holds one delta-coded layer each
   (map units ×100), OSMB.P the place names. Drawn under everything the atlas draws.

   Speed (v10): the base map used to sit in the SVG as a few megabytes of path data, so every
   frame of a pan or zoom re-drew all of it (about 5 frames a second). It is now painted into
   a canvas behind the SVG, for the area in view plus a margin; the SVG's sky is see-through
   over it. Panning and zooming only move that canvas with a CSS transform, which the browser
   does without redrawing anything. Once the view settles it is painted again at the new scale
   if the view has left the painted area or the scale has drifted. The data is bucketed into a
   grid, and thinned for wide views, so each repaint draws only what it can show. */
(function(){
  if(typeof OSMB==="undefined") return;
  const F=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z]/g,"");
  /* ---- decode once into grid cells of Path2D ---- */
  const G=24, L=OSMB.L, KEYS=["W","V","U","A","S1","S2","T","R1","R2","R3","R4"];
  const CL={W:1,V:1,U:1,A:1};
  let DB=[1e9,1e9,-1e9,-1e9];
  const feats={};
  /* each feature twice: as drawn, and thinned to TOL map units (about a pixel at the overview)
     for wide views, where the full detail costs time and shows nothing */
  const TOL=25;
  KEYS.forEach(k=>{ const s=L[k]; const out=feats[k]=[]; if(!s) return;
    s.split(" ").forEach(f=>{ let d="", dc="", x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
      f.split(";").forEach(r=>{ const v=r.split(","); let x=+v[0], y=+v[1], lx=x, ly=y;
        d+="M"+x/100+" "+y/100; dc+="M"+x/100+" "+y/100;
        if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
        for(let i=2;i<v.length;i+=2){ x+=+v[i]; y+=+v[i+1]; d+="L"+x/100+" "+y/100;
          if(Math.abs(x-lx)+Math.abs(y-ly)>=TOL || i>=v.length-2){ dc+="L"+x/100+" "+y/100; lx=x; ly=y; }
          if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
        if(CL[k]){ d+="Z"; dc+="Z"; } });
      const bb=[x0/100,y0/100,x1/100,y1/100], small=(x1-x0)+(y1-y0)<TOL*(CL[k]?2:1);
      out.push([d,bb,small?"":dc]);
      if(bb[0]<DB[0])DB[0]=bb[0]; if(bb[1]<DB[1])DB[1]=bb[1]; if(bb[2]>DB[2])DB[2]=bb[2]; if(bb[3]>DB[3])DB[3]=bb[3]; });
  });
  const CW=(DB[2]-DB[0])/G||1, CH=(DB[3]-DB[1])/G||1;
  const CELLS={};
  KEYS.forEach(k=>{ const m={};
    feats[k].forEach(([d,bb,dc])=>{ const cx=Math.min(G-1,Math.max(0,Math.floor(((bb[0]+bb[2])/2-DB[0])/CW))), cy=Math.min(G-1,Math.max(0,Math.floor(((bb[1]+bb[3])/2-DB[1])/CH)));
      const c=m[cy*G+cx]||(m[cy*G+cx]={d:[],dc:[],bb:[1e9,1e9,-1e9,-1e9]});
      c.d.push(d); if(dc) c.dc.push(dc); if(bb[0]<c.bb[0])c.bb[0]=bb[0]; if(bb[1]<c.bb[1])c.bb[1]=bb[1]; if(bb[2]>c.bb[2])c.bb[2]=bb[2]; if(bb[3]>c.bb[3])c.bb[3]=bb[3]; });
    CELLS[k]=Object.values(m).map(c=>({p:new Path2D(c.d.join("")),pc:new Path2D(c.dc.join("")),bb:c.bb}));
    feats[k]=null; });
  /* place names the atlas does not already letter */
  let PL=null;
  function places(){ if(PL) return PL;
    const own={}; try{ mapSites.forEach(m=>{ own[F(m.n)]=1; own[F(m.n.replace(" & Flagey-Échezeaux",""))]=1; }); (typeof TOWNS!=="undefined"?TOWNS:[]).forEach(t=>own[F(t[2])]=1); }catch(e){}
    return PL=OSMB.P.filter(p=>!own[F(p[0])]); }

  /* ---- paint ---- */
  const box=svgMap.parentNode;               /* .mapbox: position:relative, overflow:hidden */
  /* OVC: the whole base map at the overview's scale, always at the bottom, so any view (and any
     zoom out) has ground under it. BUF: two canvases for closer views, painted for the area in
     view and swapped when a fresh one is ready. */
  const mk=()=>{ const c=document.createElement("canvas"); c.className="osmcv"; c.setAttribute("aria-hidden","true"); c.style.display="none"; box.insertBefore(c,svgMap); return c; };
  const OVC=mk(), BUF=[0,1].map(mk);
  box.classList.add("osmc"); svgMap.classList.add("osmc");
  let SB=null;                               /* the SVG's box inside .mapbox, kept up to date by a ResizeObserver */
  const measure=()=>{ const r=svgMap.getBoundingClientRect(), q=box.getBoundingClientRect();
    SB={x:r.left-q.left-box.clientLeft, y:r.top-q.top-box.clientTop, w:r.width, h:r.height}; };
  let ovShown=true, cur=null, under=null, ov=null, front=0, lastPaint=0, animating=false;
  const hit=(bb,R,pad)=>bb[2]+pad>=R[0] && bb[0]-pad<=R[0]+R[2] && bb[3]+pad>=R[1] && bb[1]-pad<=R[1]+R[3];
  function want(v0){
    if(!SB) measure(); if(!(SB.w>4&&SB.h>4)) return null;
    const v=v0||vbCur, sc=Math.min(SB.w/v[2],SB.h/v[3]);
    const vw=SB.w/sc, vh=SB.h/sc, vx=v[0]+v[2]/2-vw/2, vy=v[1]+v[3]/2-vh/2;   /* what "meet" actually shows */
    const vis=[vx,vy,vw,vh];
    const m=0.4; let R=[vx-vw*m, vy-vh*m, vw*(1+2*m), vh*(1+2*m)];
    const x0=Math.max(R[0],DB[0]-2), y0=Math.max(R[1],DB[1]-2), x1=Math.min(R[0]+R[2],DB[2]+2), y1=Math.min(R[1]+R[3],DB[3]+2);
    if(x1<=x0||y1<=y0) return {vis,R:null};
    R=[x0,y0,x1-x0,y1-y0];
    const dpr=Math.min(2,window.devicePixelRatio||1);
    let ps=sc*dpr; const MAXA=9e6, MAXD=4096;
    ps=Math.min(ps, Math.sqrt(MAXA/(R[2]*R[3])), MAXD/R[2], MAXD/R[3]);
    const mz=v[2]/VBW, band=v[2]<VBW*ZC?2:(v[2]<VBW*ZM?1:0);
    return {vis,R,ps,sc,mz,band};
  }
  function inside(a,b){ return a[0]>=b[0]-0.5 && a[1]>=b[1]-0.5 && a[0]+a[2]<=b[0]+b[2]+0.5 && a[1]+a[3]<=b[1]+b[3]+0.5; }
  function stale(w){
    if(!w) return false; if(!cur) return true; if(!w.R) return false;
    if(w.band!==cur.band) return true;
    const vc=[Math.max(w.vis[0],DB[0]),Math.max(w.vis[1],DB[1])]; const vis=[vc[0],vc[1],Math.min(w.vis[0]+w.vis[2],DB[2])-vc[0],Math.min(w.vis[1]+w.vis[3],DB[3])-vc[1]];
    if(vis[2]>0&&vis[3]>0&&!inside(vis,cur.R)) return true;
    const q=w.ps/cur.ps; if(q>1.3||q<0.72) return true;
    return false;
  }
  /* move the painted canvas to where the current view puts it: a transform only */
  function place(){
    if(!SB) return;
    const v=vbCur, sc=Math.min(SB.w/v[2],SB.h/v[3]);
    [ov,cur,under].forEach(L=>{ if(!L) return;
      const X=SB.x+(SB.w-v[2]*sc)/2+(L.R[0]-v[0])*sc, Y=SB.y+(SB.h-v[3]*sc)/2+(L.R[1]-v[1])*sc;
      L.cv.style.transform=`translate(${X.toFixed(2)}px,${Y.toFixed(2)}px) scale(${(sc/L.sc).toFixed(5)})`; });
    /* the overview picture is only shown where a closer one does not cover the view: a big
       canvas scaled up under another costs the compositor on every frame */
    if(ov){ const vw=SB.w/sc, vh=SB.h/sc, vis=[v[0]+v[2]/2-vw/2, v[1]+v[3]/2-vh/2, vw, vh];
      const need=!cur || !inside(vis,cur.R);
      if(need!==ovShown){ ovShown=need; OVC.style.display=need?"":"none"; } }
  }
  function paint(cv,w){
    const cs=getComputedStyle(svgMap), col=n=>cs.getPropertyValue(n).trim();
    const R=w.R, ps=w.ps, mz=w.mz, W=Math.max(1,Math.round(R[2]*ps)), H=Math.max(1,Math.round(R[3]*ps));
    if(cv.width!==W) cv.width=W; if(cv.height!==H) cv.height=H;
    cv.style.width=(R[2]*w.sc)+"px"; cv.style.height=(R[3]*w.sc)+"px";
    const c=cv.getContext("2d");
    c.setTransform(1,0,0,1,0,0); c.fillStyle=col("--plain"); c.fillRect(0,0,W,H);
    c.setTransform(W/R[2],0,0,H/R[3],-R[0]*W/R[2],-R[1]*H/R[3]);
    c.lineCap="round"; c.lineJoin="round";
    const pad=6*mz, coarse=ps<5;
    const each=(k,fn)=>CELLS[k].forEach(o=>{ if(hit(o.bb,R,pad)) fn(coarse?o.pc:o.p); });
    const merged=k=>{ const p=new Path2D(); each(k,q=>p.addPath(q)); return p; };
    const fill=(k,color,a)=>{ c.fillStyle=color; c.globalAlpha=a||1; if(a&&a<1) c.fill(merged(k)); else each(k,p=>c.fill(p)); c.globalAlpha=1; };
    const stroke=(k,color,wd,a,dash)=>{ c.strokeStyle=color; c.lineWidth=wd*mz; c.globalAlpha=a||1; c.setLineDash(dash?dash.map(x=>x*mz):[]);
      if(a&&a<1) c.stroke(merged(k)); else each(k,p=>c.stroke(p)); c.globalAlpha=1; c.setLineDash([]); };
    const band=w.band, water=col("--k-water");
    fill("W",col("--o-wood")); fill("V",col("--o-vine")); fill("U",col("--o-built")); fill("A",water,.85);
    if(band>=1) stroke("S2",water,.8,.8);
    stroke("S1",water,1.6);
    const RC=col("--k-roadc"), RF=col("--k-road");
    const roads=[["R4",1.4,.75,2],["R3",1.9,1.1,1],["R2",2.6,1.6,0],["R1",3.4,2.2,0]].filter(r=>band>=r[3]);
    roads.forEach(r=>stroke(r[0],RC,r[1]));
    stroke("T",col("--k-rail"),1.1,.7,[5,2.5]);
    roads.forEach(r=>stroke(r[0],RF,r[2]));
    /* place names, as the SVG lettered them: a halo in the plain colour under the name */
    const ts=parseFloat(cs.getPropertyValue("--ts"))||1, font=col("--font-body")||"sans-serif", plain=col("--plain");
    const SZ=[[12,3,"600 ",col("--ink-2")],[10.5,2.6,"",col("--ink-3")],[9.5,2.4,"",col("--ink-3")],[8.5,2.2,"italic ",col("--ink-3")]];
    c.textAlign="center"; c.textBaseline="alphabetic"; c.strokeStyle=plain;
    const lim=[1,1,band>=1?1:0,band>=2?1:0];
    for(let cls=0;cls<4;cls++){ if(!lim[cls]) continue; const s=SZ[cls];
      c.font=s[2]+(s[0]*mz*ts)+"px "+font; c.lineWidth=s[1]*mz; c.fillStyle=s[3];
      const half=s[0]*mz*ts*6;
      places().forEach(p=>{ if(p[1]!==cls) return; const x=p[2], y=p[3];
        if(x+half<R[0]||x-half>R[0]+R[2]||y<R[1]-pad||y-s[0]*mz>R[1]+R[3]) return;
        c.strokeText(p[0],x,y); c.fillText(p[0],x,y); }); }
  }
  function paintOV(){
    const sc=Math.min(SB.w/HOME[2],SB.h/HOME[3]), dpr=Math.min(2,window.devicePixelRatio||1);
    const R=[DB[0]-2,DB[1]-2,DB[2]-DB[0]+4,DB[3]-DB[1]+4];
    const ps=Math.min(sc*dpr, Math.sqrt(9e6/(R[2]*R[3])), 4096/R[2], 4096/R[3]);
    const w={R,ps,sc,mz:HOME[2]/VBW,band:0};
    paint(OVC,w); ov={cv:OVC,R,ps,sc,band:0,hsc:sc}; OVC.style.display=""; ovShown=true;
  }
  /* the overview picture is enough while the view needs no more detail than it holds */
  const ovDoes=w=>ov && w.band===0 && w.ps<=ov.ps*1.3;
  function dropDetail(){ BUF.forEach(c=>c.style.display="none"); cur=null; under=null; }
  function refresh(force){
    measure(); if(!(SB.w>4&&SB.h>4)) return;
    if(!ov || force || Math.abs(Math.min(SB.w/HOME[2],SB.h/HOME[3])/ov.hsc-1)>0.25){ try{ paintOV(); lastPaint=performance.now(); }catch(e){} }
    const w=want(); if(!w||!w.R) return;
    if(ovDoes(w)){ dropDetail(); place(); return; }
    if(!force && !stale(w)) return;
    const back=1-front, cv=BUF[back];
    try{ paint(cv,w); }catch(e){ return; }
    lastPaint=performance.now();
    const old=cur;
    cur={cv,R:w.R,ps:w.ps,sc:w.sc,band:w.band}; under=null; place();
    cv.style.display=""; BUF.forEach(c=>{ if(c!==cv) c.style.display="none"; });
    front=back;
  }
  /* before an animated move (a region or village picked): paint where the map is going, and
     keep the current picture underneath for the ground the new one does not cover. The
     sharper of the two goes on top, so a zoom in ends crisp and a zoom out starts crisp. */
  function prepaint(to){
    if(!SB) measure();
    const w=want(to); if(!w||!w.R) return;
    if(ovDoes(w)) return;                    /* zooming out to the overview: it is already there */
    if(cur && w.band===cur.band && inside(w.R,cur.R) && w.ps/cur.ps<1.3 && w.ps/cur.ps>0.72) return;
    const back=1-front, cv=BUF[back];
    try{ paint(cv,w); }catch(e){ return; }
    lastPaint=performance.now();
    under=cur; cur={cv,R:w.R,ps:w.ps,sc:w.sc,band:w.band};
    const top=(under&&under.ps>cur.ps)?under.cv:cv; box.insertBefore(top,svgMap);
    cv.style.display=""; front=back; place();
  }
  window.__osmRefresh=refresh; window.__osmCur=()=>cur;
  let t=null;
  const later=(ms)=>{ clearTimeout(t); t=setTimeout(()=>{
    /* not while a finger or the mouse is still on the map */
    try{ if(animating||(typeof drag!=="undefined"&&drag)||(typeof pinch!=="undefined"&&pinch)){ later(ms); return; } }catch(e){}
    if(under){ under.cv.style.display="none"; under=null; }
    if(cur){ const w=want(); if(w&&ovDoes(w)) dropDetail(); }
    const mz=vbCur[2]/VBW; if(Math.abs(mz/mzSet-1)>1e-4) setMz(mz); refresh(); },ms); };
  /* applyVB, as the page has it, except that the line-width variable --mz is only rewritten
     when the zoom has moved more than 5% since it was last set (and exactly once the view
     settles). Rewriting it restyles every element of the map, which halved the frame rate of
     a zoom; between updates the lines simply scale with the map by a few per cent. */
  let mzSet=0;
  const setMz=mz=>{ mzSet=mz; svgMap.style.setProperty("--mz",mz.toFixed(4)); };
  if(typeof window.applyVB==="function") window.applyVB=function(v){
    svgMap.setAttribute("viewBox",v.join(" "));
    const mz=v[2]/VBW; if(!mzSet || Math.abs(mz/mzSet-1)>0.05) setMz(mz);
    svgMap.classList.toggle("zoomed", v[2] < VBW*ZC);
    svgMap.classList.toggle("midz", v[2] >= VBW*ZC && v[2] < VBW*ZM);
    svgMap.classList.toggle("wide", MULTIREG && v[2] >= HOME[2]*0.8);
    place();
    queueLabels();
    later(260);
    /* a long zoom, or a pan off the painted area, need not wait for the gesture to end: the
       picture would stretch into a blur first. Repaint mid-gesture, at most every 200 ms. */
    if(!animating && cur && SB && performance.now()-lastPaint>200){
      const sc=Math.min(SB.w/v[2],SB.h/v[3]), q=sc/cur.sc;
      if(q>1.8||q<0.55||stale(want())) refresh();
    }
  };
  /* setVB is the page's animated move, with three changes: the clock starts at the first frame,
     so work done on the click (re-drawing the map for a new filter) no longer swallows the start
     of the move and makes it jump; vbCur follows the move frame by frame, so the base map and a
     gesture that interrupts the move start from where the map really is; and the base map for
     the destination is painted before the move starts (see prepaint). */
  const cancelA=window.cancelAnimationFrame.bind(window);
  if(typeof window.setVB==="function") window.setVB=function(to,animate){
    const from=vbCur.slice();
    cancelAnimationFrame(vbAnim); animating=false;
    if(!animate){ vbCur=to; applyVB(to); return; }
    try{ prepaint(to); }catch(e){}
    animating=true;
    let t0=null;
    const step=now=>{
      if(t0===null) t0=now;
      const k=Math.min(1,(now-t0)/420), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      const c=k<1?to.map((v,j)=>from[j]+(v-from[j])*e):to.slice();
      vbCur=c; applyVB(c);
      if(k<1) vbAnim=requestAnimationFrame(step); else { animating=false; later(60); }
    };
    vbAnim=requestAnimationFrame(step);
  };
  /* a gesture that cancels the move ends it for the base map too */
  window.cancelAnimationFrame=function(id){ if(id===vbAnim) animating=false; return cancelA(id); };
  try{ new ResizeObserver(()=>{ measure(); place(); later(120); }).observe(svgMap); }catch(e){ window.addEventListener("resize",()=>{ measure(); place(); later(120); }); }
  const theme=()=>{ clearTimeout(t); t=setTimeout(()=>refresh(true),30); };
  try{ matchMedia("(prefers-color-scheme: dark)").addEventListener("change",theme); }catch(e){}
  try{ new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]}); }catch(e){}

  try{ const cap=document.querySelector(".mapbox .approx");
    if(cap&&cap.textContent.indexOf("Overture")<0) cap.insertAdjacentHTML("beforeend",` · base map © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, via Overture Maps`); }catch(e){}
  try{ DRAW=null; renderMap(); }catch(e){}
  refresh(true);
})();
/* ===== speed (v11) =====
   plotWines(p) scans every wine in the atlas for each lieu-dit and was called for every plot on
   every render (about half a second per filter click). Its answer never changes for a plot, so
   it is kept. setVB is the page's animated move, with two changes: the clock starts at the first
   frame, so work done on the click (re-drawing the map for the new filter) no longer swallows
   the start of the move and makes it jump; and vbCur follows the move frame by frame, so the
   base map canvas and a gesture that interrupts the move start from where the map really is. */
(function(){
  if(typeof window.plotWines==="function"){ const pw=window.plotWines, memo=new Map();
    window.plotWines=function(p){ if(!p) return pw.apply(this,arguments); let r=memo.get(p); if(!r){ r=pw.apply(this,arguments); memo.set(p,r); } return r; }; }
})();
