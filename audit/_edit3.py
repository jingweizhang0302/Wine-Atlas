import io
def edit(p, pairs):
    s=io.open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:70]); s=s.replace(a,b)
    io.open(p,'w',encoding='utf-8').write(s)
edit('ranktest.js',[
 (''' ok('the page has rank data',!data.none);
 if(!data.none){''',''' ok('the page has rank data',!data.none);
 if(data.none){ console.log('  (no rank data in this build: nothing further can be checked)'); console.log(bad+' FAILURES'); await b.close(); process.exit(1); }
 {'''),
 ('''     const g=[...document.querySelectorAll('#svgMap g.cellg')].find(g=>test(RF[+g.dataset.ri].nm)); if(!g) return null;
     const r=g.getBoundingClientRect(), hit=''','''     const g=[...document.querySelectorAll('#svgMap g.cellg')].find(g=>test(RF[+g.dataset.ri].nm)); if(!g) return null;
     /* the map is taller than the window: bring the climat to the middle of it first */
     const r0=g.getBoundingClientRect(); window.scrollBy({top:r0.top+r0.height/2-innerHeight*0.55,behavior:'instant'});
     const r=g.getBoundingClientRect(), hit='''),
 (''' const vp=await pg.evaluate(()=>{ resetMap(); zoomTo(SIDX['chambolle-musigny']);''',''' await pg.mouse.move(30,500); await pg.waitForTimeout(100);   /* off the map, or the panel shows whatever is hovered */
 const vp=await pg.evaluate(()=>{ resetMap(); zoomTo(SIDX['chambolle-musigny']);'''),
])
print('ok')
