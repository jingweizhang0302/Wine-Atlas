/* Village names stay up until the map is close enough for a single village to be read
   plot by plot. Three bands by visible width (share of the full frame):
     ≥ ZM        villages only (and regions when wide)
     ZC … ZM     villages, plus grand cru names that fit inside their plot
     < ZC        climat names, with leaders; village names give way
   Runs after apply15.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep('  svgMap.classList.toggle("zoomed", v[2] < VBW*0.11);',
    '  svgMap.classList.toggle("zoomed", v[2] < VBW*ZC);\n  svgMap.classList.toggle("midz", v[2] >= VBW*ZC && v[2] < VBW*ZM);');
rep('let vbCur=[0,0,VBW,VBH]','/* label bands, see audit/apply16.js */\nlet ZC=0.045, ZM=0.11;\nlet vbCur=[0,0,VBW,VBH]');
rep('  if(vbCur[2]>=VBW*0.11){ texts.forEach(t=>t.classList.add("nofit")); return; }',
`  const MID=vbCur[2]>=VBW*ZC && vbCur[2]<VBW*ZM;
  if(vbCur[2]>=VBW*ZM){ texts.forEach(t=>t.classList.add("nofit")); return; }`);
/* in the middle band: grands crus only, in place, and never on top of a village name */
rep('  const boxes=[]; let leads=0; const LEADMAX=16;',
`  const boxes=[]; let leads=0; const LEADMAX=MID?0:16;
  if(MID) svgMap.querySelectorAll("text.vlab").forEach(t=>{ if(t.style.display==="none") return; const b=t.getBBox(); boxes.push([b.x,b.y,b.x+b.width,b.y+b.height]); });`);
rep('  const items=texts.filter(t=>{ const ok=inView(t);',
    '  const items=texts.filter(t=>{ const ok=inView(t)&&(!MID||RF[+t.dataset.ri].r==="g");');
rep('#svgMap.zoomed .clab{display:block}','#svgMap.zoomed .clab,#svgMap.midz .clab.big{display:block}');
/* a village click frames it tightly enough to land in the climat band */
rep("  const pad=Math.max(w,hh)*0.35;","  const pad=Math.max(w,hh)*0.15;");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply16 done");
