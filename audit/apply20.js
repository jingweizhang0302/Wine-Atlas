/* Village names placed so they never sit on a neighbouring village (see audit/vlab-code.js).
   Replaces the placeVillageLabels of apply15.js. Runs after apply19.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
const a=h.indexOf("function placeVillageLabels(){"), z=h.indexOf("\nfunction labelPass(){");
if(a<0||z<a||h.indexOf("function placeVillageLabels(){",a+1)>=0) throw new Error("placeVillageLabels anchor");
h=h.slice(0,a)+fs.readFileSync("audit/vlab-code.js","utf8").trimEnd()+h.slice(z);
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply20 done");
