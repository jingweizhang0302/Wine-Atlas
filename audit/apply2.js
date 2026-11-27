/* Code changes that go with the audit. Runs on the output of apply.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }

/* ---- 1. the owners the first relay cut off at ten ---- */
const own3=fs.readFileSync("prod/own3.enc","utf8");
if(own3.indexOf("`")>=0||own3.indexOf("${")>=0) throw new Error("own3 needs escaping");
rep("const CLIMOWN={};\n(function(){\n  [OWNRAW,OWNRAW2].forEach(RAW=>{",
"/* The register's source page shows ten owners and hides the rest behind \"Show more\". The\n"
+"   first relay read only what was showing, so every climat with more than ten owners was\n"
+"   cut off there — Clos de Vougeot at 10 of 49. This block is the remainder. */\n"
+"const OWNRAW3=`"+own3+"`;\nconst CLIMOWN={};\n(function(){\n  [OWNRAW,OWNRAW2,OWNRAW3].forEach(RAW=>{");
rep(`    CLIMOWN[v+"|"+ln.slice(0,t)]=ln.slice(t+1).split(",").map(s=>{
      const c=s.indexOf(":");
      return c<0 ? [names[parseInt(s,36)],null] : [names[parseInt(s.slice(0,c),36)], +s.slice(c+1)];
    });`,
`    const rows=ln.slice(t+1).split(",").map(s=>{
      const c=s.indexOf(":");
      return c<0 ? [names[parseInt(s,36)],null] : [names[parseInt(s.slice(0,c),36)], +s.slice(c+1)];
    });
    const key=v+"|"+ln.slice(0,t);
    CLIMOWN[key]=CLIMOWN[key]?CLIMOWN[key].concat(rows):rows;      /* the third block appends */`);

/* ---- 2. names: "&" and "et" are the same word ---- */
rep(`const zName=x=>x.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"")
  .replace(/^(domaine|domaines|maison|chateau|dom)\\s+/,"").replace(/[^a-z0-9]/g,"");`,
`const zName=x=>x.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"")
  .replace(/\\s*&\\s*/g," et ")                 /* Gros Frère & Sœur is Gros Frère et Sœur */
  .replace(/^(domaine|domaines|maison|chateau|dom)\\s+/,"").replace(/[^a-z0-9]/g,"");`);

/* ---- 3. which domaines bottle which climat: unmapped climats, Chablis, Corton ---- */
{ const i=h.indexOf("const CLIMPROD={};\n(function(){"), j=h.indexOf("})();",i); if(i<0||j<0) throw new Error("CLIMPROD");
  h=h.slice(0,i)+`const CLIMPROD={};
(function(){
  /* cuvée names that follow the climat on a label, stripped so the wine still finds it */
  const QUAL=["vieillesvignes","tresvieillesvignes","cuveedespierres","grandmaupertui","musigni","closdesruchottes",
    "marquisdelaguiche","lacabotte","lesdemoiselles","closdeschevaliers","cuveeheritierslatour","lesquatrejournaux",
    "dudessus","lestreux"];
  const byRank={g:[],"1":[]};
  Object.keys(W).forEach(dom=>W[dom].forEach(w=>{
    if(w[1]!=="g"&&w[1]!=="1") return;
    const k=nrm(String(w[0]).replace(/ M$/,"").replace(/ M \\(/," ("));
    const keys=[k];
    QUAL.forEach(q=>{ if(k.endsWith(q)&&k.length>q.length+4) keys.push(k.slice(0,-q.length)); });
    byRank[w[1]].push({dom,keys});
  }));
  /* every climat name of one village and level, so a wine that names one climat exactly is
     never also handed to a sibling whose name merely contains it: Gouges' Clos des
     Porrets-Saint-Georges is not Les Porrets-Saint-Georges, and "Les Saint-Georges" is
     neither of them */
  /* "Les Saint-Georges" on a label, "Les Saints-Georges" on the official list */
  const sv=t=>t.replace(/saints/g,"saint");
  function sibs(s,rank){
    const cl=CLIM[s]||{}, set={};
    const put=n=>{ const a=sv(nrm(n)); set[a]=1; set[art(a)]=1; };
    ((rank==="g"?cl.g:cl.p)||[]).forEach(x=>put(x[0]));
    RF.forEach(f=>{ if(mapSites[f.v].s===s && (f.r==="g")===(rank==="g")) put(f.nm); });
    return set;
  }
  /* names that are one climat under two spellings (an outline and its card row) */
  function same(s,nm){
    const o=[nm];
    Object.keys(CKALIAS).forEach(k=>{ if(k.indexOf(s+"|")!==0) return;
      const a=k.slice(s.length+1), b=CKALIAS[k];
      if(a===nm) o.push(b); if(b===nm) o.push(a); });
    const set={}; o.forEach(n=>{ const a=sv(nrm(n)); set[a]=1; set[art(a)]=1; }); return set;
  }
  function hits(rank,vk,nm,sib){
    const c1=nrm(nm), c2=art(c1);
    const want=[c1,c2].filter((v,i,a)=>v&&a.indexOf(v)===i);
    const out=[];
    byRank[rank].forEach(e=>{
      const hit=e.keys.some(k=>{
        if(rank!=="g" && sib && k.indexOf(vk)===0){
          const t=sv(k.slice(vk.length)), ta=art(t);
          if(!sib.me[t] && !sib.me[ta] && (sib.all[t]||sib.all[ta])) return false;
        }
        if(rank==="g"){
          if(want.some(c=>k===c)) return true;
          /* Corton is sold under its lieux-dits — Corton Bressandes, Corton Clos du Roi */
          if(c1==="corton") return (k.indexOf("corton")===0&&k.indexOf("cortoncharlemagne")!==0)||k==="lecorton"||k.indexOf("chateaucorton")===0;
          /* Chablis grands crus put the appellation first: "Chablis Les Clos" */
          if(k.indexOf(vk)===0 && k.length>vk.length){
            const tail=k.slice(vk.length), tc=art(tail);
            return tail===c1||tc===c2||(c1.length>=6&&tail.indexOf(c1)===0)||(c2.length>=6&&tc.indexOf(c2)===0);
          }
          return false;
        }
        if(k.indexOf(vk)!==0 || k.length<=vk.length) return false;
        const tail=k.slice(vk.length), tc=art(tail);
        return want.some(c=>{
          if(k===vk+c || k.endsWith(c)) return true;
          if(tail.length>=5 && c.indexOf(tail)===0) return true;        /* Les Rugiens -> Les Rugiens Bas */
          if(c.length>=6 && tail.indexOf(c)===0) return true;            /* Derrière Chez Édouard Haute Densité -> Derrière Chez Edouard */
          if(tc.length>=6 && art(c).indexOf(tc)>=0) return true;         /* Les Épenots -> Les Grands Épenots */
          if(art(c).length>=6 && tc.indexOf(art(c))===0) return true;
          return false;
        });
      });
      if(hit && out.indexOf(e.dom)<0) out.push(e.dom);
    });
    return out;
  }
  const done={};
  RF.forEach(f=>{
    const out=hits(f.r,nrm(mapSites[f.v].s),f.nm,{all:sibs(mapSites[f.v].s,f.r),me:same(mapSites[f.v].s,f.nm)}); done[f.v+"|"+f.nm]=1;
    if(out.length) CLIMPROD[f.v+"|"+f.nm]=out;
  });
  /* Climats that are on the lists but have no outline. Montée de Tonnerre is not drawn —
     the boundary data lacks it — but a dozen domaines here bottle it, and the card should say so. */
  mapSites.forEach((d,vi)=>{
    const cl=CLIM[d.s]; if(!cl) return;
    [["g",cl.g||[]],["1",cl.p||[]]].forEach(pair=>pair[1].forEach(x=>{
      const key=vi+"|"+x[0]; if(done[key]) return; done[key]=1;
      const out=hits(pair[0],nrm(d.s),x[0],{all:sibs(d.s,pair[0]),me:same(d.s,x[0])}); if(out.length) CLIMPROD[key]=out;
    }));
  });
`+h.slice(j); }

/* ---- 4. houses and co-operatives are labelled ---- */
rep(`.meter{display:flex;gap:2px;align-items:center;flex:none}`,
`.hs{font-size:9px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;color:var(--ink-3);
  border:1px solid var(--line-2);border-radius:3px;padding:0 4px;margin-left:7px;vertical-align:1px;white-space:nowrap}
.meter{display:flex;gap:2px;align-items:center;flex:none}`);
rep('<span class="pn">${hilite(p[0])}</span>${meter(p[1])}</button></li>',
    '<span class="pn">${hilite(p[0])}${HOUSE[p[0]]?`<span class="hs">${HOUSE[p[0]]}</span>`:""}</span>${meter(p[1])}</button></li>');
rep(`  $("#dwName").textContent=name;
  const wines=W[name]||[], vills=domIndex[name]||[], tier=domTier[name]||0;
  let h=\`<div class="dw-sec">Availability</div><div class="dw-avail">\${meter(tier)}</div>\`;`,
`  $("#dwName").textContent=name;
  const wines=W[name]||[], vills=domIndex[name]||[], tier=domTier[name]||0;
  const kind=HOUSE[name];
  $("#drawer .dw-kick").textContent = kind==="Co-op"?"Co-operative":kind==="Maison"?"Négociant house":"Domaine";
  let h=\`<div class="dw-sec">Availability</div><div class="dw-avail">\${meter(tier)}</div>\`;
  if(kind) h+=\`<p class="dw-house">\${kind==="Co-op"
      ? "A growers' co-operative: the wine comes from its members' vines."
      : "A house that buys grapes or wine as well as farming its own land. What is listed here comes from vineyards it owns or is best known for; the wider range is larger and more variable."}</p>\`;`);
rep(`.dw-note{font-size:12.5px;`,`.dw-house{font-size:12.5px;color:var(--ink-2);line-height:1.5;margin:8px 0 0}
.dw-note{font-size:12.5px;`);
rep(`    h+=\`<p class="empty">Flagship bottlings not listed for this domaine.</p>\`;`,
    `    h+=\`<p class="empty">No bottlings are listed for this estate: it is here on the strength of its rating, and no wine list could be confirmed for it.</p>\`;`);

/* ---- 5. copy that described the old scope ---- */
rep(`and the independent domaines worth knowing. Click any domaine for the wines it's known for. Large négociant houses are left out of the curated lists, though they appear in the grower register where they genuinely own land.</p>`,
    `and the producers worth knowing. Click any name for the wines it is known for. Domaines come first; the négociant houses and co-operatives that own serious vineyards are listed too, marked as such.</p>`);
rep("? `<p class=\"empty\">No independent domaines listed — this appellation is made almost entirely by the négociant houses excluded here.</p>`",
    "? `<p class=\"empty\">No producers listed — this is a blending appellation, bottled almost entirely by the négociant houses under their own names.</p>`");
rep("this is where the large négociant houses own their best vineyards, so excluding them costs more here than in the north — and the white villages",
    "this is where the large négociant houses own their best vineyards — Drouhin's Clos des Mouches, Bouchard's Vigne de l'Enfant Jésus, Jadot's Clos des Ursules — and the white villages");

/* ---- 6. smaller defects found in review ---- */
/* every appellation outside the Côte de Nuits was labelled "Côte de Beaune" on the map panel */
rep('<div class="sub">Côte de ${d.c==="nuits"?"Nuits":"Beaune"}</div>','<div class="sub">${esc(REGLABEL[d.c]||"")}</div>');
rep("none of the 219 domaines in the atlas is recorded with it either","none of the ${Object.keys(W).length} producers in the atlas is recorded with it either");
/* Enter on a climat zoomed to the village but never opened it: keyboard users could not pin one */
rep(`  if(!r&&!g) return;
  e.preventDefault(); zoomTo(r?RF[+r.dataset.ri].v:+g.dataset.vi);
});`,
`  if(!r&&!g) return;
  e.preventDefault();
  if(r){ const k=+r.dataset.ri, f=RF[k];
    if(mapView===null && vbCur[2]>=VBW*0.98) zoomTo(f.v,true,true);
    else if(mapView===null){ mapView=f.v; $("#mapBack").hidden=false; }
    pinned=k; markSel(); infoClimat(f); return; }
  zoomTo(+g.dataset.vi);
});`);
/* the drawer footnote said "the domaine" for houses and co-operatives too */
rep("These are the bottlings the domaine is best known for, not its full range — nearly all of them also make","These are the bottlings this producer is best known for, not its full range — nearly all of them also make");

/* ---- 7. found on the published page: searching from inside the card list ---- */
/* Scrolled down to a village card, typing a query left the scroll offset where it was. The
   list had shrunk, so that offset now pointed into the footnotes, and the results bar was
   far above: nothing on screen said the search had run. Every earlier search test started
   at the top of the page. */
rep(`/* ---------- events ---------- */
$("#q").addEventListener("input",e=>{
  state.q=e.target.value.trim().toLowerCase();
  $("#qclear").hidden = !e.target.value;
  render();
});
$("#qclear").addEventListener("click",()=>{
  $("#q").value=""; state.q=""; $("#qclear").hidden=true; render(); $("#q").focus();
});`,
`/* A search or a filter changes how many cards there are. From inside the card list the page
   kept its scroll offset, which then pointed past the last surviving card — into the
   footnotes — while the results bar sat far above: nothing on screen said anything had
   happened. So a reader who is in the cards stays in the cards. A search goes to the first
   matching card. A chip keeps the card being read exactly where it is if that card survives, and
   goes to the first card if it does not. All of it is measured before the render, because
   the chart above the cards changes height too. Above the cards nothing moves: the results
   bar, the map and the chart already answer there. */
function stay(fn, keepCard){
  const v=$("#villages"), c=document.querySelector(".controls");
  if(!v||!c){ fn(); return; }
  const edge=c.getBoundingClientRect().bottom;
  /* "in the cards" = the list starts in the upper half of what is visible. Not "above the
     sticky bar": this function itself parks the list 12px below the bar, and a stricter test
     would then say the reader had left the cards the moment they arrived. */
  const was=v.getBoundingClientRect().top < edge+(innerHeight-edge)/2;
  let id=null, off=0;
  if(was&&keepCard){
    const a=[...v.querySelectorAll(".vcard")].find(x=>x.getBoundingClientRect().bottom>edge+1);
    if(a){ id=a.id; off=a.getBoundingClientRect().top; }
  }
  fn();
  if(!was) return;
  const a=id&&document.getElementById(id);
  /* the first card itself, not the region heading and paragraph above it: on a phone those
     fill what is left of the screen and the match would still be out of sight */
  const tgt=v.querySelector(".vcard")||v;
  const y=(a&&a.getClientRects().length)
    ? window.scrollY+a.getBoundingClientRect().top-off
    : window.scrollY+tgt.getBoundingClientRect().top-c.getBoundingClientRect().bottom-12;
  window.scrollTo({top:Math.max(0,y),behavior:"instant"});
}

/* ---------- events ---------- */
$("#q").addEventListener("input",e=>{
  state.q=e.target.value.trim().toLowerCase();
  $("#qclear").hidden = !e.target.value;
  stay(render);
});
$("#qclear").addEventListener("click",()=>{
  $("#q").value=""; state.q=""; $("#qclear").hidden=true; stay(render); $("#q").focus();
});`);
rep(`  paintRegions();
  render(); renderMap(); markSel();
}));`,
`  paintRegions();
  stay(()=>{ render(); renderMap(); markSel(); }, true);
}));`);
rep(`  b.setAttribute("aria-pressed",String(state.colours.has(c)));
  render(); renderMap(); markSel();`,
`  b.setAttribute("aria-pressed",String(state.colours.has(c)));
  stay(()=>{ render(); renderMap(); markSel(); }, true);`);
rep(`  b.setAttribute("aria-pressed",String(state.crus.has(c)));
  render(); renderMap(); markSel();`,
`  b.setAttribute("aria-pressed",String(state.crus.has(c)));
  stay(()=>{ render(); renderMap(); markSel(); }, true);`);

/* ---- 8. the footnotes did not name the sources the audit leaned on ---- */
rep(`The lists here follow the names actually printed.</li>
      </ul>`,
`The lists here follow the names actually printed.</li>
        <li><a href="https://burgundy.travel/en/map">Burgundy Travel's vineyard pages</a>: who holds vines in each climat, and how many hectares. It is a single source, read here in full. It matches owners to climats by name, so two villages that share a climat name can be given each other's owners; the cases that could be told apart have been corrected, and others will remain.</li>
        <li><a href="https://www.decanter.com/learn/a-guide-to-chablis-premier-cru-426909/">Decanter, a guide to Chablis premier cru</a>: the forty premier cru names and which of them may be sold under a larger neighbour's name. The Côte Chalonnaise lists were read against Wikipedia's pages for <a href="https://en.wikipedia.org/wiki/Rully_AOC">Rully</a>, <a href="https://en.wikipedia.org/wiki/Mercurey_AOC">Mercurey</a>, <a href="https://en.wikipedia.org/wiki/Givry_AOC">Givry</a> and <a href="https://en.wikipedia.org/wiki/Montagny_AOC">Montagny</a>.</li>
        <li><a href="https://www.decanter.com/wine-news/new-pouilly-fuisse-premier-crus-designations-444293/">Decanter</a> and <a href="https://www.bkwine.com/news/pouilly-fuisse-burgundy-premier-cru/">BKWine</a>: Pouilly-Fuissé's twenty-two premier crus and the communes they lie in.</li>
        <li><a href="https://guide.michelin.com/us/en/article/wine/the-winners-of-the-first-michelin-grape-selection-in-the-heart-of-burgundy-france">Michelin Guide, Burgundy selection, July 2026</a>: used as an outside check that no highly rated estate had been left out. It informs who is listed, not the availability tiers.</li>
      </ul>`);
rep("<p>The domaine selections, the availability tiers and the flagship bottlings","<p>The producer selections, the availability tiers and the flagship bottlings");
rep("so filtering to 1er cru drops them even though they have 146 premier\n   crus between them.","so filtering to 1er cru drops them even though they have some two hundred\n   premier crus between them.");
fs.writeFileSync("cote-dor-atlas.html",h);
console.log("code applied;",h.length,"chars");
