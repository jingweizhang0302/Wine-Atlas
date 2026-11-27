import io
def edit(p, pairs):
    s=io.open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    io.open(p,'w',encoding='utf-8').write(s)

edit('audit/apply4.js',[
 # the map: draw order as well as shading
 ('''rep('h+=`<g class="cellg" data-ri="${k}" tabindex="0" role="button" aria-label="${esc(f.nm)}">`',
    'const rk=featRank(f);\\n      h+=`<g class="cellg${rk?" q"+rk.t:""}" data-ri="${k}" tabindex="0" role="button" aria-label="${esc(f.nm)}">`');''',
  '''/* Shading by rank, and a draw order that hides nothing it need not. The climats were drawn
   premier crus first and grands crus on top, each in source order. Where the source's
   outlines overlap, that buried the smaller one: Vougeot's four premier crus lay under the
   Clos de Vougeot outline, Clos de Tavannes under Les Gravières, Grandes Ruchottes under La
   Grande Montagne, Corton-Charlemagne under Charlemagne — none of them could be clicked. */
rep(`  /* real climats: premier cru first, grand cru on top */
  ["1","g"].forEach(rank=>{
    if(!state.crus.has(rank)) return;      /* the cru chips thin the map, not just the cards */
    RF.forEach((f,k)=>{
      if(f.r!==rank) return;
      h+=\\`<g class="cellg" data-ri="\\${k}" tabindex="0" role="button" aria-label="\\${esc(f.nm)}">\\`
       + f.rings.map(r=>\\`<path class="cellp" d="\\${pth(r)}" fill="\\${CRU[f.r]}"/>\\`).join("")
       + f.rings.map(r=>\\`<path class="outline" d="\\${pth(r)}"/>\\`).join("") + \\`</g>\\`;
    });
  });`,
`  /* real climats, largest outline first so a small one is never buried under a large one */
  drawOrder().forEach(k=>{
    const f=RF[k];
    if(!state.crus.has(f.r)) return;       /* the cru chips thin the map, not just the cards */
    const rk=featRank(f);
    h+=\\`<g class="cellg\\${rk?" q"+rk.t:""}" data-ri="\\${k}" tabindex="0" role="button" aria-label="\\${esc(f.nm)}">\\`
     + f.rings.map(r=>\\`<path class="cellp" d="\\${pth(r)}" fill="\\${CRU[f.r]}"/>\\`).join("")
     + f.rings.map(r=>\\`<path class="outline" d="\\${pth(r)}"/>\\`).join("") + \\`</g>\\`;
  });`);'''),
 # the panel says when an outline stands for several climats
 ('''   + (rk&&rk.t===0?\\`<p class="mi-note">Too little is published about this climat to rank it.</p>\\`:"")''',
  '''   + (rk&&rk.t===0?\\`<p class="mi-note">Too little is published about this climat to rank it.</p>\\`:"")
   + (sharedOutline(f).length?\\`<p class="mi-note">The boundary data draws a single outline for this and \\${sharedOutline(f).map(esc).join(", ")}, so one click stands for all of them here. Each has its own row in the village card.</p>\\`:"")'''),
])
edit('audit/inject-rank.js',[
 ('''function climatSection(d){''','''/* ---------- which outline sits on top ----------
   Largest first, so a small outline is never buried under a large one. Where the source
   uses one outline for several climats (Fourchaume and its four satellites, Charmes- and
   Mazoyères-Chambertin) only one can be on top: the highest-ranked, then the first-listed.
   UNDER names an outline that must not cover its neighbour whatever its size. */
const UNDER={"aloxe-corton|Charlemagne":1};
function featArea(f){
  return f.rings.reduce((s,r)=>{ let a=0;
    for(let i=0,j=r.length-1;i<r.length;j=i++) a+=(r[j][0]+r[i][0])*(r[j][1]-r[i][1]);
    return s+Math.abs(a/2); },0);
}
let DRAW=null, SAME=null;
function drawOrder(){
  if(DRAW) return DRAW;
  const A=RF.map(featArea), R=RF.map(f=>featRank(f)||{t:3,i:0});
  const U=RF.map(f=>UNDER[mapSites[f.v].s+"|"+f.nm]?0:1);
  DRAW=RF.map((f,k)=>k).sort((p,q)=>
       (U[p]-U[q])
    || (Math.abs(A[q]-A[p])>1e-6 ? A[q]-A[p] : 0)
    || (R[p].t-R[q].t) || (R[q].i-R[p].i)
    || ((RF[p].r==="g")-(RF[q].r==="g")) || (p-q));
  /* outlines the source repeats under more than one name, within one village */
  SAME=RF.map(()=>[]);
  const key=k=>mapSites[RF[k].v].s+"|"+A[k].toFixed(6)+"|"+RF[k].rings[0][0].join(",");
  const by={}; RF.forEach((f,k)=>{ (by[key(k)]=by[key(k)]||[]).push(k); });
  Object.values(by).forEach(g=>{ if(g.length>1) g.forEach(k=>{ SAME[k]=g.filter(m=>m!==k).map(m=>RF[m].nm); }); });
  return DRAW;
}
function sharedOutline(f){ drawOrder(); const k=RF.indexOf(f); return k>=0?SAME[k]:[]; }

function climatSection(d){'''),
])
print('ok')
