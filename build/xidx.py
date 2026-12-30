# Builds compact cross-atlas search indices (XIDXS) across all 11 dedicated regional map tabs
# (Burgundy, Chablis, Bordeaux, Northern Rhône, Southern Rhône, Loire, Jura, Piedmont, Rioja, Savoie, California),
# plus Old World map-only regions, so searching on any map tab offers direct cross-tab navigation.
import json, os, subprocess

B = os.path.dirname(os.path.abspath(__file__)) + '/'
_CACHE = None

def _read_js_json(rel):
    s = open(B + rel, encoding='utf-8').read()
    return json.loads(s[s.index('=') + 1:].strip().rstrip(';'))

def _from_region_data(rel, include_vs=False, include_crus=False, include_vineyards=False):
    J = _read_js_json(rel)
    apps = J.get('apps', [])
    regs = J.get('regions', [])
    ch = J.get('ch', [])
    out = []
    if len(regs) > 1:
        for rk, rn in regs:
            out.append(['rg', rk, rn, 'region'])
    for a in apps:
        out.append(['ap', a['k'], a['n'], 'appellation'])
        if include_crus:
            for cru in (a.get('crus') or []):
                out.append(['ap', a['k'], cru, 'cru · ' + a['n']])
    for c in ch:
        ap = apps[c['a']] if 0 <= c.get('a', -1) < len(apps) else {'k': '', 'n': ''}
        out.append(['ch', ap['k'], c['n'], ap['n']])
    if include_vs:
        for v in (J.get('vs') or []):
            ap = apps[v['a']] if 0 <= v.get('a', -1) < len(apps) else {'k': '', 'n': ''}
            if v.get('b'):
                out.append(['ch', ap['k'], ch[v['b'][0]]['n'], v['n'] + ' · Viñedo Singular'])
            out.append(['ap', ap['k'], v['n'], 'Viñedo Singular · ' + ap['n']])
    if include_vineyards:   # California's famous vineyards have a panel of their own
        for v in J['vs']:
            out.append(['vs', apps[v['a']]['k'], v['n'], 'famous vineyard · ' + apps[v['a']]['n']])
    return out

def _from_oldworld():
    # Include map-only Old World regions (Champagne, Alsace, Tuscany, Ribera del Duero, Priorat, etc.)
    r1, r2 = B + 'oldworld/regions.js', B + 'oldworld/regions_es_it.js'
    if not (os.path.exists(r1) and os.path.exists(r2)):
        return []
    raw = subprocess.check_output(
        ['node', '-e', 'global.window={};require(process.argv[1]);require(process.argv[2]);process.stdout.write(JSON.stringify(window.FRR));', r1, r2],
        text=True
    )
    R = json.loads(raw)
    CTY = {'fr': 'France', 'es': 'Spain', 'it': 'Italy'}
    out = []
    for k, r in R.items():
        if r.get('tab'):
            continue
        cc = CTY.get(r.get('cc') or 'fr', '')
        out.append(['rg', k, r['name'], cc + ' · Old World map'])
        for aoc in (r.get('aocs') or []):
            if aoc.lower() != r['name'].lower():
                out.append(['rg', k, aoc, r['name'] + ' · ' + cc])
    return out

def all_indices():
    global _CACHE
    if _CACHE is not None:
        return _CACHE
    cf = os.environ.get('WINE_ATLAS_XIDXS_CACHE')
    if cf and os.path.exists(cf):
        _CACHE = json.load(open(cf, encoding='utf-8'))
        return _CACHE
    _CACHE = [
        ('burgundy', 'Burgundy Atlas', json.load(open(B + 'idx_burgundy.json', encoding='utf-8'))),
        ('chablis',  'Chablis Atlas',  json.load(open(B + 'idx_chablis.json', encoding='utf-8'))),
        ('bordeaux', 'Bordeaux Atlas', _from_region_data('bordeaux/bdx_data.js')),
        ('nrhone',   'Northern Rhône Atlas', _from_region_data('rhone/rh_north.js')),
        ('srhone',   'Southern Rhône Atlas', _from_region_data('rhone/rh_south.js')),
        ('loire',    'Loire Atlas',    _from_region_data('loire/loire_data.js')),
        ('jura',     'Jura Atlas',     _from_region_data('jura/jur_data.js')),
        ('piedmont', 'Piedmont Atlas', _from_region_data('piedmont/pie_data.js', include_crus=True)),
        ('rioja',    'Rioja Atlas',    _from_region_data('rioja/rj_data.js', include_vs=True)),
        ('savoie',   'Savoie Atlas',   _from_region_data('savoie/sav_data.js', include_crus=True)),
        ('california', 'California Atlas', _from_region_data('california/ca_data.js', include_vineyards=True)),
        ('oldworld', 'Old World Wine Map', _from_oldworld()),
    ]
    return _CACHE

def js_for(exclude_tab, order_first=()):
    items = [x for x in all_indices() if x[0] != exclude_tab and len(x[2]) > 0]
    if order_first:
        rank = {t: i for i, t in enumerate(order_first)}
        items.sort(key=lambda x: (rank.get(x[0], 999),))
    raw = json.dumps([[t, n, lst] for t, n, lst in items], ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    return 'const XIDXS=' + raw + ';\n'

def places_index():
    """Names the cellar matcher (cellar_places.js, CC-037) looks bottles up in: every producer with its other
    names and appellations, every appellation, every Burgundy and Chablis vineyard and producer, every Old World region."""
    tabs, vine = {}, {}
    for tab, rel in (('bordeaux', 'bordeaux/bdx_data.js'), ('nrhone', 'rhone/rh_north.js'), ('srhone', 'rhone/rh_south.js'),
                     ('loire', 'loire/loire_data.js'), ('jura', 'jura/jur_data.js'), ('piedmont', 'piedmont/pie_data.js'), ('rioja', 'rioja/rj_data.js'),
                     ('savoie', 'savoie/sav_data.js'), ('california', 'california/ca_data.js')):
        J = _read_js_json(rel); apps = J['apps']
        def key(i): return apps[i]['k'] if 0 <= i < len(apps) else ''
        tabs[tab] = {
            'ap': [[a['k'], a['n']] + ([a['al']] if a.get('al') else []) for a in apps],   # al: other names it is sold under (Savoie)
            'rg': [[r[0], r[1]] for r in J.get('regions') or []],
            'ch': [[key(c['a']), c['n'], c.get('aka') or [], sorted({key(x[0]) for x in (c.get('apps') or [])} - {''} | {key(c['a'])})] for c in J['ch']],
        }
        if tab == 'california':   # famous vineyards: a bottle whose name holds one goes there, if its producer bottles it
            tabs[tab]['vs'] = [[key(v['a']), v['n'], [J['ch'][i]['n'] for i in v['b']]] for v in J['vs']]
    for tab in ('burgundy', 'chablis'):
        L = json.load(open(B + 'idx_%s.json' % tab, encoding='utf-8'))
        vine[tab] = {k: [[x[1], x[2]] for x in L if x[0] == k] for k in ('v', 'c', 'pl')}
        vine[tab]['d'] = [x[2] for x in L if x[0] == 'd']
    raw = subprocess.check_output(
        ['node', '-e', 'global.window={};require(process.argv[1]);require(process.argv[2]);process.stdout.write(JSON.stringify(window.FRR));',
         B + 'oldworld/regions.js', B + 'oldworld/regions_es_it.js'], text=True)
    CTY = {'fr': 'france', 'es': 'spain', 'it': 'italy'}
    ow = [[k, r['name'], CTY[r.get('cc') or 'fr'], r.get('tab') or ''] for k, r in json.loads(raw).items()]
    return {'tabs': tabs, 'vine': vine, 'ow': ow}
