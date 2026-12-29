# Assembles wine-atlas/bordeaux.html from page.html + data + page.js + the shared base-map add-on.
# Run: python3 build/bordeaux/build.py [output_dir]   (default: the wine-atlas folder)
import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/'      # build/bordeaux/
B=os.path.dirname(D.rstrip('/'))+'/'                   # build/
R=os.path.dirname(B.rstrip('/'))+'/'                   # wine-atlas/
OUT=(sys.argv[1].rstrip('/')+'/') if len(sys.argv)>1 else R
sys.path.insert(0,B); import xidx
def esc(o): return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
xs=xidx.js_for('bordeaux')
def _ma():
    import importlib.util
    sp=importlib.util.spec_from_file_location('wineinfo_ma',D+'wineinfo.py'); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    return 'const MA_TOP='+esc(getattr(m,'TOP',{}))+';\nconst MA_NAMES='+esc(getattr(m,'TOPNAME',{}))+';\n'+open(B+'multiapp.js').read()+'\n'   # v37 multi-appellation producers
data_js=open(D+'bdx_data.js').read()+'\n'+open(D+'osm_bordeaux.js').read()
js=xs+open(B+'mapnav.js').read()+'\n'+open(B+'region_core.js').read()+'\n'+open(D+'page.js').read()+'\n'+_ma()+open(B+'backnav.js').read()+'\n'+open(B+'appinfo_data.js').read()+'\n'+open(B+'appinfo.js').read()+'\n'+open(B+'labels.js').read()+'\n'+open(B+'basemap/osm_addon.js').read()
assert '</script' not in data_js.lower() and '</script' not in js.lower()
s=open(D+'page.html').read(); assert s.count('/*@REGION_BASE_CSS@*/')==1 and s.count('<!--DATA-->')==1
assert '/*@REGION_BASE_CSS@*/' in s, 'missing REGION_BASE_CSS marker'; s=s.replace('/*@REGION_BASE_CSS@*/',open(B+'region_base.css').read(),1)
s=s.replace('<!--DATA-->','<script data-wa-bundle="1">\n'+data_js+'\n</script>\n<script>\n'+js+'\n</script>')
open(OUT+'bordeaux.html','w').write(s); print('bordeaux',len(s))
