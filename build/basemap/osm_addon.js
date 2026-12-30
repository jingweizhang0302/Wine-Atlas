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
   grid, and thinned for wide views, so each repaint draws only what it can show.

   v15: the painting runs in background workers (OffscreenCanvas), up to three, each painting a
   horizontal strip of the picture on its own processor core, so the map keeps moving at full
   speed while a sharper picture is drawn. That lets it redraw far more often during a zoom:
   whenever the picture has stretched by 8% (painting a tighter margin round the view so it lands
   sooner), and 90 ms after the map stops. Each finished picture is shown as soon as it lands,
   even if a newer one is already being painted. Place names are still lettered on the page
   itself, in the page's own font. Browsers without workers or OffscreenCanvas paint on the page
   as before.

   AG-001 (Dec 2026): phone memory & efficiency overhaul:
   - Lazy per-cell Path2D decoding with a bounded LRU cache and zero-copy integer scanning of
     OSMB.L (no eager full-detail Path2D allocation or giant intermediate SVG path strings).
   - Free OSMB.L on the main thread once workers finish indexing.
   - Replace full-size BARE duplicate canvases with one lightweight viewport-sized label overlay
     canvas (LBLC) above the map canvases.
   - Actively release hidden detail canvas backing stores (width=0, height=0) and fix the startup
     double-paint race (ovPending).
   - Phone-appropriate pixel budget (lowMem: dpr cap 2, smaller MAXA & pan margin, 2 buffers).
   - Suspend/resume hooks (__osmSuspend/__osmResume + visibilitychange) so hidden tabs release
     all canvases and evict cached Path2Ds while preserving UI state.

   CC-044: the layers and the place names are most of a map page's weight (3 to 11 MB), and nothing but this
   file reads them. build_rel.py therefore leaves OSMB.C (the box they fill) at the top of the page and moves
   the rest to its very end, as plain text the browser never has to run (OSMB.late). The atlas's own map is
   drawn and usable while they are still on their way; __osmData() picks them up when they are in. */
(function(){
  if(typeof OSMB==="undefined") return;
  /* AG-001: release the raw DOM Text buffer of data-only <script> bundles (5-12 MB per map page)
     now that their top-level constants are parsed; no closures live in them so engine source strings can GC. */
  try{ document.querySelectorAll("script[data-wa-bundle]").forEach(s=>{ s.textContent=""; s.remove(); }); }catch(e){}
  const F=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z]/g,"");

  /* ---- CORE: zero-copy cell indexing + lazy LRU Path2D painting, run in a worker when possible ---- */
  function CORE(){
    const G=24, KEYS=["W","V","U","A","S1","S2","T","R1","R2","R3","R4"], CL={W:1,V:1,U:1,A:1};
    /* each feature twice: as drawn, and thinned to TOL map units (about a pixel at the overview) for wide views */
    const TOL=25;
    let DB=[1e9,1e9,-1e9,-1e9], CELLS={}, RAW=null;
    const CACHE=new Map(); let cacheCost=0, MAX_COST=6000000;

    function trim(){ CACHE.clear(); cacheCost=0; }

    function init(L, lowMem){
      RAW=L; CELLS={}; trim();
      MAX_COST=lowMem?1200000:6000000;
      let gx0=1e9, gy0=1e9, gx1=-1e9, gy1=-1e9;
      /* Pass 1: find global bounds across all layers with zero heap allocations */
      for(let ki=0;ki<KEYS.length;ki++){
        const s=L[KEYS[ki]]; if(!s) continue;
        const len=s.length; let i=0;
        while(i<len){
          while(i<len&&s.charCodeAt(i)===32) i++;
          if(i>=len) break;
          while(i<len&&s.charCodeAt(i)!==32){
            let neg=false, x=0;
            if(s.charCodeAt(i)===45){ neg=true; i++; }
            while(i<len){ const c=s.charCodeAt(i); if(c<48||c>57) break; x=x*10+(c-48); i++; }
            if(neg) x=-x;
            if(i<len&&s.charCodeAt(i)===44) i++;
            neg=false; let y=0;
            if(i<len&&s.charCodeAt(i)===45){ neg=true; i++; }
            while(i<len){ const c=s.charCodeAt(i); if(c<48||c>57) break; y=y*10+(c-48); i++; }
            if(neg) y=-y;
            if(x<gx0)gx0=x; if(x>gx1)gx1=x; if(y<gy0)gy0=y; if(y>gy1)gy1=y;
            while(i<len&&s.charCodeAt(i)===44){
              i++;
              neg=false; let dx=0;
              if(i<len&&s.charCodeAt(i)===45){ neg=true; i++; }
              while(i<len){ const c=s.charCodeAt(i); if(c<48||c>57) break; dx=dx*10+(c-48); i++; }
              if(neg) dx=-dx;
              if(i<len&&s.charCodeAt(i)===44) i++;
              neg=false; let dy=0;
              if(i<len&&s.charCodeAt(i)===45){ neg=true; i++; }
              while(i<len){ const c=s.charCodeAt(i); if(c<48||c>57) break; dy=dy*10+(c-48); i++; }
              if(neg) dy=-dy;
              x+=dx; y+=dy;
              if(x<gx0)gx0=x; if(x>gx1)gx1=x; if(y<gy0)gy0=y; if(y>gy1)gy1=y;
            }
            if(i<len&&s.charCodeAt(i)===59) i++;
          }
        }
      }
      if(gx0<=gx1) DB=[gx0/100,gy0/100,gx1/100,gy1/100];
      const CW=(DB[2]-DB[0])/G||1, CH=(DB[3]-DB[1])/G||1;

      /* Pass 2: bucket feature byte-spans [start, end] into 24x24 cells (negative end marks small feature) */
      for(let ki=0;ki<KEYS.length;ki++){
        const k=KEYS[ki], s=L[k];
        if(!s){ CELLS[k]=[]; continue; }
        const len=s.length, smLim=TOL*(CL[k]?2:1), m={}; let i=0;
        while(i<len){
          while(i<len&&s.charCodeAt(i)===32) i++;
          if(i>=len) break;
          const fStart=i;
          let fx0=1e9, fy0=1e9, fx1=-1e9, fy1=-1e9;
          while(i<len&&s.charCodeAt(i)!==32){
            let neg=false, x=0;
            if(s.charCodeAt(i)===45){ neg=true; i++; }
            while(i<len){ const c=s.charCodeAt(i); if(c<48||c>57) break; x=x*10+(c-48); i++; }
            if(neg) x=-x;
            if(i<len&&s.charCodeAt(i)===44) i++;
            neg=false; let y=0;
            if(i<len&&s.charCodeAt(i)===45){ neg=true; i++; }
            while(i<len){ const c=s.charCodeAt(i); if(c<48||c>57) break; y=y*10+(c-48); i++; }
            if(neg) y=-y;
            if(x<fx0)fx0=x; if(x>fx1)fx1=x; if(y<fy0)fy0=y; if(y>fy1)fy1=y;
            while(i<len&&s.charCodeAt(i)===44){
              i++;
              neg=false; let dx=0;
              if(i<len&&s.charCodeAt(i)===45){ neg=true; i++; }
              while(i<len){ const c=s.charCodeAt(i); if(c<48||c>57) break; dx=dx*10+(c-48); i++; }
              if(neg) dx=-dx;
              if(i<len&&s.charCodeAt(i)===44) i++;
              neg=false; let dy=0;
              if(i<len&&s.charCodeAt(i)===45){ neg=true; i++; }
              while(i<len){ const c=s.charCodeAt(i); if(c<48||c>57) break; dy=dy*10+(c-48); i++; }
              if(neg) dy=-dy;
              x+=dx; y+=dy;
              if(x<fx0)fx0=x; if(x>fx1)fx1=x; if(y<fy0)fy0=y; if(y>fy1)fy1=y;
            }
            if(i<len&&s.charCodeAt(i)===59) i++;
          }
          const fEnd=i;
          if(fx0>fx1) continue;
          const small=(fx1-fx0)+(fy1-fy0)<smLim;
          const b0=fx0/100, b1=fy0/100, b2=fx1/100, b3=fy1/100;
          const cx=Math.min(G-1,Math.max(0,Math.floor(((b0+b2)/2-DB[0])/CW)));
          const cy=Math.min(G-1,Math.max(0,Math.floor(((b1+b3)/2-DB[1])/CH)));
          const id=cy*G+cx;
          let c=m[id]; if(!c) c=m[id]={id,sp:[],bytes:0,bb:[1e9,1e9,-1e9,-1e9]};
          c.sp.push(fStart, small?-fEnd:fEnd); c.bytes+=(fEnd-fStart);
          if(b0<c.bb[0])c.bb[0]=b0; if(b1<c.bb[1])c.bb[1]=b1; if(b2>c.bb[2])c.bb[2]=b2; if(b3>c.bb[3])c.bb[3]=b3;
        }
        CELLS[k]=Object.values(m).map(c=>({id:c.id,sp:Int32Array.from(c.sp),bytes:c.bytes,bb:c.bb}));
      }
      return DB;
    }

    function buildPath(k,cell,coarse){
      const s=RAW[k], sp=cell.sp, closed=!!CL[k], p=new Path2D();
      for(let j=0;j<sp.length;j+=2){
        const rawEnd=sp[j+1], small=rawEnd<0;
        if(coarse&&small) continue;
        let i=sp[j]; const end=small?-rawEnd:rawEnd;
        while(i<end){
          let neg=false, x=0;
          if(s.charCodeAt(i)===45){ neg=true; i++; }
          while(i<end){ const c=s.charCodeAt(i); if(c<48||c>57) break; x=x*10+(c-48); i++; }
          if(neg) x=-x;
          if(i<end&&s.charCodeAt(i)===44) i++;
          neg=false; let y=0;
          if(i<end&&s.charCodeAt(i)===45){ neg=true; i++; }
          while(i<end){ const c=s.charCodeAt(i); if(c<48||c>57) break; y=y*10+(c-48); i++; }
          if(neg) y=-y;
          p.moveTo(x*0.01,y*0.01);
          let lx=x, ly=y;
          while(i<end&&s.charCodeAt(i)===44){
            i++;
            neg=false; let dx=0;
            if(i<end&&s.charCodeAt(i)===45){ neg=true; i++; }
            while(i<end){ const c=s.charCodeAt(i); if(c<48||c>57) break; dx=dx*10+(c-48); i++; }
            if(neg) dx=-dx;
            if(i<end&&s.charCodeAt(i)===44) i++;
            neg=false; let dy=0;
            if(i<end&&s.charCodeAt(i)===45){ neg=true; i++; }
            while(i<end){ const c=s.charCodeAt(i); if(c<48||c>57) break; dy=dy*10+(c-48); i++; }
            if(neg) dy=-dy;
            x+=dx; y+=dy;
            const isLast=(i>=end||s.charCodeAt(i)===59);
            if(!coarse||Math.abs(x-lx)+Math.abs(y-ly)>=TOL||isLast){
              p.lineTo(x*0.01,y*0.01); lx=x; ly=y;
            }
          }
          if(closed) p.closePath();
          if(i<end&&s.charCodeAt(i)===59) i++;
        }
      }
      return p;
    }

    function getPath(k,cell,coarse){
      const key=k+":"+cell.id+":"+(coarse?1:0);
      let e=CACHE.get(key);
      if(e){ CACHE.delete(key); CACHE.set(key,e); return e.p; }
      const p=buildPath(k,cell,coarse);
      const cost=coarse?Math.max(64,cell.bytes>>2):Math.max(64,cell.bytes);
      CACHE.set(key,{p,cost}); cacheCost+=cost;
      while(cacheCost>MAX_COST&&CACHE.size>1){
        const fk=CACHE.keys().next().value;
        cacheCost-=CACHE.get(fk).cost; CACHE.delete(fk);
      }
      return p;
    }

    const hit=(bb,R,pad)=>bb[2]+pad>=R[0] && bb[0]-pad<=R[0]+R[2] && bb[3]+pad>=R[1] && bb[1]-pad<=R[1]+R[3];
    /* everything but the place names, into a W x H context covering w.R */
    function paint(c,W,H,w,col){
      const R=w.R, ps=w.ps, mz=w.mz;
      c.setTransform(1,0,0,1,0,0); c.fillStyle=col.plain; c.fillRect(0,0,W,H);
      c.setTransform(W/R[2],0,0,H/R[3],-R[0]*W/R[2],-R[1]*H/R[3]);
      c.lineCap="round"; c.lineJoin="round";
      const pad=6*mz, coarse=ps<5;
      const each=(k,fn)=>{ const list=CELLS[k]; if(!list) return;
        for(let i=0;i<list.length;i++){ const o=list[i]; if(hit(o.bb,R,pad)) fn(getPath(k,o,coarse)); } };
      const merged=k=>{ const p=new Path2D(); each(k,q=>p.addPath(q)); return p; };
      const fill=(k,color,a)=>{ c.fillStyle=color; c.globalAlpha=a||1; if(a&&a<1) c.fill(merged(k)); else each(k,p=>c.fill(p)); c.globalAlpha=1; };
      const stroke=(k,color,wd,a,dash)=>{ c.strokeStyle=color; c.lineWidth=wd*mz; c.globalAlpha=a||1; c.setLineDash(dash?dash.map(x=>x*mz):[]);
        if(a&&a<1) c.stroke(merged(k)); else each(k,p=>c.stroke(p)); c.globalAlpha=1; c.setLineDash([]); };
      const band=w.band;
      fill("W",col.wood); fill("V",col.vine); fill("U",col.built); fill("A",col.water,.85);
      if(band>=1) stroke("S2",col.water,.8,.8);
      stroke("S1",col.water,1.6);
      const roads=[["R4",1.4,.75,2],["R3",1.9,1.1,1],["R2",2.6,1.6,0],["R1",3.4,2.2,0]].filter(r=>band>=r[3]);
      roads.forEach(r=>stroke(r[0],col.roadc,r[1]));
      stroke("T",col.rail,1.1,.7,[5,2.5]);
      roads.forEach(r=>stroke(r[0],col.road,r[2]));
    }
    return {init,paint,trim,raw:()=>RAW};
  }
  const WORKER_SRC=`const core=(${CORE.toString()})();
self.onmessage=e=>{ const m=e.data;
  try{
    if(m.t==="init"){ const DB=core.init(m.L,m.lowMem); self.postMessage({t:"ready",DB}); return; }
    if(m.t==="trim"){ core.trim(); return; }
    if(m.t==="raw"){ self.postMessage({t:"raw",L:core.raw()}); return; }
    if(m.t==="paint"){ const t0=performance.now(), oc=new OffscreenCanvas(m.W,m.H); core.paint(oc.getContext("2d"),m.W,m.H,m.w,m.col);
      const bm=oc.transferToImageBitmap(); oc.width=0; oc.height=0;
      self.postMessage({t:"done",id:m.id,part:m.part,bm,ms:performance.now()-t0},[bm]); }
  }catch(err){ self.postMessage({t:"fail",id:m.id,msg:String(err&&err.message||err)}); } };`;

  /* place names the atlas does not already letter (drawn on the page, in the page's font), pre-bucketed by class */
  let PL=null;
  function places(){ if(PL) return PL;
    const own={}; try{ mapSites.forEach(m=>{ own[F(m.n)]=1; own[F(m.n.replace(" & Flagey-Échezeaux",""))]=1; }); (typeof TOWNS!=="undefined"?TOWNS:[]).forEach(t=>own[F(t[2])]=1); }catch(e){}
    const b=[[],[],[],[]];
    OSMB.P.forEach(p=>{ if(!own[F(p[0])]&&b[p[1]]) b[p[1]].push(p); });
    return PL=b; }

  /* ---- device memory profile ---- */
  let lowMem=false;
  try{ lowMem=matchMedia("(pointer:coarse)").matches||(navigator.deviceMemory>0&&navigator.deviceMemory<=4); }catch(e){}
  const DPR_CAP=lowMem?2:3;
  const REST_M=lowMem?0.18:0.30, QUICK_M=lowMem?0.08:0.12, LAB_M=lowMem?0.06:0.10;
  const MAXA_OV=lowMem?1.6e6:9e6, MAXD_OV=lowMem?1600:4096;
  const MAXA_DET=lowMem?2.5e6:9e6, MAXD_DET=lowMem?2048:4096;
  const MAXA_LAB=lowMem?1.5e6:4e6, MAXD_LAB=lowMem?2048:4096;

  /* ---- the page side ---- */
  const box=svgMap.parentNode;               /* .mapbox: position:relative, overflow:hidden */
  /* OVC: the whole base map at the overview's scale, always at the bottom, so any view (and any
     zoom out) has ground under it. BUF: canvases for closer views; unused buffers are released
     immediately (width=0, height=0) so hidden backing stores do not linger. LBLC: one lightweight
     viewport-sized transparent canvas for town names above OVC/BUF (eliminates full-size BARE copies). */
  const mk=()=>{ const c=document.createElement("canvas"); c.className="osmcv"; c.setAttribute("aria-hidden","true"); c.style.display="none"; c.width=0; c.height=0; box.insertBefore(c,svgMap); return c; };
  const OVC=mk(), BUF=(lowMem?[0,1]:[0,1,2]).map(mk), LBLC=mk();
  LBLC.classList.add("osmlab");
  box.classList.add("osmc"); svgMap.classList.add("osmc");
  function release(cv){ if(!cv) return; cv.style.display="none"; if(cv.width||cv.height){ cv.width=0; cv.height=0; } }

  let SB=null;                               /* the SVG's box inside .mapbox, kept up to date by a ResizeObserver */
  const measure=()=>{ const r=svgMap.getBoundingClientRect(), q=box.getBoundingClientRect();
    SB={x:r.left-q.left-box.clientLeft, y:r.top-q.top-box.clientTop, w:r.width, h:r.height}; };
  let DB=null, ovShown=true, cur=null, under=null, ov=null, lab=null, animating=false, suspended=false;
  let COL=null;
  function colours(){ if(COL) return COL; const cs=getComputedStyle(svgMap), g=n=>cs.getPropertyValue(n).trim();
    return COL={plain:g("--plain"),wood:g("--o-wood"),vine:g("--o-vine"),built:g("--o-built"),water:g("--k-water"),roadc:g("--k-roadc"),road:g("--k-road"),rail:g("--k-rail"),
      ink2:g("--ink-2"),ink3:g("--ink-3"),font:g("--font-body")||"sans-serif",ts:parseFloat(cs.getPropertyValue("--ts"))||1}; }

  /* workers, or the same code here. Each picture is cut into horizontal strips, one per worker,
     painted side by side on separate processor cores and put back together on the page: two to
     three times faster than one worker on a typical laptop. */
  let workers=[], core=null, ready=false, nReady=0, waiting=false;   /* waiting: the layers are not in yet (CC-044) */
  const ST={paint:[],present:[],shown:0,dropped:0,workers:0,lowMem};
  window.__osmStats=()=>({
    ...ST, suspended, waiting,
    canvasPx:[OVC,...BUF,LBLC].reduce((s,c)=>s+c.width*c.height,0),
    canvasMB:+([OVC,...BUF,LBLC].reduce((s,c)=>s+c.width*c.height*4,0)/1048576).toFixed(2)
  });
  let jobId=0, job=null, queued=null;
  let pendingW=null, gen=0, shownGen=0, ovPending=false, ovWant=null;
  let rescue=null, rescueWk=null;
  function startLocal(){ if(!OSMB.L) return; workers=[]; core=CORE(); DB=core.init(OSMB.L,lowMem); ready=true; }
  function start(){ try{
    if(typeof Worker==="undefined"||typeof OffscreenCanvas==="undefined") throw 0;
    const u=URL.createObjectURL(new Blob([WORKER_SRC],{type:"text/javascript"}));
    /* CC-034: phones/tablets (touch-first) and devices with <=4 GB get one worker; desktop up to three. */
    const N=lowMem?1:Math.max(1,Math.min(3,(navigator.hardwareConcurrency||2)-1)); ST.workers=N;
    for(let i=0;i<N;i++){ const wk=new Worker(u);
      wk.onmessage=e=>{ const m=e.data;
        if(m.t==="ready"){ DB=m.DB; if(++nReady===workers.length){ ready=true;
            /* AG-001: workers now hold the indexed strings; free the main-thread copy (~3-10 MB) */
            try{ OSMB.L=null; }catch(err){}
            if(window.frameElement&&window.frameElement.hidden){ suspended=true; workers.forEach(w=>{ try{ w.postMessage({t:"trim"}); }catch(err){} }); }
            else if(!suspended) refresh(true); } return; }
        if(m.t==="fail"){ fallback(wk); return; }
        if(m.t==="raw"){
          if(core) return;
          if(m.L&&!OSMB.L){ OSMB.L=m.L; toLocal(); return; }
          if(OSMB.L){ toLocal(); return; }
          /* AG-002: worker had no data yet; try the next untried live worker instead of giving up */
          if(wk===rescueWk){ clearTimeout(rescue); rescue=null; rescueWk=null; fallback(wk); }
          return;
        }
        if(m.t==="done"){ ST.paint.push(m.ms);
          if(suspended||!job||m.id!==job.id){ try{ m.bm.close(); }catch(e){} return; }
          job.parts[m.part]=m.bm; if(--job.left) return;
          const j=job; job=null; j.cb(j.parts); pump(); } };
      wk.onerror=()=>{ wk.__dead=1;
        /* AG-002: if the worker currently rescuing raw data dies mid-rescue, fail over immediately */
        if(rescue&&wk===rescueWk){ clearTimeout(rescue); rescue=null; rescueWk=null; }
        fallback(wk); };
      wk.postMessage({t:"init",L:OSMB.L,lowMem}); workers.push(wk); }
    try{ URL.revokeObjectURL(u); }catch(e){}
  }catch(e){ startLocal(); } }
  /* CC-044: called by the last script of the page, once every layer above it has been read in */
  window.__osmData=function(){ if(!waiting) return; waiting=false; const L={};
    document.querySelectorAll("script[data-wa-osm]").forEach(s=>{ const k=s.dataset.waOsm, v=s.textContent; if(k==="P") OSMB.P=JSON.parse(v); else L[k]=v; s.textContent=""; s.remove(); });
    OSMB.L=L; PL=null; start(); if(ready&&!suspended) refresh(true); };
  if(OSMB.late) waiting=true; else start();
  /* paint on the page from now on */
  function toLocal(){ if(core) return; clearTimeout(rescue); rescue=null; rescueWk=null;
    try{ workers.forEach(w=>w.terminate()); }catch(e){} workers=[]; ST.workers=0;
    job=null; queued=null; pendingW=null; ovPending=false; ovWant=null;
    startLocal(); if(!core){ ready=false; return; }   /* no data left to paint from: the overview already on show stays */
    if(!suspended) refresh(true); }
  /* CC-035 + AG-002: a worker failed. AG-001 frees OSMB.L once the workers have it, so before painting on the page
     ask a live untried worker for its copy back (preferring a sibling over the one that errored); if that worker
     dies mid-rescue or returns empty, immediately fail over to the next live worker; 4 s timeout per attempt. */
  function fallback(failedWk){ if(core||rescue||waiting) return;
    const live=OSMB.L?null:(workers.find(w=>!w.__dead&&!w.__rawTried&&w!==failedWk)||workers.find(w=>!w.__dead&&!w.__rawTried));
    if(!live){ toLocal(); return; }
    live.__rawTried=1; rescueWk=live;
    job=null; queued=null; pendingW=null; ovPending=false; ovWant=null;
    rescue=setTimeout(()=>{ rescue=null; rescueWk=null; fallback(live); },4000);
    try{ live.postMessage({t:"raw"}); }catch(e){ clearTimeout(rescue); rescue=null; rescueWk=null; live.__dead=1; fallback(live); } }
  window.__osmFallback=opts=>{
    if(opts&&opts.failFirst&&workers.length>1){ const w0=workers[0]; fallback(); if(rescueWk===w0){ try{ w0.terminate(); }catch(e){} if(w0.onerror) w0.onerror(); } return; }
    fallback();
  };   /* for the checks (F47) */
  /* one picture in the works at a time; a newer request replaces one still waiting */
  function pump(){ if(suspended||!queued||job) return; const q=queued; queued=null; send(q); }
  /* the strips: whole canvas rows, so the pieces meet without a seam */
  function strips(H,n){ const out=[]; let y=0; for(let i=0;i<n;i++){ const h=Math.round(H*(i+1)/n)-y; if(h>0) out.push([y,h]); y+=h; } return out; }
  function send(q){
    if(suspended) return;
    const W=q.W, H=q.H, w=q.w;
    if(core){ const c=document.createElement("canvas"); c.width=W; c.height=H; core.paint(c.getContext("2d"),W,H,w,colours()); q.cb([{src:c,y:0}]); c.width=0; c.height=0; return; }
    if(rescue||!workers.length) return;   /* CC-035: changing over to the page; refresh(true) paints once it has */
    const S=strips(H,H<240?1:workers.length), id=++jobId, col=colours();
    job={id,left:S.length,parts:[],cb:bms=>q.cb(bms.map((bm,i)=>({src:bm,y:S[i][0]})))};
    S.forEach(([y,h],i)=>workers[i].postMessage({t:"paint",id,part:i,W,H:h,w:{R:[w.R[0],w.R[1]+y/w.ps,w.R[2],h/w.ps],ps:w.ps,mz:w.mz,band:w.band},col}));
  }
  function request(w,cb){
    if(suspended) return;
    const W=Math.max(1,Math.round(w.R[2]*w.ps)), H=Math.max(1,Math.round(w.R[3]*w.ps));
    /* trim the painted area to whole canvas pixels, so the canvas maps 1:1 onto screen pixels */
    w.R=[w.R[0],w.R[1],W/w.ps,H/w.ps];
    const q={w,W,H,cb};
    if(core){ send(q); return; }
    if(job){ queued=q; return; }
    send(q);
  }
  /* copy a finished bare map picture onto a canvas on show */
  function present(cv,src,w,W,H){
    const t0=performance.now();
    if(cv.width!==W) cv.width=W; if(cv.height!==H) cv.height=H;
    cv.style.width=(w.R[2]*w.sc)+"px"; cv.style.height=(w.R[3]*w.sc)+"px";
    const c=cv.getContext("2d"); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,W,H);
    src.forEach(p=>{ c.drawImage(p.src,0,p.y); try{ if(p.src.close) p.src.close(); }catch(e){} });
    ST.present.push(performance.now()-t0);
  }
  /* draw base-map town names on the single lightweight viewport-sized overlay canvas LBLC */
  function paintLabels(){
    if(suspended||!ready||!DB) return;
    if(!SB) measure(); if(!(SB.w>4&&SB.h>4)) return;
    const w=want(null,LAB_M,MAXA_LAB,MAXD_LAB);
    if(!w||!w.R){ release(LBLC); lab=null; return; }
    const W=Math.max(1,Math.round(w.R[2]*w.ps)), H=Math.max(1,Math.round(w.R[3]*w.ps));
    w.R=[w.R[0],w.R[1],W/w.ps,H/w.ps];
    if(LBLC.width!==W) LBLC.width=W; if(LBLC.height!==H) LBLC.height=H;
    LBLC.style.width=(w.R[2]*w.sc)+"px"; LBLC.style.height=(w.R[3]*w.sc)+"px";
    const c=LBLC.getContext("2d"); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,W,H);
    labels(c,W,H,w);
    LBLC.style.display="";
    lab={cv:LBLC,R:w.R,ps:w.ps,sc:w.sc,mz:w.mz,band:w.band};
    place();
  }
  /* letter the town names again (after the page labels changed) */
  window.__osmReletter=function(){ paintLabels(); };
  function labels(c,W,H,w){
    const R=w.R, mz=w.mz, band=w.band, col=colours(), pad=6*mz;
    c.setTransform(W/R[2],0,0,H/R[3],-R[0]*W/R[2],-R[1]*H/R[3]);
    c.lineJoin="round";
    const SZ=[[12,3,"600 ",col.ink2],[10.5,2.6,"",col.ink3],[9.5,2.4,"",col.ink3],[8.5,2.2,"italic ",col.ink3]];
    c.textAlign="center"; c.textBaseline="alphabetic"; c.strokeStyle=col.plain;
    const lim=[1,1,band>=1?1:0,band>=2?1:0];
    /* v37: never letter a town under a page label on show (labels.js hands their boxes, map units) */
    const drawn=[]; try{ if(window.__labAvoid) window.__labAvoid().forEach(b=>drawn.push([b[0]-pad*0.3,b[1]-pad*0.3,b[2]+pad*0.3,b[3]+pad*0.3])); }catch(e){}
    const buckets=places();
    for(let cls=0;cls<4;cls++){ if(!lim[cls]) continue; const s=SZ[cls], list=buckets[cls]; if(!list.length) continue;
      c.font=s[2]+(s[0]*mz*col.ts)+"px "+col.font; c.lineWidth=s[1]*mz; c.fillStyle=s[3];
      const half=s[0]*mz*col.ts*6;
      const fh=s[0]*mz*col.ts, gap=fh*0.25;
      for(let i=0;i<list.length;i++){ const p=list[i], x=p[2], y=p[3];
        if(x+half<R[0]||x-half>R[0]+R[2]||y<R[1]-pad||y-s[0]*mz>R[1]+R[3]) continue;
        /* v34: skip a name that would overlap one already drawn (bigger places are drawn first) */
        const tw=c.measureText(p[0]).width/2+gap, bx=[x-tw,y-fh-gap,x+tw,y+gap*1.6];
        if(drawn.some(d=>bx[0]<d[2]&&bx[2]>d[0]&&bx[1]<d[3]&&bx[3]>d[1])) continue; drawn.push(bx);
        c.strokeText(p[0],x,y); c.fillText(p[0],x,y); } }
  }

  /* m: the margin painted round the view, as a share of it on each side. */
  function want(v0,m,maxA,maxD){
    if(!DB) return null;
    if(!SB) measure(); if(!(SB.w>4&&SB.h>4)) return null;
    const v=v0||vbCur, sc=Math.min(SB.w/v[2],SB.h/v[3]);
    const vw=SB.w/sc, vh=SB.h/sc, vx=v[0]+v[2]/2-vw/2, vy=v[1]+v[3]/2-vh/2;   /* what "meet" actually shows */
    const vis=[vx,vy,vw,vh];
    m=m==null?REST_M:m; let R=[vx-vw*m, vy-vh*m, vw*(1+2*m), vh*(1+2*m)];
    const x0=Math.max(R[0],DB[0]-2), y0=Math.max(R[1],DB[1]-2), x1=Math.min(R[0]+R[2],DB[2]+2), y1=Math.min(R[1]+R[3],DB[3]+2);
    if(x1<=x0||y1<=y0) return {vis,R:null};
    R=[x0,y0,x1-x0,y1-y0];
    const dpr=Math.min(DPR_CAP,window.devicePixelRatio||1);
    let ps=sc*dpr; const MA=maxA||MAXA_DET, MD=maxD||MAXD_DET;
    ps=Math.min(ps, Math.sqrt(MA/(R[2]*R[3])), MD/R[2], MD/R[3]);
    const mz=v[2]/VBW, band=v[2]<VBW*ZC?2:(v[2]<VBW*ZM?1:0);
    return {vis,R,ps,sc,mz,band,dpr,m};
  }
  function inside(a,b){ return a[0]>=b[0]-0.5 && a[1]>=b[1]-0.5 && a[0]+a[2]<=b[0]+b[2]+0.5 && a[1]+a[3]<=b[1]+b[3]+0.5; }
  /* tol: how far the painted scale may drift before a repaint: 2% at rest, 8% mid-gesture. */
  function stale(w,tol,ref){
    tol=tol||1.02; ref=ref||cur;
    if(!w) return false; if(!ref) return true; if(!w.R) return false;
    if(w.band!==ref.band) return true;
    const vc=[Math.max(w.vis[0],DB[0]),Math.max(w.vis[1],DB[1])]; const vis=[vc[0],vc[1],Math.min(w.vis[0]+w.vis[2],DB[2])-vc[0],Math.min(w.vis[1]+w.vis[3],DB[3])-vc[1]];
    if(vis[2]>0&&vis[3]>0&&!inside(vis,ref.R)) return true;
    const q=w.ps/ref.ps; if(q>tol||q<1/tol) return true;
    return false;
  }
  /* move the painted canvases to where the current view puts them: a transform only */
  function place(){
    if(!SB) return;
    const v=vbCur, sc=Math.min(SB.w/v[2],SB.h/v[3]);
    [ov,cur,under,lab].forEach(L=>{ if(!L) return;
      const X=SB.x+(SB.w-v[2]*sc)/2+(L.R[0]-v[0])*sc, Y=SB.y+(SB.h-v[3]*sc)/2+(L.R[1]-v[1])*sc;
      const k=sc/L.sc, dp=window.devicePixelRatio||1;
      /* at rest (scale 1) snap to whole screen pixels: a half-pixel offset resamples, and blurs, the whole picture */
      if(Math.abs(k-1)<2e-4) L.cv.style.transform=`translate(${Math.round(X*dp)/dp}px,${Math.round(Y*dp)/dp}px)`;
      else L.cv.style.transform=`translate(${X.toFixed(2)}px,${Y.toFixed(2)}px) scale(${k.toFixed(5)})`; });
    /* the overview picture is only shown where a closer one does not cover the view: a big
       canvas scaled up under another costs the compositor on every frame */
    if(ov){ const vw=SB.w/sc, vh=SB.h/sc, vis=[v[0]+v[2]/2-vw/2, v[1]+v[3]/2-vh/2, vw, vh];
      const need=!cur || !inside(vis,cur.R);
      if(need!==ovShown){ ovShown=need; OVC.style.display=need?"":"none"; } }
  }
  /* the newest picture asked for: requests older than it are dropped when they arrive */
  function paintOV(){
    const sc=Math.min(SB.w/HOME[2],SB.h/HOME[3]), dpr=Math.min(DPR_CAP,window.devicePixelRatio||1);
    const R=[DB[0]-2,DB[1]-2,DB[2]-DB[0]+4,DB[3]-DB[1]+4];
    const ps=Math.min(sc*dpr, Math.sqrt(MAXA_OV/(R[2]*R[3])), MAXD_OV/R[2], MAXD_OV/R[3]);
    const w={R,ps,sc,mz:HOME[2]/VBW,band:0};
    ovPending=true; ovWant=w;
    request(w,src=>{
      ovPending=false; ovWant=null;
      if(suspended){ src.forEach(p=>{ try{ p.src.close&&p.src.close(); }catch(e){} }); return; }
      present(OVC,src,w,Math.round(w.R[2]*ps),Math.round(w.R[3]*ps));
      ov={cv:OVC,R:w.R,ps,sc,band:0,hsc:sc}; OVC.style.display=""; ovShown=true; place(); paintLabels();
    });
  }
  /* the overview picture is enough while the view needs no more detail than it holds (including in-flight OVC) */
  const ovDoes=w=>{ const ref=ov||(ovPending?ovWant:null); return !!(ref && w.band===0 && w.ps<=ref.ps*1.02); };
  function dropDetail(){ BUF.forEach(release); cur=null; under=null; pendingW=null; }
  function spare(){ return BUF.find(c=>(!cur||c!==cur.cv)&&(!under||c!==under.cv))||BUF[0]; }
  /* paint w; keepUnder: leave the current picture showing beneath it (animated moves) */
  function paintDetail(w,keepUnder){
    const my=++gen; pendingW=w;
    request(w,src=>{
      /* a newer picture is already on show: this one is out of date. One still being painted is
         not a reason to wait: during a long zoom a new picture is always in the works, and
         showing each as it lands is what keeps the map sharpening as it moves. */
      if(suspended||my<shownGen){ ST.dropped++; src.forEach(p=>{ try{ p.src.close&&p.src.close(); }catch(e){} }); return; }
      shownGen=my; ST.shown++;
      if(my===gen) pendingW=null;
      const cv=spare(); present(cv,src,w,Math.round(w.R[2]*w.ps),Math.round(w.R[3]*w.ps));
      const old=cur;
      cur={cv,R:w.R,ps:w.ps,sc:w.sc,band:w.band,m:w.m};
      if(keepUnder&&old&&old.cv!==cv){ under=old; const top=(under.ps>cur.ps)?under.cv:cv; box.insertBefore(top,LBLC); }
      else { under=null; box.insertBefore(cv,LBLC); }
      cv.style.display="";
      /* AG-001: immediately release any unused detail buffers so hidden backing stores free RAM */
      BUF.forEach(c=>{ if(c!==cv&&(!under||c!==under.cv)) release(c); });
      place();
      paintLabels();
      if(!animating&&!keepUnder) later(90);   /* check once more: the view may have moved on while it painted */
    });
  }
  function refresh(force,tol,quick){
    if(!ready||suspended) return;
    if(!quick||!SB) measure(); if(!(SB.w>4&&SB.h>4)) return;   /* quick: mid-gesture, the box size kept by the ResizeObserver will do (measuring forces a layout every frame) */
    if(force||((!ov||Math.abs(Math.min(SB.w/HOME[2],SB.h/HOME[3])/ov.hsc-1)>0.25)&&!ovPending)){ if(force) COL=null; paintOV(); }
    const w=want(null,quick?QUICK_M:REST_M); if(!w||!w.R) return;
    if(ovDoes(w)){ dropDetail(); place(); if(!quick) paintLabels(); return; }
    if(!force && !stale(w,tol) && (quick||!cur||cur.m>=REST_M)) return;
    if(!force && pendingW && !stale(w,tol,pendingW)) return;   /* what is being painted already fits */
    paintDetail(w,false);
  }
  /* before an animated move (a region or village picked): paint where the map is going, and
     keep the current picture underneath for the ground the new one does not cover. The
     sharper of the two goes on top, so a zoom in ends crisp and a zoom out starts crisp. */
  function prepaint(to){
    if(!ready||suspended) return;
    if(!SB) measure(); if(!(SB.w>4&&SB.h>4)) return;
    const w=want(to); if(!w||!w.R) return;
    if(ovDoes(w)) return;                    /* zooming out to the overview: it is already there */
    if(cur && w.band===cur.band && inside(w.R,cur.R) && w.ps/cur.ps<1.3 && w.ps/cur.ps>0.72) return;
    paintDetail(w,true);
  }
  /* AG-001: suspend/resume hooks called by the tab shell on tab switch and on page visibility change */
  window.__osmSuspend=function(){
    if(suspended) return; suspended=true;
    clearTimeout(t); job=null; queued=null; pendingW=null; ovPending=false; ovWant=null;
    release(OVC); BUF.forEach(release); release(LBLC);
    ov=null; cur=null; under=null; lab=null; ovShown=false;
    if(core&&core.trim) core.trim();
    workers.forEach(w=>{ try{ w.postMessage({t:"trim"}); }catch(e){} });
  };
  window.__osmResume=function(){
    if(!suspended) return; suspended=false;
    if(!ready) return;
    measure(); if(SB&&SB.w>4&&SB.h>4) refresh(true);
  };
  const onVis=()=>{ if(document.visibilityState==="hidden") window.__osmSuspend();
    else if(!window.frameElement||!window.frameElement.hidden) window.__osmResume(); };
  document.addEventListener("visibilitychange",onVis);
  window.addEventListener("pagehide",()=>{
    try{ clearTimeout(rescue); rescue=null; rescueWk=null; }catch(e){}
    try{ document.removeEventListener("visibilitychange",onVis); }catch(e){}
    try{ window.__osmSuspend(); }catch(e){}
    try{ workers.forEach(w=>w.terminate()); workers=[]; }catch(e){}
  },{once:true});

  window.__osmRefresh=f=>refresh(f); window.__osmCur=()=>cur; window.__osmMode=()=>core?"page":workers.length+" workers";
  let t=null;
  const later=(ms)=>{ clearTimeout(t); if(suspended) return; t=setTimeout(()=>{
    if(suspended) return;
    /* not while a finger or the mouse is still on the map */
    try{ if(animating||(typeof drag!=="undefined"&&drag)||(typeof pinch!=="undefined"&&pinch)){ later(ms); return; } }catch(e){}
    if(under){ release(under.cv); under=null; }
    if(cur){ const w=want(); if(w&&ovDoes(w)) dropDetail(); }
    const mz=vbCur[2]/VBW; if(Math.abs(mz/mzSet-1)>1e-4) setMz(mz);
    refresh();
    paintLabels(); },ms); };
  /* applyVB, as the page has it, except that the line-width variable --mz is only rewritten
     when the zoom has moved more than 5% since it was last set (and exactly once the view
     settles). Rewriting it restyles every element of the map, which halved the frame rate of
     a zoom; between updates the lines simply scale with the map by a few per cent. */
  let mzSet=0;
  const setMz=mz=>{ mzSet=mz; svgMap.style.setProperty("--mz",mz.toFixed(4)); };
  /* v36: OSMB.C is the box the base-map data fills. Every view is kept inside it, for the map
     box's real shape: a zoom-out stops before the view would be wider or taller than the data,
     and a pan stops at its edge, so no blank ground ever shows. The view is changed in place,
     so vbCur (often the same array) follows. */
  const CV=OSMB.C||null;
  const fitCover=v=>{ if(!CV) return v; if(!SB||!SB.w) measure(); const asp=(SB&&SB.w&&SB.h)?SB.w/SB.h:v[2]/v[3];
    let vw=Math.max(v[2],v[3]*asp), vh=Math.max(v[3],v[2]/asp);
    const s=Math.min(1,(CV[2]-CV[0])/vw,(CV[3]-CV[1])/vh);
    let cx=v[0]+v[2]/2, cy=v[1]+v[3]/2;
    if(s<1){ v[2]*=s; v[3]*=s; vw*=s; vh*=s; }
    cx=Math.max(CV[0]+vw/2,Math.min(CV[2]-vw/2,cx)); cy=Math.max(CV[1]+vh/2,Math.min(CV[3]-vh/2,cy));
    v[0]=cx-v[2]/2; v[1]=cy-v[3]/2; return v; };
  window.__fitCover=fitCover;
  if(typeof window.applyVB==="function") window.applyVB=function(v){
    fitCover(v);
    svgMap.setAttribute("viewBox",v.join(" "));
    const mz=v[2]/VBW; if(!mzSet || Math.abs(mz/mzSet-1)>0.05) setMz(mz);
    svgMap.classList.toggle("zoomed", v[2] < VBW*ZC);
    svgMap.classList.toggle("midz", v[2] >= VBW*ZC && v[2] < VBW*ZM);
    svgMap.classList.toggle("wide", MULTIREG && v[2] >= HOME[2]*0.8);
    place();
    queueLabels();
    later(90);
    /* during a zoom or pan, ask for a sharper picture as soon as this one has stretched by 8%
       (or the view leaves it). With a worker this costs the page nothing; on the page itself
       it is held to one repaint every 200 ms. */
    if(!animating && !suspended && ready && SB){
      if(core){ if(performance.now()-lastLocal>200 && cur){ const q=Math.min(SB.w/v[2],SB.h/v[3])/cur.sc; if(q>1.25||q<0.6||stale(want(),1.25)){ lastLocal=performance.now(); refresh(false,1.25); } } }
      else refresh(false,1.08,true);
    }
  };
  let lastLocal=0;
  /* setVB is the page's animated move, with three changes: the clock starts at the first frame,
     so work done on the click (re-drawing the map for a new filter) no longer swallows the start
     of the move and makes it jump; vbCur follows the move frame by frame, so the base map and a
     gesture that interrupts the move start from where the map really is; and the base map for
     the destination is painted as the move starts (see prepaint). */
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
      if(k<1) vbAnim=requestAnimationFrame(step); else { animating=false; later(40); }
    };
    vbAnim=requestAnimationFrame(step);
  };
  /* a gesture that cancels the move ends it for the base map too */
  window.cancelAnimationFrame=function(id){ if(id===vbAnim) animating=false; return cancelA(id); };
  try{ new ResizeObserver(()=>{ measure(); if(!(SB&&SB.w>4&&SB.h>4)||suspended) return; if(CV&&typeof vbCur!=="undefined"){ try{ applyVB(vbCur); }catch(e){} } place(); later(120); }).observe(svgMap); }catch(e){ window.addEventListener("resize",()=>{ measure(); if(!(SB&&SB.w>4&&SB.h>4)||suspended) return; place(); later(120); }); }
  const theme=()=>{ clearTimeout(t); t=setTimeout(()=>{ COL=null; if(!suspended) refresh(true); },30); };
  try{ matchMedia("(prefers-color-scheme: dark)").addEventListener("change",theme); }catch(e){}
  try{ new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]}); }catch(e){}

  try{ const cap=document.querySelector(".mapbox .approx");
    if(cap&&cap.textContent.indexOf("Overture")<0) cap.insertAdjacentHTML("beforeend",` · base map © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, via Overture Maps`); }catch(e){}
  try{ DRAW=null; renderMap(); }catch(e){}
  if(ready&&!suspended) refresh(true);
})();
/* ===== speed (v11) =====
   plotWines(p) scans every wine in the atlas for each lieu-dit and was called for every plot on
   every render (about half a second per filter click). Its answer never changes for a plot, so
   it is kept. setVB is the page's animated move, with two changes: the clock starts at the first
   frame, so work done on the click (re-drawing the map for the new filter) no longer swallows
   the start of the move and makes it jump; and vbCur follows the move frame by frame, so the
   base map canvas and a gesture that interrupts the move start from where the map really is. */
(function(){
  if(typeof window.plotWines==="function"&&!window.plotWines.__memo){ const pw=window.plotWines, memo=new Map();
    window.plotWines=function(p){ if(!p) return pw.apply(this,arguments); let r=memo.get(p); if(!r){ r=pw.apply(this,arguments); memo.set(p,r); } return r; }; }
})();
