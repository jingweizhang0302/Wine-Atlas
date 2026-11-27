/* The search results bar is hidden with the hidden attribute, but its own display:flex beat the
   browser's [hidden] rule, so an empty bordered bar sat under the controls on every load.
   Found while checking the Chablis split. Runs after apply17.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep(".results .rtxt{",".results[hidden]{display:none}\n.results .rtxt{");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply18 done");
