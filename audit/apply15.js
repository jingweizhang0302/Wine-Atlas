/* Village names sit beside their own village. They used to be placed once, beside the
   village's bounding box, then pushed apart on a fixed spacing that only suited the
   whole-Côte view — at a closer zoom the stack drifted far from the villages it named.
   Now each pass puts a name level with the middle of its village, just off the edge of
   its outline at that height, and only moves it (on a leader) when it would collide.
   Runs after apply14.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`  [-1,1].forEach(side=>{
    const g=labels.filter(l=>l.side===side).sort((a,b)=>a.y-b.y);
    for(let k=1;k<g.length;k++) if(g[k].y-g[k-1].y<13.5) g[k].y=g[k-1].y+13.5;
    g.forEach(l=>{ l.x += side*Math.min(30,Math.max(0,Math.abs(l.y-l.y0)*0.85)); });
  });
  labels.forEach(l=>{
    l.x=Math.max(6,Math.min(VBW-6,l.x));
    h+=\`<path class="leader vleader" d="M\${l.cx.toFixed(1)},\${l.cy.toFixed(1)}L\${l.x.toFixed(1)},\${l.y.toFixed(1)}"/>\`
     + \`<text class="mlab vlab" text-anchor="\${l.side<0?"end":"start"}" \`
     + \`x="\${(l.x+l.side*2.5).toFixed(1)}" y="\${(l.y+3).toFixed(1)}">\${esc(l.nm)}</text>\`;
  });`,
`  /* placed beside their village on every pass (placeVillageLabels) */
  h+=\`<g class="vleads"></g>\`;
  mapSites.forEach((d,i)=>{
    const e=EXT[i]; if(!e.poly||e.poly.length<3) return;
    const c=cen(e.poly);
    h+=\`<text class="mlab vlab" data-vi="\${i}" x="\${c[0].toFixed(1)}" y="\${c[1].toFixed(1)}">\${esc(d.n.replace(" & Flagey-Échezeaux",""))}</text>\`;
  });
  void labels;`);
rep(`function labelPass(){
  setTS();`,
`/* where a horizontal line at y crosses a village outline: its left and right edges there */
function rowExtent(e,y){
  let lo=Infinity, hi=-Infinity;
  (e.parts||[e.poly]).forEach(r=>{ for(let i=0,j=r.length-1;i<r.length;j=i++){ const a=r[j], b=r[i];
    if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y)){ const x=a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]); if(x<lo) lo=x; if(x>hi) hi=x; } } });
  if(lo===Infinity){ const b=bbox(e.poly); return [b[0],b[2]]; }
  return [lo,hi];
}
function placeVillageLabels(){
  const mz=vbCur[2]/VBW, v=vbCur, fs=mz*TS*13.5, NS="http://www.w3.org/2000/svg";
  const lead=svgMap.querySelector("g.vleads"); if(!lead) return; lead.innerHTML="";
  const boxes=[];
  const hit=b=>boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
  /* the outlines themselves count as taken ground, so a name never covers another village */
  const outl=[]; mapSites.forEach((d,i)=>{ const e=EXT[i]; if(e.poly&&e.poly.length>=3) outl.push([i,bbox(e.poly)]); });
  const texts=[...svgMap.querySelectorAll("text.vlab")].map(t=>{ const i=+t.dataset.vi; return {t,i,e:EXT[i],d:mapSites[i]}; })
    .sort((a,b)=>(b.d.total||0)-(a.d.total||0));
  texts.forEach(o=>{
    const t=o.t, b=bbox(o.e.poly), cy=(b[1]+b[3])/2, nw=t.textContent.length*fs*0.56;
    const inView=b[2]>v[0]&&b[0]<v[0]+v[2]&&b[3]>v[1]&&b[1]<v[1]+v[3];
    t.style.display=inView?"":"none"; if(!inView) return;
    const west=(b[0]+b[2])/2 > v[0]+v[2]*0.62;
    let done=false;
    for(const dy of [0,-1.3,1.3,-2.6,2.6,-3.9,3.9]){ for(const side of west?[-1,1]:[1,-1]){
      const y=cy+dy*fs, ext=rowExtent(o.e,Math.max(b[1],Math.min(b[3],y)));
      const x=side>0?ext[1]+fs*0.45:ext[0]-fs*0.45;
      const bx=side>0?[x,y-fs*0.85,x+nw,y+fs*0.35]:[x-nw,y-fs*0.85,x,y+fs*0.35];
      if(bx[0]<v[0]||bx[2]>v[0]+v[2]) continue;
      if(hit(bx)) continue;
      boxes.push(bx);
      t.setAttribute("x",x.toFixed(2)); t.setAttribute("y",(y+fs*0.35).toFixed(2));
      t.setAttribute("text-anchor",side>0?"start":"end");
      if(dy!==0){ const ln=document.createElementNS(NS,"path");
        const ax=side>0?ext[1]:ext[0];
        ln.setAttribute("d","M"+(side>0?rowExtent(o.e,cy)[1]:rowExtent(o.e,cy)[0]).toFixed(2)+","+cy.toFixed(2)+"L"+(x-side*fs*0.2).toFixed(2)+","+y.toFixed(2));
        ln.setAttribute("class","leader vleader"); lead.appendChild(ln); void ax; }
      done=true; break; } if(done) break; }
    if(!done) t.style.display="none";
  });
  void outl;
}
function labelPass(){
  setTS();
  placeVillageLabels();`);
/* the town of Nuits is named by its village label already */
rep(',[47.1375,4.9800,"Nuits-St-Georges",0]];','];');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply15 done");
