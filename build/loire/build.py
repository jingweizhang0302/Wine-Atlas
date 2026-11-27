# Assembles wine-atlas/loire.html from page.html + data + page.js + the shared base-map add-on.
# page.js and page.html are generated from the Bordeaux page by mkpage.py (run first).
# Run: python3 build/loire/build.py [output_dir]   (default: the wine-atlas folder)
import json,os,sys,subprocess
D=os.path.dirname(os.path.abspath(__file__))+'/'      # build/loire/
B=os.path.dirname(D.rstrip('/'))+'/'                   # build/
R=os.path.dirname(B.rstrip('/'))+'/'                   # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
subprocess.run([sys.executable,D+'mkpage.py'],check=True)
def esc(o): return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
xs='const XIDXS=['+','.join('["%s","%s",%s]'%(t,n,esc(json.load(open(B+'idx_%s.json'%t)))) for t,n in [('burgundy','Burgundy Atlas'),('chablis','Chablis Atlas')])+'];\n'
def _ma():
    import importlib.util
    sp=importlib.util.spec_from_file_location('wineinfo_ma',D+'wineinfo.py'); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    return 'const MA_TOP='+esc(getattr(m,'TOP',{}))+';\nconst MA_NAMES='+esc(getattr(m,'TOPNAME',{}))+';\n'+open(B+'multiapp.js').read()+'\n'   # v37 multi-appellation producers
js=open(D+'loire_data.js').read()+'\n'+open(D+'osm_loire.js').read()+'\n'+xs+open(D+'page.js').read()+'\n'+_ma()+open(B+'backnav.js').read()+'\n'+open(B+'appinfo_data.js').read()+'\n'+open(B+'appinfo.js').read()+'\n'+open(B+'labels.js').read()+'\n'+open(B+'basemap/osm_addon.js').read()
assert '</script' not in js.lower()
s=open(D+'page.html').read(); assert s.count('<!--DATA-->')==1
s=s.replace('<!--DATA-->','<script>\n'+js+'\n</script>')
open(OUT+'loire.html','w').write(s); print('loire',len(s))
