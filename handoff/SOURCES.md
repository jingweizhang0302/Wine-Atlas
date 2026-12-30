# Wine Atlas: data sources and licences

Every outside source the atlas uses, which tabs use it, where it came from, and its terms.
Licences are as published by each provider; check the provider's page before reusing data
outside this private artifact. "Estimates" means our own figures from general trade knowledge,
not taken from any source.

## Open geodata

| Source | Used for | Tabs | Where from | Licence / terms |
|---|---|---|---|---|
| OpenStreetMap, via Overture Maps release 2026-11-18.0 | Base map (roads, towns, water, land use), vineyard areas (landuse=vineyard), municipality outlines in Spain/Italy, winery places | all map tabs | `s3://overturemaps-us-west-2/release/2026-11-18.0/` (read with pyarrow over HTTP ranges, `build/basemap/ovt.py`); https://overturemaps.org | OSM-derived data: ODbL 1.0, "© OpenStreetMap contributors" (https://www.openstreetmap.org/copyright). Overture's non-OSM themes: CDLA-Permissive-2.0 (https://docs.overturemaps.org/attribution/) |
| OpenStreetMap climat outlines (Burgundy, Chablis) | Vineyard (climat) outlines | Burgundy, Chablis | carried in the imported original atlas pages | ODbL 1.0, © OpenStreetMap contributors |
| Copernicus DEM GLO-30 | Elevation, slope, aspect, slope profiles | all region tabs | public bucket `s3://copernicus-dem-30m/` (https://registry.opendata.aws/copernicus-dem/) | Copernicus DEM licence: free use with attribution "© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved" (https://spacedata.copernicus.eu/collections/copernicus-digital-elevation-model) |
| Natural Earth 10 m (countries, admin-1, rivers, lakes) | Old World map borders, coasts, cover ring | Old World | https://www.naturalearthdata.com | Public domain |
| EU wine PDO inventory (Candiani et al. 2022, *Scientific Data*) | Spain and Italy region outlines; DOCa Rioja outline (PDO-ES-A0117) | Old World, Rioja | figshare https://doi.org/10.6084/m9.figshare.19312094 (`EU_PDO.gpkg`, downloaded with the owner's OK to ~/Downloads; not kept) | CC BY 4.0 (cite the paper) |
| gregoiredavid/france-geojson | French commune outlines | Old World | https://github.com/gregoiredavid/france-geojson (`communes-version-simplifiee.geojson`) | Repository is Licence Ouverte / Etalab 2.0 (derived from IGN/INSEE data) |
| @etalab/decoupage-administratif | COG commune list (maps pre-merger INAO codes to current communes) | Old World | npm package `@etalab/decoupage-administratif`, `data/communes.json` | Code MIT; data Licence Ouverte 2.0 |

## French government data (Licence Ouverte / Etalab 2.0)

All fetched through the built-in browser on the owner's Mac, because data.gouv.fr, cadastre.data.gouv.fr and the IGN Géoplateforme are blocked from the build container. Licence Ouverte 2.0 (https://www.etalab.gouv.fr/licence-ouverte-open-licence/) allows reuse with attribution to the source and its date.

| Source | Used for | Tabs | Where from |
|---|---|---|---|
| DGFiP "Fichiers des locaux et des parcelles des personnes morales" 2026 | Company-held vineyard plots (owner names) | Burgundy, Chablis, Bordeaux (33), Jura (39), Loire (18, 37, 44, 49, 58), Rhône (07, 26, 30, 42, 69, 84), Savoie (01, 38, 73, 74; CC-042) | https://www.data.gouv.fr/fr/datasets/fichiers-des-locaux-et-des-parcelles-des-personnes-morales/ |
| Etalab / IGN cadastre parcels | Plot geometry | same tabs | https://cadastre.data.gouv.fr and IGN Géoplateforme WFS (https://data.geopf.fr/wfs) |
| INAO AOC/AOP areas and parcel delimitation | Appellation outlines | Bordeaux, Jura, Loire, Rhône, Savoie (CC-042) | IGN Géoplateforme WFS layers of INAO; https://www.data.gouv.fr (INAO "Délimitation parcellaire des AOC viticoles") |
| INAO "Aires géographiques des AOC/AOP" CSV (2025-10-09) | Commune lists per French region | Old World | data.gouv.fr (INAO) |
| BRGM BD Charm-50 geology (1:50,000) | Soil and rock units, gravel types | Bordeaux, Jura, Rhône, Savoie (CC-042) | https://infoterre.brgm.fr ; Gironde, Ain, Isère, Savoie and Haute-Savoie shapefiles via https://data.cquest.org (2019, Licence Ouverte 2.0) | 
| IGN BD TOPO place names | Anchoring estate splits (Rothschild, Barton) | Bordeaux | IGN Géoplateforme |

Individuals' vineyard ownership is not public in France; those vines are drawn hatched.

## Other regional sources

| Source | Used for | Tabs | Where from | Terms |
|---|---|---|---|---|
| UC Davis Library, American Viticultural Areas Digitizing Project | Outlines, dates and nesting of the 120 AVAs | California | https://github.com/UCDavisLibrary/ava (`avas_by_state/CA_avas.geojson`) | CC0 1.0 (public domain) |
| California Department of Water Resources, Statewide Crop Mapping 2022 (provisional) | Vineyard fields (class V, every kind of grape) | California | GeoParquet copy by fiboa on Source Cooperative (`fiboa/us-ca-scm`), from https://data.cnra.ca.gov/dataset/statewide-crop-mapping | Public domain (CC0). It covers table and raisin grapes too, which matters in the Central Valley |
| California Department of Water Resources, i15 Parcels Assessor (from LightBox), read 30 Dec 2026 | The property each winery stands on (outline and street address; the file has no owners) | California (CC-043) | https://gis.water.ca.gov/arcgis/rest/services/planning/i15_Parcels_Assessor_Lightbox/MapServer/0 (GET queries only; slow) | Public service; "Originator of these data is LightBox", no licence stated. We keep simplified outlines of about 190 wineries' properties, not the file. Keep the repo private |
| Napa County, winery database (`WINERY_PUBLIC_11_29`, 2018) | Which parcel a winery is on, checked against the acres it gives | California, Napa (CC-043) | https://services1.arcgis.com/XBhYkoXKJCRHbe7M/ArcGIS/rest/services/WINERY_PUBLIC_11_29/FeatureServer/0 | County public layer, no licence stated. Facts only: the list itself is not in the repo |
| Monterey County Agricultural Commissioner, Ranch Map Atlas 2017 | Ranches farmed by eight wineries; positions of the Pisoni, Sleepy Hollow and Double L vineyards | California, Monterey (CC-043) | https://maps.co.monterey.ca.us/server/rest/services/Farmlands/Ranch_Map_Atlas_Data_2017/FeatureServer/0 | County public layer, "a work in progress", no licence stated |
| Overture Maps buildings (release 2026-11-18: OpenStreetMap, Microsoft, Google) | Building footprints on wineries' land | California (CC-043) | `s3://overturemaps-us-west-2/release/2026-11-18.0/theme=buildings` | ODbL |
| Consejo Regulador DOCa Rioja, list of Viñedos Singulares (updated 15 Aug 2022) | 122 Viñedos Singulares and their promoters | Rioja | PDF on https://www.riojawine.com | Public notice from the Consejo; no open licence stated. Only names, villages and promoters were taken (facts) |
| INAO cahiers des charges: Vin de Savoie, Roussette de Savoie, Seyssel (read Dec 2026) | Villages, colours, grapes and yields of each cru | Savoie (CC-042) | INAO's published rules, read through web search and a web-fetch tool | Official rules; facts only |
| Producer, importer and guide pages: Guide Hachette (hachette-vins.com), iDealwine, importer price lists and sheets (Hameau Albert, Kermit Lynch, Charles Neal, Becky Wasserman, Louis/Dressner, Primal Wine), Biodyvin, the Savoie Mont Blanc and Auvergne-Rhône-Alpes tourist boards, Wine Scholar Guild, Punch | Published hectares, home village and wines of 75 producers | Savoie (CC-042) | Read Dec 2026 through a web-fetch tool | Facts only, texts in our own words. Prices and tiers are estimates |
| Regione Piemonte open data (DOC/DOCG areas, IDONEITA vine parcels) | **Not used yet**: would replace Piedmont's estimated edges | Piedmont | https://www.datigeo-piem-download.it | CC BY 4.0. Host blocked from the container; downloading needs the owner's OK |
| crumaps.it MGA outlines | **Not used** | Piedmont | crumaps.it | All rights reserved |
| Enogea MGA maps (Alessandro Masnaghetti): Barolo commune map, map of all Barolo DOCG MGAs, labeled Barbaresco MGA map | The 241 Barolo and Barbaresco MGA outlines and per-village MGA lists, traced by colour and fitted to the page (CW-018, `build/piedmont/mga.json`) | Piedmont | Images the owner supplied in the project on 2026-12-15 (not kept in the repo) | © Enogea, all rights reserved. Traced outlines used only in this private, personal, non-commercial atlas; do not republish outside it |
| Consorzio di Tutela Barolo Barbaresco Alba Langhe e Dogliani, official MGA maps of Barolo and Barbaresco DOCG | Cross-check of the MGA names, counts and positions (CW-018) | Piedmont | Images the owner supplied on 2026-12-15 (not kept in the repo); https://www.langhevini.it | Consorzio publication; names and counts are facts from the DOCG rules |
| Wikipedia (FR, EN) | History behind the Rothschild/Barton estate splits | Bordeaux | wikipedia.org | CC BY-SA 4.0 (only facts used, no text copied) |
| burgundyatlas.com | Reference the owner asked us to judge Burgundy outlines against | Burgundy | https://burgundyatlas.com | Proprietary; used only for visual comparison, nothing copied |

## Critics and wine trade

| Source | Used for | Tabs | Terms |
|---|---|---|---|
| Wine Enthusiast ratings search | Critics' scores by vintage (vintage + score only) | Bordeaux, Jura, Loire, Northern/Southern Rhône, Piedmont (C046), Rioja (CC-004), Savoie (CC-042), California (CC-041) | https://www.winemag.com/ratings (public search, read in the built-in browser). Scores are facts; no review text was copied. Proprietary site |
| Wine Spectator vintage charts | Vintage scores and drinking advice | Burgundy, Chablis, Bordeaux, Rhône | https://www.winespectator.com/vintage-charts . Notes are in our own words. Proprietary |
| Jancis Robinson | Vintage notes, paraphrased in our own words | Burgundy, Chablis | https://www.jancisrobinson.com . Proprietary (subscription) |
| Jamie Goode (wineanorak.com), Decanter, Falstaff, Vinography | Critics' scores (vintage, wine, score, critic) for Savoie producers | Savoie (CC-042) | Public pages read Dec 2026 through a web-fetch tool; scores only, no review text. Decanter's and Jancis Robinson's member-only scores are not used. Vivino is not used, on the owner's instruction |
| Retailer and winery pages that quote critics' reviews: wine.com (most), JJ Buckley, Best of Wines, WineAccess, Bottle Barn, Uncorked, Williams Selyem, Falstaff | Critics' scores, reviewer where named, a short quote (under about 25 words) and a one-line gist in our own words, for the wines in My Cellar | My Cellar (CC-006) | Each wine's page URLs are in `tabs/cellar-critics.json` (`src`), read 27 Nov 2026 through a web-fetch tool. The reviews belong to the publications (Wine Advocate, Jeb Dunnuck, Decanter, Vinous, James Suckling, Wine Spectator, Wine Enthusiast and others); proprietary, quoted briefly. Jancis Robinson, Decanter Premium and James Suckling pages are paywalled and were not read |
| Producer technical sheets and retailer pages (winery sites and PDFs: Lafite, Mouton, Haut-Brion, La Mission, Gruaud Larose, Smith Haut Lafitte, Pichon Baron, Montrose, Opus One, Ridge, Stag's Leap Wine Cellars, Musar, Famille Perrin, Williams Selyem, Gonzalez Byass (Disznókő); retailers wine.com, BBR, Millésima, Bottle Barn, Vente à la Propriété and others) | Grape blend and percentages per wine and vintage | My Cellar (CC-008) | Each wine's page URLs are in `tabs/cellar-blends.json` (`src`), read 28 Nov 2026 through a web-fetch tool. Facts only, no text copied |
| Winery guides and merchant or critic pages: Williams Selyem "When to drink", Ridge, Famille Perrin, Château Musar, Royal Tokaji; Berry Bros. & Rudd, FINE+RARE, Justerini & Brooks, The Wine Society; The Wine Cellar Insider, Decanter, Owen Bargreen, Burgundy Report and others | First and last year to drink, per wine and vintage | My Cellar (CC-038) | Each wine's page URLs are in `tabs/cellar-windows.json` (`src`), read 29 Dec 2026 through a web-fetch tool; the critics' windows already in `tabs/cellar-critics.json` are used too. Years only, reasoning in our own words. 77 of 146 windows are our own estimates and say so |
| Farr Vintners wine pages (farrvintners.com/wine.php?wine=…) | Jancis Robinson team scores out of 20, with reviewer and date, plus other critics' dated reviews and drinking windows, retold in our own words | My Cellar (CC-009) | Read 28 Nov 2026 through a web-fetch tool; the page for each review is linked on its card. The reviews belong to the publications; Farr's own house notes are not used |
| Google search results from the owner's browser (US shop listings, and Wine-Searcher averages shown in the results or Google's summary) | Market price per bottle for each wine and vintage in My Cellar | My Cellar (CC-007) | Read 27–28 Nov 2026, one search per row; figures only, method in `handoff/notes/CC-007-cellar-market-prices.md`. Vivino not used |
| Wine-Searcher, CellarTracker | Outbound links only (no data taken) | all producer tabs | wine-searcher.com, cellartracker.com |
| GitHub Gist, the owner's own private Gist `wine-atlas-wines.json` and `wine-atlas-cellar.json` | Second copy of the Wines to Try list, shared with the GitHub Pages site (CC-021) and kept in sync from claude.ai through the owner's "GitHub Gists" connector (CW-008); master copy of My Cellar since CW-015, snapshotted into `data/cellar-export.json` with each PR (latest 2026-12-15, CW-018), and read by the GitHub Pages site | Wines to Try, My Cellar | The owner's own data; the Gist id is looked up at run time and never written in the pages |
| CellarTracker, the owner's own account | The owner's collection for My Cellar (My Cellar export `xlquery.asp?Table=List`, read in the owner's signed-in tab with `cellartracker/cellartracker-helper.js`) | My Cellar (CW-005) | The owner's own data; personal use. CellarTracker is contacted only when the owner asks (see `handoff/notes/CW-005-my-cellar.md`) |

## Our own estimates (no source)

Tiers, top wines, prices, bottles a year, estate sizes and the region/appellation notes in `wineinfo.py`
files are our own summaries from general trade knowledge, and the pages label them as estimates.

## Imported base

The Burgundy, Chablis and Wines to Try pages were imported on 2026-11-24 from a public "Wine Atlas"
artifact shared from outside the organisation (https://claude.ai/artifact/8eZ1U8fJPfyLVs4zmQpuVc).
Its originals are kept unedited in `build/original/`.
