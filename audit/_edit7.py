import io
def edit(p, pairs):
    s=io.open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    io.open(p,'w',encoding='utf-8').write(s)
edit('audit/rankdata.js',[
 ('''/* A caveat for the villages where even the first rank is soft. */
exports.RCAVEAT={''','''/* Villages where nothing fetched for this build ranks the premier crus at all, so even their
   first rank is the atlas's own reading. The card says so instead of claiming published support. */
exports.RSOFT=["marsannay","morey-saint-denis","vougeot","ladoix","aloxe-corton","savigny-les-beaune",
  "monthelie","auxey-duresses","blagny","santenay","maranges","rully","pouilly-fuisse"];

/* A further caveat where one is needed. */
exports.RCAVEAT={'''),
 ('''"blagny":"Very little red Blagny is made; this order is tentative.",
"maranges":"Little is published on Maranges; this order is tentative."''',
  '''"blagny":"Very little red Blagny is made."'''),
])
edit('audit/apply4.js',[
 ('const {RANK,RNOTE,RCAVEAT}=require("./rankdata.js");','const {RANK,RNOTE,RCAVEAT,RSOFT}=require("./rankdata.js");'),
 ('''  .replace("/*RCAVEAT*/",JSON.stringify(RCAVEAT));''','''  .replace("/*RCAVEAT*/",JSON.stringify(RCAVEAT))
  .replace("/*RSOFT*/",JSON.stringify(RSOFT));
RSOFT.forEach(v=>{ if(!RANK[v]) throw new Error("soft flag for unranked village "+v); });'''),
])
edit('audit/inject-rank.js',[
 ('''const RCAVEAT=/*RCAVEAT*/;''','''const RCAVEAT=/*RCAVEAT*/;
const RSOFT=/*RSOFT*/;'''),
 ('''    h+=`<p class="cfoot rkfoot">Grouped by standing within ${esc(d.n.replace(" & Flagey-Échezeaux",""))}. The first rank follows published opinion; the ranks below it are this atlas's own reading, and softer. <span class="cstar">★</span> marks a premier cru widely held to be of grand cru standard. None of this is official — the law stops at premier cru and grand cru.${RCAVEAT[d.s]?" "+esc(RCAVEAT[d.s]):""}</p>`;''',
  '''    h+=`<p class="cfoot rkfoot">Grouped by standing within ${esc(d.n.replace(" & Flagey-Échezeaux",""))}. `
      + (RSOFT.indexOf(d.s)>=0
          ? (ranksApply(d.s,"g")?"The grands crus follow published opinion. ":"")
            + "Little is published on how the premier crus here rank against one another, so their order is this atlas's own reading throughout."
          : "The first rank follows published opinion; the ranks below it are this atlas's own reading, and softer."
            + (RK[d.s+"|p|"+((cl.p.find(x=>(RK[d.s+"|p|"+x[0]]||{}).s)||[])[0])] ? ` <span class="cstar">★</span> marks a premier cru widely held to be of grand cru standard.` : ""))
      + ` None of this is official — the law stops at premier cru and grand cru.${RCAVEAT[d.s]?" "+esc(RCAVEAT[d.s]):""}</p>`;'''),
])
print('ok')
