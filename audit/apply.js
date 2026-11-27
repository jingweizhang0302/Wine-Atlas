/* Apply the November 2026 audit to the atlas. Reads audit/atlas.v28.html (the build under
   review), writes cote-dor-atlas.html. Every edit asserts its anchor so a silent miss
   cannot happen. */
const fs=require("fs"), vm=require("vm");
const SRC="audit/atlas.v28.html", OUT="cote-dor-atlas.html";
let h=fs.readFileSync(SRC,"utf8");
const D=require("./newdata.js");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,90)); h=h.replace(a,()=>b); }
function repAll(a,b,min){ const n=h.split(a).length-1; if(n<(min||1)) throw new Error("anchor x"+n+": "+a.slice(0,90)); h=h.split(a).join(b); return n; }

/* ---------- parse the current data ---------- */
const lines=h.split("\n");
const a=lines.findIndex(l=>l.startsWith("const TIERS")), b=lines.findIndex(l=>l.startsWith("const fmtHa"));
const ctx={}; vm.createContext(ctx);
vm.runInContext(lines.slice(a,b).join("\n").replace(/^const (TIERS|BANDS|DATA|W|LEVELS|GEO|CLIM)\b/gm,"var $1"),ctx);
const W=ctx.W, DATA=ctx.DATA;

/* ---------- W ---------- */
const W2={};
Object.keys(W).forEach(k=>{ if(D.wDrop.indexOf(k)>=0) return; W2[D.renames[k]||k]=W[k]; });
Object.keys(D.wEdit).forEach(k=>{ if(!W2[k]) throw new Error("wEdit of unknown "+k); W2[k]=D.wEdit[k]; });
Object.keys(D.wNew).forEach(k=>{ if(W2[k]) throw new Error("wNew collides "+k); W2[k]=D.wNew[k]; });
/* the producers' own BIVB pages (audit/bivbdata.js): contradicted wines out, missing premier and
   grand crus in, each after the producer's existing wines of the same level */
{ const BV=require("./bivbdata.js"), LV="g1vr";
  Object.entries(BV.wDropWine).forEach(([k,ws])=>{ if(!W2[k]) throw new Error("wDropWine of unknown "+k);
    ws.forEach(w=>{ if(!W2[k].some(x=>x[0]===w)) throw new Error("wDropWine: "+k+" has no "+w); }); W2[k]=W2[k].filter(x=>ws.indexOf(x[0])<0); });
  Object.entries(BV.wAdd).forEach(([k,ws])=>{ if(!W2[k]) throw new Error("wAdd of unknown "+k);
    ws.forEach(w=>{ if(W2[k].some(x=>x[0]===w[0])) return; let i=W2[k].length;
      for(let j=W2[k].length-1;j>=0;j--){ if(LV.indexOf(W2[k][j][1])<=LV.indexOf(w[1])){ i=j+1; break; } if(j===0) i=0; }
      W2[k].splice(i,0,[w[0],w[1]]); }); }); }
/* the négociant houses' own lists (audit/housedata.js), added the same way */
{ const HV=require("./housedata.js"), LV="g1vr";
  Object.entries(HV.wAdd).forEach(([k,ws])=>{ if(!W2[k]) throw new Error("house wAdd of unknown "+k);
    ws.forEach(w=>{ if(W2[k].some(x=>x[0]===w[0])) return; let i=W2[k].length;
      for(let j=W2[k].length-1;j>=0;j--){ if(LV.indexOf(W2[k][j][1])<=LV.indexOf(w[1])){ i=j+1; break; } if(j===0) i=0; }
      W2[k].splice(i,0,[w[0],w[1]]); }); }); }
/* the domaines' missing premier and grand crus, researched against the land register (audit/gapdata.js) */
{ const GV=require("./gapdata.js"), LV="g1vr";
  Object.entries(GV.wAdd).forEach(([k,ws])=>{ if(!W2[k]) throw new Error("gap wAdd of unknown "+k);
    ws.forEach(w=>{ if(W2[k].some(x=>x[0]===w[0])) return; let i=W2[k].length;
      for(let j=W2[k].length-1;j>=0;j--){ if(LV.indexOf(W2[k][j][1])<=LV.indexOf(w[1])){ i=j+1; break; } if(j===0) i=0; }
      W2[k].splice(i,0,[w[0],w[1]]); }); }); }
/* the Monthélie estate that had been folded into the Mercurey one of the same surname */
const q=s=>JSON.stringify(s);
const wText="const W = {\n"+Object.keys(W2).map(k=>q(k)+":["+W2[k].map(w=>"["+q(w[0])+","+q(w[1])+"]").join(",")+"]").join(",\n")+"\n};";
{ const i=h.indexOf("const W = {"), j=h.indexOf("\n};\nconst LEVELS"); if(i<0||j<0) throw new Error("W block");
  h=h.slice(0,i)+wText+"\nconst HOUSE="+JSON.stringify(D.houses)+";"+h.slice(j+3); }

/* ---------- DATA: producer lists, names ---------- */
DATA.forEach(d=>{
  let p=d.p.map(x=>[D.renames[x[0]]||x[0],x[1]]);
  const drop=D.pDrop[d.s]||[]; p=p.filter(x=>drop.indexOf(x[0])<0);
  (D.pAdd[d.s]||[]).forEach(x=>{ if(p.some(y=>y[0]===x[0])) throw new Error("dup "+d.s+" "+x[0]); p.push(x); });
  const tz=D.pTier[d.s]||{}; p.forEach(x=>{ if(tz[x[0]]) x[1]=tz[x[0]]; });
  p.forEach(x=>{ if(!W2[x[0]]) throw new Error("listed but not in W: "+d.s+" / "+x[0]); });
  /* highest tier first, original order within a tier */
  p=p.map((x,i)=>[x,i]).sort((m,n)=>n[0][1]-m[0][1]||m[1]-n[1]).map(x=>x[0]);
  const ls=h.split("\n"); const i=ls.findIndex(l=>l.startsWith('{s:"'+d.s+'",')); if(i<0) throw new Error("no DATA line "+d.s);
  let j=i+1; while(j<ls.length && !ls[j].startsWith(" p:")){ if(ls[j].startsWith('{s:"')) throw new Error("no p line "+d.s); j++; }
  const m=ls[j].match(/^ p:\[.*\](\},?)$/); if(!m) throw new Error("p line shape "+d.s+": "+ls[j].slice(-30));
  ls[j]=" p:["+p.map(x=>"["+q(x[0])+","+x[1]+"]").join(",")+"]"+m[1];
  if(D.appNames[d.s]){ const before=ls[i]; ls[i]=ls[i].replace('n:"'+d.n+'"','n:"'+D.appNames[d.s]+'"'); if(ls[i]===before) throw new Error("name "+d.s); }
  h=ls.join("\n");
});

/* ---------- notes ---------- */
rep('note:"Five premier crus and almost no fame.','note:"Six premier cru climats, five names in use — Le Meix Bas is always sold as Hervelets — and almost no fame.');
rep("a hundred kilometres north of the Cote d'Or and a different wine for it","a hundred kilometres north of the Côte d'Or and a different wine for it");
rep("of the local Cesar permitted","of the local César permitted");
rep("The only village appellation in France for Aligote,","The only village appellation in France for Aligoté,");
rep("the Cote Chalonnaise village that most resembles the Cote de Beaune in style","the Côte Chalonnaise village that most resembles the Côte de Beaune in style");
rep("The broad white appellation of the Maconnais,","The broad white appellation of the Mâconnais,");
rep('note:"The Maconnais at its most serious, on the limestone escarpments below the rocks of Solutre and Vergisson. Twenty-two premier crus were approved in 2020 — too recent for the boundary data this map is drawn from."',
    'note:"The Mâconnais at its most serious, on the limestone escarpments below the rocks of Solutré and Vergisson. Twenty-two premier crus — 194 ha, about a quarter of the appellation — date from the 2020 vintage. They are listed below but not drawn: the boundary data behind this map predates them, and so does the 2008 area table, which is why no premier cru hectares appear."');
rep('note:"Wrapped around Pouilly-Fuisse in two separate blocks','note:"Wrapped around Pouilly-Fuissé in two separate blocks');
rep("Richer and rounder than most of the Maconnais.","Richer and rounder than most of the Mâconnais.");
rep('note:"The smaller neighbour of Pouilly-Fuisse,','note:"The smaller neighbour of Pouilly-Fuissé,');
rep('note:"Chardonnay on Kimmeridgian marl,','note:"Chardonnay on Kimmeridgian marl,');   /* presence check */

/* ---------- CLIM ---------- */
function climBlock(key,next,text){ const i=h.indexOf('\n"'+key+'":{'), j=h.indexOf(next,i+1); if(i<0||j<0) throw new Error("CLIM "+key); h=h.slice(0,i+1)+text+h.slice(j); }
const P=(arr)=>arr.map(x=>"["+x.map(q).join(",")+"]").join(",");
const cur=k=>ctx.CLIM[k].p;
const fb=(n,bank)=>[n,"flag-bearer · "+bank+" bank"], sub=(n,of)=>[n,"may be sold as "+of];
const CH=[
 fb("Montée de Tonnerre","right"),sub("Chapelot","Montée de Tonnerre"),sub("Pied d'Aloup","Montée de Tonnerre"),sub("Côte de Bréchain","Montée de Tonnerre"),
 fb("Fourchaume","right"),sub("Vaupulent","Fourchaume"),sub("Côte de Fontenay","Fourchaume"),sub("L'Homme Mort","Fourchaume"),sub("Vaulorent","Fourchaume"),
 fb("Mont de Milieu","right"),fb("Vaucoupin","right"),
 fb("Les Fourneaux","right"),sub("Morein","Les Fourneaux"),sub("Côte des Prés-Girots","Les Fourneaux"),
 fb("Côte de Vaubarousse","right"),fb("Berdiot","right"),
 fb("Montmains","left"),sub("Forêts","Montmains"),sub("Butteaux","Montmains"),
 fb("Vaillons","left"),sub("Châtains","Vaillons"),sub("Séchet","Vaillons"),sub("Beugnons","Vaillons"),sub("Les Lys","Vaillons"),sub("Mélinots","Vaillons"),sub("Roncières","Vaillons"),sub("Les Épinottes","Vaillons"),
 fb("Côte de Léchet","left"),
 fb("Beauroy","left"),sub("Troesmes","Beauroy"),sub("Côte de Savant","Beauroy"),
 fb("Vau Ligneau","left"),fb("Vau de Vey","left"),sub("Vaux Ragons","Vau de Vey"),
 fb("Vosgros","left"),sub("Vaugiraut","Vosgros"),
 fb("Les Beauregards","left"),sub("Côte de Cuissy","Les Beauregards"),
 fb("Chaume de Talvat","left"),fb("Côte de Jouan","left")];
if(CH.length!==40) throw new Error("Chablis count "+CH.length);
cur("chablis").forEach(x=>{ if(!CH.some(y=>y[0]===x[0])) throw new Error("Chablis lost "+x[0]); });
climBlock("chablis",'\n"rully":{',
 '"chablis":{gn:"The BIVB table gives one figure for all seven Chablis grands crus together — 103 ha and 5,209 hl — not a breakdown by climat, so none is shown here",\n'
 +' pn:"number 40, under 17 flag-bearer names that the smaller climats beside them may borrow. Only the 16 with boundary data are drawn on the map",\n'
 +' g:[["Blanchot"],["Bougros"],["Grenouilles"],["Les Clos"],["Les Preuses"],["Valmur"],["Vaudésir"]],\n'
 +' p:['+P(CH)+']},');
const add=(k,extra)=>{ const p=cur(k).map(x=>x.slice()); extra.forEach(e=>{ if(p.some(y=>y[0]===e[0])) throw new Error("already in "+k+": "+e[0]); p.push(e); });
  return p.sort((m,n)=>m[0].localeCompare(n[0],"fr")); };
const nd="not drawn — the source filed its outline in another village";
climBlock("rully",'\n"mercurey":{','"rully":{g:[],\n p:['+P(add("rully",[["Clos Saint-Jacques",nd]]))+']},');
{ const p=add("mercurey",[["Les Fourneaux",nd],["Les Vignes de Maillonges","on the official list, absent from the boundary data"]]);
  const m=p.find(x=>x[0]==="Clos des Montaigus"); if(!m) throw new Error("Montaigus"); m[1]="also written Les Montaigus";
  if(p.length!==32) throw new Error("Mercurey "+p.length);
  climBlock("mercurey",'\n"givry":{','"mercurey":{g:[],\n p:['+P(p)+']},'); }
{ const p=add("givry",[["Les Grandes Vignes",nd],["Crausot","on the official list, absent from the boundary data"],["En Cras Long","on the official list, absent from the boundary data"]]);
  if(p.length!==38) throw new Error("Givry "+p.length);
  climBlock("givry",'\n"montagny":{','"givry":{pn:"number 38 since the list was last extended",\n g:[],\n p:['+P(p)+']},'); }
{ const miss="on the official list of 49, absent from the boundary data";
  const p=add("montagny",[["Les Combes",nd],["Les Perrières",nd],["Les Charmelottes",miss],["Champ Toizeau",miss],["Saint-Morille",miss],["La Moullière",miss]]);
  if(p.length!==49) throw new Error("Montagny "+p.length);
  const i=h.indexOf('\n"montagny":{'), j=h.indexOf("\n};",i); if(i<0||j<0) throw new Error("montagny end");
  const PF=[["Aux Quarts","Chaintré"],["Le Clos de Monsieur Noly","Chaintré"],["Le Clos Reyssier","Chaintré"],["Les Chevrières","Chaintré"],
   ["Le Clos","Fuissé"],["Les Brulés","Fuissé"],["Les Ménétrières","Fuissé"],["Les Perrières","Fuissé"],["Les Reisses","Fuissé"],["Les Vignes Blanches","Fuissé"],["Vers Cras","Fuissé"],
   ["Au Vignerais","Solutré-Pouilly"],["Aux Bouthières","Solutré-Pouilly"],["Aux Chailloux","Solutré-Pouilly"],["En Servy","Solutré-Pouilly"],["La Frérie","Solutré-Pouilly"],["Le Clos de Solutré","Solutré-Pouilly"],["Pouilly","Solutré-Pouilly"],
   ["En France","Vergisson"],["La Maréchaude","Vergisson"],["Les Crays","Vergisson"],["Sur la Roche","Vergisson"]];
  if(PF.length!==22) throw new Error("PF");
  h=h.slice(0,i+1)+'"montagny":{pn:"are unusually numerous for the size of the appellation",\n g:[],\n p:['+P(p)+']},\n'
   +'"pouilly-fuisse":{pn:"date from the 2020 vintage and are not drawn — the boundary data predates them. The commune is given beside each",\n g:[],\n p:['+P(PF)+'],\n com:"Chaintré, Fuissé, Solutré-Pouilly and Vergisson"},\n'
   /* approved in 2024 (BIVB list; Decanter, The Drinks Business) */
   +'"pouilly-loche":{pn:"was approved in 2024, the appellation\'s first",\n g:[],\n p:[["Les Mûres"]]},\n'
   +'"pouilly-vinzelles":{pn:"were approved in 2024, the appellation\'s first",\n g:[],\n p:[["Les Longeays"],["Les Pétaux"],["Les Quarts"]]}'+h.slice(j); }

rep('{s:"pouilly-loche",n:"Pouilly-Loché",c:"maconnais",ha:[32.14,0,0],pc:0,','{s:"pouilly-loche",n:"Pouilly-Loché",c:"maconnais",ha:[32.14,0,0],pc:1,');
rep('{s:"pouilly-vinzelles",n:"Pouilly-Vinzelles",c:"maconnais",ha:[52.12,0,0],pc:0,','{s:"pouilly-vinzelles",n:"Pouilly-Vinzelles",c:"maconnais",ha:[52.12,0,0],pc:3,');
rep('note:"Tiny, and almost always sold as Pouilly-Vinzelles, which its growers are also entitled to use.",',
    'note:"Tiny, and almost always sold as Pouilly-Vinzelles, which its growers are also entitled to use. Its first premier cru, Les Mûres, was approved in 2024.",');
rep('note:"The smaller neighbour of Pouilly-Fuissé, on the same limestone but lower down the slope.",',
    'note:"The smaller neighbour of Pouilly-Fuissé, on the same limestone but lower down the slope. Three premier crus — Les Longeays, Les Pétaux and Les Quarts — were approved in 2024.",');
/* Pouilly-Fuissé: the 2008 table has no premier cru line; the 2020 classification gives 194 ha */
/* premier cru areas the 2008 table lumps with village land (or predates): the BIVB's current
   appellation pages give the premier cru area; village land = 2008 total minus it (approximate) */
for(const [k,n,c,tot,pc] of [["pouilly-fuisse","Pouilly-Fuissé","maconnais","757.2",158.22],["rully","Rully","chalonnaise","357.03",97.54],
    ["mercurey","Mercurey","chalonnaise","646.09",165.22],["givry","Givry","chalonnaise","268.98",144.65],["montagny","Montagny","chalonnaise","310.73",219.81]])
  rep('{s:"'+k+'",n:"'+n+'",c:"'+c+'",ha:['+tot+',0,0]','{s:"'+k+'",n:"'+n+'",c:"'+c+'",ha:['+(Math.round((+tot-pc)*100)/100)+','+pc+',0]');
rep('{s:"chablis",n:"Chablis",c:"chablis",ha:[4032.89,0,102.92]','{s:"chablis",n:"Chablis",c:"chablis",ha:[3260.57,772.32,102.92]');
fs.writeFileSync(OUT,h);
console.log("data applied:",Object.keys(W2).length,"domaines;",h.length,"chars");
