/* Monopoles are labelled wherever a climat is named. Runs after apply7.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }
const {MONO}=require("./monodata.js");
const M={}; MONO.forEach(r=>{ M[r[0]+"|"+r[1]+"|"+r[2]]=r[3]; });
const BT="`";
rep('const NEAR={',
'/* climats one domaine owns whole: "village|level|climat" -> owner. A walled clos inside a\n'+
'   larger climat (Clos des Ruchottes in Ruchottes-Chambertin) does not make the climat a monopole. */\n'+
'const MONO='+JSON.stringify(M)+';\n'+
'function monoOf(vk,lv,nm){ return MONO[vk+"|"+lv+"|"+nm]||null; }\n'+
'function monoTag(o){ return o?\'<span class="mono" title="Monopole: the whole climat belongs to \'+esc(o)+\'">Monopole</span>\':""; }\n'+
'const NEAR={');
rep('.cstar.near{opacity:.85}',
'.cstar.near{opacity:.85}\n'+
'.mono{font-size:9px;letter-spacing:.06em;text-transform:uppercase;font-weight:700;color:var(--accent-ink);\n'+
'  border:1px solid currentColor;border-radius:3px;padding:0 4px;line-height:14px;flex:none;align-self:center;white-space:nowrap;opacity:.9}\n'+
'.cx .mono{margin-left:2px}\n.xlist .mono{margin-left:6px;vertical-align:1px}');
const star='      + (r&&r.s?'+BT+'<span class="cstar" title="Widely held to be of grand cru standard" aria-label="widely held to be of grand cru standard">★</span>'+BT+':"")';
rep(star, star+'\n      + monoTag(monoOf(d.s,lv,nm))');
const kf='   + (m&&colourOfClimat(d.s,m[0])?row("Known for", COLN[colourOfClimat(d.s,m[0])]):"")';
rep(kf, kf+'\n   + (m&&monoOf(d.s,lv,m[0])?row("Monopole", esc(monoOf(d.s,lv,m[0]))):"")');
rep('a.map(o=>'+BT+'<li><a href="#${o.s}">${esc(o.n)}</a><em>',
    'a.map(o=>'+BT+'<li><a href="#${o.s}">${esc(o.n)}</a>${monoTag(monoOf(o.s,o.lv,o.n))}<em>');
rep('      + '+BT+' The dot shows what a climat is known for:',
'      + (cl.g.concat(cl.p).some(x=>monoOf(d.s,cl.g.indexOf(x)>=0?"g":"p",x[0]))?'+BT+' <span class="mono">Monopole</span> marks a climat one domaine owns whole; hover it for the owner.'+BT+':"")\n'+
'      + '+BT+' The dot shows what a climat is known for:');
fs.writeFileSync("cote-dor-atlas.html",h); console.log("apply8 done; "+Object.keys(M).length+" monopoles");
