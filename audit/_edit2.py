import io
def edit(p, pairs):
    s=io.open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    io.open(p,'w',encoding='utf-8').write(s)
edit('jumptest.js',[
 ('''    const ul=document.querySelector("#"+v+" .clist:not(.gc)")||document.querySelector("#"+v+" .clist");
    const items=[...ul.children];''',
  '''    /* the lists are split by rank now, so find the list that holds this climat rather than
       assuming one premier cru list per card */
    const btn0=[...document.querySelectorAll("#"+v+" [data-clim]")].find(b=>b.dataset.clim===c);
    const ul=btn0.closest("ul.clist");
    const items=[...ul.children];
    /* and nothing in the card's OTHER rank lists may change column either */
    const others=[...document.querySelectorAll("#"+v+" ul.clist li")].filter(li=>li.parentNode!==ul&&li.querySelector("[data-clim]"));
    const ox=()=>others.map(li=>Math.round(li.getBoundingClientRect().left));
    const oxBefore=ox();'''),
 ('''    const after=snap();
    const movedCol=before.filter((o,i)=>o.nm!==c && o.x!==after[i].x).map(o=>o.nm);''',
  '''    const after=snap();
    const oxAfter=ox();
    const movedCol=before.filter((o,i)=>o.nm!==c && o.x!==after[i].x).map(o=>o.nm)
      .concat(others.filter((li,i)=>oxBefore[i]!==oxAfter[i]).map(li=>"(other list) "+li.querySelector("[data-clim]").dataset.clim));'''),
 ('''  // the exact case in the comment: Fixin, 6 premier crus, expanding the 4th''','''  // Fixin: a short rank list'''),
 ('''  const ch=await probe("chassagne-montrachet","Morgeot");''','''  // a long rank list, expanding a row in the middle of it
  const bm=await probe("beaune","Les Marconnets");
  console.log("beaune/Les Marconnets:",bm);
  ok("Beaune second rank ("+bm.count+" crus): nothing changes column", bm.movedCol.length===0 && bm.count>=15);
  ok("Beaune second rank: clicked row stays put", !bm.clickedMoved);

  const ch=await probe("chassagne-montrachet","Morgeot");'''),
 ('''  // reading order still alphabetical across the grid''','''  // reading order follows rank now; logged for the record'''),
 ('''    const ul=document.querySelector("#fixin .clist");
    [...ul.children].find(li=>(li.querySelector("[data-clim]")||{}).dataset?.clim==="Hervelets")
      .querySelector("[data-clim]").click();''',
  '''    const hb=[...document.querySelectorAll("#fixin [data-clim]")].find(b=>b.dataset.clim==="Hervelets");
    const ul=hb.closest("ul.clist");
    hb.click();'''),
])
edit('bgtest.js',[
 ('''      const ul=document.querySelector("#"+v+" .clist"+(n==="Les Clos"?".gc":":not(.gc)"));
      const li=[...(ul?ul.children:[])].find(x=>(x.querySelector("[data-clim]")||{}).dataset?.clim===n);''',
  '''      /* found by the climat, not by "the" list: each level is split into rank lists now */
      const b0=[...document.querySelectorAll("#"+v+" ul.clist"+(n==="Les Clos"?".gc":":not(.gc)")+" [data-clim]")].find(b=>b.dataset.clim===n);
      const li=b0?b0.closest("li"):null;'''),
 ('''    const ul=document.querySelector("#chablis .clist.gc");
    const li=[...ul.children].find(x=>(x.querySelector("[data-clim]")||{}).dataset?.clim==="Les Clos");''',
  '''    const li=[...document.querySelectorAll("#chablis ul.clist.gc [data-clim]")].find(b=>b.dataset.clim==="Les Clos").closest("li");'''),
])
print('ok')
