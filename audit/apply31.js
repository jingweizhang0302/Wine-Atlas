/* While a search is typed, the results bar sits in the sticky filter bar, right under the filters,
   so it stays on screen wherever the page is scrolled; with only filters narrowed it stays in its
   usual place below the bar. Runs after apply30.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(`<div class="wrap"><div class="results" id="results" hidden></div></div>`,
    `<div class="wrap" id="resHome"><div class="results" id="results" hidden></div></div>`);
rep(`      <button class="chip" type="button" data-tier="1" aria-pressed="true">Accessible</button>
    </div>
  </div>
</div>`,`      <button class="chip" type="button" data-tier="1" aria-pressed="true">Accessible</button>
    </div>
  </div>
  <div class="wrap" id="resDock"></div>
</div>`);
rep("function searchFeedback(){\n  const el=$(\"#results\"); if(!el) return;",
`function searchFeedback(){
  const el=$("#results"); if(!el) return;
  { const dock=$("#resDock"), home=$("#resHome"), want=state.q?dock:home;   /* typed search: under the filters */
    if(dock&&home&&el.parentNode!==want) want.appendChild(el); }`);
rep(".results[hidden]{display:none}",`.results[hidden]{display:none}
#resDock .results{margin:0 0 10px;padding:8px 12px}
#resDock:empty{display:none}`);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply31 done");
