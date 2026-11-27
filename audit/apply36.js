/* Scale lists: the ☆ shows in band 4 too, and each band's heading gives its total area — grands
   crus at their published figures, premier crus at their published figure or the area measured
   from the map outline (then the total is marked ≈), with a count of any that have no size.
   Runs after apply35.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep("(b<=3?((RK[o.s+","(b<=4?((RK[o.s+");
rep(`(by[b]=by[b]||[]).push({n:x[0],v:d.n.replace(" & Flagey-Échezeaux",""),s:d.s,lv,ha,`,
    `const num=typeof x[1]==="number"&&(lv==="g"||cl.ph)?x[1]:(est!=null?+est:null);
      (by[b]=by[b]||[]).push({num,approx:num!=null&&!(typeof x[1]==="number"&&(lv==="g"||cl.ph)),n:x[0],v:d.n.replace(" & Flagey-Échezeaux",""),s:d.s,lv,ha,`);
rep("    h+=`<div class=\"xrow\"><div class=\"xhd\"><span class=\"xn\">${b}</span><span class=\"xl\">${XLAB[b]}</span><span class=\"xc\">${a.length}</span></div>`;",
`    const tot=a.reduce((s,o)=>s+(o.num||0),0), apx=a.some(o=>o.approx), none=a.filter(o=>o.num==null).length;
    const tha=a.length?\`<span class="xha" title="\${apx?"Includes premier cru areas measured from the map outline, which can be a quarter out":"Published areas"}\${none?" — "+none+" climat"+(none>1?"s":"")+" with no size not counted":""}">\${apx?"≈ ":""}\${fmtHa(Math.round(tot*100)/100)} ha\${none?\` <i>+\${none} unsized</i>\`:""}</span>\`:"";
    h+=\`<div class="xrow"><div class="xhd"><span class="xn">\${b}</span><span class="xl">\${XLAB[b]}</span>\${tha}<span class="xc">\${a.length}</span></div>\`;`);
rep(".xc{",".xha{font-family:var(--font-data);font-size:11px;color:var(--ink-2);margin-left:auto;white-space:nowrap}\n.xha i{font-style:normal;color:var(--ink-3)}\n.xha+.xc{margin-left:10px}\n.xc{");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply36 done");
