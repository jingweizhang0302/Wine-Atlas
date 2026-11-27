import io
def edit(p, pairs):
    s=io.open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    io.open(p,'w',encoding='utf-8').write(s)
edit('audit/apply4.js',[
 ('fs.writeFileSync("cote-dor-atlas.html",h);\nconsole.log("ranks applied;"',
  '''/* ---- 7. three outlines the source files under a second village as well ----
   Found while checking which outlines were buried. Each is the same polygon as a climat in
   the next village, filed again under a namesake: Mercurey's "Clos de Paradis" is Givry's Le
   Paradis, drawn 4 km from the nearest Mercurey vineyard and dragging Mercurey's extent down
   to Givry; Volnay's "Les Grands Champs" is Auxey-Duresses's; Pernand's "Les Basses
   Vergelesses" is Savigny's (1.4 ha on the map — Pernand's own Vergelesses is 18). The
   climats stay in their village cards; only the borrowed outlines go. */
rep(`const RBY={};
RF.forEach((f,i)=>{ (RBY[f.v]=RBY[f.v]||[]).push(i); });`,
`const MISFILED={"mercurey|Clos de Paradis":1,"volnay|Les Grands Champs":1,"pernand-vergelesses|Les Basses Vergelesses":1};
for(let i=RF.length-1;i>=0;i--) if(MISFILED[mapSites[RF[i].v].s+"|"+RF[i].nm]) RF.splice(i,1);
const RBY={};
RF.forEach((f,i)=>{ (RBY[f.v]=RBY[f.v]||[]).push(i); });`);
rep(`<p class="panel-note">565 climats with their`,`<p class="panel-note">562 climats with their`);

fs.writeFileSync("cote-dor-atlas.html",h);
console.log("ranks applied;"'''),
])
edit('audit/inject-rank.js',[
 ('''  "pernand-vergelesses|Les Basses Vergelesses":"Vergelesses",\n''',''),
])
print('ok')
