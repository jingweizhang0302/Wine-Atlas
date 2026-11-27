/* The Chablis atlas on its own: what the Burgundy tests used to check about Chablis, now
   checked here with real clicks where it matters. node split/chablistest.js [chablis.html] */
const {chromium,devices}=require("playwright"), path=require("path");
const F="file://"+path.resolve(process.argv[2]||"split/out/chablis.html");
const T=[]; const ok=(n,c,x)=>T.push((c?"PASS  ":"FAIL  ")+n+(c||x===undefined?"":"  "+JSON.stringify(x).slice(0,400)));
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:950}}); const errs=[]; p.on("pageerror",e=>errs.push(String(e)));
  await p.goto(F); await p.waitForTimeout(1800);
  const s0=await p.evaluate(()=>({t:document.title,h1:document.querySelector("h1").textContent,cards:[...document.querySelectorAll(".vcard")].map(c=>c.id),
    chips:document.querySelectorAll("[data-cote]").length,vrank:!!document.getElementById("vrank"),scale:!!document.getElementById("scale"),
    xs:svgMap.classList.contains("xs"),shade:document.querySelectorAll("[data-shade]").length,rf:RF.length,kob:RF.filter(f=>f.kob).length,
    link:[...document.querySelectorAll(".mast a")].map(a=>a.href), ha:Math.round(DATA.reduce((a,d)=>a+d.total,0))}));
  ok("titled Chablis Atlas", s0.t==="Chablis Atlas"&&s0.h1==="Chablis Atlas");
  ok("four cards: Petit Chablis, Chablis, Irancy, Saint-Bris", s0.cards.join()==="petit-chablis,chablis,irancy,saint-bris", s0.cards);
  ok("no region chips, no village ranking, no Côte d'Or scale", s0.chips===0&&!s0.vrank&&!s0.scale);
  ok("the map shades by standing within the appellation, with no Côte d'Or toggle", !s0.xs&&s0.shade===0);
  ok("all 23 surveyed Chablis outlines drawn, plus the premier crus outlined from the BIVB map", s0.rf-s0.kob===23&&s0.kob>=20, [s0.rf,s0.kob]);
  ok("the total is 5,216 ha (782.71 + 4,032.89 + 102.92 + 164.18 + 133.17)", s0.ha===5216, s0.ha);
  ok("links back to the Burgundy Atlas", s0.link.some(h=>/8eZ1U8fJPfyLVs4zmQpuVc/.test(h)), s0.link);

  /* search */
  const type=async q=>{ await p.fill("#q",""); await p.type("#q",q,{delay:15}); await p.waitForTimeout(350); return p.evaluate(()=>[...document.querySelectorAll(".vcard")].map(c=>c.id)); };
  for(const [q,want] of [["raveneau","chablis"],["les clos","chablis"],["montmains","chablis"],["irancy","irancy"]]){ const r=await type(q); ok(`'${q}' finds ${want}`, r.includes(want), r); }
  ok("'gevrey' finds nothing", (await type("gevrey")).length===0);
  await p.fill("#q",""); await p.waitForTimeout(300);

  /* colour and cru filters */
  const click=async sel=>{ await p.evaluate(s=>document.querySelector(s).click(),sel); await p.waitForTimeout(300); return p.evaluate(()=>({ids:[...document.querySelectorAll(".vcard")].map(c=>c.id),ranks:[...new Set([...document.querySelectorAll("#svgMap g.cellg")].map(g=>RF[+g.dataset.ri].r))],drawn:document.querySelectorAll("#svgMap g.cellg").length})); };
  let r=await click('[data-colour="r"]'); ok("white-only keeps Chablis, drops Irancy", r.ids.includes("chablis")&&!r.ids.includes("irancy"), r.ids); await click('[data-colour="r"]');
  r=await click('[data-colour="w"]'); ok("red-only keeps Irancy, drops Chablis", r.ids.includes("irancy")&&!r.ids.includes("chablis"), r.ids); await click('[data-colour="w"]');
  await click('[data-cru="v"]'); r=await click('[data-cru="1"]');
  ok("grand-cru-only keeps Chablis alone and draws its seven grands crus", r.ids.join()==="chablis"&&r.ranks.join()==="g"&&r.drawn===7, r);
  await click('[data-cru="1"]'); await click('[data-cru="v"]');

  /* ranks */
  const rk=await p.evaluate(()=>({p:[...document.querySelectorAll('#chablis ul.clist:not(.gc)[data-rank="3"] [data-clim]')].map(x=>x.dataset.clim),g:[...document.querySelectorAll('#chablis ul.clist.gc[data-rank="3"] [data-clim]')].map(x=>x.dataset.clim)}));
  ok("first ranks: Montée de Tonnerre leads the premier crus, Les Clos the grands crus", rk.p[0]==="Montée de Tonnerre"&&rk.g.join()==="Les Clos", rk);

  /* the map, by real clicks */
  await p.evaluate(()=>{ zoomTo(SIDX["chablis"],false); document.getElementById("svgMap").scrollIntoView({block:"center"}); }); await p.waitForTimeout(700);
  const target=async nm=>p.evaluate(nm=>{ const k=RF.findIndex(f=>f.nm===nm); const g=document.querySelector('g.cellg[data-ri="'+k+'"]'); if(!g) return null; const r=g.getBoundingClientRect();
    for(let i=0;i<600;i++){ const x=r.left+Math.random()*r.width, y=r.top+Math.random()*r.height; if(x<0||y<0||x>innerWidth||y>innerHeight) continue; const e=document.elementFromPoint(x,y); if(e&&e.closest("g.cellg")===g) return [x,y]; } return null; },nm);
  for(const nm of ["Les Clos","Fourchaume","Vaudésir"]){
    const pt=await target(nm); if(!pt){ ok(nm+" can be clicked on the map", false); continue; }
    await p.mouse.click(pt[0],pt[1]); await p.waitForTimeout(400);
    const info=await p.evaluate(()=>document.getElementById("mapInfo").innerText);
    ok(nm+" can be clicked on the map and opens its panel", info.split("\n")[0].trim()===nm, info.slice(0,80));
    if(nm==="Les Clos"){ const gr=await p.evaluate(()=>growersFor("chablis","Les Clos").map(g=>g.n)); ok("Les Clos names Raveneau and Vincent Dauvissat", gr.some(n=>/Raveneau/.test(n))&&gr.some(n=>/Vincent Dauvissat/.test(n)), gr.slice(0,12)); }
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  }
  const lab=await p.evaluate(()=>{ const ts=[...document.querySelectorAll('#svgMap text.clab')].filter(t=>getComputedStyle(t).display!=="none").map(t=>t.getBoundingClientRect()); let ov=0;
    for(let i=0;i<ts.length;i++) for(let j=i+1;j<ts.length;j++){ const a=ts[i],c=ts[j]; if(Math.min(a.right,c.right)-Math.max(a.left,c.left)>2&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>3) ov++; } return {n:ts.length,ov}; });
  ok("zoomed to Chablis, climat names show and none overlap", lab.n>=10&&lab.ov===0, lab);
  await p.evaluate(()=>resetMap()); await p.waitForTimeout(700);
  ok("All villages returns to the Chablis home view", await p.evaluate(()=>vbCur.every((v,i)=>Math.abs(v-HOME[i])<0.5)));

  /* producer panels show Chablis wines only */
  const dw=await p.evaluate(()=>{ const bad=[]; Object.keys(W).forEach(n=>{ openDom(n,null); [...document.querySelectorAll("#dwBody .wlist li")].forEach(li=>{ const t=li.innerText;
      if(!/^(Chablis|Petit Chablis|Irancy|Saint-Bris|Sauvignon de Saint-Bris|Bourgogne)/.test(t.trim())) bad.push(n+": "+t.slice(0,50)); }); closeDom(); }); return bad; });
  ok("every producer panel lists only Chablis and Auxerrois wines (or plain Bourgogne)", dw.length===0, dw.slice(0,6));
  ok("no script errors", errs.length===0, errs);
  await p.close();

  const ph=await b.newPage({...devices["Pixel 5"]}); const pe=[]; ph.on("pageerror",e=>pe.push(String(e)));
  await ph.goto(F); await ph.waitForTimeout(1800);
  ok("phone: no horizontal overflow, no errors", !(await ph.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))&&pe.length===0, pe);
  await b.close();
  console.log(T.join("\n")); console.log(T.some(t=>t.startsWith("FAIL"))?"*** FAILURES ***":"all green");
})();
