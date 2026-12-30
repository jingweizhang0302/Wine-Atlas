# Map first, heavy layers after (CC-044). Used by build_rel.py on every map page, as the last step.
#
# A map page is one file of 3 to 13 MB, and most of it is two things the page can do without at first: the
# base map (streets, woods, water, town names: OSMB, 60-85% of the file) and the vineyard parcels with no named
# owner ("unk" in a region page's data). They used to sit at the top, so nothing worked until the whole file
# had arrived. late() moves them to the end of the page, after every script, as text blocks the browser stores
# without running. The page's own map, lists, search and links then start after the first 0.5-2 MB, and the
# vineyards and streets are drawn as they come in. Still one self-contained file, with the same data in it.
#
# In the page:   ... all scripts | __waReady (the tab bar takes "Loading" away) | parcels, a few hundred kB at a
#                time, each followed by __lateUnk() (region_core.js) | base-map layers | __osmData() (osm_addon.js)
import json,re

READY='<script>\nwindow.__waReady=1; try{ if(window.parent!==window&&window.parent.__tabReady) window.parent.__tabReady(window); }catch(e){}\nif(window.__afterReady) __afterReady();\n</script>\n'
CHUNK=400_000

def _text(kind,key,s):
    assert '<' not in s and '&' not in key and '"' not in key,(kind,key)
    return '<script type="text/plain" data-wa-%s="%s">%s</script>\n'%(kind,key,s)

def late(html,pg):
    """the page with its base map and unowned parcels moved behind its scripts"""
    tail=[]
    # 1. unowned parcels, on the region pages ("unk":{"<appellation>":"<delta-coded rings>",...})
    m=list(re.finditer(r'"unk":\{((?:"[^"]*":"[-\d,; ]*",?)*)\}',html)); assert len(m)<=1,('unk',pg,len(m))
    if m:
        o=json.loads('{'+m[0].group(1)+'}'); n=0
        html=html[:m[0].start()]+'"unk":'+json.dumps({k:'' for k in o},ensure_ascii=False,separators=(',',':'))+html[m[0].end():]
        for i,(k,v) in enumerate(o.items()):
            tail.append(_text('unk',k,v)); n+=len(v)
            if n>CHUNK or i==len(o)-1: tail.append('<script>__lateUnk();</script>\n'); n=0
    # 2. the base map
    a=html.find('const OSMB={'); assert a>=0 and html.count('const OSMB={')==1,('OSMB',pg)
    b=html.index('};\n',a)+1; o=json.loads(html[a+len('const OSMB='):b]); assert set(o)=={'L','P','C'},(pg,set(o))
    html=html[:a]+'const OSMB='+json.dumps({'C':o['C'],'L':None,'P':[],'late':1},separators=(',',':'))+html[b:]
    tail+=[_text('osm',k,v) for k,v in o['L'].items()]
    tail.append(_text('osm','P',json.dumps(o['P'],ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')))
    tail.append('<script>window.__osmData&&__osmData();</script>\n')
    i=html.rfind('</body>'); assert i>0,('body',pg)
    return html[:i]+READY+''.join(tail)+html[i:]

def ready(html,pg):
    """a page with nothing to move (Old World, the two lists) still says when it is ready"""
    i=html.rfind('</body>'); assert i>0,('body',pg)
    return html[:i]+READY+html[i:]
