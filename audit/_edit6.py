import io
def edit(p, pairs):
    s=io.open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    io.open(p,'w',encoding='utf-8').write(s)
edit('searchtest.js',[
 ('''    drawn:document.querySelectorAll("#svgMap g.cellg").length}));
  ok("clearing the filters restores everything", back.n===44 && back.drawn===565);''',
  '''    drawn:document.querySelectorAll("#svgMap g.cellg").length, all:RF.length}));
  /* against the page's own count, not a literal: three misfiled outlines were removed (565 → 562) */
  ok("clearing the filters restores everything", back.n===44 && back.drawn===back.all && back.all>550);'''),
])
edit('ranktest.js',[
 (''' ok('the legend explains the shading',map.legend);''',''' ok('the legend explains the shading',map.legend);

 // ---- 3b. no outline is buried under another unless the source gives them one outline ----
 const hid=await pg.evaluate(()=>{
   const pip=(pt,ring)=>{ let c=false; for(let i=0,j=ring.length-1;i<ring.length;j=i++){ const a=ring[i],b=ring[j];
     if(((a[1]>pt[1])!==(b[1]>pt[1])) && (pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; };
   const inF=(pt,f)=>f.rings.some(r=>pip(pt,r));
   const order=[...document.querySelectorAll('#svgMap g.cellg')].map(g=>+g.dataset.ri), pos={}; order.forEach((k,i)=>pos[k]=i);
   const out=[];
   RF.forEach((f,k)=>{ let xs=[],ys=[]; f.rings.forEach(r=>r.forEach(p=>{xs.push(p[0]);ys.push(p[1]);}));
     const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys); let inside=0,vis=0;
     for(let i=0;i<20;i++) for(let j=0;j<20;j++){ const pt=[x0+(x1-x0)*(i+.5)/20,y0+(y1-y0)*(j+.5)/20]; if(!inF(pt,f)) continue; inside++;
       if(!RF.some((g,m)=>m!==k&&pos[m]>pos[k]&&inF(pt,g))) vis++; }
     if(inside&&vis/inside<0.03) out.push({nm:mapSites[f.v].s+"|"+f.nm,shared:sharedOutline(f).length>0}); });
   const want=n=>{ const k=RF.findIndex(f=>f.nm===n); return k>=0&&!out.some(o=>o.nm.split("|")[1]===n); };
   return {unexplained:out.filter(o=>!o.shared&&!/\\|Charlemagne$/.test(o.nm)).map(o=>o.nm), n:RF.length,
     seen:["Charmes-Chambertin","Corton-Charlemagne","Clos de Tavannes","Les Grandes Ruchottes","Clos de la Perrière","Les Petits Vougeots","Fourchaume"].filter(n=>!want(n)),
     stray:RF.filter(f=>["mercurey|Clos de Paradis","volnay|Les Grands Champs","pernand-vergelesses|Les Basses Vergelesses"].indexOf(mapSites[f.v].s+"|"+f.nm)>=0).length};
 });
 ok('nothing is wholly buried unless it shares its outline',hid.unexplained.length===0,hid.unexplained);
 ok('the climats that used to be buried can be reached',hid.seen.length===0,hid.seen);
 ok('the three outlines borrowed from a neighbouring village are gone',hid.stray===0&&hid.n===562,[hid.stray,hid.n]);'''),
])
print('ok')
