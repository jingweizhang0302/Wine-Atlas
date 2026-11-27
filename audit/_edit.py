import io
def edit(p, pairs, tail=None):
    s=io.open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    io.open(p,'w',encoding='utf-8').write(s)

edit('audit/rankdata.js',[
 ('2:["Côte de Bréchain","Vaillons","Séchet","Les Lys","Montmains","Forêts","Butteaux","Côte de Léchet","L\'Homme Mort","Vaupulent","Côte de Fontenay"],',
  '2:["Côte de Bréchain","Vaillons","Séchet","Les Lys","Montmains","Forêts","Butteaux","Côte de Léchet","Vaucoupin","L\'Homme Mort","Vaupulent","Côte de Fontenay"],'),
 ('1:["Vaucoupin","Beauroy","Vau de Vey",','1:["Beauroy","Vau de Vey",'),
 ('"Mélinots","Roncières","Les Épinottes"],\n    0:["Vaux Ragons","Côte des Prés-Girots","Les Beauregards","Côte de Cuissy","Chaume de Talvat","Côte de Jouan"]',
  '"Mélinots","Roncières","Les Épinottes","Les Beauregards","Côte de Jouan"],\n    0:["Vaux Ragons","Côte des Prés-Girots","Côte de Cuissy","Chaume de Talvat"]'),
 ('1:["Les Las","La Grande Pièce","Saint-Ytages","L\'Épaule","Sous les Feilles","Les Vignes Longues"],','1:["Les Las","La Grande Pièce","Saint-Ytages","L\'Épaule","Sous les Feilles","Les Vignes Longues","Les Bouchots"],'),
 ('"Les Beaux Champs","Les Bordes","Les Bouchots","Les Charmelottes"','"Les Beaux Champs","Les Bordes","Les Charmelottes"'),
 ('"Clavaillon","La Truffière","Champ Gain"],\n    1:["La Garenne","Hameau de Blagny"','"Clavaillon","La Truffière","Champ Gain","La Garenne"],\n    1:["Hameau de Blagny"'),
 ('0 = not ranked (rarely or never seen under its own name)','0 = not ranked (too little is published about it to place it)'),
])
edit('audit/inject-rank.js',[
 ('`<span>${RLAB[g[0]]}</span>${g[0]===0?`<em>rarely seen under its own name</em>`:""}</div>`','`<span>${RLAB[g[0]]}</span>${g[0]===0?`<em>too little published to place</em>`:""}</div>`'),
 ('or in none (0) when it is too rarely seen under its own name to\n   place.','or in none (0) when too little is published about it to place it.'),
])
edit('audit/apply4.js',[
 ('<p class="mi-note">Rarely seen under its own name, so it is not ranked.</p>','<p class="mi-note">Too little is published about this climat to rank it.</p>'),
 ('A climat is left unranked when it is too rarely seen under its own name to place.',"A climat is left unranked when too little is published about it to place it — usually because its wine is sold under a larger neighbour’s name."),
 ('fs.writeFileSync("cote-dor-atlas.html",h);\nconsole.log("ranks applied;"',
  '''/* ---- 6. a card row with no growers under its own spelling tries the map's spelling ----
   "Clos Arlot" in the card is "Clos de l'Arlot" in the register, so the card showed nobody. */
rep(`  (CLIMPROD[SIDX[vk]+"|"+nm]||[]).forEach(d=>add(d,null,true));`,
`  (CLIMPROD[SIDX[vk]+"|"+nm]||[]).forEach(d=>add(d,null,true));
  if(!out.length) Object.keys(CKALIAS).forEach(k=>{
    if(CKALIAS[k]===nm && k.indexOf(vk+"|")===0) (CLIMOWN[k]||[]).forEach(r=>add(r[0],r[1],false));
  });`);

fs.writeFileSync("cote-dor-atlas.html",h);
console.log("ranks applied;"'''),
])
print('ok')
