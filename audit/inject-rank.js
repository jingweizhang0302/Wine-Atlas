/* ---------- standing within the village ----------
   Premier cru and grand cru are legal levels, and the law stops there: nothing official says
   Clos Saint-Jacques outranks Bel Air. RANKS places every climat in one of three ranks inside
   its own village and level, or in none (0) when too little is published about it to place it. The first rank follows published opinion; the ranks below it are this atlas's own
   reading. A trailing * marks a premier cru widely held to be of grand cru standard. */
const RANKS=/*RANKS*/;
const RNOTE=/*RNOTE*/;
const RCAVEAT=/*RCAVEAT*/;
const RSOFT=/*RSOFT*/;
const RLAB={3:"First rank",2:"Second rank",1:"Third rank",0:"Not ranked"};
const RK={};
Object.keys(RANKS).forEach(v=>["g","p"].forEach(lv=>{
  const r=RANKS[v][lv]; if(!r) return;
  let i=0;
  [3,2,1,0].forEach(t=>(r[t]||[]).forEach(n=>{
    const s=/\*$/.test(n);
    RK[v+"|"+lv+"|"+n.replace(/\*$/,"")]={t,i:i++,s};
  }));
}));
/* a level with one climat has nothing to be ranked against (Clos de Vougeot, Criots) */
function ranksApply(vk,lv){
  const cl=CLIM[vk];
  return !!(cl && cl[lv] && cl[lv].length>1 && RANKS[vk] && RANKS[vk][lv]);
}
function rankOf(vk,lv,nm){ return ranksApply(vk,lv) ? (RK[vk+"|"+lv+"|"+nm]||{t:0,i:1e6,s:false}) : null; }
/* rows of one level, split by rank, in rank order; the unranked go last, alphabetically */
function rankGroups(vk,lv,rows){
  const by={3:[],2:[],1:[],0:[]};
  rows.forEach(x=>{ const r=rankOf(vk,lv,x[0]); by[r.t].push([x,r.i]); });
  by[0].sort((a,b)=>a[0][0].localeCompare(b[0][0],"fr"));
  [3,2,1].forEach(t=>by[t].sort((a,b)=>a[1]-b[1]));
  return [3,2,1,0].filter(t=>by[t].length).map(t=>[t,by[t].map(z=>z[0])]);
}

/* ---------- a climat on the map → its row in the card lists ----------
   The outlines and the card lists come from different sources and spell names differently
   (Clos St-Jacques / Clos Saint-Jacques, Les Grands Épenots / Les Grands Epenots, En Champans
   / Champans). The old lookup wanted an exact match for premier crus, so 47 of them showed no
   note on the map; and for grands crus it took the first row whose name the climat's name
   began with, so Chambertin-Clos de Bèze was shown with Chambertin's area and Corton-Charlemagne
   with Corton's. Exact first, then accent- and hyphen-blind, then article-blind, and only then
   — for Corton's named plots — the longest row name the climat begins with. */
const CKALIAS={
  "morey-saint-denis|Clos de la Bussière":"La Bussière",
  "nuits-saint-georges|Clos de l'Arlot":"Clos Arlot",
  "nuits-saint-georges|Aux Corvées":"Clos des Corvées",
  "nuits-saint-georges|Les Corvées Pagets":"Clos des Corvées Pagets",
  "volnay|Les Santenots du Milieu":"Santenots"
};
function ckey(s){
  return fold(s).replace(/\bst[- ]/g,"saint ").replace(/[^a-z0-9]/g,"");
}
function cart(s){ return ckey(s.replace(/^(les|le|la|aux|au|en|a)\s+/i,"").replace(/^l['’]/i,"")); }
const FROW=[];
function climRow(f){
  const k=RF.indexOf(f);
  if(k>=0 && FROW[k]!==undefined) return FROW[k];
  const vk=mapSites[f.v].s, cl=CLIM[vk];
  let out=null;
  if(cl){
    const rows=(f.r==="g"?cl.g:cl.p)||[], want=CKALIAS[vk+"|"+f.nm]||f.nm;
    const one=m=>m.length===1?m[0]:null;
    const kk=ckey(want), ka=cart(want);
    out = one(rows.filter(x=>x[0]===want))
       || one(rows.filter(x=>ckey(x[0])===kk))
       || one(rows.filter(x=>cart(x[0])===ka));
    if(!out && f.r==="g"){
      const m=rows.filter(x=>kk.indexOf(ckey(x[0]))===0).sort((p,q)=>q[0].length-p[0].length);
      out=m[0]||null;
    }
  }
  if(k>=0) FROW[k]=out;
  return out;
}
function featRank(f){
  const vk=mapSites[f.v].s, lv=f.r==="g"?"g":"p", row=climRow(f);
  /* an outline with no row in the card lists is unranked, not first rank by default */
  if(!row) return ranksApply(vk,lv) ? {t:0,i:1e6,s:false} : null;
  return rankOf(vk,lv,row[0]);
}

/* ---------- which outline sits on top ----------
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

function climatSection(d){
  const cl=CLIM[d.s]||{g:[],p:[]};
  if(!cl.g.length && !cl.p.length && !cl.com && !cl.gn) return "";
  const note=x=>typeof x[1]==="string"?x[1]:(typeof x[2]==="string"?x[2]:null);
  const cnt=[cl.g.length?cl.g.length+" grand cru"+(cl.g.length>1?"s":""):"",
             cl.p.length?cl.p.length+" premier cru"+(cl.p.length>1?"s":""):""].filter(Boolean).join(" · ")
            || "no classified climats";
  let h=`<details class="clim" open><summary><span class="t">Climats</span><span class="c">${cnt}</span></summary>`;
  const cbtn=(nm,lv)=>{
    const n=growersFor(d.s,nm).length, r=rankOf(d.s,lv,nm);
    return `<button class="cx" type="button" data-clim="${esc(nm)}" aria-expanded="false"`
      + ` title="${n?n+" grower"+(n>1?"s":"")+" recorded here":"No grower recorded for this climat"}">`
      + `<span class="cn">${esc(nm)}</span>`
      + (r&&r.s?`<span class="cstar" title="Widely held to be of grand cru standard" aria-label="widely held to be of grand cru standard">★</span>`:"")
      + `<span class="cgn${n?"":" zero"}">${n||"–"}</span></button>`;
  };
  const why=(lv,nm)=>{ const t=RNOTE[d.s+"|"+lv+"|"+nm]; return t?`<span class="crk">${esc(t)}.</span>`:""; };
  const gli=x=>`<li>${cbtn(x[0],"g")}`
      + (typeof x[1]==="number"?`<span class="cm">${fmtHa(x[1])} ha${typeof x[2]==="number"?` · ${fmtInt(x[2])} hl`:""}</span>`:"")
      + (x[3]?`<span class="cnote">${esc(x[3])}</span>`:"") + why("g",x[0]) + `</li>`;
  const pli=x=>{const nt=note(x);
      return `<li>${cbtn(x[0],"p")}`
        + (cl.ph&&typeof x[1]==="number"?`<span class="cm">${x[1]} ha</span>`:"")
        + (nt?`<span class="cnote">${esc(nt)}</span>`:"") + why("p",x[0]) + `</li>`;};
  /* One list per rank, each under its own label. Separate lists rather than heading rows
     inside one list: the grower panel is placed by counting cells in its own list, and a
     full-width heading in the middle would throw that count off. */
  const block=(lv,rows,li,cls)=>{
    if(!ranksApply(d.s,lv)) return `<ul class="clist${cls}">`+rows.map(li).join("")+`</ul>`;
    return rankGroups(d.s,lv,rows).map(g=>
        `<div class="rk rk${g[0]}${lv==="g"?" rkg":""}"><span class="pips" aria-hidden="true"><i></i><i></i><i></i></span>`
      + `<span>${RLAB[g[0]]}</span>${g[0]===0?`<em>too little published to place</em>`:""}</div>`
      + `<ul class="clist${cls}" data-rank="${g[0]}">`+g[1].map(li).join("")+`</ul>`).join("");
  };
  if(cl.g.length) h+=`<div class="csub">Grand cru</div>`+block("g",cl.g,gli," gc");
  if(cl.p.length) h+=`<div class="csub">Premier cru${cl.pn?` <em>— ${esc(cl.pn)}</em>`:""}</div>`+block("p",cl.p,pli,"");
  h+=`<p class="cfoot">Click any climat for the growers who hold vines in it.</p>`;
  if(ranksApply(d.s,"g")||ranksApply(d.s,"p"))
    h+=`<p class="cfoot rkfoot">Grouped by standing within ${esc(d.n.replace(" & Flagey-Échezeaux",""))}. `
      + (RSOFT.indexOf(d.s)>=0
          ? (ranksApply(d.s,"g")?"The grands crus follow published opinion. ":"")
            + "Little is published on how the premier crus here rank against one another, so their order is this atlas's own reading throughout."
          : "The first rank follows published opinion; the ranks below it are this atlas's own reading, and softer."
            + (RK[d.s+"|p|"+((cl.p.find(x=>(RK[d.s+"|p|"+x[0]]||{}).s)||[])[0])] ? ` <span class="cstar">★</span> marks a premier cru widely held to be of grand cru standard.` : ""))
      + ` None of this is official — the law stops at premier cru and grand cru.${RCAVEAT[d.s]?" "+esc(RCAVEAT[d.s]):""}</p>`;
  if(cl.com) h+=`<p class="cfoot">The appellation spans ${esc(cl.com)}.</p>`;
  if(cl.gn) h+=`<p class="cfoot">${esc(cl.gn)}.</p>`;
  return h+`</details>`;
}
