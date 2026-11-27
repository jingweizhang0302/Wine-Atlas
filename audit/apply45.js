/* On a phone the sticky filter bar (search + four chip rows) takes a large share of the screen.
   A "Filters" button beside the search folds the chip rows away, leaving the search (and the
   results bar under it); it says how many filter groups are narrowed while folded. The choice
   is kept per viewer (localStorage, wrapped). Only shown on narrow screens; on wider ones the
   bar is always open. Runs after apply44.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`      <button class="clr" id="qclear" type="button" aria-label="Clear search" hidden>&times;</button>
    </label>`,`      <button class="clr" id="qclear" type="button" aria-label="Clear search" hidden>&times;</button>
    </label>
    <button class="ctog" id="ctog" type="button" aria-expanded="true" aria-controls="ctlRows" title="Show or hide the filters"><span class="ctog-t">Filters</span><span class="ctog-n" id="ctogN"></span><span class="ctog-c" aria-hidden="true">▴</span></button>`);
rep(`<div class="wrap controls-in">`,`<div class="wrap controls-in" id="ctlRows">`);
rep(`.chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}`,`.chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ctog{display:none;flex:none;align-items:center;gap:5px;font:inherit;font-size:13px;font-weight:500;color:var(--ink-2);
  background:var(--panel);border:1px solid var(--line-2);border-radius:7px;padding:7px 10px;cursor:pointer}
.ctog-n{font-size:11px;font-weight:600;color:var(--accent)}
.ctog-n:empty{display:none}
.ctog-c{font-size:11px;color:var(--ink-3)}
@media (max-width:760px){
  .ctog{display:inline-flex}
  .controls.folded .controls-in>.chips,.controls.folded #starOpen{display:none!important}
  .controls.folded .controls-in{padding-block:7px}
}`);
rep("function closeDom(){",`/* ---------- fold the filter rows (phones) ---------- */
(function(){
  const bar=document.querySelector(".controls"), b=document.getElementById("ctog"); if(!bar||!b) return;
  const K="atlas-filters-folded";
  const narrowedGroups=()=>[...document.querySelectorAll(".controls-in>.chips")].filter(g=>{
    const all=g.querySelector('[data-cote="all"]'); if(all) return all.getAttribute("aria-pressed")!=="true";
    return !!g.querySelector('.chip[aria-pressed="false"]'); }).length;
  function paint(){ const f=bar.classList.contains("folded"), n=narrowedGroups();
    b.setAttribute("aria-expanded",String(!f)); b.querySelector(".ctog-c").textContent=f?"▾":"▴";
    document.getElementById("ctogN").textContent=f&&n?n+" set":""; 
    b.setAttribute("aria-label",(f?"Show filters":"Hide filters")+(f&&n?", "+n+" narrowed":"")); }
  function set(f){ bar.classList.toggle("folded",f); try{ localStorage.setItem(K,f?"1":"0"); }catch(e){} paint(); }
  try{ if(localStorage.getItem(K)==="1") bar.classList.add("folded"); }catch(e){}
  b.addEventListener("click",()=>set(!bar.classList.contains("folded")));
  document.addEventListener("click",e=>{ if(e.target.closest&&e.target.closest(".controls .chip")) setTimeout(paint,0); });
  paint();
})();
function closeDom(){`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply45 done");
