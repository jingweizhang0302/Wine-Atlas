# Makes build/piedmont/page.html from the Jura page's HTML (build/jura/page.html), with asserted
# replacements: Piedmont text, no Soil/Geology controls (no open geology data used), label sizes and
# grape/style chips as on the Rhône page, vineyard and winery-marker styles.
# Run: python3 build/piedmont/mkhtml.py   (then build.py)
import os
D=os.path.dirname(os.path.abspath(__file__))+'/'
s=open(D+'../jura/page.html').read()
G_L="--g-w:#D9B23A; --g-w-bg:#FBF3D9; --g-w-line:#E8D38E; --g-r:#8E1F3B; --g-r-bg:#F6E1E6; --g-r-line:#DDA9B6; --g-p:#E8806E; --g-p-bg:#FCE7E2; --g-p-line:#F0B4A6; --vine:#B9C98F;"
G_D="--g-w:#E3C25A; --g-w-bg:#2E2A1A; --g-w-line:#5A4E25; --g-r:#E0708C; --g-r-bg:#34202A; --g-r-line:#6A3546; --g-p:#F29A84; --g-p-bg:#3A2420; --g-p-line:#7A4436; --vine:#3E4A2C;"
CSS='''
/* Piedmont: vineyards (OpenStreetMap) and winery markers */
.vine{fill:var(--vine);stroke:none;opacity:.8}
.vine.off{pointer-events:none;opacity:.35}
.vine.selv{opacity:1}
#svgMap.lvl-reg #gPlots{display:inline!important}
.wm{stroke:var(--plain);stroke-width:1.6;vector-effect:non-scaling-stroke;cursor:pointer}
.wm:hover{stroke:var(--ink);stroke-width:2}
.wm.sel{stroke:var(--ink);stroke-width:2.2}
.wm.dim{opacity:.3}
.wm.off{pointer-events:none;opacity:.15}
/* labels keep one on-screen size (--lk, from the Rhône page) and overlapping ones hide */
.labs .lr{font-size:calc(var(--mz,1)*var(--lk,1)*13px)!important;stroke-width:calc(var(--mz,1)*var(--lk,1)*3.4px)!important}
.labs .la{font-size:calc(var(--mz,1)*var(--lk,1)*10.5px)!important;stroke-width:calc(var(--mz,1)*var(--lk,1)*2.8px)!important}
.labs .lc{font-size:calc(var(--mz,1)*var(--lk,1)*8.6px)!important;stroke-width:calc(var(--mz,1)*var(--lk,1)*2.4px)!important}
.labs text.hid{visibility:hidden}
/* wines and grapes (as the Rhône page) */
.gd{width:9px;height:9px;border-radius:50%;flex:none;display:inline-block}
.gd.w{background:var(--g-w)}.gd.r{background:var(--g-r)}.gd.p{background:var(--g-p)}
.stl{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}
.stb{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line-2);border-radius:999px;padding:2px 10px 2px 7px;font-size:12.5px;font-weight:600}
.stb.sr{background:var(--g-r-bg);border-color:var(--g-r-line)} .stb.sw{background:var(--g-w-bg);border-color:var(--g-w-line)} .stb.sp{background:var(--g-p-bg);border-color:var(--g-p-line)}
.stb small{font-weight:400;color:var(--ink-3)}
.tags{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 0}
.tags b{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line-2);border-radius:999px;padding:2px 9px 2px 6px;font-size:12.5px;font-weight:500}
.tags b.gw{background:var(--g-w-bg);border-color:var(--g-w-line)} .tags b.gr{background:var(--g-r-bg);border-color:var(--g-r-line)} .tags b.gp{background:var(--g-p-bg);border-color:var(--g-p-line)}
.tags.crus b{padding:2px 9px;font-weight:500;background:var(--panel-2)}
.gleg{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:11.5px;color:var(--ink-3)}
.gleg span{display:inline-flex;align-items:center;gap:5px}
.crow{grid-template-columns:minmax(0,1.3fr) minmax(0,1.3fr) 56px minmax(0,1.2fr)!important}
.crow .cr{font-size:11.5px;color:var(--ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:620px){.crow{grid-template-columns:minmax(0,1fr) 56px!important}.crow .cr{display:none}}
</style>'''
R=[
 ("--unk:#8E8F86;\n","--unk:#8E8F86;\n  "+G_L+"\n",1),
 ("--unk:#8A8C82;\n    --focus","--unk:#8A8C82;\n    "+G_D+"\n    --focus",1),
 ("--unk:#8A8C82;\n  --focus","--unk:#8A8C82;\n  "+G_D+"\n  --focus",1),
 ("</style>",CSS,1),
 ('<title>Jura Atlas</title>','<title>Piedmont Atlas</title>',1),
 ('/* Jura Atlas (Nov 2026).','/* Piedmont Atlas (Nov 2026), from the Jura page.',1),
 ("and the vines of the Jura's producers drawn plot by plot from the French land registry. */","and Piedmont's producers by the crus they bottle (no land registry in Italy). */",1),
 ('<div class="kicker">Wine Atlas · Jura</div>','<div class="kicker">Wine Atlas · Piedmont</div>',1),
 ('<h1>The Jura, producer by producer</h1>','<h1>Piedmont, village by village</h1>',1),
 ('<p class="sub">The Revermont hills from Arbois to the south, their appellations, and the vines of the Jura\'s best-known producers, drawn plot by plot from the French land registry where a company holds them, with the rock under every plot. Pick a sector, then an appellation; click any coloured plot to open its producer.</p>',
  '<p class="sub">Barolo and Barbaresco village by village, with Roero, Dogliani and Nizza, the region\'s vineyards, and its best-known producers with the crus they bottle. Pick an area, then a village; click a winery dot to open its producer.</p>',1),
 ('placeholder="Search producers and appellations…"','placeholder="Search producers, villages and crus…"',1),
 ('aria-label="Sector" id="regChips"><span class="lab">Sector</span>','aria-label="Area" id="regChips"><span class="lab">Area</span>',1),
 ('''    <div class="chips" role="group" aria-label="Colour the plots by"><span class="lab">Colour by</span>
      <button class="chip" type="button" data-mode="own" aria-pressed="true">Owner</button>
      <button class="chip" type="button" data-mode="soil" aria-pressed="false">Soil</button>
      <button class="chip" type="button" id="geoTog" aria-pressed="false" title="Show the BRGM 1:50,000 geology map under the plots">Geology map</button>
    </div>
''','',1),
 ('<h2 id="mapTitle">The Jura, mapped</h2><button class="btn" id="mapBack" type="button" hidden>&larr; All of the Jura</button>','<h2 id="mapTitle">Piedmont, mapped</h2><button class="btn" id="mapBack" type="button" hidden>&larr; All of Piedmont</button>',1),
 ('aria-label="Map of the Jura vineyards"','aria-label="Map of the Piedmont vineyards"',1),
 ('<span class="approx">Plots: Etalab cadastre + DGFiP register of company-owned land (2026) · appellations: INAO · geology: BRGM 1:50,000</span>','<span class="approx">Vineyards: OpenStreetMap · village areas: commune outlines (OSM), some edges estimated · winery dots: by town</span>',1),
]
for a,b,n in R:
    assert s.count(a)==n,(a[:70],s.count(a)); s=s.replace(a,b)
# the body text between the map note and the sources
import re
a=s.index('<p class="panel-note">Pick a sector'); b=s.index('</p>',a)+4
s=s[:a]+'''<p class="panel-note">Pick Barolo or Barbaresco on the map to see its villages, then a village for its crus and the producers who bottle them. The green ground is vineyard (OpenStreetMap). Each dot is a producer's winery, coloured by producer; pick one and the villages of its crus light up. Italy has no public register of who owns which vineyard, so this page cannot draw each estate's plots as the French tabs do. Scroll or pinch to zoom, drag to pan.</p>'''+s[b:]
a=s.index('<section class="panel" id="vintages">'); b=s.index('<section class="panel" id="sources">')
s=s[:a]+'''<section class="panel" id="vintages">
    <div class="panel-hd"><h2>Critics' scores</h2></div>
    <p class="panel-note" id="vintNote">Wine Enthusiast's scores (100-point scale) for each producer's top wine, by vintage, as listed on its public ratings search on 26 November 2026. Click a producer to open its panel.</p>
    <div id="vintBody"></div>
  </section>
  <section class="panel" id="chateaux">
    <div class="panel-hd"><h2>The producers</h2></div>
    <p class="panel-note">Grouped by home village or appellation, with each producer's best-known wine, its rough price and its main crus. Click a row to open its panel.</p>
    <div class="clist" id="clist"></div>
  </section>
  '''+s[b:]
a=s.index('<ul class="srcs">'); b=s.index('</ul>',a)+5
s=s[:a]+'''<ul class="srcs">
      <li><b>Village and appellation areas.</b> Commune outlines from OpenStreetMap (via Overture Maps). Barolo's and Barbaresco's villages are official subzones of the DOCGs (menzioni geografiche aggiuntive, MGA), so each is drawn as its commune: exact for Barolo, Castiglione Falletto, Serralunga d'Alba, Barbaresco, Neive and Treiso, which lie wholly inside, and close for La Morra, Monforte d'Alba and Verduno. Novello, Grinzane Cavour, Diano d'Alba, Roddi and the San Rocco Seno d'Elvio part of Alba are only partly inside: they are drawn as their vineyard next to the fully included villages, and their panels say the edge is approximate. Cherasco's small share of Barolo has no mapped vineyard and is left out. Roero, Dogliani and Nizza are drawn as the communes of their production zones.</li>
      <li><b>Crus.</b> The official cru (MGA) outlines are not published as open data, so the crus are listed in each village's panel (the best-known ones, not the full list of 170 in Barolo and 66 in Barbaresco), not drawn.</li>
      <li><b>Vineyards.</b> OpenStreetMap (landuse=vineyard), via Overture Maps (release 2026-11-18). It is well mapped in the Langhe but not complete, and it counts every grape, not only the DOCG's.</li>
      <li><b>Producers.</b> Italy has no public register of who owns which vineyard (France's register of company-held land has no Italian equivalent), so producers are not drawn plot by plot. Each is a dot at its winery's town (several in one town sit on a small ring round it), tied to the villages of the crus it bottles under its own label. Cru lists, tier, top wine, price, estate size and bottle counts are our rough estimates from general trade knowledge (labels, producer sites), not live data.</li>
      <li><b>Critics' scores.</b> Wine Enthusiast's public ratings search, read on 26 November 2026; only reviews of the producer's top wine are kept (first page of results per search). Nine producers have none there.</li>\n      <li><b>Terrain.</b> Copernicus GLO-30 surface model (30 m); it includes trees and buildings, so small rises can be hedges or roofs.</li>
      <li><b>Base map.</b> © OpenStreetMap contributors, via Overture Maps (release 2026-11-18).</li>
    </ul>'''+s[b:]
for bad in ('Jura','INAO','BRGM','geoTog','data-mode'):
    if bad in s: print('WARN',bad,[l.strip()[:100] for l in s.split('\n') if bad in l][:4])
open(D+'page.html','w').write(s); print('page.html',len(s))
