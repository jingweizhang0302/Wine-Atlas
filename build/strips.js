/* ===== ownership strips =====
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
  const v0=Math.min(...pv), v1=Math.max(...pv), u0=Math.min(...pu)-1, u1=Math.max(...pu)+1;
  const xy=(sv,su)=>[sv*v[0]+su*u[0], sv*v[1]+su*u[1]];
  const band=(a,b)=>[[xy(a,u0),xy(b,u0),xy(b,u1),xy(a,u1),xy(a,u0)]];
  const total=mpArea(mp); if(!(total>0)) return null;
  const areaTo=x=>{ try{ return mpArea(polygonClipping.intersection(mp,band(v0-1,x))); }catch(e){ return NaN; } };
  const cut=frac=>{ let lo=v0,hi=v1; for(let i=0;i<28;i++){ const m=(lo+hi)/2; if(areaTo(m)<frac*total) lo=m; else hi=m; } return (lo+hi)/2; };
  return {mp,total,v0,v1,band,cut,u,v};
}
function stripsHTML(f,list,area){
  const rec=list.filter(g=>g.src==="rec"&&g.ha>0).sort((a,b)=>b.ha-a.ha);
  if(!rec.length||!area||!(area.ha>0)) return "";
  const S=stripsFor(f); if(!S) return "";
  const sum=rec.reduce((s,g)=>s+g.ha,0), over=sum>area.ha*1.15, scale=sum>area.ha?area.ha/sum:1;
  let acc=0; const parts=[];
  rec.forEach((g,i)=>{ const f0=acc/area.ha, f1=Math.min(1,(acc+g.ha*scale)/area.ha); acc+=g.ha*scale;
    parts.push({g,i,a:f0<=0?S.v0-1:S.cut(f0),b:f1>=0.999?S.v1+1:S.cut(f1)}); });
  const restA=acc/area.ha<0.999?S.cut(acc/area.ha):null;
  /* fit the outline into a 300-wide box, north up as on the map */
  const all=[].concat(...S.mp.map(p=>p[0])), xs=all.map(p=>p[0]), ys=all.map(p=>p[1]);
  const x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
  const W=300, k=Math.min(W/(x1-x0||1), 190/(y1-y0||1)), Hh=Math.max(40,(y1-y0)*k);
  const P=mp=>mp.map(poly=>poly.map(r=>"M"+r.map(p=>((p[0]-x0)*k).toFixed(1)+" "+((p[1]-y0)*k).toFixed(1)).join("L")+"Z").join("")).join("");
  const clip=(a,b)=>{ try{ return polygonClipping.intersection(S.mp,S.band(a,b)); }catch(e){ return []; } };
  const cls=i=>i<OSN?"os"+(i+1):"os0";
  const svg=`<svg viewBox="0 0 ${W} ${Hh.toFixed(0)}" class="ostrip" role="img" aria-label="Schematic ownership strips">`
    + `<defs><pattern id="oshatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" class="osh-b"/><line x1="0" y1="0" x2="0" y2="5" class="osh-l"/></pattern></defs>`
    + (restA!==null?`<path d="${P(clip(restA,S.v1+1))}" fill="url(#oshatch)" class="osr"><title>No recorded holder</title></path>`:"")
    + parts.map(p=>`<path d="${P(clip(p.a,p.b))}" class="osp ${cls(p.i)}" data-osi="${p.i}"><title>${H(p.g.n)} · ${p.g.ha} ha</title></path>`).join("")
    + `<path d="${P(S.mp)}" class="oso"/></svg>`;
  const unknown=Math.max(0,area.ha-sum), others=list.filter(g=>g.src!=="rec");
  return `<div class="mi-sec">Who holds which share</div>${svg}`
    + `<ul class="oslist">`+parts.map(p=>`<li><i class="osw ${cls(p.i)}"></i><span>${H(p.g.n)}</span><b>${(+p.g.ha).toFixed(2)} ha · ${Math.round(100*p.g.ha/area.ha)}%</b></li>`).join("")
    + (unknown>0.005?`<li><i class="osw osr-w"></i><span>No recorded holder</span><b>${unknown.toFixed(2)} ha · ${Math.round(100*unknown/area.ha)}%</b></li>`:"")+`</ul>`
    + (others.length?`<p class="mi-hint">Also here, with no area on record: ${others.slice(0,6).map(g=>H(g.n)).join(", ")}${others.length>6?` and ${others.length-6} more`:""}.</p>`:"")
    + `<p class="mi-hint"><b>Schematic.</b> Each strip is as wide as that holding's share of the climat, from the burgundy.travel register, and the strips run downhill as Burgundy plots usually do. Where each plot actually lies inside the climat is not in the data, so the order (largest first) and positions are not real.${over?` The register's holdings add up to more than the climat's ${area.ha} ha, so the strips are scaled down to fit.`:""}</p>`;
}
const origPB2=window.prodBlock;
window.prodBlock=function(f,all){
  const h=origPB2.apply(this,arguments);
  try{ const list=growers(f); if(!list.length) return h;
    const m=climRow(f), vk=mapSites[f.v].s, lv=f.r==="g"?"g":"p", nm=m?m[0]:f.nm;
    const s=stripsHTML(f,list,areaOf(vk,lv,nm,f)); if(!s) return h;
    const i=h.indexOf('<ul class="pmini">'); return i<0?h+s:h.slice(0,i)+s+h.slice(i);
  }catch(e){ return h; }
};
