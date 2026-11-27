/* The four reference sections fold away, each on its own. Runs after apply6.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep('buildScale(); buildVillageRank();\n',
`buildScale(); buildVillageRank();
/* Map, chart, village comparison and climat comparison each fold to their heading. The
   choice is remembered per browser; storage can be missing or refuse, so it is optional. */
(function(){
  const KEY="atlas-folded"; let folded={};
  try{ folded=JSON.parse(localStorage.getItem(KEY)||"{}")||{}; }catch(e){}
  ["map","overview","vrank","scale"].forEach(id=>{
    const sec=document.getElementById(id), hd=sec&&sec.querySelector(".panel-hd"); if(!hd) return;
    const b=document.createElement("button");
    b.type="button"; b.className="fold"; b.setAttribute("aria-controls",id);
    const set=on=>{ sec.classList.toggle("folded",on); b.setAttribute("aria-expanded",String(!on));
      b.innerHTML='<span aria-hidden="true">'+(on?"▸":"▾")+'</span> '+(on?"Show":"Hide");
      b.setAttribute("aria-label",(on?"Show ":"Hide ")+hd.querySelector("h2").textContent); };
    b.addEventListener("click",()=>{ const on=!sec.classList.contains("folded"); set(on);
      folded[id]=on; try{ localStorage.setItem(KEY,JSON.stringify(folded)); }catch(e){} });
    hd.appendChild(b); set(!!folded[id]);
  });
})();
`);
rep(`/* the Côte d'Or scale */`,
`.panel-hd .fold{all:unset;box-sizing:border-box;cursor:pointer;margin-left:auto;font-size:12px;color:var(--ink-2);
  border:1px solid var(--line-2);border-radius:6px;padding:4px 10px;white-space:nowrap;flex:none}
.panel-hd .fold:hover{color:var(--ink);border-color:var(--ink-3)}
.panel-hd .fold:focus-visible{outline:2px solid var(--accent-ink);outline-offset:1px}
.panel-hd .btn + .fold{margin-left:8px}
.panel.folded > *:not(.panel-hd){display:none !important}
.panel.folded .panel-hd{margin-bottom:0}
.panel.folded .panel-hd .btn{display:none}
/* the Côte d'Or scale */`);
/* Found by the fold test: on a phone the chart's row of sort chips is wider than the screen,
   and a bare 1fr column grows to fit its content — so the whole main column, and every
   section in it, was laid out 18px wider than the viewport and clipped on the right. */
rep(`@media (max-width:860px){.grid{grid-template-columns:1fr;gap:20px}}`,
    `@media (max-width:860px){.grid{grid-template-columns:minmax(0,1fr);gap:20px}}`);
/* Even spacing between the cards. The chart had no bottom margin, so the village comparison
   sat flush against it while every other pair had 16px; the village cards used 14px. One
   rule for the sections, the same gap for the village cards. */
rep(`.panel.folded > *:not(.panel-hd){display:none !important}`,
`main > section.panel{margin-bottom:16px !important}
.villages{gap:16px}
.panel.folded > *:not(.panel-hd){display:none !important}`);
/* Closing the producer card (or the results card) handed focus back to whatever opened it.
   focus() also scrolls its target into view — and for a card opened from the results list
   that target is the "Show results" button at the top of the page, so clicking off the card
   threw the reader from wherever they were back to the top. Focus still returns; the page
   stays put. */
rep(`  if(lastFocus && document.contains(lastFocus)) lastFocus.focus();`,
    `  if(lastFocus && document.contains(lastFocus)) lastFocus.focus({preventScroll:true});`);
rep(`  if(rmFocus && document.contains(rmFocus)) rmFocus.focus();`,
    `  if(rmFocus && document.contains(rmFocus)) rmFocus.focus({preventScroll:true});`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply7 done");
