/* Map shading reads the same across colours. Standing was shown by fill-opacity alone, but the
   colours start at very different strengths (dark burgundy red, pale gold white), so a band-5 red
   or red-and-white premier cru could look stronger than a band-3 white. Now each climat's opacity
   is set so its contrast with the map ground is the band's share of one common maximum, whatever
   its colour; the white tokens are a touch deeper so they can reach it. Both views (across the
   Côte d'Or, in its village) and both themes. Runs after apply32.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
rep("--mr-g:#5E0F1F; --mr-p:#A3233D; --mw-g:#A57A00; --mw-p:#D9A815; --mb-g:#3F2368; --mb-p:#7C52B8;","--mr-g:#5E0F1F; --mr-p:#A3233D; --mw-g:#6A4A00; --mw-p:#7F5A00; --mb-g:#3F2368; --mb-p:#6A43A3;");
h=h.split("--mr-g:#F07A8E; --mr-p:#C9455E; --mw-g:#FFE07A; --mw-p:#D1A21C; --mb-g:#C9AEF2; --mb-p:#8F68CF;").join("--mr-g:#F07A8E; --mr-p:#E0627A; --mw-g:#FFE07A; --mw-p:#D1A21C; --mb-g:#C9AEF2; --mb-p:#A383E0;");
rep("function goList(slug,clim){",`/* ---------- even shading ---------- */
const XS_STR=[0,1,.86,.74,.63,.53,.43,.34], Q_STR={q3:1,q2:.7,q1:.46,q0:.36};
/* perceived lightness (CIE L*) of a colour, and of a fill laid over the ground at opacity o */
const rgbOf=c=>{ const m=(c||"").match(/[\\d.]+/g); return m?m.slice(0,3).map(Number):null; };
const lstar=c=>{ const f=v=>{ v/=255; return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4); };
  const Y=.2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]); return Y>.008856?116*Math.cbrt(Y)-16:903.3*Y; };
const over=(c,g,o)=>c.map((v,i)=>v*o+g[i]*(1-o));
function evenShade(){
  const sky=svgMap.querySelector(".sky"); const G=rgbOf(sky?getComputedStyle(sky).fill:getComputedStyle(document.body).backgroundColor); if(!G) return;
  const LG=lstar(G), cs=getComputedStyle(document.documentElement);
  const toks=["--mr-g","--mr-p","--mw-g","--mw-p","--mb-g","--mb-p"].map(t=>{ const d=document.createElement("i"); d.style.color=cs.getPropertyValue(t); document.body.appendChild(d); const c=rgbOf(getComputedStyle(d).color); d.remove(); return c; }).filter(Boolean);
  const K=Math.min(...toks.map(c=>Math.abs(lstar(c)-LG)));        /* the faintest colour at full strength */
  const xs=svgMap.classList.contains("xs"), memo={}, tmemo={};
  const tokRGB=a=>{ if(!a) return null; if(tmemo[a]) return tmemo[a]; const d=document.createElement("i"); d.style.color=a; document.body.appendChild(d); const c=rgbOf(getComputedStyle(d).color); d.remove(); return tmemo[a]=c; };
  /* opacity at which this fill stands the wanted distance from the ground (bisection; contrast rises with opacity) */
  const solve=(c,want)=>{ const k=c.join()+"|"+want.toFixed(2); if(memo[k]!=null) return memo[k];
    let lo=0, hi=1; if(Math.abs(lstar(c)-LG)<=want) return memo[k]=1;
    for(let i=0;i<22;i++){ const m=(lo+hi)/2; if(Math.abs(lstar(over(c,G,m))-LG)<want) lo=m; else hi=m; }
    return memo[k]=hi; };
  svgMap.querySelectorAll("g.cellg").forEach(g=>{
    const cl=g.classList; let s=null;
    if(xs){ const x=[...cl].find(c=>/^x[1-7]$/.test(c)); if(x) s=XS_STR[+x[1]];
      else if(cl.contains("xo")) s=Q_STR[[...cl].find(c=>Q_STR[c])]||1; }
    else s=Q_STR[[...cl].find(c=>Q_STR[c])]||1;
    g.querySelectorAll(".cellp").forEach(p=>{
      /* painted solid, already mixed with the plain ground: a see-through fill took on whatever lay
         beneath it (a village wash, a highlighted village, an overlapping outline) and two climats
         of one band came out different */
      if(s==null){ p.style.removeProperty("fill"); p.style.removeProperty("fill-opacity"); return; }
      const c=tokRGB(p.getAttribute("fill")); if(!c) return;
      const o=solve(c,s*K), m=over(c,G,o).map(v=>Math.round(v));
      p.style.fill="rgb("+m.join(",")+")"; p.style.fillOpacity="1";
    });
  });
}
renderMap=(f=>function(){ const r=f.apply(this,arguments); evenShade(); return r; })(renderMap);
try{ const mqd=matchMedia("(prefers-color-scheme:dark)"); (mqd.addEventListener?mqd.addEventListener("change",evenShade):mqd.addListener(evenShade)); }catch(e){}
function goList(slug,clim){`);
rep(`  const x=b.dataset.shade==="x"; svgMap.classList.toggle("xs",x);`,`  const x=b.dataset.shade==="x"; svgMap.classList.toggle("xs",x); if(typeof evenShade==="function") evenShade();`);
/* climats are solid now, so the group no longer lets the ground through (hover keeps its outline) */
rep(".cellg{opacity:.88;transition:opacity .13s}",".cellg{opacity:1;transition:opacity .13s}");
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply33 done");
