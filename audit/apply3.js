/* Corrections to the sourced register, and the name aliases. Runs after apply2.js. */
const fs=require("fs");
let h=fs.readFileSync("cote-dor-atlas.html","utf8");
function rep(a,b){ const n=h.split(a).length-1; if(n!==1) throw new Error("anchor x"+n+": "+a.slice(0,100)); h=h.replace(a,()=>b); }

const FIX=`
/* ---------- corrections to the sourced register ----------
   The source joins owners to climats by NAME, so a climat whose name recurs in another
   village inherits that village's owners: its Nuits-Saint-Georges "Les Perrières" page lists
   the holders of Meursault's and Saint-Aubin's Perrières, hectares and all. These are the
   cases that could be told apart with confidence. DROP removes an owner from a climat; MOVE
   puts a holding back in the village it belongs to. Nothing is invented here. */
const CLIMFIX_DROP=[
 ["auxey-duresses","La Chapelle","*"],["chassagne-montrachet","La Chapelle","*"],      /* these two were Chapelle-Chambertin */
 ["fixin","Clos du Chapitre",["Domaine des Varoilles","Domaine Drouhin-Laroze","Domaine Jaeger-Defaix"]],
 ["fixin","Arvelets",["Hospices de Beaune"]],
 ["gevrey-chambertin","Aux Combottes",["Domaine Digioia-Royer","Domaine Ghislaine Barthod","Domaine Georges Roumier"]],
 ["gevrey-chambertin","La Perrière",["Domaine Henri Gouges"]],
 ["nuits-saint-georges","Les Perrières",["Domaine Bitouzet-Prieur","Domaine Heitz Lochardet","Domaine Henri Prudhon","Pierre-Yves Colin-Morey","Domaine A&P de Villaine","Domaine Darviot-Perrin","Vincent Dancer","Domaine Agnès Paquet","Domaine Antoine Jobard","Domaine Potinet-Ampeau","Domaine J-A Ferret"]],
 ["nuits-saint-georges","Clos Saint-Marc",["Domaine Jean-Marc Pillot"]],
 ["chambolle-musigny","Les Charmes",["Domaine Philippe Chavy","Domaine Darviot-Perrin","Domaine Bitouzet-Prieur"]],
 ["morey-saint-denis","Les Gruenchers",["Domaine Digioia-Royer","Domaine Ghislaine Barthod"]],
 ["meursault","Les Cras",["Domaine Georges Noëllat"]],
 ["vougeot","Le Clos Blanc",["Château de Fuissé"]],
 ["meursault","Les Caillerets",["Domaine Jean-Noel Gagnard","Domaine Morey-Coffinet","Domaine Blain-Gagnard","Domaine Fontaine-Gagnard","Domaine Lamy-Caillat","Domaine Paul Pillot","Caroline Morey","Domaine Sylvain Morey","Domaine Ramonet","Jean-Marc Pillot","Pierre-Yves Colin-Morey","Domaine Louis Boillot","Domaine Bitouzet-Prieur","Au Pied de Mont Chauve"]],
 ["puligny-montrachet","Le Cailleret",["Domaine de la Pousse d'Or"]],
 ["chassagne-montrachet","Cailleret",["Domaine Jean Chartron","Domaine Nicolas Rossignol","Hospices de Beaune"]],
 ["rully","La Pucelle",["Domaine Jean Chartron","Domaine Jean Féry"]],
 ["santenay","Beauregard",["Domaine Pattes Loup"]],
 ["aloxe-corton","Corton",["Au Pied de Mont Chauve","Domaine Larue"]],                 /* Saint-Aubin's Les Cortons */
 ["beaune","Clos du Roi",["Château de Chamirey"]],                                     /* Mercurey's Clos du Roy */
 ["monthelie","Les Vignes Rondes",["Domaine Confuron-Cotetidot"]],                     /* Nuits' Aux Vignerondes */
 ["chablis","Les Fourneaux",["Domaine Bachey-Legros","Domaine Nicolas Rossignol"]],
 ["chablis","Les Clos",["Domaine Jean-Noël Gagnard","Domaine Bouard-Bonnefoy"]],
 ["givry","Les Combes",["Bouchard Père & Fils","Domaine Larue","Philippe Colin","Pierre-Yves Colin-Morey","Domaine Lamy-Pillot","Domaine Bouard-Bonnefoy","Joseph Colin","Domaine Thomas Morey"]]
];
const CLIMFIX_MOVE=[
 ["chambolle-musigny","Les Combottes","gevrey-chambertin","Aux Combottes",["Domaine Dujac","Domaine Leroy","Domaine Pierre Amiot","Domaine Georges Lignier","Domaine Gerard Raphet"]],
 ["morey-saint-denis","Les Gruenchers","chambolle-musigny","Les Gruenchers",["Domaine Dujac","Domaine Fourrier"]],
 ["chambolle-musigny","Les Cras","vougeot","Les Cras",["Domaine Mongeard-Mugneret"]],
 ["chambolle-musigny","Les Cras","meursault","Les Cras",["Domaine Joseph Voillot"]],
 ["vougeot","Le Clos Blanc","pommard","Clos Blanc",["Domaine Albert Grivault"]],
 ["meursault","Les Caillerets","puligny-montrachet","Le Cailleret",["Domaine de Montille"]],
 ["chassagne-montrachet","Cailleret","puligny-montrachet","Le Cailleret",["Domaine des Lambrays"]],
 ["volnay","Les Grands Champs","auxey-duresses","Les Grands Champs",["Domaine Taupenot-Merme"]],
 ["monthelie","Les Duresses","auxey-duresses","Les Duresses",["Domaine Taupenot-Merme"]],
 ["chassagne-montrachet","Les Champs Gain","puligny-montrachet","Champ Gain",["Vincent Dureuil-Janthial"]]
];
/* Listed as a current holder two decades after his death; the vines went back to Méo-Camuzet and Emmanuel Rouget. */
const CLIMFIX_GONE=["Henri Jayer"];
(function(){
  const cb=s=>s.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"")
    .replace(/^(les|le|la|aux|au|en|des|du|de|ez|es|sur)\\s+/,"").replace(/[^a-z0-9]/g,"").replace(/s$/,"");
  const z=s=>s.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]/g,"");
  const keysFor=(v,n)=>Object.keys(CLIMOWN).filter(k=>{ const i=k.indexOf("|"); return k.slice(0,i)===v && cb(k.slice(i+1))===cb(n); });
  const gone=CLIMFIX_GONE.map(z);
  Object.keys(CLIMOWN).forEach(k=>{ CLIMOWN[k]=CLIMOWN[k].filter(r=>gone.indexOf(z(r[0]))<0); });
  CLIMFIX_MOVE.forEach(m=>{
    const names=m[4].map(z), from=keysFor(m[0],m[1]), to=keysFor(m[2],m[3]);
    names.forEach(nz=>{
      let row=null;
      from.forEach(k=>{ CLIMOWN[k]=CLIMOWN[k].filter(r=>{ if(z(r[0])!==nz) return true; if(!row||row[1]==null) row=r; return false; }); });
      if(!row) return;
      to.forEach(k=>{ const cur=CLIMOWN[k].find(r=>z(r[0])===nz);
        if(cur){ if(cur[1]==null) cur[1]=row[1]; } else CLIMOWN[k].push([row[0],row[1]]); });
    });
  });
  CLIMFIX_DROP.forEach(d=>{
    keysFor(d[0],d[1]).forEach(k=>{
      if(d[2]==="*"){ delete CLIMOWN[k]; return; }
      const names=d[2].map(z); CLIMOWN[k]=CLIMOWN[k].filter(r=>names.indexOf(z(r[0]))<0);
    });
  });
  Object.keys(CLIMOWN).forEach(k=>{ if(!CLIMOWN[k].length) delete CLIMOWN[k]; });
})();
`;
rep("/* Growers read off a published wine list rather than the climat register, for climats the\n   register skips.", FIX+"/* Growers read off a published wine list rather than the climat register, for climats the\n   register skips.");

/* ---- aliases: the register's spelling -> the atlas's entry ---- */
rep(`  const KEEP={"olivierleflaivefreres":1,"olivierleflaive":1,"ponsardchevalier":1,
              "germain":1,"michelot":1,"bacheletramonet":1,"colin":1,"morey":1,"gros":1};`,
`  const KEEP={"olivierleflaivefreres":1,"olivierleflaive":1,"ponsardchevalier":1,
              "germain":1,"michelot":1,"bacheletramonet":1,"colin":1,"morey":1,"gros":1,
              /* a bare surname several estates share, or a different estate altogether */
              "magnien":1,"leroux":1,"perrin":1,"carillon":1,"comtessedemontille":1,
              "georgesglantenay":1,"pierrethibert":1,"dampt":1,"roy":1,"fionaleroy":1};
  /* Where the register writes a name differently enough that the rule below misses it —
     or would send it to the wrong estate. A "village|name" key applies in that village only. */
  const ALIAS={
    "Domaine Eric de Suremain":"Château de Monthélie (Éric de Suremain)",
    "Domaine Pierre Amiot":"Domaine Pierre Amiot et Fils","Domaine du Clos de Tart":"Clos de Tart",
    "Domaine Simon Bize":"Domaine Simon Bize & Fils","Simon Bize":"Domaine Simon Bize & Fils",
    "Domaine Daniel Rion":"Domaine Daniel Rion & Fils","Domaine Jean Tardy":"Domaine Jean Tardy & Fils",
    "Domaine Cornu":"Domaine Edmond Cornu & Fils","Edmond Cornu":"Domaine Edmond Cornu & Fils",
    "Au Pied de Mont Chauve":"Au Pied du Mont Chauve","Domaine Denis":"Domaine Denis Père & Fils",
    "Domaine Gelin":"Domaine Pierre Gelin",
    "Héritiers Louis Jadot":"Louis Jadot","Duc de Magenta / Louis Jadot":"Louis Jadot","Domaine Gagey (Jadot)":"Louis Jadot",
    "L&L Pavelot":"Domaine Luc & Lise Pavelot",
    "A. Jobard (Mussy)":"Domaine Antoine Jobard","Domaine Mussy":"Domaine Antoine Jobard",
    "Olivier Leflaive Frères":"Olivier Leflaive","Domaine Marc Morey":"Domaine Marc Morey & Fils",
    "SCI St-Abdon / Guy Amiot":"Domaine Guy Amiot & Fils",
    "Domaine Y Clerget":"Domaine Yvon Clerget","Domaine B&T Glantenay":"Domaine Glantenay",
    "Domaine du Couvent":"Domaine du Couvent (ex-Varoilles)","Domaine des Varoilles":"Domaine du Couvent (ex-Varoilles)",
    "Domaine Tawse":"Domaine Tawse (ex-Maume)","Marchand-Tawse":"Domaine Tawse (ex-Maume)","Domaine Maume":"Domaine Tawse (ex-Maume)",
    "Domaine Charlopin-Parizot":"Domaine Philippe Charlopin","Charlopin-Parizot":"Domaine Philippe Charlopin",
    "Domaine Bessin-Tremblay":"Domaine Jean-Claude Bessin",
    "Cave de Buxy":"Vignerons de Buxy (Millebuis)",
    "Drouhin-Vaudon":"Joseph Drouhin","Marquis de Laguiche":"Joseph Drouhin",
    "Domaine du Pavillon (Bichot)":"Albert Bichot",
    "F&D Clair":"Domaine Françoise & Denis Clair","P&M Jacqueson":"Domaine Paul & Marie Jacqueson",
    "Domaine Douhairet-Porcheret":"Domaine Monthelie-Douhairet-Porcheret",
    "Domaine Pierre-Vincent Girardin":"Domaine Pierre Girardin",
    "Château de Fuissé":"Château-Fuissé","Sébastien Magnien":null,
    "givry|Domaine Besson":"Domaine Besson (Givry)","beaune|Domaine Besson":"Domaine Besson (Givry)"
  };
  const AZ={}; Object.keys(ALIAS).forEach(k=>{ const i=k.indexOf("|");
    AZ[i<0?zName(k):k.slice(0,i)+"|"+zName(k.slice(i+1))]=ALIAS[k]; });`);
rep(`  REGOF.of=function(n){
    const z=zName(n); if(REGBY[z]) return REGBY[z];
    if(z in REGOF) return REGOF[z];`,
`  REGOF.of=function(n,vk){
    const z=zName(n);
    if(vk && (vk+"|"+z) in AZ) return AZ[vk+"|"+z];
    if(z in AZ) return AZ[z];
    if(REGBY[z]) return REGBY[z];
    if(z in REGOF) return REGOF[z];`);
rep(`    const r=REGOF.of(name), n=r||name, k=zName(n);`,`    const r=REGOF.of(name,vk), n=r||name, k=zName(n);`);
fs.writeFileSync("cote-dor-atlas.html",h);
console.log("register fixes + aliases applied;",h.length,"chars");
