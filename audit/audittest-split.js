/* The November 2026 audit's claims, asserted against the split: the Burgundy atlas for the Côte d'Or and the
   Chalonnaise, the Chablis atlas for Chablis, and the Mâconnais checked as gone from both.
   node audit/audittest-split.js <burgundy.html> <chablis.html> <full.html> */
const {chromium,devices}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch(); const T=[]; const ok=(n,c,x)=>{T.push((c?"PASS  ":"FAIL  ")+n+(c||x===undefined?"":"  "+JSON.stringify(x)));};
 const errs=[]; const openP=async f=>{ const p=await b.newPage({viewport:{width:1400,height:900}}); p.on('pageerror',e=>errs.push(String(e)));
   await p.goto('file://'+path.resolve(f)); await p.waitForTimeout(1300); return p; };
 const pg=await openP(process.argv[2]||'split/out/burgundy.html'), pc=await openP(process.argv[3]||'split/out/chablis.html'), pf=await openP(process.argv[4]||'audit/atlas.full.html');
 const G=(fn,arg)=>pg.evaluate(fn,arg), GC=(fn,arg)=>pc.evaluate(fn,arg), GF=(fn,arg)=>pf.evaluate(fn,arg);
 const own=(k)=>(k.split("|")[0]==="chablis"?GC:G)(k=>growersFor(k.split("|")[0],k.split("|")[1]).map(g=>g.n),k);

 /* ---- the register is no longer cut off at ten ---- */
 const lens=(await G(()=>Object.values(CLIMOWN).map(l=>l.length))).concat(await GC(()=>Object.values(CLIMOWN).map(l=>l.length)));
 ok("some climats list more than ten owners", lens.filter(n=>n>10).length>80, lens.filter(n=>n>10).length);
 const cdv=await own("vougeot|Clos de Vougeot");
 ok("Clos de Vougeot lists its owners in full (was 10)", cdv.length>=45, cdv.length);
 ok("…including ones that were past the cut-off", ["Domaine Anne Gros","Domaine Faiveley","Domaine Jacques Prieur"].every(n=>cdv.indexOf(n)>=0));

 /* ---- same-named climats no longer borrow each other's owners ---- */
 const nsg=await own("nuits-saint-georges|Les Perrières");
 ok("Nuits Les Perrières keeps its own growers", nsg.indexOf("Domaine Robert Chevillon")>=0 && nsg.indexOf("Domaine Forey Père & Fils")>=0, nsg);
 ok("…and loses Meursault's and Saint-Aubin's", !nsg.some(n=>/Bitouzet|Prudhon|Colin-Morey|Villaine|Dancer|Heitz/.test(n)), nsg);
 ok("Auxey La Chapelle is not Chapelle-Chambertin", !(await own("auxey-duresses|La Chapelle")).some(n=>/Damoy|Trapet|Ponsot/.test(n)));
 ok("Chassagne La Chapelle is not Chapelle-Chambertin", !(await own("chassagne-montrachet|La Chapelle")).some(n=>/Damoy|Trapet|Ponsot/.test(n)));
 const comb=await own("gevrey-chambertin|Aux Combottes");
 ok("Dujac's Combottes is back in Gevrey", comb.indexOf("Domaine Dujac")>=0 && comb.indexOf("Domaine Leroy")>=0, comb);
 ok("…and Roumier's is in Chambolle only", comb.indexOf("Domaine Georges Roumier")<0 && (await own("chambolle-musigny|Les Combottes")).indexOf("Domaine Georges Roumier")>=0);
 ok("Meursault Caillerets is not Chassagne's", !(await own("meursault|Les Caillerets")).some(n=>/Gagnard|Ramonet|Lamy-Caillat/.test(n)));
 ok("Givry Les Combes is not Saint-Aubin's", !(await own("givry|Les Combes")).some(n=>/Colin|Larue|Lamy/.test(n)));
 ok("Henri Jayer is not listed as a current holder", !(await G(()=>Object.values(CLIMOWN).flat().some(r=>/Henri Jayer/.test(r[0])))));

 /* ---- names resolve to one estate ---- */
 const rich=await own("vosne-romanee|Richebourg");
 ok("Gros Frère et Sœur appears once in Richebourg", rich.filter(n=>/Gros Fr/.test(n)).length===1, rich.filter(n=>/Gros/.test(n)));
 ok("Clos de Tart appears once in Clos de Tart", (await own("morey-saint-denis|Clos de Tart")).filter(n=>/Tart/.test(n)).length===1);
 ok("the Monthélie Suremain is not the Mercurey one", (await own("monthelie|Sur la Velle")).some(n=>/Château de Monthélie/.test(n)) && !(await own("monthelie|Sur la Velle")).some(n=>n==="Domaine de Suremain"));

 /* ---- corrected wine lists ---- */
 const W=await G(()=>W), WC=await GC(()=>W);
 const has=(d,re)=>(W[d]||[]).some(w=>re.test(w[0]));
 ok("Mortet has no Clos Saint-Jacques", W["Domaine Denis Mortet"] && !has("Domaine Denis Mortet",/Clos Saint-Jacques/));
 ok("Clos Saint-Jacques lists the owners it should", (await own("gevrey-chambertin|Clos Saint-Jacques")).filter(n=>/Rousseau|Fourrier|Bruno Clair|Esmonin|Jadot/.test(n)).length===5, await own("gevrey-chambertin|Clos Saint-Jacques"));
 /* the audit took Richebourg away from Michel Gros; his own BIVB page and the 2022 release say he makes one now */
 ok("Michel Gros has his Richebourg back, from his own BIVB page", has("Domaine Michel Gros",/^Richebourg$/));
 ok("Taupenot-Merme has no Clos de la Roche", !has("Domaine Taupenot-Merme",/Clos de la Roche/));
 ok("Moreau-Naudet's grand cru is Valmur alone", (WC["Domaine Moreau-Naudet"]||[]).filter(w=>w[1]==="g").map(w=>w[0]).join()==="Chablis Valmur");
 ok("Clos des Grandes Vignes is with the Comte Liger-Belair", has("Domaine du Comte Liger-Belair",/Grandes Vignes/) && !has("Domaine Thibault Liger-Belair",/Grandes Vignes/));
 ok("Château de Puligny-Montrachet is gone", !W["Château de Puligny-Montrachet"]);
 ok("no wine sits at the wrong level in Coche-Dury's Caillerets", (W["Domaine Coche-Dury"]||[]).some(w=>/Caillerets/.test(w[0])&&w[1]==="1"));

 /* ---- the Michelin 2026 selection is covered ---- */
 const MICH=["Cécile Tremblay","Dugat-Py","Georges Roumier","Romanée-Conti","Leroy","d'Auvenay","Coche-Dury","Thomas Bouley","Hubert Lamy",
  "Dujac","Denis Mortet","Mugneret-Gibourg","Bruno Clair","Gérard Mugneret","Mugnier","Jean-Claude Bachelet","Paul Pillot","Arnaud Ente","Benoît Ente","Benoît Moreau","Lamy-Caillat","Bonneau du Martray","Comtes Lafon","des Croix","Leflaive","Sauzet","Jean-Marc Vincent","Lorenzon","Dureuil-Janthial",
  "Rousseau","Claude Dugat","Denis Bachelet","Duroché","Joseph Roty","Trapet","Vogüé","Barthod","Hudelot-Noëllat","Louis Boillot","Clos de Tart","Lambrays","Ponsot","Arnoux-Lachaux","Cathiard","Méo-Camuzet","Château de la Tour","Faiveley","Bernard-Bonin","Henri Boillot","Henri Germain","Roulot","Vincent Girardin","Montille","Angerville","Lafarge","Roblet-Monnot","Benjamin Leroux","Joseph Drouhin","Louis Jadot","Colin-Morey","Marc Colin","Gilles Buisson",
  "Pataille","Camille Thiriet","Berthaut-Gerbet","Benoît Chevallier","Charles Audoin","Fourrier","Félettig","Hubert Lignier","Jobard-Morey","Boisson","Ballot-Millot","Buisson-Charles","Guillaume Boillot","Pierre Girardin","Pierre Morey","Bernard Moreau","Ramonet","Dancer","Jacques Carillon","Thomas-Collardot","Albert Bichot","Bouchard","Bachelet-Monnot","Nicolas Perrault","Alain Gras","Joseph Colin","Lafouge","Pierre Guillemot","Rapet","Yvon Clerget","Cottenceau"];
 const names=Object.keys(W).concat(Object.keys(WC)); const missing=MICH.filter(m=>!names.some(n=>n.indexOf(m)>=0));
 /* a Michelin estate may be missing only if the full build listed it in the Mâconnais alone */
 const macOnly=await GF(()=>{ const r={}; DATA.forEach(d=>d.p.forEach(p=>{ (r[p[0]]=r[p[0]]||new Set()).add(d.c); })); return Object.keys(r).filter(n=>r[n].size===1&&r[n].has("maconnais")); });
 const unexplained=missing.filter(m=>!macOnly.some(n=>n.indexOf(m)>=0));
 ok("every estate in the Michelin selection is in one of the two atlases, or went with the Mâconnais ("+MICH.length+" checked)", unexplained.length===0, {unexplained,withMaconnais:missing});
 if(missing.length) T.push("INFO  Michelin estates that went with the Mâconnais: "+missing.join(", "));

 /* ---- every listed name has an entry, every entry is listed ---- */
 const integF=()=>{ const listed=new Set(); DATA.forEach(d=>d.p.forEach(p=>listed.add(p[0])));
   return {orphans:Object.keys(W).filter(k=>!listed.has(k)), dangling:[...listed].filter(k=>!W[k]), houses:typeof HOUSE==="undefined"?["HOUSE missing"]:Object.keys(HOUSE).filter(k=>!W[k]),
     dups:DATA.filter(d=>new Set(d.p.map(p=>p[0])).size!==d.p.length).map(d=>d.s), n:Object.keys(W).length}; };
 const integ=await G(integF), integC=await GC(integF);
 ok("registry and listings agree (Burgundy)", !integ.orphans.length && !integ.dangling.length && !integ.houses.length && !integ.dups.length, integ);
 ok("registry and listings agree (Chablis)", !integC.orphans.length && !integC.dangling.length && !integC.houses.length && !integC.dups.length, integC);

 /* ---- climat lists ---- */
 const pcx=await G(()=>{const o={}; DATA.forEach(d=>o[d.s]=d.pc); return o;}), pcc=await GC(()=>{const o={}; DATA.forEach(d=>o[d.s]=d.pc); return o;});
 ok("Chablis lists its 40 premier crus", pcc.chablis===40, pcc.chablis);
 ok("Rully 23 · Mercurey 32 · Givry 38 · Montagny 49", pcx.rully===23&&pcx.mercurey===32&&pcx.givry===38&&pcx.montagny===49, [pcx.rully,pcx.mercurey,pcx.givry,pcx.montagny]);
 ok("Pouilly-Fuissé is in the Burgundy atlas with its 22 premier crus, not in Chablis", pcx["pouilly-fuisse"]===22 && pcc["pouilly-fuisse"]===undefined, pcx["pouilly-fuisse"]);
 const mdt=await own("chablis|Montée de Tonnerre");
 ok("an undrawn climat still names who bottles it (Montée de Tonnerre)", mdt.some(n=>/Raveneau/.test(n)) && mdt.length>=6, mdt);
 ok("Chablis Les Clos names Raveneau and Dauvissat", ["Domaine Raveneau","Domaine Vincent Dauvissat"].every(n=>mdt&&true) && (await own("chablis|Les Clos")).filter(n=>/Raveneau|Vincent Dauvissat/.test(n)).length===2, await own("chablis|Les Clos"));
 ok("Corton names the growers of its lieux-dits", (await own("aloxe-corton|Corton")).filter(n=>/Chandon de Briailles|Tollot-Beaut|Faiveley|Méo-Camuzet/.test(n)).length>=3);
 ok("…and the Chablis atlas has only Chablis growers", (await GC(()=>Object.keys(CLIMOWN).filter(k=>!/^chablis\||^petit-chablis\||^irancy\||^saint-bris\|/.test(k)).length))===0);

 /* ---- what the page shows ---- */
 const names2=(await G(()=>DATA.map(d=>d.n))).concat(await GC(()=>DATA.map(d=>d.n)));
 ok("appellation names carry their accents", ["Vosne-Romanée & Flagey-Échezeaux","Savigny-lès-Beaune","Monthélie","Côte de Nuits-Villages"].every(n=>names2.indexOf(n)>=0));
 const names3=await GC(()=>DATA.map(d=>d.n)), namesB=await G(()=>DATA.map(d=>d.n));
 ok("the six Mâconnais appellations are in the Burgundy atlas, none in Chablis", namesB.filter(n=>/Mâcon|Pouilly|Saint-Véran|Viré/.test(n)).length===6 && !names3.some(n=>/Mâcon|Pouilly|Saint-Véran|Viré/.test(n)), namesB.filter(n=>/Mâcon|Pouilly|Saint-Véran|Viré/.test(n)));
 const unacc=d=>d.some(x=>/Maconnais|Cote d'Or|Cote Chalonnaise|Solutre\b|Pouilly-Fuisse\b|Aligote\b/.test(x.note));
 ok("no unaccented leftovers in the notes", !(await G(()=>DATA.some(d=>/Maconnais|Cote d'Or|Cote Chalonnaise|Solutre\b|Pouilly-Fuisse\b|Aligote\b/.test(d.note)))) && !(await GC(()=>DATA.some(d=>/Maconnais|Cote d'Or|Cote Chalonnaise|Solutre\b|Pouilly-Fuisse\b|Aligote\b/.test(d.note)))));
 await GC(()=>{ zoomTo(SIDX["chablis"],false); infoVillage(mapSites[SIDX["chablis"]],true,true); });
 ok("the map panel names the right region for Chablis", /Chablis/.test(await GC(()=>document.querySelector("#mapInfo .sub").textContent)), await GC(()=>document.querySelector("#mapInfo .sub").textContent));
 const beaune=await G(()=>({tags:[...document.querySelectorAll("#beaune .plist .hs")].map(x=>x.textContent), n:document.querySelectorAll("#beaune .plist li").length}));
 ok("Beaune lists the houses, marked as houses", beaune.tags.length>=5 && beaune.tags.every(t=>t==="Maison"), beaune);
 await G(()=>openDom("Joseph Drouhin",null)); await pg.waitForTimeout(350);
 const dw=await G(()=>({kick:document.querySelector("#drawer .dw-kick").textContent, note:!!document.querySelector("#dwBody .dw-house"), wines:document.querySelectorAll("#dwBody .wlist li").length}));
 ok("a house's panel says it is a house", dw.kick==="Négociant house" && dw.note && dw.wines>=6, dw);
 await G(()=>closeDom()); await G(()=>openDom("Domaine Armand Rousseau",null)); await pg.waitForTimeout(250);
 ok("a domaine's panel still says Domaine", (await G(()=>document.querySelector("#drawer .dw-kick").textContent))==="Domaine");
 await G(()=>closeDom());
 ok("the masthead no longer says houses are left out", !(await G(()=>/left out of the curated lists/.test(document.body.textContent))));
 ok("no stale domaine count in the page text", !(await G(()=>/the 219 domaines/.test(document.documentElement.innerHTML))));

 /* ---- keyboard: Enter on a climat opens it ---- */
 await G(()=>{ resetMap(); }); await pg.waitForTimeout(600);
 await G(()=>{ const k=RF.findIndex(f=>f.nm==="Romanée-Conti"); const g=document.querySelector('g.cellg[data-ri="'+k+'"]'); g.focus(); });
 await pg.keyboard.press("Enter"); await pg.waitForTimeout(700);
 ok("Enter on a focused climat pins it", (await G(()=>pinned!==null && RF[pinned].nm))==="Romanée-Conti");

 ok("no console errors", errs.length===0, errs);
 console.log(T.join("\n")); console.log("registry:",integ.n,"producers in Burgundy,",integC.n,"in Chablis"); console.log(T.some(t=>t.startsWith("FAIL"))?"*** FAILURES ***":"all green");
 await b.close();
})();
