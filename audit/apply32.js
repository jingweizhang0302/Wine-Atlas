/* Back to top lands just below the masthead, with the search bar and filters at the top of the
   screen, instead of on the title. Runs after apply31.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`  var SHOW=420, on=false;
  function sync(){
    var y=window.scrollY||document.documentElement.scrollTop||0, want=y>SHOW;`,`  var on=false;
  /* where the filter bar sits before it sticks: the bottom of whatever comes before it */
  function barTop(){ var c=document.querySelector(".controls"), p=c&&c.previousElementSibling;
    return p ? Math.max(0,Math.round(p.getBoundingClientRect().bottom+(window.scrollY||0))) : 0; }
  function sync(){
    var y=window.scrollY||document.documentElement.scrollTop||0, want=y>barTop()+420;`);
rep(`    window.scrollTo({top:0,left:0,behavior:reduce?"auto":"smooth"});
    try{ if(location.hash) history.replaceState(null,"",location.pathname+location.search); }catch(_){}
    var h1=document.querySelector(".mast h1");
    if(h1){ h1.setAttribute("tabindex","-1"); try{ h1.focus({preventScroll:true}); }catch(_){ } }`,
`    window.scrollTo({top:barTop(),left:0,behavior:reduce?"auto":"smooth"});
    try{ if(location.hash) history.replaceState(null,"",location.pathname+location.search); }catch(_){}
    var c=document.querySelector(".controls");       /* not the search box itself: that would pop a phone keyboard */
    if(c){ c.setAttribute("tabindex","-1"); c.style.outline="none"; try{ c.focus({preventScroll:true}); }catch(_){ } }`);
rep('<button id="toTop" type="button" aria-label="Back to top" title="Back to top">','<button id="toTop" type="button" aria-label="Back to the search and filters" title="Back to the search and filters">');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply32 done");
