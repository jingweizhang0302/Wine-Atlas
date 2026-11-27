"""Old World map geometry (France, Spain, Italy).
Wine regions = union of the communes in each region's AOC geographic areas (INAO
"Aires géographiques des AOC/AOP", data.gouv, 2025-10-09; per-region list in raw/regions_communes.json),
drawn on simplified commune outlines (gregoiredavid/france-geojson, communes-version-simplifiee),
with pre-merger codes mapped to the current commune using the COG list (communes_cog.json = @etalab/decoupage-administratif data/communes.json).
Spain and Italy: wine PDO outlines from Candiani et al. 2022, "A geospatial inventory of regulatory
information for wine protected designations of origin in Europe" (Scientific Data; figshare
10.6084/m9.figshare.19312094, EU_PDO.gpkg, EPSG:3035), cut into wine regions along the
autonomous-community / region borders of Natural Earth 10m admin-1 (Rioja kept whole across
La Rioja, Álava and Navarra). The Canary Islands are moved into an inset.
Base map: Natural Earth 10m (countries, admin-1, rivers, lakes). Output: fr_data.js (paths in
ETRS89-LAEA Europe, km, y flipped).
Usage: python3 geo.py <dir with the downloaded files: commune/department geojson, communes_cog.json,
EU_PDO.gpkg, ne_10m_* geojson>
"""
import json, sys, os
from shapely.geometry import shape, box, mapping, Point
from shapely.ops import unary_union, transform
from pyproj import Transformer
src = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__))
T = Transformer.from_crs(4326, 3035, always_xy=True).transform
def P(g): return transform(T, g)
reg = json.load(open(os.path.join(here, 'raw/regions_communes.json')))['res']
reg = {k: set(v.split(',')) for k, v in reg.items()}
com = {}
for f in [f for f in json.load(open(os.path.join(src, 'communes-version-simplifiee.geojson')))['features'] if f['geometry']]:
    com[f['properties']['code']] = shape(f['geometry']).buffer(0)
# The INAO list still names some communes by their pre-merger codes; the outlines are of current
# communes. Map a delegated/associated commune to its current commune (COG list), which adds the
# whole current commune: a slight overstatement where only part of it is in the area.
cur = {}
for x in json.load(open(os.path.join(src, 'communes_cog.json'))):
    if x['type'] in ('commune-deleguee', 'commune-associee') and x.get('chefLieu'): cur[x['code']] = x['chefLieu']
reg = {k: {c if c in com else cur.get(c, c) for c in v} for k, v in reg.items()}
# Rhône: Côtes du Rhône communes north of 44.65°N belong to the northern Rhône
for c in list(reg['rhone']):
    if c in com and com[c].centroid.y >= 44.65: reg['rhone'].discard(c); reg['rhone_n'].add(c)
reg['burgundy'] = {c for c in reg['burgundy'] if not c.startswith('69')} - reg['chablis'] - reg['beaujolais']
reg['languedoc'] -= reg['rhone'] | reg['rhone_n']
reg['provence'] -= reg['rhone']
reg['rhone_n'] -= reg['beaujolais']
miss = {k: sorted(c for c in v if c not in com) for k, v in reg.items()}
print('codes without outline (merged communes, filled by closing):', {k: len(v) for k, v in miss.items() if v})
out = {}
# label anchors (lon, lat) for regions whose largest piece is not where the name belongs
ANCH = {'burgundy': (4.80, 47.05), 'chablis': (3.80, 47.82), 'rhone_n': (4.82, 45.15), 'rhone': (4.85, 44.10),
        'beaujolais': (4.65, 46.10), 'bugey': (5.55, 45.85), 'savoie': (6.00, 45.55), 'jura': (5.65, 46.80),
        'lorraine': (5.85, 48.68), 'alsace': (7.35, 48.20), 'auvergne': (3.15, 45.80)}
def ring_path(g, tol):
    g = g.simplify(tol, preserve_topology=True)
    polys = [g] if g.geom_type == 'Polygon' else list(getattr(g, 'geoms', []))
    d = []
    for p in polys:
        if p.area < (tol * 3) ** 2: continue
        for r in [p.exterior] + list(p.interiors):
            cs = list(r.coords)[:-1]
            if len(cs) < 3: continue
            d.append('M' + 'L'.join('%.1f,%.1f' % (x / 1000, -y / 1000) for x, y in cs) + 'Z')
    return ''.join(d)
geoms = {}
for k, codes in reg.items():
    g = P(unary_union([com[c] for c in codes if c in com]))
    g = g.buffer(1500).buffer(-1500)           # close holes left by merged communes
    geoms[k] = g
    big = max(g.geoms, key=lambda p: p.area) if hasattr(g, 'geoms') else g
    lp = big.representative_point()               # label anchor: inside the largest piece
    if k in ANCH: lp = Point(T(*ANCH[k]))
    out[k] = {'d': ring_path(g, 400), 'ha': round(g.area / 1e4), 'n': len(codes),
              'c': [round(lp.x / 1000, 1), round(-lp.y / 1000, 1)]}
# ---------------- Spain and Italy: PDO areas cut by region ----------------
import sqlite3
from shapely import wkb
from shapely.affinity import translate
def load_pdo(path):
    c = sqlite3.connect(path); res = {}
    for pid, blob in c.execute('select PDOid, Shape from EU_PDO'):
        if blob is None: continue
        env = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}[(blob[3] >> 1) & 7]
        res[pid] = wkb.loads(bytes(blob[8 + env:])).buffer(0)
    return res
pdo = load_pdo(os.path.join(src, 'EU_PDO.gpkg'))
ADM = {'ESP': {'Galicia': 'es_galicia', 'Castilla y León': 'es_cyl', 'País Vasco': 'es_basque', 'La Rioja': 'es_rioja',
               'Foral de Navarra': 'es_navarra', 'Aragón': 'es_aragon', 'Cataluña': 'es_cat', 'Madrid': 'es_madrid',
               'Castilla-La Mancha': 'es_clm', 'Valenciana': 'es_val', 'Murcia': 'es_murcia', 'Extremadura': 'es_extremadura',
               'Andalucía': 'es_andalucia', 'Islas Baleares': 'es_baleares', 'Canary Is.': 'es_canarias'},
       'ITA': {"Valle d'Aosta": 'it_aosta', 'Piemonte': 'it_piemonte', 'Liguria': 'it_liguria', 'Lombardia': 'it_lombardia',
               'Trentino-Alto Adige': 'it_trentino', 'Veneto': 'it_veneto', 'Friuli-Venezia Giulia': 'it_friuli',
               'Emilia-Romagna': 'it_emilia', 'Toscana': 'it_toscana', 'Umbria': 'it_umbria', 'Marche': 'it_marche',
               'Lazio': 'it_lazio', 'Abruzzo': 'it_abruzzo', 'Molise': 'it_molise', 'Campania': 'it_campania',
               'Apulia': 'it_puglia', 'Basilicata': 'it_basilicata', 'Calabria': 'it_calabria', 'Sicily': 'it_sicilia',
               'Sardegna': 'it_sardegna'}}
adm = {}
for f in json.load(open(os.path.join(src, 'ne_10m_admin_1_states_provinces.geojson')))['features']:
    p = f['properties']; k = ADM.get(p['adm0_a3'], {}).get(p['region'])
    if k: adm.setdefault(k, []).append(P(shape(f['geometry']).buffer(0)))
adm = {k: unary_union(v).buffer(200) for k, v in adm.items()}     # small overlap so coast PDOs are kept
RIOJA = 'PDO-ES-A0117'                                              # DOCa Rioja (covers Logroño, Haro, Laguardia)
pdo_n = {}
for cc, pre in (('ESP', '-ES-'), ('ITA', '-IT-')):
    ids = [k for k in pdo if pre in k and k != RIOJA]
    U = unary_union([pdo[k].simplify(150) for k in ids])
    for name, k in ADM[cc].items():
        if k not in adm: continue
        g = U.intersection(adm[k])
        n = sum(1 for i in ids if pdo[i].intersects(adm[k]) and pdo[i].intersection(adm[k]).area > 1e6)
        if k == 'es_rioja': g = pdo[RIOJA].simplify(150); n = 1
        else: g = g.difference(pdo[RIOJA])
        geoms[k] = g; pdo_n[k] = n
# Canary Islands into an inset south-west of Portugal
INSET = (T(-18.3, 27.5), T(-13.3, 29.5))
dx, dy = T(-7.6, 35.2)[0] - INSET[1][0], T(-7.6, 35.2)[1] - INSET[1][1]
if 'es_canarias' in geoms: geoms['es_canarias'] = translate(geoms['es_canarias'], dx, dy)
_cb = geoms['es_canarias'].bounds
inset_box = box(_cb[0] - 3e4, _cb[1] - 2.5e4, _cb[2] + 3e4, _cb[3] + 4e4)
ANCH2 = {'es_rioja': (-2.6, 42.45), 'es_basque': (-2.4, 43.25), 'es_madrid': (-3.9, 40.3), 'it_aosta': (7.4, 45.73),
         'it_liguria': (8.6, 44.3), 'it_molise': (14.6, 41.7)}
for k in pdo_n:
    g = geoms[k]
    big = max(g.geoms, key=lambda p: p.area) if hasattr(g, 'geoms') else g
    lp = big.representative_point()
    if k in ANCH2: lp = Point(T(*ANCH2[k]))
    out[k] = {'d': ring_path(g, 450), 'ha': round(g.area / 1e4), 'n': pdo_n[k], 'c': [round(lp.x / 1000, 1), round(-lp.y / 1000, 1)]}
# France label anchors / outlines were made above in the same projection
# ---------------- base map ----------------
LON0, LAT0, LON1, LAT1 = -11.5, 34.5, 20.5, 51.8
frame = P(box(LON0, LAT0, LON1, LAT1)).envelope
base = {}
fr = P(unary_union([shape(f['geometry']).buffer(0) for f in json.load(open(os.path.join(src, 'departements-version-simplifiee.geojson')))['features']]))
land, nb, adml = [fr], [], []
for f in json.load(open(os.path.join(src, 'ne_10m_admin_0_countries.geojson')))['features']:
    a3 = f['properties']['ADM0_A3']
    if a3 == 'FRA': continue
    g = shape(f['geometry'])
    if not g.intersects(box(LON0 - 3, LAT0 - 3, LON1 + 3, LAT1 + 3)): continue
    g = P(g.intersection(box(LON0 - 3, LAT0 - 3, LON1 + 3, LAT1 + 3))).intersection(frame.buffer(3e5))
    if g.is_empty: continue
    if a3 in ('ESP', 'ITA', 'AND', 'MCO', 'SMR', 'VAT'):
        if a3 == 'ESP':   # pull the Canaries out of the land and into the inset
            can = g.intersection(P(box(-19, 27, -13, 30)))
            g = g.difference(P(box(-19, 27, -13, 30))).union(translate(can, dx, dy))
        land.append(g)
    else: nb.append(ring_path(g, 1500))
base['france'] = ring_path(unary_union([x.buffer(0) for x in land]), 700)
base['nb'] = ''.join(nb)
for k in list(ADM['ESP'].values()) + list(ADM['ITA'].values()):
    if k in adm and k != 'es_canarias':
        b_ = adm[k].buffer(-200).simplify(1200)
        for p in (b_.geoms if hasattr(b_, 'geoms') else [b_]):
            if p.area > 5e7: adml.append('M' + 'L'.join('%.1f,%.1f' % (x / 1000, -y / 1000) for x, y in list(p.exterior.coords)[:-1]) + 'Z')
base['adm'] = ''.join(adml)
ib = inset_box.bounds
base['inset'] = [round(ib[0] / 1000, 1), round(-ib[3] / 1000, 1), round((ib[2] - ib[0]) / 1000, 1), round((ib[3] - ib[1]) / 1000, 1)]
riv = []
keep = {'Loire', 'Rhône', 'Garonne', 'Seine', 'Dordogne', 'Saône', 'Marne', 'Rhine', 'Rhin', 'Lot', 'Tarn', 'Allier', 'Cher', 'Vienne', 'Yonne', 'Durance', 'Moselle', 'Isère', 'Aube', 'Ain', 'Doubs', 'Gironde', 'Meuse', 'Charente', 'Indre', 'Ardèche',
        'Ebro', 'Duero', 'Douro', 'Tajo', 'Tagus', 'Tejo', 'Guadalquivir', 'Guadiana', 'Miño', 'Júcar', 'Segura', 'Po', 'Tevere', 'Tiber', 'Adige', 'Arno', 'Piave', 'Tagliamento', 'Ticino', 'Adda', 'Oglio'}
for fn in ('ne_10m_rivers_lake_centerlines.geojson', 'ne_10m_rivers_europe.geojson'):
    for f in json.load(open(os.path.join(src, fn)))['features']:
        nm = f['properties'].get('name') or ''
        if nm not in keep or f['geometry'] is None: continue
        g = shape(f['geometry'])
        if not g.intersects(box(LON0, LAT0, LON1, LAT1)): continue
        g = P(g).intersection(frame).simplify(900)
        for ln in (g.geoms if hasattr(g, 'geoms') else [g]):
            if ln.geom_type != 'LineString' or ln.length < 5000: continue
            riv.append('M' + 'L'.join('%.1f,%.1f' % (x / 1000, -y / 1000) for x, y in ln.coords))
base['riv'] = ''.join(sorted(set(riv)))
lk = []
for f in json.load(open(os.path.join(src, 'ne_10m_lakes.geojson')))['features']:
    g = shape(f['geometry'])
    if g.intersects(box(LON0, LAT0, LON1, LAT1)) and g.area > 0.01: lk.append(ring_path(P(g), 700))
base['lakes'] = ''.join(lk)
cities = [('Paris',2.3522,48.8566,1),('Lyon',4.8357,45.764,1),('Marseille',5.3698,43.2965,1),('Bordeaux',-0.5792,44.8378,1),('Toulouse',1.4442,43.6047,2),('Nantes',-1.5536,47.2184,2),('Strasbourg',7.7521,48.5734,2),('Lille',3.0573,50.6292,2),('Montpellier',3.8767,43.6108,2),('Nice',7.262,43.7102,2),('Reims',4.0317,49.2583,2),('Dijon',5.0415,47.322,2),('Tours',0.6848,47.3941,3),('Angers',-0.5632,47.4784,3),('Avignon',4.8055,43.9493,3),('Beaune',4.8401,47.0260,3),('Épernay',3.9536,49.0400,3),('Colmar',7.3585,48.0794,3),('Mâcon',4.8326,46.3069,3),('Valence',4.8924,44.9334,3),('Orange',4.8085,44.1381,3),('Nîmes',4.3601,43.8367,3),('Perpignan',2.8956,42.6887,3),('Carcassonne',2.3491,43.2130,3),('Bergerac',0.4826,44.8536,3),('Cahors',1.4405,44.4475,3),('Pau',-0.3708,43.2951,3),('Arbois',5.7746,46.9036,3),('Chambéry',5.9178,45.5646,3),('Sancerre',2.8370,47.3317,3),('Saumur',-0.0769,47.2600,3),('Clermont-Ferrand',3.0870,45.7772,3),('Ajaccio',8.7369,41.9192,3),('Bastia',9.4500,42.7000,3),('Rennes',-1.6778,48.1173,3),('Limoges',1.2611,45.8336,3),('Orléans',1.9093,47.9030,3),('Toulon',5.9280,43.1242,3),('Auxerre',3.5673,47.7986,3),('Vienne',4.8740,45.5250,3),
  ('Madrid',-3.7038,40.4168,1),('Barcelona',2.1734,41.3851,1),('Seville',-5.9845,37.3891,1),('Valencia',-0.3763,39.4699,1),('Bilbao',-2.9350,43.2630,2),('Zaragoza',-0.8891,41.6488,2),('Logroño',-2.4450,42.4650,3),('Haro',-2.8470,42.5760,3),('Jerez',-6.1370,36.6850,3),('Málaga',-4.4214,36.7213,2),('Valladolid',-4.7245,41.6523,2),('Santiago de Compostela',-8.5448,42.8782,3),('Pamplona',-1.6440,42.8125,3),('Murcia',-1.1307,37.9922,3),('Palma',2.6502,39.5696,3),('Toledo',-4.0273,39.8628,3),('Lisbon',-9.1393,38.7223,2),('Porto',-8.6291,41.1579,3),
  ('Rome',12.4964,41.9028,1),('Milan',9.1900,45.4642,1),('Naples',14.2681,40.8518,1),('Turin',7.6869,45.0703,1),('Florence',11.2558,43.7696,1),('Venice',12.3155,45.4408,1),('Palermo',13.3615,38.1157,2),('Bologna',11.3426,44.4949,2),('Verona',10.9916,45.4384,2),('Bari',16.8719,41.1171,2),('Siena',11.3308,43.3188,3),('Alba',8.0353,44.7009,3),('Trento',11.1217,46.0748,3),('Bolzano',11.3548,46.4983,3),('Udine',13.2350,46.0711,3),('Catania',15.0830,37.5079,3),('Cagliari',9.1217,39.2238,2),('Ancona',13.5189,43.6158,3),('Pescara',14.2137,42.4618,3),('Genoa',8.9463,44.4056,2),('Perugia',12.3908,43.1107,3),('Montalcino',11.4890,43.0580,3),('Asti',8.2063,44.9008,3),('Avellino',14.7900,40.9146,3),('Lecce',18.1720,40.3515,3),
  ('Geneva',6.1432,46.2044,3),('Zürich',8.5417,47.3769,3),('Munich',11.5820,48.1351,3),('Brussels',4.3517,50.8503,3),('Luxembourg',6.1296,49.8153,3),('Ljubljana',14.5058,46.0569,3),('Tunis',10.1815,36.8065,3),('Algiers',3.0588,36.7538,3),('Rabat',-6.8498,34.0209,3)]
base['cities'] = [[n, round(T(x, y)[0] / 1000, 1), round(-T(x, y)[1] / 1000, 1), r] for n, x, y, r in cities]
# country boxes for zoom buttons (km, page frame)
def bb(g): b_ = g.bounds; return [round(b_[0] / 1000), round(-b_[3] / 1000), round((b_[2] - b_[0]) / 1000), round((b_[3] - b_[1]) / 1000)]
esb = P(box(-9.6, 35.9, 4.4, 43.9)).envelope.union(inset_box)
base['boxes'] = {'fr': bb(P(box(-5.2, 41.3, 9.6, 51.1))), 'es': bb(esb), 'it': bb(P(box(6.6, 36.6, 18.6, 47.1)))}
focus = unary_union([fr] + [x for x in land[1:]]).union(inset_box)
base['frame'] = bb(focus)
# national land borders of France, Spain and Italy (and their neighbours), drawn as clear lines.
# Both sides come from Natural Earth 10m so shared edges match; each border = one country's outline
# where it runs along another country (within 1.5 km), so coastlines are left out.
from shapely.ops import linemerge
NB = {}
for f in json.load(open(os.path.join(src, 'ne_10m_admin_0_countries.geojson')))['features']:
    a3 = f['properties']['ADM0_A3']
    if a3 in ('FRA', 'ESP', 'ITA', 'AND', 'MCO', 'SMR', 'VAT', 'CHE', 'DEU', 'BEL', 'LUX', 'PRT', 'AUT', 'SVN', 'LIE', 'GBR'):
        NB[a3] = P(shape(f['geometry']).intersection(box(-10.5, 35.5, 19.5, 52)).buffer(0))
seen, bl = set(), []
for a_ in ('FRA', 'ESP', 'ITA'):
    for b_ in NB:
        if a_ == b_ or (b_, a_) in seen: continue
        seen.add((a_, b_))
        if not NB[a_].buffer(2000).intersects(NB[b_]): continue
        ln = NB[a_].boundary.intersection(NB[b_].buffer(1500))
        ln = linemerge(ln) if ln.geom_type == 'MultiLineString' else ln
        for l in (ln.geoms if hasattr(ln, 'geoms') else [ln]):
            if l.geom_type != 'LineString' or l.length < 3000: continue
            l = l.simplify(500)
            bl.append('M' + 'L'.join('%.1f,%.1f' % (x / 1000, -y / 1000) for x, y in l.coords))
base['borders'] = ''.join(bl)
base['countries'] = [[n, round(T(x, y)[0] / 1000, 1), round(-T(x, y)[1] / 1000, 1)] for n, x, y in
                     [('FRANCE', -0.2, 46.55), ('SPAIN', -5.6, 40.35), ('ITALY', 15.3, 42.9), ('PORTUGAL', -8.0, 39.6), ('SWITZERLAND', 8.2, 46.75)]]
js = 'window.FRG=' + json.dumps({'reg': out, 'base': base}, separators=(',', ':'), ensure_ascii=False) + ';\n'
open(os.path.join(here, 'ow_data.js'), 'w').write(js)
print('wrote ow_data.js', len(js), {k: (v['ha'], v['n'], len(v['d'])) for k, v in out.items()})
