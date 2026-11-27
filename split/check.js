/* Internal check for the split: node split/check.js <full.html> <outdir>
   Part 1 (static) reads the data in all three files and proves that every item of the full
   build lands in exactly one place — the Burgundy atlas, the Chablis atlas, or the list of
   what went with the Mâconnais — unchanged, and that nothing from one atlas leaks into the
   other. Part 2 (in a browser) renders both atlases next to the full build and compares what
   a reader sees: every village card, every map panel, every climat's grower list, every
   producer's wine list, search, and the page text. Exits 1 on any failure. */
const fs=require("fs"), path=require("path"), {chromium}=require("playwright");
const L=require("./lib.js"), S=require("./scope.js");
const [,,FULL,OUT]=process.argv;
/* a checker that crashes must not look like a pass */
process.on("uncaughtException",e=>{ console.log("FAIL  checker crashed: "+e.message); process.exit(1); });
process.on("unhandledRejection",e=>{ console.log("FAIL  checker crashed: "+(e&&e.message)); process.exit(1); });
const F=L.readDecls(fs.readFileSync(FULL,"utf8"));
const A={burgundy:L.readDecls(fs.readFileSync(path.join(OUT,"burgundy.html"),"utf8")),
         chablis:L.readDecls(fs.readFileSync(path.join(OUT,"chablis.html"),"utf8"))};
const T=[]; let fails=0;
const ok=(n,c,x)=>{ T.push((c?"PASS  ":"FAIL  ")+n+(c||x===undefined?"":"  "+JSON.stringify(x).slice(0,600))); if(!c) fails++; };
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* a panel may differ only inside its grower list (a relinked name, and the sentence counting
   the linked ones); everything above the list — rank, colour, size, scale, notes — must match */
const panelRelinkOnly=(f,x)=>{ const cut=h=>h.split('<div class="mi-sec">Who bottles it')[0]; return cut(f)===cut(x); };

/* ---------- part 1: static ---------- */
const reg={}; F.DATA.value.forEach(d=>reg[d.s]=d.c);
const owner=k=>{ const r=reg[k]; if(S.DROPPED.includes(r)) return "dropped"; for(const n in S.SCOPES) if(S.SCOPES[n].regions.includes(r)) return n; return "??"; };
const keysOf=a=>new Set(A[a].DATA.value.map(d=>d.s));

/* appellations: a partition of the full list, by region, records unchanged */
{
  const all=F.DATA.value.map(d=>d.s), seen={};
  for(const a in A) A[a].DATA.value.forEach(d=>{ (seen[d.s]=seen[d.s]||[]).push(a); });
  ok("every appellation is in exactly one atlas or dropped with the Mâconnais",
     all.every(k=>owner(k)==="dropped"?!seen[k]:(seen[k]&&seen[k].length===1&&seen[k][0]===owner(k))),
     all.filter(k=>!(owner(k)==="dropped"?!seen[k]:(seen[k]&&seen[k].length===1&&seen[k][0]===owner(k)))));
  ok("no appellation appears that was not in the full build", Object.keys(seen).every(k=>reg[k]), Object.keys(seen).filter(k=>!reg[k]));
  ok("counts: 40 Burgundy (the Mâconnais with it), 4 Chablis, none dropped",
     A.burgundy.DATA.value.length===40 && A.chablis.DATA.value.length===4 && all.filter(k=>owner(k)==="dropped").length===0);
  const diff=[]; for(const a in A) A[a].DATA.value.forEach(d=>{ if(!eq(d,F.DATA.value.find(x=>x.s===d.s))) diff.push(a+":"+d.s); });
  ok("each appellation's record (land, production, note, producer list and tiers) is unchanged", diff.length===0, diff);
  ok("the Chablis atlas has every Chablis appellation and nothing else", eq([...keysOf("chablis")].sort(), all.filter(k=>reg[k]==="chablis").sort()));
}

/* tables keyed by appellation, or by "appellation|…" */
{
  const byKey=["GEO","CLIM","RANKS","RCAVEAT","XVIL","VGROUP","COLV","VOUT","KOB"];
  const byPre=["RNOTE","MONO","CKALIAS","NEAR","COLX","MISFILED","UNDER","XUP","CLIMX"];
  const bad=[];
  for(const t of byKey.concat(byPre)){
    const pre=byPre.includes(t), vk=k=>pre?k.split("|")[0]:k;
    Object.keys(F[t].value).forEach(k=>{ const o=owner(vk(k));
      for(const a in A){ const has=Object.prototype.hasOwnProperty.call(A[a][t].value,k);
        if(has!==(o===a)) bad.push(t+" "+k+" in "+a+"="+has);
        else if(has && !eq(A[a][t].value[k],F[t].value[k])) bad.push(t+" "+k+" changed in "+a); } });
    for(const a in A) Object.keys(A[a][t].value).forEach(k=>{ if(!Object.prototype.hasOwnProperty.call(F[t].value,k)) bad.push(t+" "+k+" invented in "+a); });
  }
  ok("every keyed table entry (climat lists, ranks, notes, monopoles, colours, groups, outlines) is in its own atlas only, unchanged", bad.length===0, bad);
  const vc=[]; Object.keys(F.VCELL.value).forEach(k=>{ const o=owner(k); for(const a in A){ const has=!!A[a].VCELL.value[k]; if(has!==(o===a)||(has&&!eq(A[a].VCELL.value[k],F.VCELL.value[k]))) vc.push(a+" "+k); } });
  const extra=Object.keys(A.chablis.VCELL.value).filter(k=>!F.VCELL.value[k]);
  ok("generated village shapes kept as they were; the only new one is Petit Chablis's", vc.length===0 && eq(extra,["petit-chablis"]) && Object.keys(A.burgundy.VCELL.value).every(k=>F.VCELL.value[k]), {vc,extra});
  {
    const led=JSON.parse(fs.readFileSync(path.join(OUT,"ledger.json"),"utf8")), dv=(led.atlases.chablis.derived||[])[0]||[];
    const area=r=>{ let a=0; for(let i=0,j=r.length-1;i<r.length;j=i++) a+=(r[j][0]+r[i][0])*(r[j][1]-r[i][1]); return Math.abs(a/2); };
    const pcA=(A.chablis.VCELL.value["petit-chablis"]||[]).reduce((s,r)=>s+area(r),0);
    ok("Petit Chablis's shape is the disc around Chablis with the Chablis outline cut out ("+pcA.toFixed(0)+" of "+dv[3]+" map units²)",
       dv[4]>0 && Math.abs(pcA-dv[4])/dv[4]<0.01 && pcA>0.4*dv[3] && pcA<dv[3], {pcA,dv});
  }
  const lists=[["RSOFT",x=>x],["CLIMFIX_DROP",x=>x[0]],["CLIMFIX_MOVE",x=>x[0]]], lb=[];
  for(const [t,vk] of lists){ F[t].value.forEach(x=>{ const o=owner(vk(x)); for(const a in A){ const has=A[a][t].value.some(y=>eq(y,x)); if(has!==(o===a)) lb.push(t+" "+JSON.stringify(x).slice(0,60)+" "+a); } }); }
  ok("register fixes and soft-rank villages follow their village", lb.length===0, lb);
  ok("region lists match each atlas", eq(A.burgundy.ALLREG.value,["nuits","beaune","chalonnaise","maconnais"]) && eq(A.chablis.ALLREG.value,["chablis"]));
  ok("the Nuits outlines placed from reference maps stay in Burgundy only", Object.keys(A.burgundy.APPROXCLIM.value).length===3 && Object.keys(A.chablis.APPROXCLIM.value).length===0 && eq(A.burgundy.APPROXCLIM.value,F.APPROXCLIM.value));
}

/* outlines, decoded the way the page decodes them */
function outlines(D){
  const out=[];
  D.REALRAW.value.split("\n").forEach(l=>{ const p=l.split("\t"); if(p.length===4) out.push([D.VIS.value[+p[0]],p[1],p[2],p[3]].join("\t")); });
  const rows=D.REAL2.value.split("\n").map(l=>l.split("\t"));
  rows.forEach(p=>{ if(p.length!==4) return; let g=p[3]; if(g.charAt(0)==="=") g=rows[+g.slice(1)][3]; out.push([p[0],p[1],p[2],g].join("\t")); });
  return out;
}
{
  const f=outlines(F), b=outlines(A.burgundy), c=outlines(A.chablis);
  const cnt=a=>a.reduce((m,x)=>(m[x]=(m[x]||0)+1,m),{});
  const want={burgundy:cnt(f.filter(x=>owner(x.split("\t")[0])==="burgundy")), chablis:cnt(f.filter(x=>owner(x.split("\t")[0])==="chablis"))};
  ok("every climat outline is in its own atlas, geometry identical (incl. shared outlines)", eq(cnt(b),want.burgundy) && eq(cnt(c),want.chablis),
     {b:b.length,c:c.length,wantB:Object.values(want.burgundy).reduce((a,x)=>a+x,0),wantC:Object.values(want.chablis).reduce((a,x)=>a+x,0)});
  ok("no outline was dropped except with the Mâconnais (there were none there)", f.length===b.length+c.length, [f.length,b.length,c.length]);
}

/* grower register, owner by owner */
{
  const rows=D=>["OWNRAW","OWNRAW2","OWNRAW3"].flatMap(k=>L.parseReg(D[k].value).flatMap(s=>s.rows.flatMap(r=>r.own.map(o=>[k,s.v,r.nm,o[0],o[1]].join("\t")))));
  const f=rows(F), b=rows(A.burgundy), c=rows(A.chablis);
  const wantB=f.filter(x=>owner(x.split("\t")[1])==="burgundy"), wantC=f.filter(x=>owner(x.split("\t")[1])==="chablis"), drop=f.filter(x=>owner(x.split("\t")[1])==="dropped");
  ok("every register row (climat, owner, hectares) is in its own atlas, unchanged", eq(b.slice().sort(),wantB.slice().sort()) && eq(c.slice().sort(),wantC.slice().sort()), {b:b.length,wantB:wantB.length,c:c.length,wantC:wantC.length});
  ok("register rows dropped only with the Mâconnais", f.length===b.length+c.length+drop.length, {f:f.length,b:b.length,c:c.length,drop:drop.length});
}

/* producers and wines */
{
  const allow=[["Albert Bichot","Chablis La Moutonne M (Domaine Long-Depaquit)","Bichot is not on the Chablis lists; La Moutonne is in the Chablis atlas under Domaine Long-Depaquit"]];
  const lst={}; F.DATA.value.forEach(d=>d.p.forEach(p=>{ (lst[p[0]]=lst[p[0]]||new Set()).add(owner(d.s)); }));
  const bad=[], lost=[];
  Object.entries(F.W.value).forEach(([p,ws])=>{
    ws.forEach(w=>{ const r=S.wineRegion(w[0],w[1]); const where=[];
      for(const a in A) if((A[a].W.value[p]||[]).some(x=>eq(x,w))) where.push(a);
      const should=Object.keys(A).filter(a=>lst[p].has(a)&&S.atlasHasWineRegion(S.SCOPES[a],r));
      if(!eq(where,should)) bad.push([p,w[0],where,should]);
      if(!where.length && r!=="maconnais" && !(lst[p].size===1&&lst[p].has("dropped")) && !allow.some(x=>x[0]===p&&x[1]===w[0])) lost.push([p,w[0],r]);
      if(where.length>1 && r!=="regional") bad.push([p,w[0],"in both atlases"]); });
  });
  for(const a in A) Object.entries(A[a].W.value).forEach(([p,ws])=>ws.forEach(w=>{ if(!(F.W.value[p]||[]).some(x=>eq(x,w))) bad.push([a,p,w[0],"invented"]); }));
  ok("every wine is in the atlas(es) of its region and its producer, nowhere else", bad.length===0, bad);
  ok("no wine lost except Mâconnais wines, wines of producers who only had Mâconnais listings, and the allow-listed case", lost.length===0, lost);
  const both=Object.keys(A.burgundy.W.value).filter(p=>A.chablis.W.value[p]);
  ok("producers in both atlases are exactly those listed in both regions", eq(both.sort(),Object.keys(lst).filter(p=>lst[p].has("burgundy")&&lst[p].has("chablis")).sort()), both);
  const gone=Object.keys(F.W.value).filter(p=>!A.burgundy.W.value[p]&&!A.chablis.W.value[p]);
  ok("producers dropped are exactly those listed only in the Mâconnais ("+gone.length+")", gone.every(p=>lst[p].size===1&&lst[p].has("dropped")) && Object.keys(lst).filter(p=>lst[p].size===1&&lst[p].has("dropped")).length===gone.length, gone);
  for(const a in A){ const h=A[a].HOUSE.value; ok(a+": house flags kept for every listed house", Object.keys(F.HOUSE.value).every(k=>!A[a].W.value[k]||h[k]===F.HOUSE.value[k]) && Object.keys(h).every(k=>A[a].W.value[k])); }
  T.push("INFO  allow-listed: "+allow.map(x=>x[0]+" / "+x[1]+" — "+x[2]).join("; "));
}

/* nothing of another scope anywhere in an atlas's data */
{
  const other={burgundy:new Set(F.DATA.value.filter(d=>owner(d.s)!=="burgundy").map(d=>d.s)),chablis:new Set(F.DATA.value.filter(d=>owner(d.s)!=="chablis").map(d=>d.s))};
  for(const a in A){
    const hits=[];
    const walk=(v,where)=>{ if(Array.isArray(v)) v.forEach((x,i)=>walk(x,where)); else if(v&&typeof v==="object") Object.keys(v).forEach(k=>{ if(other[a].has(k)||other[a].has(k.split("|")[0])) hits.push(where+"."+k); walk(v[k],where); });
      else if(typeof v==="string" && other[a].has(v)) hits.push(where+"="+v); };
    for(const t of Object.keys(A[a])) if(!["W","DATA"].includes(t)) walk(A[a][t].value,t);
    const vis=A[a].VIS.value.filter(k=>other[a].has(k)), r2=A[a].REAL2.value.split("\n").filter(l=>other[a].has(l.split("\t")[0]));
    const regs=["OWNRAW","OWNRAW2","OWNRAW3"].flatMap(k=>L.parseReg(A[a][k].value).map(s=>s.v)).filter(k=>other[a].has(k));
    ok(a+": no key of another atlas or of the Mâconnais in any data table", hits.length+vis.length+r2.length+regs.length===0, {hits:hits.slice(0,10),vis,r2:r2.length,regs});
  }
}

/* ---------- part 2: in the browser ---------- */
(async()=>{
  const b=await chromium.launch();
  const open=async f=>{ const p=await b.newPage({viewport:{width:1300,height:1000}}); const errs=[];
    p.on("pageerror",e=>errs.push(String(e))); await p.goto("file://"+path.resolve(f)); await p.waitForTimeout(1800); return {p,errs}; };
  const full=await open(FULL);
  /* everything a reader can see for one village, rendered by the page's own functions */
  const snap=(keys)=>({fn:(keys)=>{
    const out={};
    keys.forEach(s=>{ const d=DATA.find(x=>x.s===s); if(!d) return;
      const o={card:villageCard(d)};
      if(SIDX[s]!==undefined){ infoVillage(d,true,true); o.panel=mapInfo.innerHTML; }
      const cl=CLIM[s]||{g:[],p:[]};
      o.growers={}; [...(cl.g||[]),...(cl.p||[])].forEach(x=>{ o.growers[x[0]]=growersFor(s,x[0]).map(g=>[g.n,g.ha,g.reg]); });
      o.feats={}; RF.forEach((f,k)=>{ if(mapSites[f.v].s!==s) return; pinned=null; infoClimat(f); o.feats[f.r+"|"+f.nm]={rings:JSON.stringify(f.rings),panel:mapInfo.innerHTML}; });
      pinned=null; out[s]=o; });
    return out; },keys});
  for(const a of ["burgundy","chablis"]){
    const at=await open(path.join(OUT,a+".html"));
    ok(a+": loads with no script errors", at.errs.length===0, at.errs);
    const keys=await at.p.evaluate(()=>DATA.map(d=>d.s));
    const s1=snap(keys), F1=await full.p.evaluate(s1.fn,keys), A1=await at.p.evaluate(s1.fn,keys);
    const cards=[],panels=[],grow=[],feats=[],relink=[];
    const nW=Object.keys(A[a].W.value).length, nWF=Object.keys(F.W.value).length;
    /* the one sentence that counts the atlas's producers is expected to change */
    const norm=s=>s.split("none of the "+nWF+" producers").join("none of the N producers");
    const normA=s=>s.split("none of the "+nW+" producers").join("none of the N producers");
    /* a register name the full build linked to a producer who is not in this atlas is shown
       plain here; that is allowed, and listed, but nothing else may differ */
    const relinked=(fg,xg)=>fg.length===xg.length && fg.every((r,i)=>eq(r,xg[i]) || (r[2]===true && xg[i][2]===false && !A[a].W.value[r[0]] && r[1]===xg[i][1]));
    const okRelink=new Set();
    keys.forEach(k=>{ const f=F1[k], x=A1[k];
      Object.keys(f.growers).forEach(n=>{ const fg=f.growers[n], xg=x.growers[n]||[];
        if(!eq(fg,xg) && relinked(fg,xg)){ okRelink.add(k); fg.forEach((r,i)=>{ if(!eq(r,xg[i])) relink.push(k+" | "+n+": "+r[0]+" → "+xg[i][0]); }); } }); });
    keys.forEach(k=>{ const f=F1[k], x=A1[k];
      if(f.card!==x.card) cards.push(k);
      /* a village's place within its ranking group counts only the villages in that atlas */
      const vr=t=>String(t).replace(/(Group \d of 4(?:<\/a>)? · )\d+ of \d+/,"$1");
      if(vr(f.panel)!==vr(x.panel)) panels.push(k);
      Object.keys(f.growers).forEach(n=>{ if(!eq(f.growers[n],x.growers[n]) && !relinked(f.growers[n],x.growers[n]||[])) grow.push([k,n,f.growers[n].length,(x.growers[n]||[]).length]); });
      const fk=Object.keys(f.feats).sort(), xk=Object.keys(x.feats).sort();
      if(!eq(fk,xk)) feats.push([k,"names differ"]);
      fk.forEach(n=>{ if(!x.feats[n]) return; if(f.feats[n].rings!==x.feats[n].rings) feats.push([k,n,"geometry"]); else if(norm(f.feats[n].panel)!==normA(x.feats[n].panel)){ if(okRelink.has(k)&&panelRelinkOnly(f.feats[n].panel,x.feats[n].panel)) return; feats.push([k,n,"panel"]); } }); });
    if(relink.length) T.push("INFO  "+a+": register names the full build had linked to a producer of another atlas, now shown plain: "+[...new Set(relink)].join("; "));
    ok(a+": every village card renders exactly as in the full build ("+keys.length+")", cards.length===0, cards);
    ok(a+": every village map panel renders exactly as in the full build", panels.length===0, panels);
    ok(a+": every climat lists the same growers, hectares and links", grow.length===0, grow.slice(0,8));
    ok(a+": every mapped climat has the same outline and the same map panel", feats.length===0, feats.slice(0,8));
    /* producer panels: the wines shown are the ledger's */
    const dw=await at.p.evaluate(()=>{ const o={}; Object.keys(W).forEach(n=>{ openDom(n,null); o[n]=[...document.querySelectorAll("#dwBody .wlist li")].length; closeDom(); }); return o; });
    const want={}; Object.keys(A[a].W.value).forEach(n=>want[n]=A[a].W.value[n].length);
    const dwbad=Object.keys(want).filter(n=>dw[n]!==want[n]);
    ok(a+": every producer panel opens and shows its wines for this atlas ("+Object.keys(want).length+")", dwbad.length===0, dwbad.slice(0,8).map(n=>[n,dw[n],want[n]]));
    /* search: names from elsewhere find nothing, names from here find their card */
    const otherNames=F.DATA.value.filter(d=>owner(d.s)!==a).map(d=>d.n.replace(" & Flagey-Échezeaux",""));
    const ownNames=A[a].DATA.value.map(d=>d.n.replace(" & Flagey-Échezeaux",""));
    const sr=await at.p.evaluate(([oth,own])=>{ const q=document.getElementById("q"), r={stray:[],missing:[]};
      const run=t=>{ q.value=t; q.dispatchEvent(new Event("input",{bubbles:true})); return [...document.querySelectorAll(".vcard")].map(c=>c.id); };
      oth.forEach(n=>{ const hit=run(n).filter(id=>{ const d=DATA.find(x=>x.s===id); return d && d.n.toLowerCase().indexOf(n.toLowerCase())>=0; }); if(hit.length) r.stray.push(n); });
      own.forEach(n=>{ if(!run(n).length) r.missing.push(n); });
      run(""); return r; },[otherNames,ownNames]);
    await at.p.waitForTimeout(300);
    ok(a+": searching another atlas's appellation finds no card of that name; every own appellation is found", sr.stray.length===0&&sr.missing.length===0, sr);
    /* the page text says nothing about what is no longer here */
    const txt=await at.p.evaluate(()=>{ document.querySelectorAll("details").forEach(d=>d.open=true); return document.body.innerText; });
    const mac=["Mâconnais","Pouilly-Fuissé","Saint-Véran","Viré-Clessé","Pouilly-Loché","Pouilly-Vinzelles","Mâcon-"];
    const okMac=["the Mâconnais and Beaujolais are not covered"];
    let t2=txt; okMac.forEach(s=>t2=t2.split(s).join(""));
    const macHits=mac.filter(m=>t2.indexOf(m)>=0).map(m=>m+": …"+t2.slice(Math.max(0,t2.indexOf(m)-60),t2.indexOf(m)+40).replace(/\n/g," ")+"…");
    if(a==="chablis") ok(a+": no Mâconnais in the page text", macHits.length===0, macHits);
    if(a==="burgundy"){
      const allowCh=["Chablis has its own atlas","Chablis has its own atlas;"];
      let t3=txt; allowCh.forEach(s=>t3=t3.split(s).join(""));
      const ch=[]; let i=-1; while((i=t3.indexOf("Chablis",i+1))>=0) ch.push(t3.slice(Math.max(0,i-70),i+30).replace(/\n/g," "));
      ok("burgundy: Chablis is named only where the page points to its own atlas", ch.length===0, ch);
    } else {
      const cote=["Côte de Nuits","Côte de Beaune","Gevrey","Vosne","Meursault","Puligny","Montrachet","Corton","Mercurey","Givry","Rully","Montagny"];
      const hits=cote.filter(w=>txt.indexOf(w)>=0).map(w=>w+": …"+txt.slice(Math.max(0,txt.indexOf(w)-60),txt.indexOf(w)+30).replace(/\n/g," "));
      ok("chablis: no Côte d'Or or Chalonnaise village named in the page text", hits.length===0, hits);
    }
    /* map: the home view holds every village; every village can be flown to */
    const mp=await at.p.evaluate(()=>{ const inH=[]; EXT.forEach((e,i)=>{ if(!e.poly) return; const b=bbox(e.poly);
        if(b[0]<HOME[0]||b[2]>HOME[0]+HOME[2]||b[1]<HOME[1]||b[3]>HOME[1]+HOME[3]) inH.push(mapSites[i].s); });
      const fly=[]; mapSites.forEach((d,i)=>{ try{ zoomTo(i,false); }catch(e){ fly.push(d.s+": "+e.message); } }); resetMap();
      return {outside:inH,fly,chips:[...document.querySelectorAll("[data-cote]")].map(c=>c.dataset.cote)}; });
    ok(a+": the opening view holds every village, and every village can be flown to", mp.outside.length===0&&mp.fly.length===0, mp);
    ok(a+": region chips match the atlas", a==="burgundy"?eq(mp.chips,["all","nuits","beaune","chalonnaise","maconnais"]):mp.chips.length===0, mp.chips);
    ok(a+": still no script errors after all of the above", at.errs.length===0, at.errs);
    await at.p.close();
  }
  await b.close();
  console.log(T.join("\n")); console.log(fails?"*** "+fails+" FAILURES ***":"all green"); process.exit(fails?1:0);
})();
