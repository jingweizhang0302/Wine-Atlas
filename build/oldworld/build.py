# Assembles wine-atlas/oldworld.html from page.html + ow_data.js (geo.py) + regions.js + regions_es_it.js + page.js.
# Run: python3 build/oldworld/build.py [output_dir]   (default: the wine-atlas folder)
import os, sys
D = os.path.dirname(os.path.abspath(__file__)) + '/'
R = os.path.dirname(os.path.dirname(D.rstrip('/'))) + '/'
OUT = (sys.argv[1].rstrip('/') + '/') if len(sys.argv) > 1 else R
js = '\n'.join(open(D + f).read() for f in ('../mapnav.js', 'ow_data.js', 'regions.js', 'regions_es_it.js', 'page.js'))
assert '</script' not in js.lower()
s = open(D + 'page.html').read(); assert s.count('<!--DATA-->') == 1
s = s.replace('<!--DATA-->', '<script>\n' + js + '\n</script>')
open(OUT + 'oldworld.html', 'w').write(s); print('oldworld', len(s))
