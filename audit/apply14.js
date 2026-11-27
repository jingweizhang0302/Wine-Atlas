/* Map text is larger, and grows further on a narrow screen: sizes were fixed in map
   units, so on a phone, where the map is drawn smaller, names shrank with it. --ts is
   the screen factor (1 on a desktop-width map, up to 1.7 on a phone). Climat names
   that then collide go out on leader lines (apply12.js). Runs after apply13.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const S=(old,px)=>rep(old,old.replace(/calc\(var\(--mz,1\)\*[0-9.]+px\)/,`calc(var(--mz,1)*var(--ts,1)*${px}px)`));
S('.mlab{font-family:var(--font-body);font-size:calc(var(--mz,1)*11px)',13.5);
S('.mlab.big{font-size:calc(var(--mz,1)*12.5px)',15);
S('.mlab.clab{font-size:calc(var(--mz,1)*11px)',13);
S('.mlab.clab.big{font-size:calc(var(--mz,1)*13px)',15);
S('.rlab{display:none;font-size:calc(var(--mz,1)*17px)',19);
S('.tlab{font-family:var(--font-body);font-size:calc(var(--mz,1)*8px)',11);
S('.tlab.big{font-size:calc(var(--mz,1)*10px)',13);
S('.zlab{font-family:var(--font-body);font-size:calc(var(--mz,1)*8px)',10.5);
/* the placement pass sizes its boxes from the same numbers */
rep('const ri=+t.dataset.ri, f=RF[ri], g=f.r==="g", fs=mz*(g?13:11);',
    'const ri=+t.dataset.ri, f=RF[ri], g=f.r==="g", fs=mz*TS*(g?15:13);');
rep('nw:(+t.dataset.fit)*mz*(g?1.12:1.18),','nw:(+t.dataset.fit)*mz*TS*(g?1.27*15/13:1.2*13/11),');
rep('function labelPass(){',
`let TS=1;
function setTS(){
  const w=svgMap.getBoundingClientRect().width||620;
  TS=Math.max(1,Math.min(1.7,560/w));
  svgMap.style.setProperty("--ts",TS.toFixed(3));
}
window.addEventListener("resize",()=>{ setTS(); queueLabels(); });
function labelPass(){
  setTS();`);
/* village names are spaced for the larger size */
rep('if(g[k].y-g[k-1].y<11.5) g[k].y=g[k-1].y+11.5;','if(g[k].y-g[k-1].y<13.5) g[k].y=g[k-1].y+13.5;');
/* a town near the right edge is named on its left, so the name is not cut off */
rep('     + `<text class="tlab${t[3]?" big":""}" x="${(c[0]+5).toFixed(1)}" y="${(c[1]+3).toFixed(1)}">${t[2]}</text>`;',
    '     + `<text class="tlab${t[3]?" big":""}" x="${(c[0]+(c[0]>VBW-90?-5:5)).toFixed(1)}" y="${(c[1]+3).toFixed(1)}"${c[0]>VBW-90?\' text-anchor="end"\':""}>${t[2]}</text>`;');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply14 done");
