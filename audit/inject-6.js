/* ---------- premier crus sometimes argued to be of grand cru standard ----------
   A second, weaker flag than the star: named by at least one of the sources as close to grand
   cru or as a candidate, without the breadth of agreement the starred ten have. */
const NEAR={"nuits-saint-georges|Les Vaucrains":1,"volnay|Les Caillerets":1,"beaune|Les Grèves":1,"vosne-romanee|Les Suchots":1,
  "vosne-romanee|Aux Raignots":1,"chambolle-musigny|Les Fuées":1,"chambolle-musigny|La Combe d'Orveau":1,
  "meursault|Genevrières":1,"volnay|Clos des Ducs":1,"volnay|Taillepieds":1,"volnay|Champans":1,
  "fixin|Clos de la Perrière":1,"santenay|Clos de Tavannes":1};

/* ---------- colour ----------
   What each climat is known for: r red, w white, b both in earnest. A village default with
   the exceptions listed. Many "red" climats have a few rows of Chardonnay and the reverse;
   this is the wine you will meet under the name, not a survey of plantings. */
const COLV={marsannay:"r",fixin:"r","gevrey-chambertin":"r","morey-saint-denis":"r","chambolle-musigny":"r",vougeot:"r","vosne-romanee":"r",
  "nuits-saint-georges":"r",ladoix:"r","aloxe-corton":"r","pernand-vergelesses":"b","savigny-les-beaune":"r",beaune:"r",pommard:"r",volnay:"r",
  monthelie:"r","auxey-duresses":"r",meursault:"w",blagny:"r","puligny-montrachet":"w","chassagne-montrachet":"b","saint-aubin":"w",
  santenay:"r",maranges:"r",chablis:"w",rully:"w",mercurey:"r",givry:"r",montagny:"w","pouilly-fuisse":"w"};
const COLX={"morey-saint-denis|Monts Luisants":"b","vougeot|Le Clos Blanc":"w","nuits-saint-georges|Les Perrières":"b","nuits-saint-georges|Clos Arlot":"b",
  "nuits-saint-georges|Les Terres Blanches":"b","aloxe-corton|Corton-Charlemagne":"w","aloxe-corton|Charlemagne":"w",
  "ladoix|Les Grêchons et Foutrières":"w","ladoix|En Naget":"w","ladoix|Hautes Mourottes":"b",
  "pernand-vergelesses|Ile des Vergelesses":"r","pernand-vergelesses|Vergelesses":"r","pernand-vergelesses|Les Fichots":"r","pernand-vergelesses|Sous Frétille":"w",
  "savigny-les-beaune|Les Vergelesses":"b","beaune|Le Clos des Mouches":"b","beaune|Clos Saint-Landry":"w","beaune|Les Aigrots":"b","beaune|Sur les Grèves":"b",
  "auxey-duresses|Les Duresses":"b","meursault|Les Santenots du Milieu":"r","meursault|Les Cras":"b",
  "chassagne-montrachet|Criots-Bâtard-Montrachet":"w","chassagne-montrachet|Cailleret":"w","chassagne-montrachet|En Cailleret":"w","chassagne-montrachet|La Romanée":"w",
  "chassagne-montrachet|Les Grandes Ruchottes":"w","chassagne-montrachet|Blanchot Dessus":"w","chassagne-montrachet|Dent de Chien":"w","chassagne-montrachet|En Virondot":"w",
  "chassagne-montrachet|Les Vergers":"w","chassagne-montrachet|Les Chenevottes":"w","chassagne-montrachet|Les Chaumées":"w","chassagne-montrachet|Les Embazées":"w",
  "chassagne-montrachet|En Rémilly":"w","chassagne-montrachet|Vide Bourse":"w","chassagne-montrachet|Les Macherelles":"w","chassagne-montrachet|Les Champs Gain":"w",
  "chassagne-montrachet|Les Baudines":"w","chassagne-montrachet|La Cardeuse":"r",
  "saint-aubin|Les Frionnes":"b","saint-aubin|Sur le Sentier du Clou":"b","saint-aubin|Derrière Chez Edouard":"b",
  "rully|Préaux":"r","rully|Champs Cloux":"r","rully|Chapitre":"b","rully|Molesme":"b","rully|La Fosse":"b",
  "mercurey|La Mission":"w","mercurey|Les Croichots":"b","mercurey|Les Champs Martin":"b","mercurey|Clos des Barraults":"b","mercurey|Les Crêts":"b",
  "givry|Crausot":"w","givry|Servoisine":"b","givry|Petit Marole":"b","givry|Champ Nalot":"b","givry|Clos Salomon":"b","givry|Les Galaffres":"w"};
const COLN={r:"red",w:"white",b:"red and white"};
function colourOfClimat(vk,nm){ return COLX[vk+"|"+nm]||COLV[vk]||null; }

/* ---------- size ----------
   Grands crus have a published area. Premier crus do not — a premier cru is not its own
   appellation — so theirs is measured from the outline on the map, scaled by the median
   ratio the grands crus give. Against the grands crus' published figures that lands within
   about a quarter either way, so it is shown as "≈" and rounded. No outline, no figure;
   and none where the source draws one outline for several climats. */
let HAK=null; const FEATOF={};
function haInit(){
  if(HAK!==null) return;
  drawOrder(); const ratios=[];
  RF.forEach((f,k)=>{ const m=climRow(f); if(!m) return;
    const key=mapSites[f.v].s+"|"+(f.r==="g"?"g":"p")+"|"+m[0];
    if(FEATOF[key]===undefined) FEATOF[key]=k;
    if(f.r==="g" && typeof m[1]==="number" && !sharedOutline(f).length && m[1]>1) ratios.push(m[1]/featArea(f)); });
  ratios.sort((a,b)=>a-b); HAK=ratios.length?ratios[Math.floor(ratios.length/2)]:0;
}
function haOutline(vk,lv,nm){
  haInit(); const k=FEATOF[vk+"|"+lv+"|"+nm]; if(k===undefined||!HAK) return null;
  if(sharedOutline(RF[k]).length) return null;
  const a=featArea(RF[k])*HAK; return a>=10?Math.round(a):Math.round(a*10)/10;
}

/* ---------- the villages against each other ----------
   By what each can show at the top: its grands crus, and how many of its climats stand in
   the upper bands of the Côte d'Or scale. Four groups, this atlas's own reading; within a
   group the order is by that count. Villages with no premier or grand cru are left out. */
const VGROUP={"vosne-romanee":1,"gevrey-chambertin":1,"chambolle-musigny":1,"morey-saint-denis":1,"puligny-montrachet":1,
  "chassagne-montrachet":2,"meursault":2,"aloxe-corton":2,"vougeot":2,"nuits-saint-georges":2,"volnay":2,"pommard":2,"chablis":2,
  "beaune":3,"saint-aubin":3,"savigny-les-beaune":3,"pernand-vergelesses":3,"santenay":3,"fixin":3,"ladoix":3,"mercurey":3,"givry":3,"pouilly-fuisse":3,"rully":3,
  "marsannay":4,"monthelie":4,"auxey-duresses":4,"blagny":4,"maranges":4,"montagny":4};
const VGLAB={1:"First group — the great grand cru villages",2:"Second group — a grand cru of their own, or premier crus that rival one",3:"Third group — good premier crus, seldom more",4:"Fourth group — modest premier crus"};
/* a village's colour by what it makes: one colour when the other is under 15% of production */
function vcol(d){
  const red=d.hl[0]||0, wh=d.hl[1]||0, t=red+wh; if(!t) return ["b","red and white"];
  const w=wh/t;
  return w>=0.85?["w","white"]:w<=0.15?["r","red"]:w>0.5?["b","mostly white, "+Math.round((1-w)*100)+"% red"]:["b","mostly red, "+Math.round(w*100)+"% white"];
}
function buildVillageRank(){
  const el=document.getElementById("vrankBody"); if(!el) return;
  const rows=DATA.filter(d=>VGROUP[d.s]).map(d=>{ const cl=CLIM[d.s]||{g:[],p:[]}; let top=0, four=0;
    ["g","p"].forEach(lv=>(cl[lv]||[]).forEach(x=>{ const b=xband(d.s,lv,x[0]); if(b&&b<=3) top++; else if(b===4) four++; }));
    return {d,g:(cl.g||[]).length,p:(cl.p||[]).length,top,four}; });
  let h="";
  [1,2,3,4].forEach(gp=>{ const a=rows.filter(r=>VGROUP[r.d.s]===gp).sort((x,y)=>(y.top*3+y.four+y.g)-(x.top*3+x.four+x.g)||y.d.ha[2]-x.d.ha[2]||y.d.ha[1]-x.d.ha[1]);
    h+=`<div class="xrow"><div class="xhd"><span class="xn">${gp}</span><span class="xl">${VGLAB[gp]}</span><span class="xc">${a.length}</span></div><ul class="xlist">`
      + a.map(r=>`<li><a href="#${r.d.s}">${esc(r.d.n.replace(" & Flagey-Échezeaux",""))}</a><em class="vtot"><span class="cdot c${vcol(r.d)[0]}"></span>${fmtHa(r.d.total)} ha · ${vcol(r.d)[1]}</em><em>${[r.g?r.g+" grand cru"+(r.g>1?"s":""):"",r.p?r.p+" premier cru"+(r.p>1?"s":""):"",
          XVIL[r.d.s]&&(r.top||r.four)?(r.top+" in bands 1–3"+(r.four?", "+r.four+" in band 4":"")):""].filter(Boolean).join(" · ")}</em></li>`).join("")+`</ul></div>`; });
  el.innerHTML=h;
}
