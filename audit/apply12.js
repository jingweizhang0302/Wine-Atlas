/* Climat names no longer pile on top of one another. Each pass places names in priority
   order (grands crus, then higher standing, then larger plots) and refuses any that would
   collide with one already placed. A name too long for its plot, or blocked, is moved out
   to the side on a leader line, toward the outside of its village; if no clear spot is
   found it waits for a closer zoom. Runs after apply11.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`function labelPass(){
  const mz=vbCur[2]/VBW;
  svgMap.querySelectorAll(".clab").forEach(t=>{
    t.classList.toggle("nofit", (+t.dataset.w) < (+t.dataset.fit)*mz*LABEL_FIT);
  });
}`,
`function labelPass(){
  const mz=vbCur[2]/VBW, NS="http://www.w3.org/2000/svg";
  let lead=svgMap.querySelector("g.cleads");
  if(!lead){ lead=document.createElementNS(NS,"g"); lead.setAttribute("class","cleads"); }
  lead.innerHTML="";
  const texts=[...svgMap.querySelectorAll("text.clab")];
  texts.forEach(t=>{ if(t.dataset.ox===undefined){ t.dataset.ox=t.getAttribute("x"); t.dataset.oy=t.getAttribute("y"); }
    t.setAttribute("x",t.dataset.ox); t.setAttribute("y",t.dataset.oy); t.setAttribute("text-anchor","middle"); });
  if(vbCur[2]>=VBW*0.11){ texts.forEach(t=>t.classList.add("nofit")); return; }
  const v=vbCur, pad=v[2]*0.02;
  const inView=t=>{ const x=+t.dataset.ox, y=+t.dataset.oy; return x>v[0]-pad&&x<v[0]+v[2]+pad&&y>v[1]-pad&&y<v[1]+v[3]+pad; };
  const items=texts.filter(t=>{ const ok=inView(t); if(!ok) t.classList.add("nofit"); return ok; }).map(t=>{
    const ri=+t.dataset.ri, f=RF[ri], g=f.r==="g", fs=mz*(g?13:11);
    const rk=featRank(f); const ex=EXT[f.v]&&EXT[f.v].poly?cen(EXT[f.v].poly):[+t.dataset.ox,+t.dataset.oy];
    return {t,ri,g,fs,x:+t.dataset.ox,y:+t.dataset.oy,w:+t.dataset.w,nw:(+t.dataset.fit)*mz*(g?1.12:1.18),
      pri:(g?100:0)+(rk?rk.t*10:0)+Math.min(9,+t.dataset.w), side:(+t.dataset.ox)<ex[0]?-1:1};
  }).sort((a,b)=>b.pri-a.pri);
  const boxes=[]; let leads=0; const LEADMAX=16;
  /* plot fills in view, for keeping leader names off the vineyards */
  const cells=[...svgMap.querySelectorAll("g.cellg .cellp")].map(pth=>({pth,b:pth.getBBox()}))
    .filter(c=>c.b.x<v[0]+v[2]&&c.b.x+c.b.width>v[0]&&c.b.y<v[1]+v[3]&&c.b.y+c.b.height>v[1]);
  const SP=svgMap.createSVGPoint();
  const onPlots=b=>{ const pts=[[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]],[(b[0]+b[2])/2,(b[1]+b[3])/2],[(b[0]*3+b[2])/4,(b[1]+b[3])/2],[(b[0]+b[2]*3)/4,(b[1]+b[3])/2]];
    return cells.some(c=>!(c.b.x>b[2]||c.b.x+c.b.width<b[0]||c.b.y>b[3]||c.b.y+c.b.height<b[1])
      && pts.some(p=>{ SP.x=p[0]; SP.y=p[1]; return c.pth.isPointInFill(SP); })); };
  const hit=b=>boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
  const boxAt=(x,y,anchor,it)=>{ const x0=anchor==="middle"?x-it.nw/2:anchor==="start"?x:x-it.nw;
    return [x0-it.fs*0.2,y-it.fs*0.85,x0+it.nw+it.fs*0.2,y+it.fs*0.35]; };
  items.forEach(it=>{
    /* in place, when the name roughly fits its plot */
    if(it.w>=it.nw*LABEL_FIT){ const b=boxAt(it.x,it.y+it.fs*0.35,"middle",it);
      if(!hit(b)){ boxes.push(b); it.t.setAttribute("y",(it.y+it.fs*0.35).toFixed(2)); it.t.classList.remove("nofit"); return; } }
    /* out to the side on a leader — but only for the climats worth the ink (grands crus
       and the first two ranks), close to the plot, and only so many per view, so the map
       stays readable; the rest show their name on hover or click */
    const rk=featRank(RF[it.ri]);
    if(!(it.g||(rk&&rk.t>=2)) || leads>=LEADMAX){ it.t.classList.add("nofit"); return; }
    const gap=Math.max(it.w/2,it.fs*0.4)+it.fs*0.9;
    /* first look for a spot off the vineyards, so a name never sits on a plot it would
       steal clicks from; only then accept one over another plot */
    for(const clear of [true,false]) for(const side of [it.side,-it.side]) for(const far of (clear?[0,1.2,2.4,3.6]:[0,1.2])) for(const dy of (clear?[0,-1.2,1.2,-2.4,2.4]:[0,-1.2,1.2])){
      const lx=it.x+side*(gap+far*it.fs*2), ly=it.y+dy*it.fs, anchor=side>0?"start":"end";
      const ty=ly+it.fs*0.35, b=boxAt(lx,ty,anchor,it);
      if(b[0]<v[0]||b[2]>v[0]+v[2]||b[1]<v[1]||b[3]>v[1]+v[3]||hit(b)) continue;
      if(clear&&onPlots(b)) continue;
      boxes.push(b);
      it.t.setAttribute("x",lx.toFixed(2)); it.t.setAttribute("y",ty.toFixed(2)); it.t.setAttribute("text-anchor",anchor);
      it.t.classList.remove("nofit");
      const ln=document.createElementNS(NS,"path");
      ln.setAttribute("d","M"+it.x.toFixed(2)+","+it.y.toFixed(2)+"L"+(lx-side*it.fs*0.25).toFixed(2)+","+ly.toFixed(2));
      ln.setAttribute("class","cleader"); ln.dataset.ri=it.ri;
      /* a pale halo under the line and a dot on the plot, so it reads over dark fills too */
      const hl=ln.cloneNode(); hl.setAttribute("class","cleader-halo"); lead.appendChild(hl); lead.appendChild(ln);
      const dot=document.createElementNS(NS,"circle"); dot.setAttribute("cx",it.x.toFixed(2)); dot.setAttribute("cy",it.y.toFixed(2));
      dot.setAttribute("r",(it.fs*0.17).toFixed(3)); dot.setAttribute("class","cleader-dot"); lead.appendChild(dot);
      it.t.dataset.lead="1"; leads++;
      return;
    }
    it.t.classList.add("nofit");
  });
  /* leaders sit under the names, over the plots */
  const first=svgMap.querySelector("text.clab"); if(first) svgMap.insertBefore(lead,first); else svgMap.appendChild(lead);
}`);
rep('.leader{stroke:var(--line-2);',
`.cleads{pointer-events:none}
#svgMap:not(.zoomed) .cleads{display:none}
.cleader{fill:none;stroke:var(--ink);stroke-width:calc(var(--mz,1)*.8px)}
.cleader-halo{fill:none;stroke:var(--panel);stroke-width:calc(var(--mz,1)*2.4px);opacity:.85}
.cleader-dot{fill:var(--ink);stroke:var(--panel);stroke-width:calc(var(--mz,1)*.8px)}
.cleader+.cleader{}
.leader{stroke:var(--line-2);`);
rep("  svgMap.innerHTML=h;\n  applyMapDim();\n}","  svgMap.innerHTML=h;\n  applyMapDim();\n  queueLabels();\n}");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply12 done");
