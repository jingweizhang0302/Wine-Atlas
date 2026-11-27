/* Village names (audit/apply20.js). Every spot beside, above and below the village is scored:
   a name must not cover another village's ground (Puligny's name sat on Saint-Aubin's
   climats and Saint-Aubin's on Puligny's, because the side was picked from where the village
   sat in the view), it should sit as close to its own vineyards as it can — measured to the
   classified climats (the village plots where it has none), not to the buffered outline — and
   it drops onto its own ground
   only when no side is free. */
const VCORE={};
function vcore(i){
  if(VCORE[i]) return VCORE[i];
  const pts=[];
  (RBY[i]||[]).forEach(k=>RF[k].rings.forEach(r=>r.forEach(q=>pts.push(q))));
  if(!pts.length) KP.forEach(q=>{ if(q.v===i) q.pts.forEach(z=>pts.push(z)); });
  const e=EXT[i]; if(!pts.length&&e.poly) (e.parts||[e.poly]).forEach(r=>r.forEach(q=>pts.push(q)));
  const step=Math.max(1,Math.floor(pts.length/600));
  return VCORE[i]=pts.filter((q,k)=>k%step===0);
}
function inRing(x,y,r){ let c=false;
  for(let i=0,j=r.length-1;i<r.length;j=i++){ const a=r[i], b=r[j];
    if((a[1]>y)!==(b[1]>y) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) c=!c; }
  return c; }
function placeVillageLabels(){
  const mz=vbCur[2]/VBW, v=vbCur, fs=mz*TS*13.5, NS="http://www.w3.org/2000/svg";
  const lead=svgMap.querySelector("g.vleads"); if(!lead) return; lead.innerHTML="";
  const boxes=[];
  const hit=b=>boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
  const ground=[]; mapSites.forEach((d,i)=>{ const e=EXT[i]; if(!e.poly||e.poly.length<3) return;
    ground.push({i, bb:bbox(e.poly), rings:e.parts||[e.poly]}); });
  /* how many of 15 points across the box lie on another village's ground */
  const onOthers=(bx,i)=>{ const cand=ground.filter(g=>g.i!==i&&g.bb[0]<bx[2]&&g.bb[2]>bx[0]&&g.bb[1]<bx[3]&&g.bb[3]>bx[1]);
    if(!cand.length) return 0; let n=0;
    for(let a=0;a<5;a++) for(let c=0;c<3;c++){ const x=bx[0]+(bx[2]-bx[0])*(a+0.5)/5, y=bx[1]+(bx[3]-bx[1])*(c+0.5)/3;
      if(cand.some(g=>g.rings.some(r=>inRing(x,y,r)))) n++; }
    return n; };
  const gap=(bx,pts)=>{ let m=Infinity; for(const q of pts){ const dx=Math.max(bx[0]-q[0],0,q[0]-bx[2]), dy=Math.max(bx[1]-q[1],0,q[1]-bx[3]); const d=dx*dx+dy*dy; if(d<m) m=d; } return Math.sqrt(m); };
  /* the vineyards' own left and right edge at a height */
  const rowCore=(pts,y,e,b)=>{ let lo=Infinity, hi=-Infinity; for(const q of pts) if(Math.abs(q[1]-y)<fs*0.9){ if(q[0]<lo) lo=q[0]; if(q[0]>hi) hi=q[0]; }
    return lo===Infinity?rowExtent(e,Math.max(b[1],Math.min(b[3],y))):[lo,hi]; };
  const texts=[...svgMap.querySelectorAll("text.vlab")].map(t=>{ const i=+t.dataset.vi; return {t,i,e:EXT[i],d:mapSites[i]}; })
    .sort((a,b)=>(b.d.total||0)-(a.d.total||0));
  texts.forEach(o=>{
    const t=o.t, i=o.i, b=bbox(o.e.poly);
    const inView=b[2]>v[0]&&b[0]<v[0]+v[2]&&b[3]>v[1]&&b[1]<v[1]+v[3];
    t.style.display=inView?"":"none"; if(!inView) return;
    let nw=t.textContent.length*fs*0.56; try{ const w=t.getBBox().width; if(w>0) nw=w*1.04; }catch(e){}
    const core=vcore(i), cb=bbox(core), cy=(cb[1]+cb[3])/2, cx=(cb[0]+cb[2])/2;
    const cands=[];
    for(const dy of [0,-1.3,1.3,-2.6,2.6,-3.9,3.9]) for(const side of [1,-1]){
      const y=cy+dy*fs, ext=rowCore(core,y,o.e,b);
      const x=side>0?ext[1]+fs*0.45:ext[0]-fs*0.45;
      cands.push({x,y,side,dy:Math.abs(dy),anchor:side>0?"start":"end",
        bx:side>0?[x,y-fs*0.85,x+nw,y+fs*0.35]:[x-nw,y-fs*0.85,x,y+fs*0.35]}); }
    for(const s of [-1,1]){ const y=s<0?cb[1]-fs*0.7:cb[3]+fs*1.35;
      cands.push({x:cx,y,side:0,dy:1.3,anchor:"middle",bx:[cx-nw/2,y-fs*0.85,cx+nw/2,y+fs*0.35]}); }
    cands.push({x:cx,y:cy,side:0,dy:0,inside:true,anchor:"middle",bx:[cx-nw/2,cy-fs*0.85,cx+nw/2,cy+fs*0.35]});
    /* a village cut by the edge of the view: also try beside the part that is in view */
    const m=fs*0.5, vis=core.filter(q=>q[0]>v[0]+m&&q[0]<v[0]+v[2]-m&&q[1]>v[1]+m&&q[1]<v[1]+v[3]-m);
    if(vis.length&&vis.length<core.length){ const vb=bbox(vis), vy=(vb[1]+vb[3])/2, vx=(vb[0]+vb[2])/2;
      for(const dy of [0,-1.3,1.3]) for(const side of [1,-1]){ const y=vy+dy*fs, ext=rowCore(vis,y,o.e,b), x=side>0?ext[1]+fs*0.45:ext[0]-fs*0.45;
        cands.push({x,y,side,dy:Math.abs(dy),anchor:side>0?"start":"end",bx:side>0?[x,y-fs*0.85,x+nw,y+fs*0.35]:[x-nw,y-fs*0.85,x,y+fs*0.35]}); }
      for(const sy of [vb[1]-fs*0.7, vb[3]+fs*1.35]) cands.push({x:vx,y:sy,side:0,dy:1.3,anchor:"middle",bx:[vx-nw/2,sy-fs*0.85,vx+nw/2,sy+fs*0.35]}); }
    /* the nearest other village's vineyards, for names that would read as its */
    const others=ground.filter(g=>g.i!==i&&g.bb[0]<b[2]+fs*8&&g.bb[2]>b[0]-fs*8&&g.bb[1]<b[3]+fs*8&&g.bb[3]>b[1]-fs*8).map(g=>vcore(g.i));
    let best=null;
    cands.forEach(c=>{ const bx=c.bx;
      if(bx[0]<v[0]||bx[2]>v[0]+v[2]||bx[1]<v[1]||bx[3]>v[1]+v[3]||hit(bx)) return;
      const oo=onOthers(bx,i), g=gap(bx,core)/fs;
      const og=others.reduce((mm,pts)=>Math.min(mm,gap(bx,pts)/fs),Infinity);
      const sc=oo*10 + g + c.dy*0.25 + (c.inside?4:0) + (og<g?8:0);
      if(!best||sc<best.sc) best=Object.assign({sc},c); });
    /* nowhere to put it without sitting on a neighbour: leave it off rather than mislabel */
    if(!best||best.sc>=30){ t.style.display="none"; return; }
    boxes.push(best.bx);
    t.setAttribute("x",best.x.toFixed(2)); t.setAttribute("y",(best.y+fs*0.35).toFixed(2));
    t.setAttribute("text-anchor",best.anchor);
    /* a leader only when the name had to move well off the village's middle row */
    if(best.side&&best.dy>=2.6){ const ln=document.createElementNS(NS,"path"), r0=rowCore(core,cy,o.e,b);
      ln.setAttribute("d","M"+(best.side>0?r0[1]:r0[0]).toFixed(2)+","+cy.toFixed(2)+"L"+(best.x-best.side*fs*0.2).toFixed(2)+","+best.y.toFixed(2));
      ln.setAttribute("class","leader vleader"); lead.appendChild(ln); }
  });
}
