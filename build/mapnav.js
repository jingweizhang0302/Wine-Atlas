/* ===== Shared map gestures (CC-036) =====
   One set of mouse, trackpad and touch handling for every map in the atlas: the six region tabs
   (through region_core.js), Burgundy and Chablis (through burgundy_nav.js) and the Old World map.
   Inlined at build time before the script that uses it.

   What it settles, for all maps alike:
   - A click may wobble. Until the pointer has moved CLICK px it is a click and the map stays put;
     past that it is a drag, and the drag starts from there without a jump.
   - Wheel and trackpad zoom at one speed everywhere, eased over a few frames, with no single
     event able to jump the map.
   - A Mac trackpad keeps sending scroll events for a second after the fingers lift. Those (and a
     finger resting on the pad) used to cancel the flight to a place just clicked, or drag the map
     off again. After a click or a drag the rest of that scroll is ignored; a new scroll is not.
   - A page scroll that carries the map under the pointer goes on scrolling the page.
   - The second click of a double click does nothing (it used to pick whatever had flown under the
     pointer), and only the main button picks and drags. */
const MAPNAV=(function(){
  const CLICK={mouse:6,pen:8,touch:10}, GAP=160, SETTLE=450;
  const now=()=>performance.now(), at=e=>e.timeStamp||now();      /* when it happened, not when a busy page got to it */

  /* o: get() current [x,y,w,h]; set(v) show a view; min()/max() width limits; stop() cancel a
     flight; click(target,x,y,e); busy(drag,pinch) gesture state changed; end() all fingers up;
     ignore(target) true for controls lying on the map */
  function attach(el,o){
    const pts=new Map(); let start=null, pin=null, moved=false, lastClick=null;
    const toMap=(x,y,v)=>{ v=v||o.get(); const r=el.getBoundingClientRect(), s=Math.min(r.width/v[2],r.height/v[3]);
      return [v[0]+(x-r.left-(r.width-v[2]*s)/2)/s, v[1]+(y-r.top-(r.height-v[3]*s)/2)/s, s]; };
    const lim=w=>Math.max(o.min(),Math.min(o.max(),w));
    function zoomAt(x,y,f){ o.stop(); const v=o.get(), p=toMap(x,y,v), k=lim(v[2]*f)/v[2];
      if(Math.abs(k-1)<1e-6) return;
      const to=q=>[p[0]-(p[0]-v[0])*q,p[1]-(p[1]-v[1])*q,v[2]*q,v[3]*q];
      o.set(to(k));
      /* the page kept the view smaller than asked (edge of the base map): zoom only that far about
         the pointer, so scrolling on at the limit leaves the map still instead of sliding it */
      const got=o.get()[2]/v[2]; if(got<k*.999) o.set(to(got)); }

    /* ---- wheel and trackpad ---- */
    let pend=0, raf=0, wx=0, wy=0, last=-1e9, mag=0, held=null, outside=-1e9;
    const calm=()=>{ try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } };
    function step(){ raf=0; const d=Math.abs(pend)<.004||calm()?pend:pend*.4; pend-=d;
      if(d) zoomAt(wx,wy,Math.exp(d)); if(pend) raf=requestAnimationFrame(step); }
    /* let go of the scroll in progress */
    function hold(t){ pend=0; t=t||now(); held={stream:t-last<GAP,until:t+SETTLE,sum:0}; }
    /* markers and buttons laid over the map count as the map, not as the page around it */
    const zone=el.ownerSVGElement===null?el.parentElement||el:el;
    window.addEventListener("wheel",e=>{ if(!zone.contains(e.target)) outside=at(e); },{capture:true,passive:true});
    el.addEventListener("wheel",e=>{
      if(o.ignore&&o.ignore(e.target)) return;
      const t=at(e);
      if(!e.ctrlKey&&t-outside<GAP){ outside=t; return; }        /* the page is being scrolled past the map */
      e.preventDefault();
      const px=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1), m=Math.abs(px)*(e.ctrlKey?6:1);
      /* a new scroll: after a pause, or a clear push where the old one was dying away. What still
         shrinks after a short gap is the old one, arriving late */
      const gap=t-last, fresh=gap>=400||(gap>=GAP&&(m>mag||m>=60))||(m>=16&&m>mag*2); last=t; mag=m;
      if(pts.size||!px) return;
      if(held){
        if(held.stream&&!fresh) return;
        held.stream=false;
        if(t<held.until&&(held.sum+=m)<40) return;
        held=null; }
      const top=e.ctrlKey?.3:.22;
      pend=Math.max(-.9,Math.min(.9,pend+Math.max(-top,Math.min(top,px*(e.ctrlKey?.01:.0017)))));
      wx=e.clientX; wy=e.clientY;
      if(!raf) raf=requestAnimationFrame(step);
    },{passive:false});

    /* ---- press, drag and pinch ---- */
    const mid=()=>{ const p=[...pts.values()]; return {d:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),x:(p[0][0]+p[1][0])/2,y:(p[0][1]+p[1][1])/2}; };
    const busy=()=>o.busy&&o.busy(moved&&pts.size===1,!!pin);
    const anchor=(x,y)=>{ start.x=x; start.y=y; start.v=o.get().slice(); start.r=el.getBoundingClientRect(); };
    el.addEventListener("pointerdown",e=>{
      if(o.ignore&&o.ignore(e.target)) return;
      if(e.pointerType==="mouse"&&(e.button!==0||e.ctrlKey)) return;
      if(pts.size>=2) return;
      e.preventDefault();                                        /* no text selection, no focus ring on a vineyard */
      { const f=document.activeElement; if(f&&/^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName)) f.blur(); }
      pts.set(e.pointerId,[e.clientX,e.clientY]); try{ el.setPointerCapture(e.pointerId); }catch(_){}
      hold(at(e));
      if(pts.size===1){ moved=false; start={t:e.target,x0:e.clientX,y0:e.clientY,slop:CLICK[e.pointerType]||CLICK.mouse}; }
      else { moved=true; o.stop(); pin=mid(); }
      busy(); });
    function release(e,ok){
      if(!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId); try{ el.releasePointerCapture(e.pointerId); }catch(_){}
      pin=null;
      if(pts.size===1){ const p=[...pts.values()][0]; anchor(p[0],p[1]); busy(); return; }
      busy();
      const was=start, drag=moved; start=null; moved=false; hold(at(e));
      if(ok&&!drag&&was){ const t=now(), x=was.x0, y=was.y0;
        const twice=lastClick&&t-lastClick.t<380&&Math.hypot(x-lastClick.x,y-lastClick.y)<10; lastClick={t,x,y};
        if(!twice) o.click(was.t,x,y,e); }
      if(o.end) o.end(); }
    el.addEventListener("pointermove",e=>{
      const p=pts.get(e.pointerId); if(!p) return;
      if(e.pointerType==="mouse"&&!(e.buttons&1)){ release(e,false); return; }   /* let go outside the window */
      p[0]=e.clientX; p[1]=e.clientY;
      if(pin&&pts.size===2){ const q=mid(), a=toMap(pin.x,pin.y), v=o.get(), k=q.d>1&&pin.d>1?lim(v[2]*pin.d/q.d)/v[2]:1, s=a[2]/k;
        const r=el.getBoundingClientRect(), w=v[2]*k, h=v[3]*k;
        o.set([a[0]-(q.x-r.left-(r.width-w*s)/2)/s,a[1]-(q.y-r.top-(r.height-h*s)/2)/s,w,h]); pin=q; return; }
      if(!start) return;
      if(!moved){ if(Math.hypot(e.clientX-start.x0,e.clientY-start.y0)<=start.slop) return;
        moved=true; o.stop(); anchor(e.clientX,e.clientY); busy(); return; }
      const v=start.v, s=Math.min(start.r.width/v[2],start.r.height/v[3]);
      o.set([v[0]-(e.clientX-start.x)/s,v[1]-(e.clientY-start.y)/s,v[2],v[3]]); });
    el.addEventListener("pointerup",e=>release(e,true));
    el.addEventListener("pointercancel",e=>release(e,false));
    el.addEventListener("dragstart",e=>e.preventDefault());
    /* a page or sheet around the frame must not scroll along with a finger on the map */
    el.addEventListener("touchmove",e=>{ if(pts.size&&e.cancelable) e.preventDefault(); },{passive:false});
    MAPNAV.hold=hold;      /* for clicks on something laid over the map, such as the cellar markers: they start a flight too */
    return {zoomAt,toMap,hold,down:()=>pts.size>0};
  }

  /* the thing nearest (x,y) within R px that fit(element) accepts, looking outwards in rings */
  function near(el,x,y,R,fit){
    for(let r=3;r<=R;r+=3){ const n=r<7?8:12;
      for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, t=document.elementFromPoint(x+Math.cos(a)*r,y+Math.sin(a)*r);
        if(t&&el.contains(t)){ const q=fit(t); if(q) return q; } } }
    return null; }
  return {attach,near,CLICK};
})();
