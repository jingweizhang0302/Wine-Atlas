# Wine Atlas change log

Append-only. The newest entry goes at the bottom. Each package carries the entries added since
the previous package. To add an entry, use this shape exactly: `handoff.py` splits the log on
the `## C` headings.

```
## C012 · 2026-11-27 · Short title
- **Asked:** what the owner asked for, in their words where possible
- **Changed:** what was done
- **Why / context:** reasoning, data sources, decisions the owner made
- **Files:** which files under wine-atlas/ changed
- **Limits:** what is still not right, if anything
- **Published:** artifact version, or "not published"
```

## C001 · 2026-11-24 · Rebuild as the owner's own artifact 
- **Asked:** "Rebuild the wine atlas artifact." The coordinator added: ask before editing or deleting existing files.
- **Changed:**
  - Copied the public Wine Atlas (https://claude.ai/artifact/8eZ1U8fJPfyLVs4zmQpuVc) into a new private artifact owned by the owner: https://claude.ai/artifact/8FxjUAy9QeE78biFA7KL6x.
  - It keeps the same index shell and the Burgundy, Chablis and Wines to Try pages, with db + user capabilities and the `wines` collection.
- **Why / context:** the original was shared from outside the organisation, so the owner couldn't edit it, and its database wasn't readable. The new copy started with an empty database.
- **Files:** `build/original/*.html` (as imported), `index.html`, `burgundy.html`, `chablis.html`, `wines.html`.
- **Published:** yes (an early version).

## C002 · 2026-11-24 · Ideas from Burgundy Atlas: terrain, vintages, ownership labels, search and links
- **Asked:** "https://burgundyatlas.com/world?region=all can you take a look and see if there is anything that this website does better and propose any changes?" The owner then picked "Items 1 to 4".
- **Changed:**
  1. A terrain section per vineyard: elevation, slope, aspect and a profile, from the Copernicus GLO-30 DEM.
  2. A Vintages panel: Wine Spectator scores, with short notes in our own words from Wine Spectator and Jancis Robinson.
  3. Ownership confidence labels (On record / In their range / Wine list) with coverage %.
  4. Search across both atlases, and `#tab=..&place=kind~slug~name` deep links.
- **Why / context:**
  - It all works by injecting an add-on script that wraps the pages' own functions, so the originals stay untouched.
  - The DEM came from the public copernicus-dem-30m S3 bucket.
  - The Wine Spectator and Jancis Robinson sites only opened in the built-in browser on the owner's Mac.
- **Files:** `build/addon.js`, `addon.css`, `ter_*.js`, `vint.js`, `idx_*.json`, and the index.html patch in `build_rel.py`.
- **Limits:** vineyard-vs-vineyard compare and image export from the comparison were not built.
- **Published:** yes (an early version).

## C003 · 2026-11-24 · Remove "Copy link"; fix the vintage chart
- **Asked:** "remove that function because it's not useful. And the vintage chart doesn't line up vertically and the scrolling is broken on the left hand side where the words of the region is showing over the vintage value."
- **Changed:**
  - Removed the Copy link button. Deep links via the URL hash still work.
  - Rebuilt the vintage chart so the rows line up, and stopped the sticky region names on the left from covering the values when scrolling sideways.
- **Files:** `build/addon.js`, `addon.css`.
- **Published:** yes (an early version).

## C004 · 2026-11-24 · Vineyard ownership strips
- **Asked:** "can you draw up the vineyard ownership strips that Burgundy Atlas also has?"
- **Changed:**
  - Each climat card got strips sized by each holder's registered share of the hectares.
  - The strips run downslope (terrain aspect), and the share nobody has on record is hatched.
- **Why / context:** at this point the real plot positions weren't available. Cadastre and data.gouv were blocked from the container. So these strips were schematic: right shares, invented positions, labelled as such.
- **Files:** `build/addon.js`, `addon.css`, `strips.js`.
- **Published:** yes (an early version).

## C005 · 2026-11-24 · Strips moved onto the map
- **Asked:** "overlay the strips onto the map itself as opposed to the side pane"
- **Changed:**
  - The strips are now drawn inside the pinned climat's outline on the map (hooked on markSel/renderMap), with the unrecorded share pale.
  - The side pane keeps the holder list and a note that positions are schematic.
- **Files:** `build/addon.js`, `addon.css`.
- **Published:** yes (an early version).

## C006 · 2026-11-24 · Fix Les Grèves and audit every vineyard (v6)
- **Asked:** "for the les greves, the map is not drawn correctly. can you draw it properly?" Then: "https://burgundyatlas.com/place/ba_designation_iq45rnymkbuyjyz3ub72exwbii/les-greves?area=beaune This was the website where the detail came from. Can you check all other vineyards as well and make sure everything is drawn correctly?"
- **Changed:**
  - An audit of all 650 climats: strips fill every outline.
  - The Chambertin outline contained Clos de Bèze. Fixed at runtime; it is now 12.9 ha.
  - Clos de Vougeot overlapped 4 premier crus. Fixed; it is now 54.6 ha, against 50.6 ha delimited.
  - The known monopole parcel, Bouchard's Vigne de l'Enfant Jésus in Beaune Les Grèves, is drawn in its real place.
- **Files:** `build/addon.js` (outline-fix block), `audit.js`, `dumprf.js`.
- **Limits:** small mismatches remain in Chambolle (Les Combottes, Les Véroilles, Les Feusselottes).
- **Published:** v6.

## C007 · 2026-11-24 · Real plot positions from the French land registry (v7)
- **Asked:** "they are still wrong right? They don't match", then "yes, go try or redraw it based on what Burgundy Atlas already shows"
- **Changed:**
  - Ownership on the map now uses real plots: Etalab cadastre parcels joined to the DGFiP "parcelles des personnes morales" companies file, clipped to each climat outline in EPSG:2154 with shapely.
  - The card shows "Who owns which plot" and a note on where the positions come from.
  - Plots cover 577 of 650 climats. The other 73 keep the schematic strips, clearly labelled.
- **Why / context:**
  - data.gouv hosts are blocked from the cloud container, and folder access on the owner's Mac was declined. So the data was fetched in the built-in browser and came back through tool output.
  - Only companies are public. Individuals' holdings are drawn hatched.
  - Register names (often GFA/GFV holding companies) link to atlas domaines only by strict token match: atlas tokens must be a subset of the register name's tokens.
- **Files:** `build/registry/*`, `extract.py`, `regclip.py`, `regclip2.py`, `regpack.py`, `reg_*.js`, `addon.js` (regFor / regHTML / mapStrips), `auditreg.js`.
- **Limits:** individual owners are unknown, and the name matching is conservative.
- **Published:** v7.

## C008 · 2026-11-24 · Bouchard label and the Enfant Jésus outline (v8)
- **Asked:** "change that to bouchard and update the dashed line for de l'enfant jesus"
- **Changed:**
  - Added a manual alias (`ALIAS` in regpack.py): Vignoble des Cabottes shows as "Bouchard Père & Fils, registered as Vignoble des Cabottes" in every climat.
  - The dashed Enfant Jésus outline is now the registry block itself (`REGP.pf` override).
- **Why / context:** the Cabottes company sits exactly on Bouchard's Enfant Jésus parcel, and the owner confirmed it is Bouchard.
- **Files:** `build/regpack.py`, `reg_*.js`, `addon.js`.
- **Limits:** the registry block is 4.46 ha, against the 3.92 ha usually quoted.
- **Published:** v8.

## C009 · 2026-11-24 · Street base map of the whole region (v9)
- **Asked:** "can you overlay the actual map of the region with street and etc so that the map extends more outwards and don't look so jarring outside of the immediate vineyards?"
- **Changed:** added a base map under the atlas with roads, towns, woods, water, railways, the vineyards beyond the atlas and place names, in light and dark themes.
- **Why / context:**
  - The data is OpenStreetMap via the Overture Maps release 2026-11-18.0 on S3, read with pyarrow over HTTP Range requests (`ovt.py`). Overpass and geofabrik are blocked.
  - It is thinned per page (`basemap.py`): full detail within about 3 km of the villages, and only main roads, towns, woods and rivers across the rest of the frame.
- **Files:** `build/basemap/ovt.py`, `basemap.py`, `osm_burgundy.js`, `osm_chablis.js`, `osm_addon.js`, `addon.css`.
- **Limits:** the Burgundy page is about 6.7 MB.
- **Published:** v9.

## C010 · 2026-11-25 · Smooth zoom and pan (v10)
- **Asked:** "the map zoom and pan actions are now a bit laggy. Are there optimizations that can be done to make it more speedy and responsive?"
- **Changed:**
  - The base map is now painted into a canvas behind the SVG instead of living in it as megabytes of paths. During gestures it only moves with a CSS transform, and it is repainted when the view settles or the zoom drifts more than 1.8×.
  - The data is bucketed into a grid and thinned for wide views.
  - The `--mz` line-width variable is only rewritten on zoom changes over 5%.
- **Why / context:**
  - Tests measured about 5 fps before and 60 fps after.
  - The SVG sky uses `fill-opacity:0`, not `fill:transparent`, because evenShade() reads the sky's fill as the ground colour. With transparent, the vineyards turned black.
- **Files:** `build/basemap/osm_addon.js`, `build/addon.css`, `basemap/perf.js`.
- **Published:** v10.

## C011 · 2026-11-25 · Region zoom in sync with the outlines (v11)
- **Asked:** "when clicking on the region filter, the map zooms in but the region outline and the map zoom at a different speed. Can you fix while making sure that it's smooth?"
- **Changed:**
  - osm_addon.js replaces setVB. The animation clock starts at the first frame, vbCur follows the animation frame by frame (so the base map moves in step), and the destination base map is painted before the move starts.
  - An overview canvas always sits underneath, so zooming out never shows blank edges.
  - plotWines() results are memoised, and kfold() is memoised by a patch in `build_rel.py`.
  - A region click now moves the map first and re-renders the cards, chart and rails 470 ms later.
- **Why / context:**
  - The page's setVB only set vbCur at the end of its 420 ms animation. The base map read vbCur, so it stayed put and then jumped.
  - The time from click to motion went from 0.34–0.74 s to about 0.11 s in tests.
- **Files:** `build/basemap/osm_addon.js`, `build/build_rel.py`, `basemap/regsync.js`.
- **Published:** v11.

## C012 · 2026-11-25 · Slope profile drawn to a true scale (v12)
- **Asked:** "make this dynamic where if the drop off is steeper, the height of the graph should also be higher. Currently, the height of the box is the same regardless if the drop is 1m or 100m"
- **Changed:**
  - The terrain profile in each climat card is now drawn at one fixed vertical exaggeration (×2) for every vineyard, so its height follows the slope. A 1 m fall over 140 m is a thin strip; Raclot's 50% slope stands taller than it is wide.
  - Only slopes over 45% are squeezed to fit, and the caption then says so.
  - The caption now gives the grade in %.
  - The uphill and downhill labels moved outside the drawing, so they no longer grow with it.
- **Why / context:** before this, every profile was stretched to the same 74-unit box, so a 1 m drop and a 100 m drop looked alike. Grades across the 601 Burgundy profiles run from 0.7% to 50%, with a median of 11%.
- **Files:** `build/addon.js` (profileSVG), `build/addon.css` (.tp-lab), published pages.
- **Published:** v12.

## C013 · 2026-11-25 · Metres scale on the slope chart (v13)
- **Asked:** "for the chart, add a meter drop number on the Y axis, so it's easy to see how big the drop is"
- **Changed:**
  - The slope profile now has a scale down its left edge in metres below the top of the line (0 m, −10 m, −20 m …), with faint guide lines across the chart.
  - The step is chosen so the labels stay about 15 px apart in the side panel. The full drop is labelled at the foot when it doesn't land on a step.
  - A near-flat plot shows just its total drop, for example "−1 m".
- **Files:** `build/addon.js` (profileSVG), `build/addon.css` (.tp-box, .tp-ax, .tp-y, .tp-g), published pages.
- **Limits:** the step assumes the chart is about 230 px wide (the side panel). On a much wider screen the labels sit further apart than needed.
- **Published:** v13.

## C014 · 2026-11-25 · Base map stays sharp after zooming (v14)
- **Asked:** "when zooming in and out, the map becomes slightly blurry, can you make sure that it doesn't do that?"
- **Changed:**
  - Once a zoom or pan stops, the street map is now always redrawn so one canvas pixel lands on exactly one screen pixel. It no longer sits slightly stretched or at a half-pixel offset.
  - Before, it was only redrawn when the scale had drifted more than 30%, or 2% for the overview picture.
  - During a zoom it redraws whenever the picture has stretched by 25% (it was 80%), so it stays close to sharp while it moves.
  - Phones with 3× screens get full resolution (it was capped at 2×), and the margin painted around the view went from 40% to 30% to keep canvases a reasonable size.
- **Why / context:**
  - Three things made it soft: a canvas size that wasn't a whole number of pixels, a fractional CSS translate, and the loose repaint tolerance.
  - A test now checks that every settled view shows its canvas at scale 1 with pixel-exact size and position. Pan and zoom still run at 60 fps median in tests.
- **Files:** `build/basemap/osm_addon.js`, published pages. Test: scratchpad `sharp.js`.
- **Limits:** while a zoom is under way, the picture can stretch by up to 25% before it redraws, so it may soften briefly mid-gesture.
- **Published:** v14.

## C015 · 2026-11-25 · Base map re-sharpens much sooner during big zooms (v15)
- **Asked:** "it's still a bit too slow on sharpening the image than I prefer. Can you increase the redraw rate on large zoom in and out? while ensuring that the zoom and pan are still smooth"
- **Changed:**
  - The street map is now painted in background workers (OffscreenCanvas), off the page's main thread, so redrawing no longer competes with zooming and panning.
  - Each redraw is split into horizontal strips, one per worker (up to three, one fewer than the processor cores), painted in parallel and joined without a seam.
  - During a zoom it asks for a sharper picture once the current one has stretched by 8% (was 25%), and paints a 12% margin round the view instead of 30%, so each redraw lands sooner. The full margin is filled in once the map stops.
  - Every finished picture is shown as soon as it lands, even if a newer one is already being painted.
  - The settle check runs 90 ms after the map stops.
  - Place names are still lettered on the page, in the page font. Browsers without workers or OffscreenCanvas fall back to painting on the page, as in v14.
- **Why / context:** in tests (headless, software rendering, so slower than a real laptop), a 10-step wheel zoom-in now ends sharp 20 to 65 ms after the last step (v14: about 200 ms), and the most the picture stretches mid-zoom fell from 4.2× to 1.8×. One redraw takes about 95 ms per strip (one worker painting the whole thing took about 350 ms). Pan and zoom frame times are unchanged from v14, region zooms stay in sync, and every settled view is still pixel-exact. The worker and fallback renders match to 4 pixels in 2 million.
- **Files:** `build/basemap/osm_addon.js`, published pages. Tests: scratchpad `lat.js` (re-sharpen latency), `sharp.js`, `perf2.js`, `regsync.js`.
- **Limits:** each worker holds its own copy of the base map data (tens of MB each). Zoom-out still takes 0.2 to 0.25 s to sharpen in tests, because it has the most ground to paint. Debug hooks: `__osmMode()` names the mode, and `__osmStats()` gives paint timings.
- **Published:** v15.

## C016 · 2026-11-25 · New Bordeaux page (v16)
- **Asked:** "Can you build a page in the wine atlas for Bordeaux? Also by regions (medoc, st emillion, pessac leognan, graves, pomerol) and the appellations that are within each region ... and within each region, draw out the land ownership of each famous chateau (first growth, second growth, highly ranked and famous). Scrape the web for new data and sources and rebuild as much of the Burgundy functions as possible, with an addition of gravel type for each of the land plots owned by chateaus."
- **Changed:**
  - New "Bordeaux" tab (index nav, PAGES and TITLE patched in `build_rel.py`), page `bordeaux.html`.
  - Regions Médoc, Pessac-Léognan, Graves & Sauternes, Saint-Émilion, Pomerol, with 11 appellations (INAO outlines) as chips; region and appellation zooms use the shared worker-painted street base map (`osm_addon.js`, unmodified).
  - About 125 châteaux: 1855 growths 1-5, Haut-Brion, Graves crus classés, Sauternes/Barsac 1855, Saint-Émilion 2022 classification (plus the four that left it), leading Pomerol and crus bourgeois. 117 have real plots: 10,564 cadastre parcels in their true place and shape. Other companies' vines grey; vineyard with no public owner hatched.
  - Colour by Owner or Soil, optional faint BRGM geology layer. Each château's side pane: classification badge, confidence label, registered company names, ha by appellation, soil bar, "gravel type" box (BRGM unit + description, e.g. Günz gravel, Mindel, Riss, sandy gravel, asteriated limestone), terrain facts and slope profile (metres Y axis, ×10 exaggeration), vintage mini chart.
  - Vintage chart (Wine Spectator, Left Bank / Right Bank / Sauternes, 1995-2023 scores, notes in our own words), château list with soil bars, search across Bordeaux plus Burgundy and Chablis, `#tab=bordeaux&place=ch~<app>~<name>` links (kinds ch, ap, rg).
- **Why / context:** data fetched through the built-in browser on the owner's Mac (government hosts are blocked from the container): DGFiP "parcelles des personnes morales" 2026 (Gironde file PM_26_NB_330.csv, via HTTP ranges on the zip), IGN Géoplateforme WFS for cadastre parcels and INAO AOC areas (0.05° tiles), BRGM BD Charm-50 Gironde shapefile from data.cquest.org. Overture base map and Copernicus DEM from S3 in the container. Tests: no console errors; pan/zoom 57-60 fps; region zoom stays in sync; dark mode; phone width 390 px with no sideways scroll.
- **Files:** `bordeaux.html`, `index.html`, `build/build_rel.py`, everything in `build/bordeaux/`.
- **Limits:**
  - Ownership is only as good as the company register. "named in register" = the château's name is in the company name; "owner's company" = a known owner company (e.g. the Mouton group's GFA, shared with d'Armailhac and Clerc Milon; Domaine Clarence Dillon for Haut-Brion + La Mission, drawn as one). Vines owned by private people are not public and show hatched.
  - Not found in the register: Léoville Poyferré, Branaire-Ducru, Rieussec, Canon-la-Gaffelière, La Mondotte, Larcis Ducasse, Le Pin. Some totals are low (e.g. Ausone 5.3 ha, Beau-Séjour Bécot 5.3 ha) where part of the estate is held under another name.
  - Geology is 1:50,000: too coarse for small features (Petrus's blue-clay dome is noted by hand). Copernicus is a surface model (trees, roofs).
  - Burgundy and Chablis search does not yet list Bordeaux châteaux (their add-on searches one other atlas).
- **Published:** v16.


## C017 · 2026-11-25 · No box around the selected château (v17)
- **Asked:** "make sure that there is no box around the area selected"
- **Changed:** removed the dashed bounding rectangle (`#selBox` / `.selbox`) that the Bordeaux page drew round a selected château. The selection now shows only through the château's own plots (others dimmed).
- **Why / context:** the owner found the box distracting (screenshot of Château Bouscaut). Burgundy and Chablis draw no such box: their dashed lines are real outlines (the Enfant Jésus registry block, estimated climat outlines), so they are unchanged.
- **Files:** `build/bordeaux/page.js`, `build/bordeaux/page.html`, `bordeaux.html`.
- **Limits:** none.
- **Published:** v17.

## C018 · 2026-11-25 · La Mission Haut-Brion on its own (v18)
- **Asked:** "where is la mission haut brion?"
- **Changed:** the single entry "Haut-Brion & La Mission Haut-Brion" is now two châteaux. Both are registered to Domaine Clarence Dillon, so plots are split by commune: Pessac (33318) plots go to Haut-Brion (49.3 ha) and Talence (33522) plots go to La Mission (29.3 ha). That is close to the published sizes of about 51 and 29 ha. `ch(..., com=...)` in `chateaux.py`; `process.py` picks the château whose commune holds the plot.
- **Why / context:** the owner could not find La Mission, because it only existed inside the merged name.
- **Files:** `build/bordeaux/chateaux.py`, `process.py`, `data.py`, `bdx_data.js`, `bordeaux.html`.
- **Limits:** the line between the two estates is inferred from commune boundaries, and both panels say so.
- **Published:** v18.

## C019 · 2026-11-25 · Region and appellation areas, hover names, owner audit (v19)
- **Asked:**
  - "for each of the appellations and regions, draw an all encompassing area on the map like in burgundy, and when clicked into the area, then show all the plots"
  - "when hovering on a plot of land, show the name of the chateau that owns it (when available) just like how burgundy does it with the vineyards"
  - "are there other chateaus like haut brion and la mission haut brion where they should be split? double check all chateaus that have been indexed"
- **Changed:**
  - **Map levels.**
    - The overview shows one closed area per region: the union of its appellations, closed by a 900 m / −800 m buffer (`BDX.rg`).
    - A region shows its appellations as filled areas. These are the INAO outlines closed with a 350 m / −300 m buffer, holes filled. They are for display only; plot assignment still uses the exact outlines.
    - Plots, other companies' vines, hatching and château labels (`#gPlots`) appear only inside an appellation, or when zoomed right in (the `.zoomed` class).
    - Clicking empty ground steps back a level.
  - **Hover tooltip** (`.maptip`):
    - a château plot shows the château, its class and, in soil mode, the soil;
    - grey plots show "another company's vines";
    - areas show their name.
    - The old SVG `<title>` tooltips are removed.
  - **Owner audit** of all 125 châteaux. I looked for one company behind several estates, and for a company's plots in communes outside the estate.
    - Limited to the estate's commune(s), with the rest shown grey and flagged "split by commune":
      - Ducru-Beaucaillou: Saint-Julien only, 71.8 ha (was 126).
      - Clarke: Listrac only, 92 ha.
      - Pape Clément: Pessac, 32.7 ha.
      - Domaine de Chevalier: Léognan, 62 ha.
      - Carbonnieux: Léognan and Villenave-d'Ornon, 97 ha.
      - La Louvière: Léognan, 39 ha.
      - Les Carmes Haut-Brion: Pessac and Bordeaux, 3.9 ha (was 38).
      - Haut-Brion and La Mission, as in C018.
    - Cannot be split (one company, same commune), so they are drawn together and named that way, with search aliases:
      - "Château Mouton Rothschild, d'Armailhac & Clerc Milon": 219.7 ha, one Baronne Philippine de Rothschild GFA.
      - "Château Léoville Barton & Langoa Barton".
      - "Château Boyd-Cantenac & Pouget": two family companies, both names in the register.
    - Léoville Poyferré and Rieussec: their companies are in the register, but no vine plots stand in their names, so the notes now say that.
  - Appellation chips with no château vines (Graves) are hidden.
- **Why / context:** the owner wanted the Burgundy feel (areas first, plots on entry, names on hover) and asked for every merged estate to be checked. Tests: no errors, 60 fps pan/zoom, phone width 390 px, dark mode.
- **Files:** `build/bordeaux/chateaux.py`, `process.py`, `data.py`, `page.js`, `page.html`, `bdx_data.js`, `bordeaux.html`.
- **Limits:**
  - Cos d'Estournel (138 ha vs about 100 published) may include other Reybier vines in Saint-Estèphe. It cannot be split by commune.
  - Lagrange, Beychevelle and La Tour Carnet include some Haut-Médoc or Listrac plots, shown in their appellation breakdown.
  - Rochemorin and Couhins-Lurton are not separate entries.
- **Published:** v19.

## C020 · 2026-11-25 · Other regions greyed out, and still clickable (v20)
- **Asked:** "when clicked into a region, the other regions should be greyed out similar to when you click on the chateau, the rest greys out" and "you should also still be able to click on a different region/appellation when you have selected an appellation"
- **Changed:**
  - Inside a region or appellation, the other regions' areas are drawn grey, under the appellation layer. The chosen region's own area is hidden.
  - Appellations outside the current one are drawn grey too. Château plots outside the chosen appellation are dimmed.
  - Grey areas stay clickable: hovering shows "click to see its plots", and a click goes straight to that region or appellation.
  - Plots outside the chosen appellation (`.oth.off`, `.chp.off`) let clicks pass through to the grey area underneath.
  - Region areas no longer overlap: Graves gives way round Pessac-Léognan, and Saint-Émilion round Pomerol, in `data.py`.
- **Why / context:** this matches how the map dims round a selected château. Tests: switching between Pessac, Sauternes, Pauillac and Saint-Julien by clicking the map works; 60 fps; no errors.
- **Files:** `build/bordeaux/data.py`, `page.js`, `page.html`, `bdx_data.js`, `bordeaux.html`.
- **Limits:** none known.
- **Published:** v20.

## C021 · 2026-11-25 · Château Lafleur de Gay and La Croix de Gay (v21)
- **Asked:** "can you also include the chateau lafleur de gay"
- **Changed:**
  - Added Château La Croix de Gay (GFA Château La Croix de Gay) and Château Lafleur de Gay.
  - Both are registered to the same company. The new `near=(château, metres)` option in `chateaux.py`, handled in `process.py`, gives Lafleur de Gay the sister company's plots that touch Château Lafleur's vines. That is one plot, cadastre Pomerol B 1275, 1.1 ha.
  - Search no longer lists an alias that repeats the château's own name.
- **Why / context:** Lafleur de Gay is made from La Croix de Gay's parcel next to Lafleur. The panel says the boundary is inferred.
- **Files:** `build/bordeaux/chateaux.py`, `process.py`, `page.js`, `bdx_data.js`, `bordeaux.html`.
- **Limits:** the parcel is inferred from adjacency, not from any record.
- **Published:** v21.

## C022 · 2026-11-25 · Wine facts on each château: tier, grand vin, price, bottles, links (v22)
- **Asked:**
  - "For each of the wine, can you add a quality metric (for instance, Palmer is considered a super second). Can you also include the first wine when you click on the chateau and the WS and CT links? And the rough price for the wine? Also add the score for each of the past vintages."
  - "Also add the number of bottles that each of the chateau produces and also the number of bottles that each of the appellation produces"
- **Changed:**
  - New `build/bordeaux/wineinfo.py` holds, per château: tier (First-growth level, Super second, Right Bank star, Plays above its classification, Classed growth, Good value, Top Sauternes, Classed Sauternes), grand vin name, rough USD price, and grand-vin bottles where known.
  - `data.py` adds `w` to each château and computes:
    - total bottles = registered vine ha × typical yield (40 hl/ha reds, 15 hl/ha Sauternes/Barsac) × 133 bottles/hl;
    - per appellation, bottles from the mapped vineyard area (château + other company + owner-not-public ha) × yield.
  - Château panel: a tier badge next to the classification, and a "The wine" box with grand vin, price, bottles, and links to Wine Spectator, CellarTracker and Wine-Searcher.
  - Appellation panel: "Roughly N bottles a year".
  - Château list rows show the tier when it differs from the classification.
- **Why / context:** Wine-Searcher, Liv-ex, Wine Spectator and CellarTracker are blocked from the container, and the built-in browser on the owner's Mac was offline. So tiers, prices and grand-vin bottle counts are our estimates from general trade knowledge, and the page says so.
- **Files:** `build/bordeaux/wineinfo.py` (new), `data.py`, `page.js`, `page.html`, `bdx_data.js`, `bordeaux.html`.
- **Limits:**
  - Scores by vintage for each wine are NOT done yet. They need a reachable source (the built-in browser), and they were not filled in from memory.
  - The Wine Spectator link format (`/wine/search?submitted=Y&winery=`) is unverified.
  - Saint-Émilion production counts Saint-Émilion and Saint-Émilion Grand Cru together. Haut-Médoc is only partly mapped.
- **Published:** v22.

## C023 · 2026-11-25 · Château list opens a side drawer (v23)
- **Asked:** "when you click on these, it should open up the side pane" (the château list below the Bordeaux map)
- **Changed:**
  - Clicking a row in "The châteaux" now opens that château's full panel in a drawer at the right, the same pattern as Burgundy's climat drawer. On phones it is a bottom sheet.
  - The page no longer jumps up to the map. The map still selects the château behind the drawer.
  - The drawer has "Show on the map" and close (×). Escape or a click on the dimmed page also closes it.
  - The caption now says "Click a row to open its panel."
- **Why / context:** the old behaviour scrolled to the map, so the panel opened away from where the owner was reading.
- **Files:** `build/bordeaux/page.js`, `page.html`, `bordeaux.html`.
- **Limits:** the drawer shows a copy of the side-pane content, re-rendered on theme change.
- **Published:** v23.

## C024 · 2026-11-25 · Wider Bordeaux base map (v24)
- **Asked:** "extend the map around the regions more" (blank plain showed past the base-map edge when zoomed out or panned)
- **Changed:**
  - The base map now reaches about 70 km east and west of the mapped vineyards and 30 km north and south: the Atlantic coast, Arcachon basin, Bergerac and the Dordogne and Garonne valleys. Far out it is a light layer of woods, towns, water, rivers, railways and main roads.
  - Panning and zooming now stop at the edge of that data, so no blank area shows, on desktop or phone.
  - Maximum zoom-out is 1.4 × the home view.
  - Town labels that repeat an appellation name (Pauillac, Margaux, Pomerol, Saint-Émilion, Sauternes and others) are dropped, so "Pauillac" no longer appears twice.
- **Files:** `build/bordeaux/bmap.py` (FAR zone, SKIPN), `osm_bordeaux.js` (5.7 MB), `page.js` (MAXW, COVER, clampVB wrapping the add-on's applyVB), `bordeaux.html`. Wider Overture extract fetched with scratchpad `scripts/fetch_wide.py` (bbox −1.65,44.05 to 0.85,45.75).
- **Limits:** the clamp box COVER is hard-coded in page.js; widen it if the base map extract grows.
- **Published:** v24.

## C025 · 2026-11-26 · Rothschild and Barton estates split (v25)
- **Asked:** "can you break out these chateaus?" (the merged Mouton Rothschild, d'Armailhac & Clerc Milon panel)
- **Changed:**
  - Mouton Rothschild, d'Armailhac and Clerc Milon are now three separate châteaux, each with its own panel, colour, label, tier, price and bottles.
  - Léoville Barton and Langoa Barton are also split.
  - Each panel is tagged "split inferred" and explains the method.
- **Method:** the register has one company for each group, with no lieu-dit (place name), so we couldn't split plot by plot.
  - Each plot goes to the nearest of that estate's places, using BD TOPO place names from the IGN Géoplateforme.
    - Mouton: its château.
    - d'Armailhac: the old Mouton Baron Philippe château and Pibran.
    - Clerc Milon: the hamlets of Milon and Mousset.
    - Langoa: its château.
    - Léoville Barton: Léoville.
  - Borders are then weighted so each estate gets its published share. Published areas: 84, 70 and 41 ha; 50 and 17 ha.
  - Sources: Wikipedia (FR and EN). Clerc Milon is on the "croupes de Milon et de Mousset". D'Armailhac historically ran from Mouton south to Pibran. Langoa was the old Pontet-Langlois estate, and Léoville Barton was Léoville land.
  - Result: Mouton 94.6 ha, d'Armailhac 79.5 ha, Clerc Milon 45.6 ha. The company registers 220 ha against 195 ha published, and the panels say so. Léoville Barton 48.8 ha, Langoa 16.8 ha.
- **Not split:** Boyd-Cantenac and Pouget. Both are run from the same buildings in Cantenac, and their 28 ha are in one block of sections, so there is no place to anchor a split.
- **Files:**
  - `build/bordeaux/chateaux.py`: the `zone=` parameter.
  - `process.py`: zone pass after `near`.
  - `data.py`: split=2, zp, zha.
  - `page.js`: "split inferred" tag.
  - `wineinfo.py`: new entries for d'Armailhac ($70) and Clerc Milon ($90), both "plays above its classification", and Langoa ($60, classed growth).
  - `bordeaux.html`.
  - v24 copies of these files were backed up in the scratchpad (bk24).
- **Limits:**
  - The borders are an estimate, and individual plots near a border may belong to the neighbouring estate.
  - Place names came through the built-in browser.
- **Published:** v25.

## C026 · 2026-11-26 · Bordeaux WS and CT links match Burgundy (v26)
- **Asked:** "fix the bottle score, CT and WS links"
- **Changed:**
  - In this atlas, WS means Wine-Searcher, as on the Burgundy page. The château panel's text links (Wine Spectator search, CellarTracker, Wine-Searcher) are replaced by Burgundy-style WS and CT chips beside the grand vin's name.
  - **WS link:** wine-searcher.com/find/<grand vin + appellation>/1/usa-ca/-/ndpe, or ndtpe when the shared localStorage setting atlas-ws-auction is on.
  - **CT link:** a CellarTracker list search on the grand vin and the appellation, with accents stripped and chateau, clos, domaine and articles dropped.
  - The Wine Spectator search link is gone: it only lists results for subscribers.
- **Not done:** "bottle score" is unclear (the bottles-a-year figure, or a score per vintage?), so I've asked. Per-wine vintage scores are still blocked: Wine Spectator ratings need a subscription, Wine-Searcher returned 403 (bot block) and CellarTracker 429 from the built-in browser.
- **Files:** `build/bordeaux/page.js` (ascB, wsB, ctB, wlB), `page.html` (.wl CSS), `bordeaux.html`.
- **Published:** v26.

## C027 · 2026-11-26 · Bordeaux Wine-Searcher auction toggle (v27)
- **Asked:** "for the wine searcher's search setting, use the same as the burgundy page with a toggle for auction"
- **Changed:**
  - The château panel (and its drawer) now has Burgundy's checkbox "Include auctions in Wine-Searcher results" and its explanatory note.
  - Ticking it switches every WS link between /1/usa-ca/-/ndpe and ndtpe.
  - The setting is stored under the same localStorage key as Burgundy (atlas-ws-auction), so it is shared across the atlas tabs.
- **Files:** `build/bordeaux/page.js` (setWsAuctionB plus a change listener on [data-wsauct]), `page.html` (.wsopt, .wsnote), `bordeaux.html`.
- **Published:** v27.

## C028 · 2026-11-26 · Critics' scores by vintage, and links open from the top page (v28)
- **Asked:** "critic's score for each of the vintages for each of the bottle" (the earlier "add the score for each of the past vintages")
- **Changed:**
  - Each château panel has a "Critic's scores by vintage" grid for its grand vin, newest vintage first.
    - The scores are Wine Enthusiast's (100-point scale).
    - A range such as 96–98 is a barrel-sample score, and the tile is dashed.
    - Filled tiles are 97 or more; outlined tiles are 95–96.
  - 134 of 136 grand vins have scores, 2,072 in all, from about 1999 to 2024.
  - Château Lafleur and Le Pin say they have no published reviews.
  - Outside links (WS, CT) are now handed to the parent page to open, as on the Burgundy page.
  - The Wine-Searcher auction choice is also kept in memory and picked up from other tabs (a storage event).
- **Why / context:**
  - Wine Spectator's ratings need a subscription.
  - Wine-Searcher returned 403 and CellarTracker 429 to the built-in browser.
  - Wine Enthusiast's ratings search is public. It was read through the built-in browser, and only the vintage and score were kept.
  - The method for picking out the grand vin is in `build/bordeaux/scores.py`. In short:
    - The producer must match the château.
    - The wine name may hold only grape or style words and the château's own appellation, so second wines and whites drop out.
    - Red and white reviews that share a title are told apart by their wording, and an unresolved vintage is left out.
- **Files:**
  - `build/bordeaux/raw/we_scores.json` (new)
  - `scores.py` (method notes and a summary print)
  - `data.py` (adds w.sc)
  - `page.js` (scoreStrip, WSA, the parent-page click handler)
  - `page.html` (.scores CSS)
  - `bordeaux.html`
- **Limits:**
  - These are one critic's scores. Some wines have only a few years (L'Église-Clinet 1, Haut-Batailley 3).
  - Pichon Baron is listed only from 2017, under its current name.
  - Wine Enthusiast's Bordeaux coverage, and so these scores, mostly starts around 2000.
- **Published:** v28.

## C029 · 2026-11-26 · France overview map tab (v29)
- **Asked:** "create a new tab that's an interactive map that shows the full of France with its wine regions. For each of the regions, when the user clicks on the page, it will show a pane with the high-level detail and for the regions that have a dedicated tab, include a link that directs the user to that tab. For Burgundy, break up Chablis and the rest of the region like the tab does." The owner attached a France wine map as a reference for coverage.
- **Changed:**
  - New first tab **France** (`france.html`): 18 regions (Champagne, Alsace, Lorraine, Chablis, Burgundy, Beaujolais, Jura, Savoie, Bugey, Northern Rhône, Southern Rhône, Loire Valley, Auvergne & upper Loire, Bordeaux, South-West, Languedoc-Roussillon, Provence, Corsica) on a base map of France and its neighbours, with rivers and main towns.
  - Pan, wheel and pinch zoom, +/−/All buttons, hover names, a chip row of all regions (marked TAB where the atlas has a tab), and a side pane (bottom sheet on phones) with a summary, main grapes, styles, districts, appellations to know and approximate vineyard area.
  - Regions with a tab get an "Open the … tab" button: Burgundy, Chablis, Bordeaux, Jura, Loire (tab keys burgundy, chablis, bordeaux, jura, loire), and Northern/Southern Rhône (tab rhone, opened with place rg~north / rg~south as the Rhône thread agreed). The button only appears once that tab exists in the shell's nav; until then the pane says the tab is being built. So the Rhône, Loire and Jura links switch on by themselves when those tabs are added.
  - Deep link: `#tab=france&place=rg~<region key>~<name>`; selecting a region updates the hash.
- **Why / context:**
  - Region shapes are the union of the communes in each region's AOC geographic areas: INAO "Aires géographiques des AOC/AOP" CSV (data.gouv, 2025-10-09), read through the built-in browser (data.gouv is blocked from the container); only the per-region commune lists were kept (`build/france/raw/regions_communes.json`, with the AOC names used in `geo.py`'s comments and the list in that file).
  - Commune outlines: gregoiredavid/france-geojson `communes-version-simplifiee.geojson` (raw.githubusercontent.com). Pre-merger INAO codes are mapped to the current commune with the COG list from the npm package @etalab/decoupage-administratif (data/communes.json). Base map: Natural Earth 10 m (countries, rivers, lakes). None of these downloads are kept; `geo.py` needs them in a folder passed as its argument.
  - Choices: Burgundy = Bourgogne/Mâcon/Grand Auxerrois areas minus the Chablis, Petit Chablis and Beaujolais communes, and minus the Rhône department. Côtes du Rhône communes north of 44.65°N go to the Northern Rhône (which also takes the Diois); overlaps go to the Rhône before Languedoc and Provence.
  - The pane text and vineyard areas are written from general reference knowledge; areas are rounded and marked approximate.
- **Files:** `build/france/` (new: `geo.py`, `fr_data.js`, `regions.js`, `page.html`, `page.js`, `build.py`, `raw/regions_communes.json`), `build/build_rel.py` (France tab patch on index.html and a call to `france/build.py`), `index.html`, `france.html`.
- **Limits:**
  - Areas are whole communes, so they are wider than the vineyards themselves (the map says so). Generic AOCs (Crémant de Loire, Bourgogne) make some regions look larger than their vines.
  - Cognac, Armagnac and IGP-only areas (e.g. Côtes de Gascogne, Pays d'Oc) are not drawn.
  - The tab links use the tab keys above; if a tab ships under another key, change `tab` in `regions.js`.
- **Published:** v29 (index.html + france.html).

## C030 · 2026-11-26 · New Jura page (v30)
- **Asked:** "Build the same views for the Rhone region (northern rhone and southern rhone), Loire Valley, Jura." This entry is the Jura part. It should have the same views as the Bordeaux and Burgundy pages: appellation areas that dim the others and stay clickable, plots with the owner's name on hover, and side panes with tier, top wine, WS/CT links, price, bottles a year, critics' scores and confidence labels.
- **Changed:**
  - New tab **Jura** (`jura.html`), placed just before Wines to Try. It is built from the Bordeaux page's code: four sectors (Arbois & Poligny, Château-Chalon & the Seille, L'Étoile & Lons, Sud Revermont) and eight appellation areas (Arbois Pupillin, Arbois, Château-Chalon, L'Étoile, and Côtes du Jura split into four sectors by latitude).
  - 35 producers. 19 of them have company-held vines in the land register: 689 plots, 506 ha (Henri Maire 202 ha, Rolet 47, Tissot 39, Maison du Vigneron 35, La Pinte 34, Arlay 27, and others).
  - The other 16 hold their vines in their own names, so no plots can be drawn for them (Overnoy, Puffeney, Ganevat, Labet, Macle, Montbourgeau, Miroirs, Bornard, Tournelle and others). They are listed with their wine facts, marked "not found in register", with their published estate size. Each appellation pane lists them under "Family-owned, no plots on record".
  - Each producer pane shows:
    - its kind (cult grower, leading estate, family estate, house, co-op) and tier (cult, leading, benchmark, classic, value, large house);
    - its best-known wine, with WS/CT links (the Burgundy settings, plus the shared auction toggle `atlas-ws-auction`);
    - rough price, with the 62 cl clavelin noted for vin jaune and Château-Chalon;
    - bottles a year, worked out from registered or published hectares × 40 hl/ha;
    - Wine Enthusiast scores as a list of each reviewed wine and vintage;
    - the register link with its confidence label, the communes its vines are in, soil and rock (BRGM units), and the lie of the land, with the profile at ×2 as in Burgundy.
  - The Vintages panel is replaced by **Critics' scores**, a card per producer with every Wine Enthusiast review. No major guide publishes a Jura vintage chart.
  - Owner colours are picked across the whole region, so producers that share an appellation never share a colour. A producer counts as "in" a sector when any of its vines are there, because the houses farm across sectors.
  - Deep link: `#tab=jura&place=ch|ap|rg~<slug>~<name>`. The France map's Jura button now opens this tab.
- **Why / context:**
  - Data: the DGFiP "parcelles des personnes morales" 2026 file for département 39, the Etalab cadastre, the INAO parcel delimitation, BRGM BD Charm-50 geology, Copernicus GLO-30 and Overture base map. Government hosts are blocked from the container, so the files were fetched in the built-in browser on the owner's Mac and passed across in chunks. Compact copies are in `build/jura/raw/`.
  - A company called "Domaine Overnoy" in the register farms at Beaufort-Orbagna. It is not Pierre Overnoy's Pupillin estate, so it is not linked and shows as grey ("another company").
  - The Côtes du Jura sector edges are latitude bands (`BANDS` in `domaines.py`). The Seille edge was moved to 46.815° so that the Domblans plots are not split.
- **Files:** `build/jura/` (new: `domaines.py`, `wineinfo.py`, `process.py`, `data.py`, `bmap.py`, `page.html`, `page.js`, `build.py`, `jur_data.js`, `osm_jura.js`, `raw/`), `build/build_rel.py` (v30 Jura block and a call to `jura/build.py`), `index.html`, `jura.html`.
- **Limits:**
  - Only about 900 of the Jura's roughly 2,100 ha of vines are held by companies, so most of the map is hatched "owner not public". That is the true state of the register.
  - Tier, top wine, price and bottle counts are our rough estimates. Wine Enthusiast coverage is thin (7 producers) and mostly older vintages.
  - Crémant du Jura, Macvin and Côtes du Jura's overlap with the small appellations are not drawn separately.
  - Rebuild order: `python3 process.py` → `python3 data.py <dem dir> <overture dir>` → `python3 bmap.py <overture dir>` → `python3 build.py`. The DEM and Overture downloads are not kept.
- **Published:** v30 (index.html + jura.html).

## C031 · 2026-11-26 · Old World map: France, Spain and Italy; grape colours (v31)
- **Asked:** "extend the france wine region map to also include spain and italy and call it Old World" (with Spain and Italy reference maps), then "for the main grapes, color code then white or red or both".
- **Changed:**
  - The France tab is now **Old World** (`oldworld.html`, tab key `oldworld`): the 18 French regions plus 15 Spanish (Galicia, Castilla y León, País Vasco, Rioja, Navarra, Aragón, Catalunya, Madrid, Castilla-La Mancha, Valencia, Murcia, Extremadura, Andalucía, Balearic Islands, Canary Islands in an inset) and 20 Italian regions, each with the same click-for-overview pane.
  - Country buttons (All, France, Spain, Italy) zoom to each country and scroll the chip row to its regions; region names hide when they would overlap or are too small on screen, and appear as you zoom in.
  - "Main grapes" chips are colour-coded: gold = white grape, wine red = red grape, half-and-half = both (grey or pink-skinned grapes such as Pinot Gris and Gewürztraminer). Legend under the chips. Applies to every region.
  - Old `#tab=france` links and saved tabs open Old World (alias in the shell).
  - The Jura link now works (Jura tab, C030). Rhône and Loire links still switch on when those tabs land.
- **Why / context:**
  - Spain and Italy outlines: EU wine PDO inventory, Candiani et al. 2022, Scientific Data, figshare 10.6084/m9.figshare.19312094 (`EU_PDO.gpkg`, 44.6 MB, md5 b4cb2714…). Downloaded with the owner's OK through the built-in browser into ~/Downloads, then staged into the container (figshare is blocked from the container and the device VM). Not kept in project files; `geo.py` reads it from the download folder.
  - Each country's PDOs are unioned and cut along Natural Earth 10 m admin-1 borders (autonomous communities / regions). DOCa Rioja (PDO-ES-A0117) is kept whole across La Rioja, Álava and Navarra and taken out of its neighbours. Asturias and Cantabria are left out.
  - Whole map now in ETRS89-LAEA Europe (EPSG:3035) instead of Lambert-93; France's regions are unchanged in method.
  - Pane text for Spain and Italy written from general reference knowledge; vineyard areas rounded and approximate.
- **Files:** `build/france/` renamed `build/oldworld/` (`geo.py` now writes `ow_data.js`; new `regions_es_it.js`; `page.html`, `page.js`, `build.py` updated), `build/build_rel.py` (Old World tab patch, france alias, calls `oldworld/build.py`; the Jura block is unchanged), `index.html`, `oldworld.html`; `france.html` removed and unpublished.
- **Limits:**
  - Regional PDOs (Sicilia DOC, Cava, Piemonte, Delle Venezie, etc.) make some areas look much larger than their vineyards, e.g. all of Sicily is coloured.
  - The inventory dates from 2022, so newer DOs are missing. Single-estate Vinos de Pago are included but tiny.
  - The "both" grape class is a judgement: only grey/pink-skinned grapes are marked both.
- **Published:** v31 (index.html + oldworld.html, france.html removed).

## C032 · 2026-11-26 · Old World grape colours by how each region uses the grape (v32)
- **Asked:** "double check the grape color. Although pinot is used in Champagne, it isn't always used as a red varietal"
- **Changed:** grape chips now show the colour of wine the grape makes in that region, not its skin. "Both" (half gold, half red) = used for white and red wine there: Pinot Noir and Pinot Meunier in Champagne (blanc de noirs and rosé Champagne, still red Coteaux Champenois), Pinot Noir in Alsace and Jura (red and Crémant), Pinot Nero in Lombardy (Franciacorta and red Oltrepò). Pinot Gris/Grigio and Gewürztraminer are now white (they make white wine), not "both". Legend: White / Red / Both white and red wine here; each chip has a tooltip.
- **Files:** `build/oldworld/page.js` (BOTH_IN per region, gcol(g,k)), `oldworld.html`.
- **Limits:** the per-region "both" list is a judgement for the main cases; other minor uses (e.g. Pinot Noir in Crémant de Bourgogne) stay red.
- **Published:** v32 (oldworld.html only; index.html unchanged from v31).

## C033 · 2026-11-26 · New Loire Valley page (v33)
- **Asked:** "Build the same views for the Rhone region (northern rhone and southern rhone), Loire Valley, Jura." This entry is the Loire part, with the same views as the Bordeaux and Burgundy pages: areas that dim the others and stay clickable, plots with owner names on hover, and side panes with tier, top wine, WS/CT links, price, bottles a year, critics' vintage scores and confidence labels.
- **Changed:**
  - New tab **Loire** (`loire.html`), after Rhône. It is generated from the Bordeaux page by asserted replacements (`build/loire/mkpage.py`).
  - Five regions (Pays Nantais, Anjou, Saumur, Touraine, Centre-Loire) and 17 appellations from INAO's parcel delimitation. Nested ones are cut out of the larger one (Quarts de Chaume and Bonnezeaux from the Layon, Champigny from Saumur, Roche aux Moines and Coulée de Serrant from Savennières, Saint-Nicolas from Bourgueil).
  - 91 domaines with tier, top wine, WS/CT links (Burgundy settings plus the shared auction toggle), rough price and bottles a year (company-held ha × typical yield × 133).
  - 49 domaines have company-held vines in the 2026 DGFiP register: 1,709 plots, about 605 ha. Examples: Couly-Dutheil 53 ha, Tracy 42, Haute Févrie 42, Fesles 29, Filliatreau 28, Vacheron 27, Clos Rougeard 16. The other 42 hold vines in family names (Huet, Joly, Cotat, Chidaine and others) and get a "no company-held vines found" pane that still gives wine, price and scores.
  - Each domaine is tied to the register by hand-picked company names (`REG` in `domaines.py`), labelled "named in register" or "owner's company". A plot only counts if it lies within the domaine's region's appellations plus 2 km. Common family names were left out rather than guessed.
  - Critics' scores: Wine Enthusiast vintage scores for 48 domaines' top wines (`raw/we_scores.json`, method in `scores.py`). Where the best-known wine had no reviews, the reviewed cuvée is named as the top wine. The Vintages panel averages these scores by style (Muscadet, dry Chenin, sweet Chenin, Cabernet Franc, Sauvignon), because no official Loire vintage chart exists.
  - No BRGM geology was fetched, so the Soil and Geology views are hidden. Region, appellation and domaine notes in our own words take their place (`wineinfo.py`).
  - The home map is a 350 km strip. At home the map box is as tall as the strip (aspect 3.6, or 2 on phones), labels are sized as if the map were at least 560 px tall, and the view is padded sideways so the end region names fit.
  - Deep link: `#tab=loire&place=rg|ap|ch~<slug>~<name>`. The Old World map's Loire button opens this tab.
- **Why / context:** Data: the DGFiP "parcelles des personnes morales" 2026 file (départements 18, 37, 44, 49, 58; vine rows only), the Etalab cadastre (IGN WFS), INAO areas, Copernicus GLO-30 and the Overture base map. Government hosts are blocked from the container, so the files were fetched in the built-in browser on the owner's Mac (downloads approved by the owner) and copied across. Compact copies are in `build/loire/raw/`.
- **Files:** `build/loire/` (new: `domaines.py`, `aoc.py`, `process.py`, `bmap.py`, `data.py`, `wineinfo.py`, `scores.py`, `mkpage.py`, `build.py`, generated `page.js`, `page.html`, `loire_data.js`, `osm_loire.js`, `raw/`), `build/build_rel.py` (v33 Loire block and a call to `loire/build.py`), `index.html`, `loire.html`.
- **Limits:**
  - Most Loire vineyard is held in private names, so most of the map is hatched "owner not public". This is the true state of the register.
  - A family company can include a cousin's vines. Each card names the companies so the reader can judge.
  - Tier, top wine, price and bottles are rough estimates. Wine Enthusiast coverage is thin for some top growers (Huet, Clos Rougeard, Cotat and others have no scores).
  - Rebuild order: `python3 aoc.py` → `python3 process.py` → `python3 bmap.py <overture dir>` → `python3 data.py <dem dir> <overture dir>` → `python3 build.py`. The DEM and Overture downloads are not kept. bmap.py was run before process.py wrote `raw/stage.pkl`, so the base-map detail follows the appellations only. Run bmap again to add detail around out-of-appellation plots.
- **Published:** v33 (index.html + loire.html).

## C034 · 2026-11-26 · New Rhône page (v33)
- **Asked:** "Build the same views for the Rhone region (northern rhone and southern rhone), Loire Valley, Jura." This entry is the Rhône part. It should have the same views as the Bordeaux and Burgundy pages: region and appellation areas that dim the others and stay clickable, plots with the owner's name on hover, and side panes with tier, top wine, WS/CT links, price, bottles a year, critics' scores and confidence labels.
- **Changed:**
  - New tab **Rhône** (`rhone.html`, tab key `rhone`), placed after Bordeaux. It is built from the Bordeaux page's code, with two regions (Northern and Southern Rhône) and 17 appellations: Côte-Rôtie, Condrieu, Château-Grillet, Saint-Joseph, Hermitage, Crozes-Hermitage, Cornas and Saint-Péray; Châteauneuf-du-Pape, Gigondas, Vacqueyras, Beaumes-de-Venise, Rasteau, Cairanne, Vinsobres, Tavel and Lirac.
  - 79 domaines tied to the company land register: 3,977 plots, about 2,300 ha (Genestière 157, Mont-Redon 130, Chapoutier 120, Beaucastel 104, Perrin's other estates 94, La Nerthe 93, Vieux Télégraphe 87, Jaboulet 76, Nalys 76 and others).
  - 15 well-known growers are not in the register under any name we could tie to them (Allemand, Gonon, Graillot, Barge, Levet, Gerin, Clusel-Roch, Sorrel, Bonneau, Vieux Donjon, Janasse, Bosquet des Papes, Marcoux, Gourt de Mautens, Raspail-Ay). They are listed under their appellation in its pane and in the domaine list, marked "not in the register".
  - Tiers are our market view, since the Rhône has no official classification: Legend, Top estate, Rising star, Big house, Good value, Co-operative.
  - Each domaine pane shows its flagship wine with WS/CT links (Burgundy's Wine-Searcher settings and the shared auction toggle `atlas-ws-auction`), rough price, bottles a year, Wine Enthusiast scores by vintage, the register link and its confidence label, the vines split by appellation (other land is mostly Côtes du Rhône), soil and rock, and the lie of the land (profile ×2, as in Burgundy). A domaine with vines outside its home appellation gets an "All its plots" button.
  - Soil families (BRGM 1:50,000, grouped by us): granite, schist and gneiss, rolled pebbles and old terraces, loess, limestone, sand and safres, marl and clay, recent alluvium, colluvium and scree.
  - The Vintages panel has Wine Spectator's scores and drinking advice for Northern and Southern Rhône reds, 1995–2023. It has no own-words notes.
  - Deep link: `#tab=rhone&place=rg~north~Northern Rhône`, `ap~<key>~<name>`, `ch~<app key>~<domaine name>`. The Old World map's Northern and Southern Rhône buttons now open this tab.
- **Why / context:**
  - Data: the DGFiP "parcelles des personnes morales" 2026 file for départements 07, 26, 30, 42, 69 and 84, the Etalab/IGN cadastre parcels, INAO AOC outlines, BRGM BD Charm-50 geology, Copernicus GLO-30 and Overture 2026-11-18. Government hosts are blocked from the container, so the files were fetched in the built-in browser on the owner's Mac and passed across in chunks. Compact copies are in `build/rhone/raw/`.
  - Two gaps in the IGN AOC layer are filled by approximation and marked "approximate area" on their panes. Vacqueyras is missing altogether: it is drawn as the vineyard of Vacqueyras and Sarrians communes outside Gigondas and Beaumes-de-Venise (about 2,000 ha, above the real figure because Côtes du Rhône land there is included). Châteauneuf-du-Pape lacks Courthézon's share: it is drawn as the vineyard of Courthézon west of the A7 (`raw/cdpx.pkl`), so its area reads 3,924 ha against roughly 3,200 delimited. Sorgues's small share is left out.
  - Scores: Wine Enthusiast's public ratings search, read in the built-in browser (titles and scores only, `raw/we_raw.json`), filtered by producer, wine and appellation patterns in `scores.py` into `raw/we_scores.json`, keyed by domaine. 54 of 79 flagships have at least one score.
  - The base map build ran out of memory on the Rhône's road file. `bmap.py` now reads the files in batches and simplifies outlines before buffering.
- **Files:** `build/rhone/` (new: `domaines.py`, `wineinfo.py`, `process.py`, `data.py`, `bmap.py`, `scores.py`, `page.html`, `page.js`, `build.py`, `vint_rh.json`, `rh_data.js`, `osm_rhone.js`, `raw/`), `build/build_rel.py` (v33 Rhône block and a call to `rhone/build.py`), `index.html`, `rhone.html`.
- **Limits:**
  - Many Rhône growers own vines in their own names, which the register does not show, so some domaines are small here (Chave 11 ha, Jamet 7, Clape 2.5) or missing. Most vineyard is hatched "owner not public".
  - Several flagships have no matched Wine Enthusiast score (Rayas, Chave, Château-Grillet, Clos des Papes, Rostaing and others), and coverage is often a few years.
  - Tier, flagship, price and bottle counts are our rough estimates.
  - Côtes du Rhône and the other regional appellations are not drawn. Condrieu/Saint-Joseph and Cornas/Saint-Péray overlaps go to the first in `ORDER` (domaines.py).
  - At the home view the frame is tall and narrow, so on a wide screen the base map shows as a band with plain sides.
  - Rebuild order: `python3 process.py <overture dir>` → `python3 scores.py` → `python3 data.py <dem dir> <overture dir>` (about 7 minutes) → `python3 bmap.py <overture dir>` → `python3 build.py`. The DEM and Overture downloads are not kept.
- **Published:** v33 (index.html + rhone.html, together with loire.html).

## C035 · 2026-11-26 · Rhône map labels fixed (v34)
- **Asked:** "rhone map has issues with the labels, please fix" (screenshot: town names huge, overlapping each other and the domaine names, running past the frame).
- **Changed:**
  - Town names on the Rhône map are now the same size as on Bordeaux at every zoom. The base map sizes them from the home view and its width (HOME, VBW). The Rhône's tall, narrow frame made them about five times too big. The page now widens its home view to the map box's shape, takes the town-name scale from the map's real width, and keeps the zoom bands at the same distances as before.
  - The page's own labels (regions, appellations, domaines) keep one on-screen size, phones included, and a label that would overlap one already shown is hidden: regions and appellations win, then the picked domaine, then the larger domaines. Hidden names come back as you zoom in.
  - Shared base map (`build/basemap/osm_addon.js`): a town name that would overlap a bigger one already drawn is skipped. This applies to every tab. Burgundy and Bordeaux were checked and look as before, with fewer collisions.
- **Files:** `build/rhone/page.js`, `build/rhone/page.html`, `build/basemap/osm_addon.js`, all built pages (the add-on is in each).
- **Limits:** domaine names are placed on their largest block, so in a crowded appellation some are hidden until you zoom in.
- **Published:** v34.

## C036
- **What:** Old World map: clear national borders. France, Spain and Italy now have a dark border line (with a light halo so it reads over any region colour) along their land borders with each other and their neighbours (Andorra, Monaco, Switzerland, Portugal and others). Faint country names (FRANCE, SPAIN, ITALY, PORTUGAL, SWITZERLAND) show at the overview zoom and hide when zoomed in.
- **Files:** `build/oldworld/geo.py` (base.borders from Natural Earth 10m countries; base.countries), `build/oldworld/page.js`, `build/oldworld/page.html`, `oldworld.html`.
- **Limits:** borders are Natural Earth 10m, simplified to about 0.5 km; coastlines keep their existing thin outline.
- **Published:** v35.

## C037 · 2026-11-26 · Back buttons on producer and appellation panels
- **Asked:** "on all the producer tabs, add the back button to go back to the appellation and appellation to the larger appellation if available"
- **Changed:**
  - A "← Back to …" button now sits at the top of every producer panel and every appellation panel on the region tabs. A producer goes back to its appellation; an appellation goes back to the larger appellation it sits in, or to its region where there is none.
  - Bordeaux, Loire, Jura (and the Rhône pages): a château/domaine goes back to the appellation being looked at if it has vines there, else its home appellation. Appellations inside a larger one in this atlas: Barsac → Sauternes, Château-Grillet → Condrieu, Savennières Roche aux Moines and Coulée de Serrant → Savennières, Quarts de Chaume and Bonnezeaux → Coteaux du Layon, Saumur-Champigny → Saumur, Arbois Pupillin → Arbois (`PARENT` in backnav.js, by app key). Other appellations go back to their region (e.g. Pauillac → Médoc) when the page has more than one region. In the château drawer the button closes the drawer and opens that appellation on the map.
  - Burgundy and Chablis: a pinned grand or premier cru climat, or a pinned village lieu-dit, goes back to its village appellation (map panel and climat card). The domaine drawer goes back to the panel it was opened from (the climat or village underneath, by closing the drawer), or, when opened from search or elsewhere, to the domaine's first village, pinned on the map.
- **Why / context:** one shared file, `build/backnav.js`, appended after each page's own script; it wraps infoCh/infoApp (Bordeaux-family pages) and infoClimat0/infoPlot0/openDom (Burgundy/Chablis). Village and region panels get no button: the existing "All villages" / "All of …" button at the top of the map does that.
- **Files:** `build/backnav.js` (new), `build/build_rel.py` (Burgundy/Chablis block), `build/bordeaux/build.py`, `build/loire/build.py`, `build/jura/build.py`; the Rhône split thread adds it to `build/rhone/build.py`.
- **Limits:** Chablis climats go back to "Chablis" (the page's appellation for its grands and premiers crus). Saint-Émilion Grand Cru has no "Saint-Émilion" parent drawn, so it goes back to the region.
- **Published:** 2026-11-26 14:34 UTC with the map-fill publish (Burgundy, Chablis, Bordeaux, Jura, Loire). The Rhône pages get it with the Northern/Southern split.

## C038 · 2026-11-26 · Map fills the whole map pane on every tab (v36)
- **Asked:** "for all the tabs, make sure the map fills up the entire map pane. If it doesn't expand the map area"
- **Changed:**
  - A survey (desktop 1280–1920 px and phone, at home, at full zoom-out and after panning to the corners) found: Bordeaux already filled; Burgundy, Chablis and Old World went blank when panned (no pan limit); Jura and Loire showed plain ground at the sides when zoomed out; Rhône was a narrow band even at home (left to the Rhône split thread, which widens its own `osm_north.js`/`osm_south.js`).
  - Shared clamp (`build/basemap/osm_addon.js`, every page with a street base map): when the data carries `OSMB.C` (the box the base map fills, map units), every view is kept inside it for the map box's real shape. A zoom-out stops before the view is wider or taller than the data, a pan stops at its edge, and it is re-applied when the pane resizes. Bordeaux and Jura's own `COVER` now read `OSMB.C`; Loire's (via `mkpage.py`) too.
  - Wider base maps, a thin far ring of the same layers as Bordeaux's v24 FAR zone (woods, towns, water, rivers, railways, motorways/trunk/primary roads, cities and towns):
    - Jura: now about 180 × 135 km, from the Bresse and the Saône to Lake Geneva and Neuchâtel (`OSMB.C` [-600,-250,1200,1100]).
    - Loire: about 530 × 200 km, from the Atlantic (Noirmoutier, Les Sables) to beyond Nevers, Le Mans to Poitiers ([-750,-550,4550,1450]), thinned more (LITE=3) to keep the page size down.
    - Burgundy: from the Morvan to the Jura and Lake Geneva, Dijon's north to Bourg-en-Bresse ([-200,20,1150,1220]; the old data stopped at 46.05°N and 5.75°E).
    - Chablis: Sens and Joigny to Avallon ([-150,-200,350,300]).
  - Old World: neighbouring countries (Natural Earth 10 m) are now drawn up to 1,400 km beyond the frame (Scandinavia, the Balkans, the Sahara) and stored as `base.cover`; `page.js` keeps every view inside it, home included (phones used to show the cut-off edge of Africa).
- **Why / context:** Overture 2026-11-18.0 extracts filtered to far-zone classes only (`build/basemap/farfetch.py`), added to each page's existing data by `build/basemap/farmap.py` (clips old features to the old box, unions polygons tile by tile, writes `C`). Burgundy/Chablis map units were fitted from place names (x = 363.741·lon − 1268.637, y = −534.146·lat + 25586.915; residual 0.005 units), since feat_burgundy.json is gone. Old World: `build/oldworld/widen.py <ne_10m_admin_0_countries.geojson>` (from raw.githubusercontent nvkelso/natural-earth-vector) rewrites `base.nb` and `base.cover` in `ow_data.js`. Pan and zoom still run at 60 fps in tests (old and new pages alike).
- **Files:** `build/basemap/osm_addon.js`, `farfetch.py`, `farmap.py` (new), `osm_burgundy.js`, `osm_chablis.js`; `build/jura/osm_jura.js`, `page.js`; `build/loire/osm_loire.js`, `mkpage.py`; `build/bordeaux/osm_bordeaux.js` (C only), `page.js`; `build/oldworld/widen.py` (new), `ow_data.js`, `page.js`; built `burgundy.html`, `chablis.html`, `bordeaux.html`, `jura.html`, `loire.html`, `oldworld.html`.
- **Limits:**
  - Page sizes grew: Burgundy 6.7 → 9.0 MB, Chablis 1.6 → 1.9, Jura 5.4 → 7.0, Loire 10.2 → 12.4 MB.
  - On panes far from the home view's shape (e.g. Loire on a phone, Jura on a short laptop window) the zoom-out now stops a little earlier, rather than show blank sides.
  - The far ring is sparse by design (no small roads or villages); the zoom-out reaches it, the close-up detail is unchanged.
  - Rhône: handled by the Rhône split thread (its pages need `"C"` in their OSMB data to get the clamp).
- **Published:** v36 (burgundy, chablis, bordeaux, jura, loire, oldworld; index.html and rhone.html unchanged), together with C037.

## C039 · 2026-11-26 · Rhône split into Northern and Southern tabs, Côtes du Rhône, grapes and styles, producers by appellation (v37)
- **Asked:** "break the northern rhone and souther rhone into their own separate tabs and also map the cote de rhone in the southern rhone region. Make sure that the old world map reflects that as well." Also (via the coordinator): put Fonsalette on the map linked with Rayas and des Tours; "la combe des rieu is a chateau"; "for each of the appellation in northern and southern rhone region, label what the common grapes are and style of wine (white, red, rose) and color code them accordingly"; and, from the Condrieu list, a producer opened Côte-Rôtie instead ("If a single producer makes wine for multiple regions ... their card should state as such and ... list the top wine by region").
- **Changed:**
  - Two tabs, **Northern Rhône** (`nrhone.html`) and **Southern Rhône** (`srhone.html`); `rhone.html` is removed from the artifact. Old `#tab=rhone` links open the south when their place names a southern appellation, else the north. Each page has its own wider base map (`osm_north.js`, `osm_south.js`, with the `C` cover box).
  - **Côtes du Rhône** (south only) is a new appellation on the Southern Rhône tab: IGN outline clipped south of Montélimar's latitude, company vines from a new register pull for départements 07/26/30/84 (`raw/pm_south.json`, `raw/cad_south.json`), hatched private vines. Crus win over it where they overlap.
  - **Château de Fonsalette** (Lagarde-Paréol) has its own card and plots. It shares the GFA Château Rayas company with Rayas, split by commune; Rayas, Fonsalette and des Tours name each other.
  - **La Combe des Rieu** is Gaël Petit's Tavel cuvée (Domaine Moulin-la-Viguerie), not a château. No company under those names is in the register, so it's listed under "Not found in the register" for Tavel.
  - **Grapes and styles:** each appellation is shaded on the map by the wines it makes (red, white, rosé; stripes when it makes several) and labelled with them. Its panel shows style chips (`data-wstyle`), its main grapes coloured by the wine they go into (`data-gcol`), and a line on styles. Data is in `build/rhone/appinfo.py`.
  - **Producers in several appellations:** a producer opened from an appellation stays in it (subtitle and map). Its card lists every appellation it has vines in (clickable; vines on the other Rhône tab link there) and "Top wines by appellation" (`TOP` in `wineinfo.py`). A producer from the other region with at least 0.3 ha here is listed on both tabs (e.g. Chapoutier in Châteauneuf).
  - Old World map: Northern Rhône → `nrhone`, Southern Rhône → `srhone` (mentions the Côtes du Rhône).
  - Town labels checked again at phone and desktop sizes: normal size, no overlap.
- **Files:** `build/rhone/` (domaines.py, wineinfo.py, appinfo.py new, process.py, data.py <dem> <ov> north|south, bmap.py <ov> north|south, page.js, page.html, build.py; raw/pm_south.json, cad_south.json, cdr.txt), `build/build_rel.py` (Rhône block, Loire anchors), `build/oldworld/regions.js`.
- **Limits:** the Côtes du Rhône Villages and named villages aren't drawn apart. Geology is thin in the far north-west and north-east of the southern Côtes du Rhône. Top-wine lists are our summary, not every cuvée. The south data step takes about 22 minutes and peaks at about 13 GB; don't run two at once.
- **Follow-up (artifact version 39):** every multi-appellation producer now shows "Top wines by appellation" (its flagship at least, and a note naming appellations with no well-known cuvée of its own). The Rhône pages also append the shared `build/labels.js` before `osm_addon.js`. `check_feedback.js nrhone srhone`: all pass.
- **Published:** v37 (index.html, nrhone.html, srhone.html, oldworld.html; rhone.html removed). The other pages were left as published in v36. Piedmont and Rioja tabs are in build_rel.py but were stripped from the published index because they aren't ready.

## C040 · 2026-11-26 · Feedback check for every tab; grapes and styles and label fixes on the other tabs
- **Asked:** "Build a checking script to make sure all the comments that I've highlighted previously are implemented throughout including all future new tabs."
- **Changed:**
  - New `build/check/`: `check_feedback.js` (Playwright, no server: it answers the pages' requests from the folder), `rules.js` (one rule per request, each citing its change-log entry or chat message), `serve.js`. It finds tabs on its own (index.html `PAGES` plus any loose top-level page), detects each page's family (region / Burgundy / Old World / list) from what the page defines, and runs every rule for that family. Report: `build/check/report.md`; exit 1 on any failure.
  - Rules F00–F20 (others threads have since added F21): drawer from the list, map fills the pane on desktop and a 390×844 phone (cover box, 30 wheel zoom-outs, drags to each edge), merged estates, Wine-Searcher settings and shared auction box, score grids, top wine/tier/price/bottles, Old World grape colours, appellation grapes and styles, label size and overlap (SVG labels and the base map's canvas town names), back buttons, Old World borders and tab links, no Copy link, no selection box, hover names, grey-but-clickable areas, slope profiles in metres, deep links, tab in shell/publish list/build, multi-appellation producers.
  - `handoff.py` runs the check on the published pages and puts `report.md` in each package, with the failures listed in HANDOFF.md. PRIMER.md has a "Feedback check" section and step 2 of "How to update" now runs it.
  - Fixes for what the first run found:
    - **Grapes and styles** on Bordeaux (13), Loire (17) and Jura (8) appellation panels, the same chips and colours as the Rhône (`build/appinfo.js` + `build/appinfo_data.js`, appended after backnav.js by each build.py).
    - **Labels that overlapped** on Bordeaux, Loire and Jura (e.g. Pichon Baron over Pichon Comtesse): the Rhône's declutter, shared as `build/labels.js`. It also hands the base map the page labels' boxes, so a town name under a producer or appellation name is no longer lettered (`osm_addon.js`). Burgundy and Chablis get the town part (build_rel.py).
    - Old World: a city name under a region name is hidden (Turin under Piedmont, Arbois under Jura) in `placeLabels`.
- **Why / context:** the label limits are calibrated on Bordeaux, which the owner accepted as the reference in C035 (towns about 20 px). Merged-name exceptions are in `MERGED_OK` (Boyd-Cantenac & Pouget, C025); family names like "& Fils", "& Figli", or two first names on one domaine are not merges.
- **Files:** `build/check/` (new), `build/appinfo.js`, `build/appinfo_data.js`, `build/labels.js` (new), `build/basemap/osm_addon.js`, `build/oldworld/page.js`, `build/bordeaux/build.py`, `build/loire/build.py`, `build/jura/build.py`, `build/build_rel.py`, `handoff/handoff.py`, `handoff/PRIMER.md`.
- **Limits:** grape lists are main grapes only, from general knowledge of the appellation rules. On Chablis a few town names can still sit under climat names drawn after the base map repaints. The Rhône, Piedmont and Rioja pages need `labels.js` (and Piedmont/Rioja `appinfo`) added by their own threads.
- **Published:** not yet (to go out with the next combined build).

## C041 · 2026-11-26 · New Piedmont page (v40)
- **Asked:** "create tabs for piedmont and rioja. Build a checking script to make sure all the comments that I've highlighted previously are implemented throughout including all future new tabs." (Rioja is C042, the checker C040.)
- **Changed:**
  - New **Piedmont** tab (`piedmont.html`, key `piedmont`), before Wines to Try. Areas: Barolo, Barbaresco, Roero, Dogliani, Nizza & Asti. Barolo's and Barbaresco's villages (the DOCGs' official subzones) are drawn one by one, each with its best-known crus (MGAs) listed, its wines and grapes (style and grape chips), mapped vineyard, terrain profile and the producers bottling crus there.
  - 70 producers, each a dot at its winery's town (one colour each), tied to the villages of its crus: tier, top wine with Wine-Searcher (shared auction box) and CellarTracker links, rough price, estate size and bottles, the crus it bottles by village (li[data-pinapp]) and top wines by village (dl.tw). A producer opened from another village stays there.
  - Old World map: Italy's Piedmont region links to the tab (`regions_es_it.js`).
  - Labels: one on-screen size, overlapping ones hide, and base-map town names give way to page labels (`labels.js`).
- **Why / context:** Italy has no public register of who owns which vineyard and no open cru (MGA) outlines, so plots can't be drawn as on the French tabs. A decision card asked the owner how to handle crus (listed, approximate outlines, or the owner supplies the official map); the owner chose "villages drawn, crus listed" (26 Nov, 20:26 UTC), which is what the page does.
- **Files:** `build/piedmont/` (new: producers.py, wineinfo.py, appinfo.py, data.py, bmap.py, mkpage.py, mkhtml.py, build.py, pie_data.js, osm_piedmont.js, page.js, page.html, raw/), `build/build_rel.py` (Piedmont block), `build/oldworld/regions_es_it.js`, `handoff/PRIMER.md`.
- **Data:** commune outlines, vineyards (OSM landuse=vineyard), base map from Overture Maps 2026-11-18.0; terrain Copernicus GLO-30.
- **Limits:**
  - Village areas are commune outlines. Novello, Grinzane Cavour, Diano d'Alba, Roddi and Alba's San Rocco Seno d'Elvio are only partly in the DOCG; they are drawn as their vineyard next to the fully included villages and marked approximate. Cherasco's small share is left out.
  - Regione Piemonte publishes the DOC/DOCG outlines and the vine parcels with their DO suitability as open data (CC BY 4.0), but its download host is blocked from the build container and downloading needs the owner's OK; they would replace the estimated edges.
  - Cru lists, tiers, top wines, prices, sizes and bottles are rough estimates from trade knowledge, not live data.
  - No critics' scores by vintage yet (checker F05 fails): the Mac's browser, used for Wine Enthusiast scores and the vintage chart, was offline. Everything else passes the checker (19 of 20 rules).
- **Published:** artifact version 40 at 19:36 UTC (index.html, piedmont.html, rioja.html; oldworld.html as published in C043 already links Piedmont and Rioja). C040's changes to the other tabs are not in this publish.

## C042 · 2026-11-26 · New Rioja page
- **Asked:** "create tabs for piedmont and rioja. Build a checking script to make sure all the comments that I've highlighted previously are implemented throughout including all future new tabs." This entry is the Rioja tab.
- **Changed:**
  - New tab **Rioja** (`rioja.html`, tab key `rioja`, after Piedmont, before Wines to Try), built from the Rhône page's code. Three zones (Rioja Alta, Rioja Alavesa, Rioja Oriental) → 140 villages (municipalities) → 75 bodegas → 122 Viñedos Singulares.
  - Zones and villages: home shows the three zones; a zone shows its villages (others grey and clickable); a village pane gives mapped vineyard ha, rough bottles, wines and grapes (colour-coded `data-wstyle`/`data-gcol` chips, by zone), its bodegas, its Viñedos Singulares and the lie of the land (slope profile in metres on its largest vineyard block).
  - Bodegas are dots at their wineries (larger for benchmark houses and top estates), with hover names, a side pane and list drawer: tier (our view: Benchmark house, Top estate, New-wave star, Large house, Good value, Co-operative), top wine with WS/CT links and the shared auction toggle, rough price, bottles a year from published vineyard ha, its Viñedos Singulares, terrain round the winery, and back buttons.
  - Viñedos Singulares are small diamonds set in their village; each is tied to its bodega where the promoter matches (Luis Cañas 10, Valdelana 11, Sonsierra co-op 9, Ysios 4…). Searchable.
  - The Old World map's Rioja region links to the tab (`tab: "rioja"` in `regions_es_it.js`).
- **Why / context:**
  - Spain publishes no register of who owns which vineyard (the Catastro keeps owners private; no equivalent of France's company-land file), so no producer plots are drawn. Pages say so.
  - Villages: Overture (OSM) municipality outlines in La Rioja, Álava and Navarra at least 30% inside the EU PDO inventory's DOCa outline (PDO-ES-A0117, from the Old World tab). 140 against the official 144. Zones: Álava = Alavesa, Navarra = Oriental, La Rioja split at the Iregua (Logroño in Alta), our reading.
  - Vineyard: OSM via Overture (58,700 ha of the DOCa's ~66,000). Wineries: Overture places matched by name (72 of 75; three shown at their village and marked).
  - Viñedos Singulares: the Consejo Regulador's list updated 15 Aug 2022 (riojawine.com PDF), text decoded in the built-in browser; 122 of its 133 rows (11 from 2022 came out without names). Terrain: Copernicus GLO-30. Tiers, top wines, prices and estate sizes: our estimates from general knowledge.
  - Feedback check (`build/check/check_feedback.js rioja`): 17 of 19 rules pass on a fresh build; F05 fails (below) and F19 is fixed by this entry's PRIMER edit.
- **Files:** `build/rioja/` (new: `process.py`, `data.py`, `bmap.py`, `build.py`, `bodegas.py`, `wineinfo.py`, `appinfo.py`, `page.js`, `page.html`, `rj_data.js`, `osm_rioja.js`, `raw/stage.pkl`, `raw/vs_2022.tsv`), `build/build_rel.py` (Rioja block), `build/oldworld/regions_es_it.js`, `handoff/PRIMER.md`, `index.html`, `oldworld.html`, `rioja.html`.
- **Limits:**
  - No critics' scores or vintage chart yet (F05): Wine Enthusiast and Wine Spectator are only reachable in the built-in browser on the owner's Mac, which was offline. Panels say no scores are matched.
  - OSM vineyard is thin in Rioja Alavesa (about 2,700 ha mapped of roughly 13,000) and missing in a few eastern villages (Tudelilla, Préjano), so those village figures and bottle estimates are low.
  - Viñedos Singulares recognised in 2023–2025 (to 162+) are not included; markers show the village, not the vineyard.
  - Rebuild: `python3 process.py <overture dir>` → `python3 data.py <dem dir>` → `python3 bmap.py <overture dir>` → `python3 build.py`. Overture (lon −3.85…−1.0, lat 41.75…42.95) and DEM tiles N41/N42 W002–W004 are not kept.
- **Published:** artifact version 40, in the combined Piedmont + Rioja publish (C041).

## C043 · 2026-11-26 · Old World region list as a left pane, collapsible by country (v38)
- **Asked:** "make the old world map's region navigation a horizontal pane on the left that is collapsible by country"
- **Changed:**
  - The row of region chips above the Old World map is replaced by a pane on the left of the map: "Regions" with an "All" button, then France, Spain and Italy as sections that fold and unfold (count of regions on each header). Opening a country also zooms the map to it; folding just hides its list. Picking a region on the map unfolds its country and scrolls the list to it.
  - The whole pane can be hidden with the "‹" button; a "☰ Regions" button on the map brings it back. On phones (≤820 px) the pane starts hidden and slides over the map, and closes when a region is picked.
  - Which countries are folded, and whether the pane is hidden on desktop, is remembered per viewer in localStorage (`ow-nav-collapsed`, `ow-nav-hidden`).
  - The TAB mark (list, map labels, hover tip, welcome pane) now shows only when that tab is in the shell's nav, so Rioja and Piedmont, which are built but not published, are no longer marked.
  - New feedback rule **F21** (`rules.js`, check in `check_feedback.js`): left pane present, a section per country that folds, every region listed.
- **Why / context:** "horizontal pane on the left" was read as a side pane beside the map, listing the regions down the page by country.
- **Files:** `build/oldworld/page.js`, `build/oldworld/page.html`, `build/check/rules.js`, `build/check/check_feedback.js`, `oldworld.html`.
- **Limits:** the pane takes 236 px of map width on desktop; hide it for a wider map.
- **Published:** artifact version 38 at 19:32 UTC (oldworld.html only; index.html kept as live, so Rioja and Piedmont are still unpublished; C042's planned "v38" will be a later version). Feedback check on oldworld: 10 pass, 0 fail.

## C044 · 2026-11-26 · Producers in several appellations on Bordeaux, Loire, Jura, Burgundy and Chablis (v41)
- **Asked:** "when I click on condrieu's producers like E Guigal or Domaine Jamet, it redirects me to Cote Rotie. If a single producer makes wine for multiple regions and are listed under multiple regions, their card should state as such and for their top wines, the card should also list the top wine by region if they have multiple highly rated cuvees per region, also list them out." The Rhône pages were done in C039; this entry is the same change on the other producer tabs.
- **Changed:**
  - Bordeaux, Loire, Jura: a producer clicked from an appellation it has vines in now opens in that appellation. Its title line reads that appellation, "All of …" goes there, "Zoom to its vines here" and the map fly to its plots there, and the back button returns there. Before, it jumped to the home appellation (Giscours from Haut-Médoc opened in Margaux).
  - Producers with vines in two or more appellations get a "Vines in N appellations" list on their card. The current one is marked "shown" and the home one "home", with hectares on record in each. Clicking one shows the producer there, in the side pane and in the drawer. Then comes "Top wines by appellation", the current appellation first, listing every well-known cuvée in each. Where it has vines but no wine is sold under that name that we know of, the card says so. Counts: Bordeaux 26 châteaux, Loire 14 domaines, Jura 9. Jura's four Côtes du Jura sections share one "Côtes du Jura" row, since the wine carries that one name.
  - Burgundy and Chablis: in the domaine drawer, "Listed under" now says how many appellations it covers and puts the one it was opened from first (highlighted). A new "Top wines by appellation" section groups the atlas's own best-known bottlings by village appellation, with grands crus under the village they lie in and regional wines last. The opened-from appellation comes first.
  - A deep link to a producer (`ch~<app key>~<name>`) opens it in the appellation the link names.
- **Why / context:** one shared file, `build/multiapp.js`, appended after page.js and before backnav.js (Bordeaux/Loire/Jura build.py) and after addon.js and before backnav.js (Burgundy/Chablis, build_rel.py). It wraps pin/infoCh/openDom and post-processes the panel, so page.js is untouched. It stands aside on pages that have their own multiApp (the Rhône pages). The top wines are `TOP` in each `wineinfo.py` (Jura also has `TOPNAME` for the Côtes du Jura), and build.py puts them in as `MA_TOP`/`MA_NAMES`. They are our summary from general trade knowledge, and only cuvées we are confident of are listed. Markup kept for the feedback check F20: `li[data-pinapp]` with `.cur` and `dl.tw` on region pages; `.dw-vills button` (`.cur` = opened from) and `#dwBody dl.tw` on Burgundy/Chablis.
- **Files:** `build/multiapp.js` (new), `build/bordeaux/wineinfo.py`, `build/loire/wineinfo.py`, `build/jura/wineinfo.py` (TOP), `build/bordeaux/build.py`, `build/loire/build.py`, `build/jura/build.py`, `build/build_rel.py`, `bordeaux.html`, `loire.html`, `jura.html`, `burgundy.html`, `chablis.html`.
- **Limits:**
  - Many Bordeaux châteaux are listed under Haut-Médoc or a neighbour for under a hectare of register plots, so the card lists those too. Unless a wine is known (Lagrange, Beychevelle and Giscours make a Haut-Médoc), it says no wine is sold under that name.
  - Burgundy wines are placed by the name they start with, so a wine named for something else falls under "Other".
  - Feedback check (fresh build): Bordeaux 19/0, Jura 19/0, Burgundy 11/0, Chablis 11/0, Loire 18/1. The Loire F16 failure (grey appellations cannot be clicked at the checker's hit point) is there without this change too.
- **Published:** v41 (bordeaux, loire, jura, burgundy, chablis; index.html kept as live). These pages also carry the shared appinfo and labels add-ons from C040, which had not been published before.

## C045 · 2026-11-26 · Old World "Regions" button opens the pane again (v42)
- **Asked:** "fix this bug that the hamburger menu doesn't expand when clicked"
- **Changed:** the map's drag handler captured the pointer on pointerdown, so a mouse click on the "☰ Regions" button (shown when the region pane is hidden, and always on narrow windows) never reached the button. The handler now skips `.nv-open` as it already skipped the zoom buttons. New feedback rule **F22**: a real mouse click on Regions opens the pane and the hide button closes it, at desktop (1400 px) and phone (760 px) widths. F22 fails on the v38 page and passes now.
- **Files:** `build/oldworld/page.js` (one line), `build/check/rules.js`, `build/check/check_feedback.js`, `oldworld.html`.
- **Published:** artifact version 42 (oldworld.html only; index.html kept as live). Feedback check on oldworld: 11 pass, 0 fail.

## C046 · 2026-11-26 · Piedmont critics' scores by vintage (v43)
- **Asked:** follow-up to C041 (checker rule F05: every producer panel has critics' scores by vintage).
- **Changed:** each Piedmont producer panel now lists Wine Enthusiast's scores for its top wine by vintage (ul.wsc), and the "Critics' scores" section lists them all. 61 of 70 producers have scores (485 reviews); the other nine (Giacomo Conterno, Roberto Voerzio, Elio Altare, Aldo Conterno, Cappellano, Giovanni Canonica, Paolo Conterno, San Fereolo, Anna Maria Abbona) have none there and say so. Wording says these are top-wine reviews, not every wine.
- **Why / context:** Wine Enthusiast's public ratings search (wineenthusiast.com/?s=<query>&search_type=ratings), read on 26 Nov 2026 in the built-in browser on the owner's Mac (not reachable from the build container). One search per producer plus its top wine (a broader one where that found nothing), first page of results only. A review counts when its producer, appellation and wine name match the top wine (accents and case ignored); two scores for one vintage more than 2 points apart are dropped. Malvirà's Arneis reviews were taken out (its top wine is the red Renesio Riserva). Titles and scores only; no review text is stored.
- **Files:** `build/piedmont/raw/we_scores.json` (new, read by data.py), `mkpage.py` (score wording), `mkhtml.py` (section note, sources), `pie_data.js`, `page.js`, `page.html`.
- **Limits:** first result page per search, so older vintages can be missing; Borgogno's and Olim Bauda's lists are short because Wine Enthusiast names those wines differently. Piedmont passes all 20 checker rules.
- **Published:** artifact version 43 (piedmont.html only; index.html kept as live).

## C047 · 2026-11-26 · Export package with sources and project memory
- **Asked:** "after the piedmont work is done, run a diff and package up all the changes, context, memory and sources used for export". Also: fix the Old World Regions button first (done in C045).
- **Changed:**
  - New `handoff/SOURCES.md`: every outside data source the atlas uses, by tab, with its URL and licence (OSM/Overture ODbL, Copernicus DEM, Licence Ouverte for the French registers, CC BY 4.0 EU PDO inventory, proprietary critics' sites used for scores only), plus what is our own estimate.
  - `handoff.py` now puts `PRIMER.md`, `CHANGELOG.md`, `SOURCES.md` and a `memory/` snapshot of project memory at the root of every package, and its publish step points to the primer's full page list instead of the old four pages.
  - `piedmont.html` and `rioja.html` in the project folder were older than the live artifact (the Piedmont page there also had a script error, so it failed checker rule F00). Both were replaced with the live version 43 files, which `build/piedmont/build.py` and `build/rioja/build.py` reproduce byte for byte from the current sources. Every page in the folder now matches the live artifact.
  - Built incremental package `2026-11-26-incremental` covering C012–C047 since `2026-11-25-full`.
- **Why / context:** the owner wants an export another Claude can load without this project's memory. Licences are as published by each provider; worth re-checking before any reuse outside the private artifact.
- **Files:** `handoff/SOURCES.md` (new), `handoff/handoff.py`, `handoff/CHANGELOG.md`.
- **Limits:** the package holds compact raw copies, not the big downloads (Overture parquet, DEM tiles, EU_PDO.gpkg), which have to be fetched again to rerun the data scripts.
- **Published:** not published (no page changed).

## C048 · 2026-11-27 · Handoff packages work like pull requests between the two copies
- **Asked:** "Update the difference tracking logic assuming changes would be made on the other instance of the wine atlas (similar to the code repo PR)." Then: "build a function on tracking which exports have been implemented. The 11.25 and 11.26 packages have been updated on the other instance".
- **Changed:**
  - `handoff.py` packages now name, file by file, the version they start from and the new one (manifest format 2), carry the base versions of changed text files (`base/`) and a copy of `handoff.py`, and record the package they are built on and the sending copy (`instance`).
  - New `apply <zip>` merges a package from the other copy like a pull request: fast-forward where this copy is unchanged, three-way merge for text changed on both sides, change log merged by entry (clashing numbers renumbered), built pages and data kept and flagged for a rebuild, deletions only if unchanged. Report in `APPLY.md`, conflict copies in `conflicts/`; `--dry-run` and `--theirs`.
  - New `applied` and `mark-applied <package>… --note` track which sent packages the other copy has applied. The merge base (what both copies have) moves only when a package is marked applied, or when a package from the other copy is applied here, so unconfirmed packages are repeated in the next one rather than lost.
  - Content store `handoff/objects/` (text files by hash, 18 MB, not tracked) and a full snapshot per package (`packages/<name>.state.json`).
  - Recorded 2026-11-25-full and 2026-11-26-incremental as applied on the other instance (owner, 27 Nov); the merge base is now 2026-11-26-incremental. Handoff log rows updated (`appliedOnOther`).
- **Why / context:** the other instance may edit its copy between packages, and blindly copying files over would undo its work.
- **Files:** `handoff/handoff.py`, `handoff/PRIMER.md` (new section "Two copies"), `handoff/CHANGELOG.md`.
- **Limits:** tested on two simulated copies (parallel edits to the same file and change log, a deletion, a conflicting line, a built page changed on both sides). Change-log numbers can differ between the copies after both write entries at the same time. The other instance's copy of `handoff.py` is the old one until it applies the next package, so its first package back will be in the old format (still accepted: this copy's merge base stands in for the missing per-file bases).
- **Published:** not published (no page changed).

## C049 · 2026-11-27 · Handoff log shows which packages the other copy has merged
- **Asked:** "can you update the handoff artifact to show which ones have been merged with the other one?"
- **Changed:** the Handoff log artifact (https://claude.ai/artifact/HRYDfPzCuT1qSAvnfcSc4C, version 2) now marks each package "Merged into the other copy" (with when it was recorded and the note) or "Waiting to be merged", and lists packages received from the other copy with their conflicts. The summary counts merged and waiting packages and names the package the next one starts from; filters for All / Merged / Waiting / Received. It reads the `packages` rows' `appliedOnOther`, `appliedOnOtherUtc`, `appliedNote` and `direction` fields. `apply` now also writes a row for received packages (`packages/received/<name>.db.json`). The page's source is kept in `handoff/log_page.html`.
- **Why / context:** 25 Nov and 26 Nov are recorded as merged (C048). To keep it current: after `mark-applied`, set the package's row from its `.db.json` with ArtifactData.
- **Files:** `handoff/log_page.html` (new), `handoff/handoff.py`, `handoff/CHANGELOG.md`.
- **Published:** Handoff log version 2 (the atlas itself is unchanged).

## C050 · 2026-11-27 · Track the atlas in GitHub
- **Asked:** the owner wants the atlas tracked in GitHub like a code base, in the repository jingweizhang0302/Wine-Atlas, so future changes go in as pull requests.
- **Changed:**
  - The repository (empty until now apart from a README and an MIT licence) holds the atlas source: `build/` (scripts, add-ons, data bundles, raw register extracts, the imported originals) and `handoff/` (primer, change log, sources, `handoff.py`, `state.json`, the Handoff log page).
  - History is rebuilt as commits: the imported originals, then package 2026-11-25-full (tag `handoff-2026-11-25-full`), then package 2026-11-26-incremental (tag `handoff-2026-11-26-incremental`, the state both copies have), then C048–C050.
  - `.gitignore` leaves out the built pages (`/*.html`, which `build_rel.py` rebuilds byte for byte from the tracked files: checked for all 12 pages), the old `rhone.html`, the `stage.pkl` / `aoc.pkl` intermediates (87 MB), `handoff/packages/` and `handoff/objects/`, `*.bak`, `__pycache__/` and checker reports. `.gitattributes` keeps the big data bundles out of diffs. Largest tracked file 13 MB, about 117 MB in all, so no Git LFS.
  - New `README.md`; `PRIMER.md` gains "The repository" (pull requests, publish from `main`, the other copy works from a clone, packages kept as a fallback).
- **Why / context:** the zip packages were doing a version-control job by hand. Git gives the same three-way merge against shared history, plus review and a full record.
- **Files:** `README.md`, `.gitignore`, `.gitattributes` (repository root), `handoff/PRIMER.md`, `handoff/CHANGELOG.md`.
- **Limits:** history before 27 Nov has two snapshots (the packages), not one commit per change; the change log has the detail. The data scripts still need the big downloads (and the `stage.pkl` files from the project folder) to rerun. The repository was public when set up; the owner made it private on 27 Nov before the first push, because it holds critics' scores, register owner names and the imported original atlas. The code licence (MIT) does not cover the data (see README and SOURCES.md).
- **Published:** not published (no page changed).

## CW-001 · 2026-11-26 · Packages 2026-11-25-full and 2026-11-26-incremental taken into the original artifact (8eZ1U8)
- **Asked:** (25 Nov) "This zip contains incremental updates to the current atlas, can you take a look and implement and catch up to the most current version, context and sources?" (26 Nov) "track the difference and implement all the updates from this version like what you did with the previous one"
- **Changed:**
  - In the session that owns https://claude.ai/artifact/8eZ1U8fJPfyLVs4zmQpuVc (the 8FxjUAy9 copy can't be opened from this account): took in 2026-11-25-full (C001–C011) as that artifact's Version 96, then 2026-11-26-incremental (C012–C047).
  - Checked both: `build/original/*.html` match this session's Version 95 tab pages byte for byte, and `build_rel.py` re-run here reproduces every shipped page exactly (index.html differs only by the publish skeleton).
  - Pipeline chained: scratchpad `full-build.sh` runs the atlas apply steps and split (`build-all.sh`), `tabs/build.js`, copies the four tab pages into `build/original/`, then `build_rel.py`, so changes to the base atlas and to the add-on and region layers both survive a rebuild.
  - rhone.html is not published (replaced by nrhone/srhone in C039).
  - The pages total about 70 MB, over one publish's 64 MB limit, so they go up in two publishes to the same URL.
- **Why / context:** this artifact's database holds the live Wines to Try list (15 wines, 9 linked to Burgundy stars); the 8FxjUAy9 copy started empty.
- **Tests:** `check_feedback.js --quick` on the rebuilt pages; plus this session's tab tests (stars and list tags, in-page links stay in the tab, phone filter fold, tab-page redirect).
- **Published:** 8eZ1U8 Version 97 (and 98 for the second half of the pages).

## CW-002 · 2026-11-26 · "The Côte d'Or on one scale" follows the filters (8eZ1U8 v99)
- **Asked:** "make the scale adjust as the region setting and other filters" (screenshot of the scale section)
- **Changed:** the scale's bands now list only climats that pass the region chips (as before), the wine-colour chips (a red-and-white climat stays while either colour is on), the cru chips (grand cru / premier cru) and the search (climat name or alternative name, village, or a grower holding vines there). A line above the bands reads e.g. "Showing 164 of 464 climats · Côte de Nuits"; empty bands say "None with the current filters". It redraws with every filter change (`render()` now calls `buildScale()`).
- **Files:** upstream atlas pipeline `audit/apply46.js` (in the scratchpad build, not in `build/`), so `build/original/burgundy.html` and `chablis.html` change; the Chablis page has no scale.
- **Tests:** atlas xtest, ranktest, staytest, searchtest, regiontest, modaltest, feedbacktest; `check_feedback.js burgundy --quick` all pass.
- **Published:** 8eZ1U8 Version 99 (burgundy.html, chablis.html).

## CW-003 · 2026-11-27 · The Cowork copy (8eZ1U8) joins the repository
- **Asked:** the owner wants this session to push its work to jingweizhang0302/Wine-Atlas and handle merge conflicts with the other copy's work.
- **Changed:**
  - Branch `cowork/atlas-v99-on-main`, built on `main` (C048–C050) instead of merging the bundle branch `cowork/atlas-v99`, which kept the add-on layer under `wine-atlas/` and would have duplicated `build/` and `handoff/`.
  - Adds the Burgundy/Chablis pipeline at the repository root: `audit/` (apply steps 1–46 on `audit/atlas.v28.html`), `split/`, `tabs/`, `build-all.sh`, `full-build.sh`, `prod/`, `ej/`, `vendor/polygon-clipping/`, `package.json` (acorn), and `cellartracker/cellartracker-helper.js`.
  - `full-build.sh` now writes into `build/original/` and runs `build/build_rel.py` (it used `wine-atlas/build/`).
  - `build/original/burgundy.html`, `chablis.html`, `index.html` are now the pipeline's output at 8eZ1U8 Version 99 (CW-002's scale change and the tab shell), so they no longer match the 2026-11-24 import.
  - The Cowork change log entries C048 and C049 come over as CW-001 and CW-002, since main already uses C048–C050.
  - `.gitignore` gains the pipeline's outputs and scratch (`split/out/`, `tabs/out/`, `audit/atlas.full.html`, old `audit/atlas.v*.html` snapshots).
- **Why / context:** keeps one layout (main's), keeps the push small (no built pages, no `.pkl` files), and puts the source of `build/original/burgundy.html` and `chablis.html` in the repository.
- **Files:** the pipeline folders above, `build/original/{burgundy,chablis,index}.html`, `README.md`, `.gitignore`, `handoff/CHANGELOG.md`.
- **Limits:** not taken from the bundle: `handoff/memory/` (project-memory export) and `handoff/report-2026-11-26.md`; the bundle branch still has them. `split/hak.js` needs Playwright with Chromium (`npm i playwright && npx playwright install chromium`), which `package.json` does not install. README's "never change `build/original/`" now has an exception for the pipeline's four pages.
- **Published:** not published (no page changed).

## CW-004 · 2026-11-27 · handoff.py reads session-prefixed change log IDs
- **Asked:** the owner asked for a check of the local repository after PR #2 was merged.
- **Changed:** `handoff.py` matched only `## Cnnn` headings, so CW-001..CW-003 were read as part of C050 (49 entries instead of 52), and `nxt()` would have failed on a `CW-` ID. The ID pattern now also accepts `CW-nnn` and `CC-nnn`; `nxt()` numbers only from plain `Cnnn` IDs.
- **Why / context:** README asks both sessions to prefix new IDs (CW- Cowork, CC- Claude Code); the package tool had not caught up.
- **Files:** `handoff/handoff.py`, `handoff/CHANGELOG.md`.
- **Limits:** none known.
- **Published:** not published (no page changed).

## CC-001 · 2026-11-27 · Project-folder atlas brought up to main (PRs #2 and #3)
- **Asked:** "check the repo for the latest, pull the latest if there are changes and then implement those changes in this atlas"
- **Changed:**
  - `main` had two merges after PR #1: #2 (CW-001..CW-003, the Cowork copy's Burgundy/Chablis pipeline and CW-002's scale change) and #3 (CW-004, handoff.py reads CW-/CC- IDs).
  - Copied the 169 added or changed files (plus `LICENSE`, missing locally) from `main` at 7dda85e into /mnt/project-files/wine-atlas/ and checked each against the commit's blob hash. No local edits clashed: every file tracked at PR #1 matched the project folder.
  - Rebuilt with `python3 -I build/build_rel.py`: only `burgundy.html`, `chablis.html` and `index.html` changed (index only loses the publish skeleton). Burgundy's "Côte d'Or on one scale" now follows the filters.
- **Tests:** `node build/check/check_feedback.js` on all 11 tabs: 3 failures, all also present before this change (same run on the previously published burgundy/chablis pages gives the same F09 label overlaps; rioja.html did not change): burgundy F09 (Charlemagne / Ladoix), chablis F09 (6 label pairs), rioja F05 (no producer has a score grid).
- **Files:** project folder only, from `main`; this entry.
- **Limits:** the pipeline itself (`full-build.sh`) was not rerun here; `build/original/` already holds its output.
- **Published:** not yet; waiting on the owner (artifact 8FxjUAy9 is shared by link).

## CC-002 · 2026-11-27 · Wines to Try list matches the Cowork copy's records
- **Asked:** "update the wines to try to match the other claude instance's records"
- **Changed:**
  - Wrote the 15 wines from `tabs/seed.json` (the Cowork copy's `wines` collection, brought in by PR #2) into the 8FxjUAy9 artifact's `wines` collection, with the same document IDs and every field as recorded: 10 Burgundy reds (9 linked to Burgundy stars via `atlasLink`/`starred`) and 5 rosés (Hauvette Petra, Valentini Cerasuolo, Le Puy Rose-Marie, Vajra Rosabella, Simone).
  - The 8FxjUAy9 collection was empty before, so nothing was overwritten and there were no conflicts to resolve.
- **Why / context:** 8FxjUAy9 started with an empty database (C001). The Cowork copy's live database (8eZ1U8) can't be read from this account (public artifact from outside the organisation), so the repository snapshot is the newest record reachable here.
- **Files:** no page or build file changed; database only. This entry and `handoff/notes/CC-002-wines-to-try.md` (handoff note for the other copy).
- **Limits:** `tabs/seed.json` is a snapshot from 27 Nov (CW-003). Wines the Cowork copy adds or edits later won't appear here unless it commits a fresh `tabs/seed.json` (or an export) to the repository. The two lists are separate databases, so edits made on either page do not sync.
- **Published:** no page republished; the database rows are live on 8FxjUAy9 now. CC-001's "not yet" is out of date: v44 was published from `main` at 7dda85e on 27 Nov.

## CC-003 · 2026-11-27 · Town names no longer sit on climat names (Burgundy, Chablis)
- **Asked:** "fix the three issues flagged" (the feedback check's three failures after CC-001: burgundy F09, chablis F09, rioja F05). This entry covers the two label failures; Rioja's scores need the owner's Mac (see Limits).
- **Changed:**
  - Chablis: the page's own town names (`text.ktown`, drawn from the register's commune points) were never checked against climat, village and region names, so "Milly" sat on "Montée de Tonnerre", "Fyé" on "Les Clos", "Poinchy" on "Bougros", "La Chapelle-Vaupelteigne" on "Fourchaume" and "Chablis" on "Montée de Tonnerre". `build/labels.js` now wraps the page's `labelPass()`: after each pass, a town name that would overlap a climat, village or region name, or a town already kept, is hidden (with its dot).
  - Burgundy: the base map's own town name "Ladoix" (lettered on the canvas) sat on "Charlemagne". The canvas already avoided page labels (v37), but it was lettered before the page moved Charlemagne out to a leader line. `build/basemap/osm_addon.js` now keeps each picture unlettered as well and exposes `__osmReletter()`, which letters the town names again round the labels now on show; the new town pass calls it.
  - `build/check/check_feedback.js`: its canvas hook now forgets the words on a canvas when the whole canvas is cleared, so a town name that was lettered again elsewhere is not counted where it used to be. `present()` clears the canvas before each new picture so this holds for every picture.
- **Why / context:** C035 asked that labels never overlap ("rhone map has issues with the labels"); F09 holds every tab to it.
- **Tests:** label views of the checker on Burgundy (Ladoix-Serrigny) and Chablis (Chablis): no overlaps (were 1 and 6). Full `check_feedback.js` run on every tab: see CC-004.
- **Files:** `build/labels.js`, `build/basemap/osm_addon.js`, `build/check/check_feedback.js`, `handoff/CHANGELOG.md`, `handoff/notes/2026-11-27-checker-fixes.md`.
- **Limits:** Rioja's scores are CC-004. Hidden town names come back when zooming moves the labels apart. Each base-map picture keeps an unlettered copy (one extra canvas per picture buffer).
- **Published:** not yet; publishing artifact 8FxjUAy9 waits on the owner's OK. (CC-002 already corrected CC-001's publish note: v44, 27 Nov 19:41 UTC, from main 7dda85e.)

## CC-004 · 2026-11-27 · Rioja critics' scores by vintage
- **Asked:** "fix the three issues flagged" (the third: rioja F05, no producer panel has critics' scores by vintage).
- **Changed:** 50 of the 75 Rioja bodegas now show Wine Enthusiast's scores for their flagship wine by vintage (282 vintages, 1970–2021). The other 25 say Wine Enthusiast has no reviews of that wine we could match. The page code already had the score grid (`scoreStrip`); only the data was missing.
  - `build/rioja/raw/we_scores.json` (new): bodega → {vintage: points}, the same file `data.py` already reads.
  - `build/rioja/scores.py` (new): writes those scores into `rj_data.js` without rerunning `data.py` (which needs the DEM and `raw/stage.pkl`). Without scores it rewrites `rj_data.js` byte for byte.
  - `handoff/SOURCES.md`: the Wine Enthusiast row now lists Rioja.
- **Why / context:** same source and method as Piedmont (C046): Wine Enthusiast's public ratings search (wineenthusiast.com/?s=<query>&search_type=ratings), read on 27 Nov 2026 in the built-in browser on the owner's Mac (the container can't load it: the results are drawn by JavaScript). One search per bodega for producer + flagship, first page only. A review counts when it is a Rioja wine from that producer whose name, once grape and colour words ("Tempranillo", "Red", "Blend"…) and the producer's name are set aside, is the flagship's name; white, rosé and sweet wines are left out. Older bottlings that carried "Reserva" on the label count for a flagship with no ageing tier (Barón de Chirel, Cosme Palacio, Cuesta Clara). Three name variants are taken as the same wine: Remelluri "Granja … Gran Reserva", Tobía "Alma Tobía Tinto de Autor", Campillo "Finca Cuesta Clara Raro". Two scores for one vintage more than 2 points apart are dropped (Ontañón 2004 and 2005, Faustino I 2004); otherwise the higher is kept. Titles and scores only; no review text is stored.
- **Tests:** `check_feedback.js` on every tab after CC-002 and CC-004: see the PR description for the run.
- **Files:** `build/rioja/raw/we_scores.json`, `build/rioja/scores.py`, `build/rioja/rj_data.js`, `handoff/SOURCES.md`, `handoff/CHANGELOG.md`, `handoff/notes/2026-11-27-checker-fixes.md`.
- **Limits:** first result page per search, so some older vintages are missing. No match for Gómez Cruzado, Urbina, Sonsierra, Contador, Abel Mendoza, Miguel Merino, Peciña, Perica, David Moreno, Vallemayor, Patrocinio, Leza García, Franco-Españolas (only its white Diamante is reviewed), Valdemar (only the white Finca Alto Cantabria), Ysios, Eguren Ugarte, Mitarte, Tierra, Zuazo Gastón, Lavalle, Palacios Remondo, Ilurce, Viñedos de Alfaro, Aldeanueva, Arizcuren. Wine Enthusiast's own wine names are sometimes inconsistent, so a few reviews may sit under a sibling wine.
- **Published:** not yet; publishing artifact 8FxjUAy9 waits on the owner's OK.

## CW-005 · 2026-11-27 · My Cellar tab; tab pages can write to the database again; CellarTracker helper 1.2
- **Asked:** the owner wanted their CellarTracker collection inside the atlas, with CellarTracker contacted only when they ask (refresh, add bottles, bottles drunk), and a button on the tab to request a refresh. Then: "package up the updates made so far and the data … for a PR".
- **Changed:**
  - New tab **My Cellar** (`cellar.html`, key `cellar`, before Wines to Try): 146 CellarTracker export rows (230 bottles: 182 in the cellar, 48 pending) from the artifact database (`cellar`, `cellarMeta`, `cellarLog`, `cellarRequests`), with CellarTracker and Wine-Searcher links per vintage and a "Request CellarTracker update" button for the owner. Source `tabs/cellar.src.html`; `tabs/build.js` wraps it, `full-build.sh` copies it to `build/original/`, `build_rel.py` (My Cellar block) adds the tab.
  - Frame-write fix: the shim that every tab page gets from `tabs/build.js` now wraps the db namespace and rebuilds object arguments with the shell page's JSON, because the database refused objects made inside the tab frame ("arguments must be plain JSON data"). Applies to the stars on Burgundy and Chablis, Wines to Try and My Cellar.
  - `cellartracker/cellartracker-helper.js` 1.2: `CT.bottles`, `CT.drinkPreview`, `CT.drink` (CellarTracker's own Drink or Remove form, then re-reads the export) and `CT.consumed`.
  - `data/cellar-export.json`: snapshot of the four cellar collections and their access rules (27 Nov 23:30 UTC), so the other copy can load the same data.
  - `PRIMER.md` (cellar page, collections, publish list), `SOURCES.md` (CellarTracker as the owner's data source).
- **Why / context:** cellar questions are answered from the atlas's copy; CellarTracker is contacted only on the owner's say-so. Market prices are left empty: CellarTracker's valuation columns are empty for this account and Wine-Searcher is never fetched. Plain-English handoff with the steps to reach the same state: `handoff/notes/CW-005-my-cellar.md`.
- **Files:** `tabs/cellar.src.html` (new), `tabs/build.js`, `full-build.sh`, `build/build_rel.py`, `build/original/{burgundy,chablis,wines,cellar}.html`, `cellartracker/cellartracker-helper.js`, `data/cellar-export.json` (new), `handoff/PRIMER.md`, `handoff/SOURCES.md`, `handoff/CHANGELOG.md`, `handoff/notes/CW-005-my-cellar.md` (new).
- **Limits:** `CT.drink` has not been run live. The data file is a snapshot; the two artifacts' databases do not sync. The other copy needs the cellar access rules in its `db` capability before publishing (see the note).
- **Published:** 8eZ1U8 versions 102–107 by the Cowork atlas session (27 Nov). This branch rebuilds the live pages byte for byte: cellar, burgundy, chablis and wines identical; index.html differs only by the publish skeleton; all other pages unchanged from `main` fda4fd0.

## CW-006 · 2026-11-27 · My Cellar: filter by vintage
- **Asked:** the owner wanted to filter the cellar by vintage: pick years, a from–to range, or both.
- **Changed:** a Vintage filter on the My Cellar tab: a chip per vintage with its bottle count (NV last), From and To year boxes, and a line saying what is active. A bottle shows if it matches a picked year or the range. "Clear" resets it; it is saved with the other filters in the viewer's browser.
- **Why / context:** to see parts of the cellar by year (e.g. 2015–2019, or 1993 and 1998) without scrolling the whole list. Plain-English handoff: `handoff/notes/CW-006-cellar-vintage-filter.md`.
- **Files:** `tabs/cellar.src.html`, `build/original/cellar.html`, `handoff/CHANGELOG.md`, `handoff/notes/CW-006-cellar-vintage-filter.md` (new).
- **Limits:** no feedback-check rule for the filter yet.
- **Published:** 8eZ1U8 version 1795821220-8ab5 by the Cowork atlas session (27 Nov). This branch rebuilds the live `cellar.html` byte for byte.

## CC-005 · 2026-11-27 · 8FxjUAy9 republished: checker fixes, then My Cellar from main
- **Asked:** "yes" (republish the atlas with CC-003/CC-004), then "after the atlas is republished, git pull the latest and implement the changes here locally and republish". On the cellar data the owner chose "Load it, readable by link viewers" (prices paid and storage locations included).
- **Changed:**
  - Versions 45 and 46 (two publishes, under the 64 MB limit): the ten region pages built from `main` at fda4fd0 (CC-003 labels + CC-004 Rioja scores). index.html and wines.html were left as they were (identical apart from the publish skeleton).
  - Version 47: `main` at 854e343 (CW-005 My Cellar, CW-006 vintage filter). Published `index.html` (adds the My Cellar tab), `cellar.html` (new), and `burgundy.html`, `chablis.html`, `wines.html` (frame-write shim). The `db` capability now carries the cellar rules from `data/cellar-export.json` (`cellar`, `cellarMeta`, `cellarLog`: read `view`, write `owner`; `cellarRequests` default). `user` kept.
  - Database: wrote the 148 documents of `data/cellar-export.json` (146 `cellar` rows, `cellarMeta/sync`, one done `cellarRequests` row) with the same ids. The collections were empty before, so nothing was overwritten. `wines` was not touched.
  - Project folder synced to `main` 854e343.
- **Why / context:** publish from merged `main` (README). No conflict between this copy's CC-003/CC-004 and the Cowork copy's CW-005/CW-006: they touch different files, and every page not named above built byte for byte the same.
- **Tests:** every published file's sha256 matched the build. `check_feedback.js` on all 11 tabs at fda4fd0 passed, as did burgundy, chablis, cellar and wines at 854e343. Reading `cellarMeta/sync` at view level works.
- **Files:** `handoff/CHANGELOG.md`, `handoff/notes/2026-11-27-republish-v47.md`.
- **Limits:** the cellar data is the 27 Nov 23:30 UTC snapshot. The two artifacts' databases do not sync, so a later refresh on 8eZ1U8 doesn't show here (see CW-005's note, step 6). Anyone signed in with the link can read prices paid and storage locations (owner's choice). A write test at a lower level was not run.
- **Published:** 8FxjUAy9 Versions 45, 46 and 47 (27 Nov 2026, about 23:25–23:30 UTC).

## CC-006 · 2026-11-27 · My Cellar: critics' scores on the list, notes in a pane
- **Asked:** "for all the wines in my cellar, gather the critics rating for all of them including the most important ones and who the actual critic is if not the name sake: Robert Parker's Wine Advocate, Jeb Dunnuck, Decanter, Jancis Robinson, Vinous. For the critics scores, also include the written description and create a summary. The information by score should show on the list level and the descriptions should show in a pane when you click on the wine."
- **Changed:**
  - `tabs/cellar-critics.json` (new): for each of the 145 CellarTracker wines (`iWine`) either reviews (publication, score, reviewer, a short quote, a one-line gist) plus a summary and source links, or the reason none was found. 67 wines have 236 reviews; 78 have none.
  - `tabs/cellar.src.html`: every vintage row gets a score line, with the five named critics first (WA, JD, Dec, JR, Vin) and up to three others, then "Notes ›". Clicking it opens a side pane (a bottom sheet on phones) with the summary, the scores at a glance, and one card per review naming the reviewer. Wines with no scores say "No critics' scores found" and the pane gives the reason. New sort "Critics' top score". The foot explains the abbreviations.
  - `tabs/build.js`: embeds the JSON into the page at build time; new `--cellar` flag builds only the cellar page (the full build needs `audit/atlas.full.html`, which is not tracked).
  - Feedback checker: rule F23 and `checkCellar()`, which loads the page with a mock database built from `data/cellar-export.json`.
  - Feedback checker F12: My Cellar is a list tab, not a region, so the Old World map no longer has to link to it (the full run flagged it since CW-005).
  - `handoff/SOURCES.md` (new row), `handoff/PRIMER.md` (cellar row).
- **Why / context:** the owner wants critics' views beside the bottles they hold. Reviews were read from retailer and winery pages that quote them (wine.com for most), since the critics' own sites are paywalled. Where a source gives only the publication, the reviewer is inferred from who covered that region and vintage (for example Wine Advocate Bordeaux 2019 on: William Kelley) and the pane marks it "inferred". The page is link-shared, so only short quotes are kept, not full tasting notes. Plain-English handoff: `handoff/notes/CC-006-cellar-critics.md`.
- **Tests:** `node build/check/check_feedback.js`: F23 passes on cellar (68 of 146 rows show scores; the pane opens with a summary and cards; Escape closes it); n/a on wines. Full run on every tab (25 min): everything passes once F12 leaves out My Cellar. Playwright at 1100 px and 390 px: no horizontal scroll, no script errors.
- **Files:** `tabs/cellar-critics.json` (new), `tabs/cellar.src.html`, `tabs/build.js`, `build/original/cellar.html`, `build/check/rules.js`, `build/check/check_feedback.js`, `handoff/SOURCES.md`, `handoff/PRIMER.md`, `handoff/CHANGELOG.md`, `handoff/notes/CC-006-cellar-critics.md` (new). CC-005 (publish record, `handoff/notes/2026-11-27-republish-v47.md`) rides along in this PR.
- **Limits:** no Jancis Robinson scores (all paywalled); Decanter and Vinous reviewers are rarely named; 108 of 236 reviewer names are inferred. Missing mostly: young Inglewood and Williams Selyem bottlings, small Burgundy and Tokaji producers, wines too young to be reviewed (Monte Bello 2024–2025, 2025 futures). Scores are the latest one we found per publication; barrel scores are shown as ranges. The data is a 27 Nov snapshot and doesn't follow new bottles: a wine added later shows "No critics' scores found" until the JSON is extended.
- **Published:** 8FxjUAy9 version 48 (28 Nov 2026, about 00:25 UTC), before merge, per the owner's standing rule ("always republish the atlas after work has been done, even before merging the PR"). Only `cellar.html` changed (sha256 40219185…, matches this branch's build); index.html re-sent unchanged; db rules carried forward.

## CC-008 · 2026-11-28 · My Cellar: grape blend and % per vintage
- **Asked:** "For each of the wine in my cellar, include the grape blend and % for each of the grapes used if that's available."
- **Changed:**
  - `tabs/cellar-blends.json` (new): for each of the 145 CellarTracker wines (`iWine`), the grapes with percentages where published, a kind (`v` vintage figures, `t` producer's typical blend, `r` appellation or label rule, `g` grapes without %, `u` unknown), the source URLs and a note where sources disagree or the figures are en primeur.
  - `tabs/cellar.src.html`: a "Grapes" line on every vintage row, with the percentages, a tag for the kind and the source site; grape names join the search; one sentence in the foot explains the tags.
  - `tabs/build.js`: embeds the JSON into `#blends-data`, like the critics' file.
  - Feedback checker: rule F24 in `checkCellar()` (every row has a tagged grape line, some show %, every cellar wine has an entry).
  - `handoff/SOURCES.md` (new row), `handoff/PRIMER.md` (cellar row).
- **Why / context:** blends change by vintage (Bordeaux most of all), so figures are kept per CellarTracker wine, which is per vintage. Sources: producer sheets first (Lafite, Mouton, Haut-Brion, La Mission, Gruaud Larose, Smith Haut Lafitte, Pichon Baron, Montrose, Opus One, Ridge, Stag's Leap Wine Cellars, Musar, Perrin, Disznókő), then retailers quoting them (wine.com, BBR, Millésima and others). No percentage is estimated. Plain-English handoff: `handoff/notes/CC-008-cellar-blends.md`. Built on PR #11's branch (CC-006), so it includes the critics' scores.
- **Tests:** `node build/check/check_feedback.js cellar wines`: all pass (F24: 146 of 146 rows show grapes, 83 with %; F23 still passes). Playwright at 1100 px and 390 px: no horizontal scroll, no script errors.
- **Files:** `tabs/cellar-blends.json` (new), `tabs/cellar.src.html`, `tabs/build.js`, `build/original/cellar.html`, `build/check/rules.js`, `build/check/check_feedback.js`, `handoff/SOURCES.md`, `handoff/PRIMER.md`, `handoff/CHANGELOG.md`, `handoff/notes/CC-008-cellar-blends.md` (new).
- **Limits:** 57 wines have vintage figures, 14 a typical blend, 48 an appellation or label rule, 16 grapes without %, 10 unknown (the web-fetch limit ran out before they were checked; listed in the note). Some vintage figures come from a critic's review rather than the producer (marked in the note). En primeur 2025s and Monte Bello 2024–2025 carry the planned blend. New bottles show "Blend unknown" until the JSON gets an entry.
- **Published:** 8FxjUAy9 version 50 (28 Nov 2026, about 04:55 UTC), before merge, per the owner's standing rule. Only `cellar.html` changed (sha256 34538c7b…); index.html re-sent unchanged; db rules carried forward. The live version 49 already held a newer critics' pane (full notes in our words, links to the full reviews, earlier tastings) published by the critics' thread but not yet pushed to PR #11, so the published page is version 49's `cellar.html` with this change's edits applied on top, not this branch's build. When PR #11 gets that work, rebuilding this branch on it reproduces the live page.
## CC-009 · 2026-11-28 · My Cellar: fuller critics' notes, Jancis Robinson scores, earlier tastings
- **Asked:** "the full tasting notes for each of the critics, try to find an alternative source for jancis robinson".
- **Changed:**
  - `tabs/cellar-critics.json`:
    - Each review can now carry `n`, a full-length retelling of the critic's note in our own words (50 to 110 words, covering nose, palate, structure, finish, ageing and verdict), plus `d` (month reviewed), `dw` (drinking window) and `u` (the page where the original text can be read).
    - A new `old` list per wine holds earlier bottle tastings and barrel samples.
    - Jancis Robinson team scores (out of 20) come from Farr Vintners' wine pages, which publish them with reviewer and date. Several reviewers that were inferred are now named by the source.
    - Summaries updated where Jancis Robinson's view differs.
  - `tabs/cellar.src.html`: each card shows the drinking window, "The note, in our words", and a "Read the full note at <site> ›" link. A fold-out lists "Earlier tastings and barrel samples". New abbreviations: TWI, JA, MJ, TA, DS, WFW, WCI, RG.
- **Why / context:** the owner wanted the full tasting notes. The page is shared by link and the reviews are paid content, so the full text is not copied. Instead the note is retold in full in our own words and the card links to the original. Retailer staff reviews (wine.com's own) and Farr Vintners' house notes are left out. Plain-English handoff: `handoff/notes/CC-009-cellar-critics-notes.md`.
- **Tests:** `node build/check/check_feedback.js cellar wines`: all pass (F23 included). Playwright at 1100 px and 390 px: no horizontal scroll, no script errors, and the pane shows full notes, links and the fold-out.
- **Files:** `tabs/cellar-critics.json`, `tabs/cellar.src.html`, `build/original/cellar.html`, `handoff/SOURCES.md`, `handoff/CHANGELOG.md`, `handoff/notes/CC-009-cellar-critics-notes.md` (new).
- **Limits:**
  - **Jancis Robinson:** scores only where Farr Vintners lists the wine (mostly Bordeaux, Opus One). Her own site is paywalled.
  - **Wording:** the retold notes were written from the source pages by an automated reader and may miss nuance. The link on each card goes to the source.
  - **Not re-read:** wines whose only source was a futures list page, and 2025 futures without Farr pages, keep the short version.
- **Published:** 8FxjUAy9 version 49 (28 Nov, about 01:05 UTC) with most wines; version 51 (28 Nov, about 04:40 UTC) with all of them, built from this branch merged with PR #12 (CC-008 grape blends, live since v50) so neither drops the other. Only `cellar.html` changed; db rules carried forward.

## CC-010 · 2026-11-28 · My Cellar: vintage opens the details; grapes moved into the pane
- **Asked:** "this looks really busy with the grape blend type tag, is there way to make it less busy? Perhaps make the vintage clickable and when clicked, expands a pane that shows the detail including the grape blend and the critics review detail?"
- **Changed:** `tabs/cellar.src.html`: the Grapes line is gone from the list rows. Each vintage year is now a button ("2007 ›") that opens the side pane (a bottom sheet on phones). The pane starts with a Grapes section (one line per grape with its %, the tag, the source and any note), then a Critics heading with the critics' summary and cards as before. The score line still opens the same pane. The Close button reads "Close details"; the foot says a vintage opens the details. Checker rule F24 now checks there is no grape line on the list, every vintage opens the pane, and the pane starts with tagged grapes.
- **Why / context:** keep the list easy to scan; the detail is one click away. F23 (scores on the list) is unchanged. Handoff: `handoff/notes/CC-008-cellar-blends.md` (CC-010 section).
- **Tests:** `node build/check/check_feedback.js cellar wines`: all pass (F24: no grape lines on the list; 146 of 146 vintages open the pane; 12 of 12 panes tried show % and a tag. F23 passes). Playwright at 1100 px and 390 px, light and dark: no horizontal scroll, no script errors.
- **Files:** `tabs/cellar.src.html`, `build/original/cellar.html`, `build/check/rules.js`, `build/check/check_feedback.js`, `handoff/CHANGELOG.md`, `handoff/notes/CC-008-cellar-blends.md`.
- **Limits:** none new.
- **Published:** 8FxjUAy9 version 52 (28 Nov 2026, about 04:55 UTC), built from this branch on top of version 51 (CC-009 merged in); only `cellar.html` changed (sha256 8bb2befd3e45…).

## CC-011 · 2026-11-28 · My Cellar: La Gravette 2019 corrected to 100% Merlot; typical blends rechecked
- **Asked:** "pretty sure 2019 la gravette is 100% merlot"
- **Changed:** `tabs/cellar-blends.json` only. La Gravette de Certan 2019 (iWine 4033517) was the producer's typical blend (Merlot 65, Cabernet Franc 30, Cabernet Sauvignon 5); it is now vintage figures, Merlot 100%, from JJ Buckley's page quoting Jane Anson, Vinous and Wine Advocate (all the Cabernet Franc went into Vieux Château Certan). While rechecking the other typical rows, La Conseillante 2006 (iWine 359453) changed from typical 70/25/5 Malbec to vintage figures, Merlot 85, Cabernet Franc 15 (Joanna Simon, World of Fine Wine).
- **Why / context:** a typical blend can be wrong for a given year. Rechecked with no vintage figures found, so they stay typical: Latour 1993, López de Heredia Tondonia Blanco 2011, Rayas La Pialade 2020 (same 80/15/5, not labelled for 2020). Not rechecked: Beaucastel x3, Young Inglewood Cabernet Franc x3, Gouges Pinot Blanc, Capezzana, Cibonne.
- **Tests:** `node build/check/check_feedback.js cellar wines`: all pass.
- **Files:** `tabs/cellar-blends.json`, `build/original/cellar.html`, `handoff/CHANGELOG.md`, `handoff/notes/CC-008-cellar-blends.md`.
- **Coverage now:** 59 vintage, 12 typical, 48 rule, 16 grapes only, 10 unknown.
- **Published:** 8FxjUAy9 version 53 (28 Nov 2026), built from this branch on top of version 52; only `cellar.html` changed (sha256 6b68ed833d69…).

## CC-012 · 2026-11-28 · My Cellar: no "None of the five" chip

- **Asked:** "when there is no top 5 critics scores, just don't show any instead of stating none of the five. Do leave the top 5 highlighted as you already have."
- **Changed:** the score line no longer adds a dashed "None of the five" chip when none of Wine Advocate, Jeb Dunnuck, Decanter, Jancis Robinson or Vinous scored the wine; it shows only the other critics' chips and "Notes ›". The five named critics keep their highlighted chips.
- **Tests:** new checker rule F26 (no placeholder chip; the five stay highlighted). `node build/check/check_feedback.js cellar wines` passes: 64 rows highlight the five, 5 rows show only other critics with no placeholder.
- **Files:** `tabs/cellar.src.html` (one line in `critLine()`), `build/original/cellar.html`, `build/check/rules.js` (F26), `build/check/check_feedback.js` (F26 in `checkCellar()`), `handoff/CHANGELOG.md`, `handoff/notes/CC-012-cellar-no-placeholder.md` (new).
- **Published:** see the PR.

## CC-013 · 2026-11-28 · My Cellar: grouped by producer, with a three-way view selector

- **Asked:** "Right now, it's showing Cuvee > Vintage. It should be Chateau/Producer > Cuvee > Vintage. I also want a second view that shows Chateau/Producer > Vintage > Cuvee. Build a selector for the two different views", then "keep the current view for the 3rd view available in the view selector."
- **Changed:** a "Group" selector above the list with three views. **Producer › Cuvée › Vintage** (the new default): one card per producer (CellarTracker's producer field) with its bottle total, then a section per cuvée (the wine name with the producer's name taken off the front; the whole name when nothing is left, e.g. Château Lafite Rothschild) and its vintages as rows. **Producer › Vintage › Cuvée**: one card per producer, a section per vintage, and the cuvées of that vintage as rows (the cuvée name is the clickable lead). **Cuvée › Vintage**: the earlier one-card-per-wine list, unchanged. Every row keeps what it showed before: the clickable lead opening the pane (grapes, then critics' notes), bottles, location, drink window, Paid, Market with ± vs paid, CellarTracker and Wine-Searcher links, and the score chips with the five named critics highlighted (no "None of the five" chip). Sort applies at each level; vintages run oldest first (youngest first with "Youngest vintage first"). "Wine A–Z" is now "Name A–Z". The choice is remembered with the other filters. The count line reads "N producers · M wines".
- **How:** the per-row markup moved out of `render()` into `vinRows(r, lead)` (same code, lead = year or cuvée); `prodOf()` and `cuvName()` pick the producer and cuvée; `render()` groups by the selected view.
- **Tests:** new checker rule F27 (three views, default Producer › Cuvée › Vintage, every view shows all 146 rows with vintage button, market price and score line; 65 producers / 106 cuvées; choice remembered). `node build/check/check_feedback.js cellar`: F23, F24, F26, F27 pass; F25 fails only because CC-007's market data is still being filled (6 rows without an entry at the time of the run), which is that thread's open work.
- **Files:** `tabs/cellar.src.html` (CSS block "grouped by producer", `#viewbar` markup, lede, `vinRows()`, `prodOf()`, `cuvName()`, `render()`), `build/original/cellar.html`, `build/check/rules.js` (F27), `build/check/check_feedback.js` (F27 in `checkCellar()`), `handoff/CHANGELOG.md`, `handoff/notes/CC-013-cellar-by-producer.md` (new).
- **Built on:** branch `claude/project-thread-6j5z5o` (CC-007 market prices, 1f88cd5), so both ship together.
- **Published:** see the PR.

## CC-007 · 2026-11-28 · My Cellar: market price per vintage; Paid and Market value in $K
- **Asked:** "research the average market price for every wine"; then "don't use vivino, use general google search and find the median", "use average and median to triangulate the most reasonable price", and "just show these in $1000s so $17.8K and $28.7K".
- **Changed:** each vintage row shows "Market ~$X" beside Paid, with +/−% vs paid and a dated note; rows with no data say why. New "Market value" tile. Paid and Market value tiles show $K with one decimal, exact figure on hover. Data in `data/cellar-market.json`, bundled by `tabs/build.js`.
- **Why / context:** see `handoff/notes/CC-007-cellar-market-prices.md` for the method (Google listings median vs Wine-Searcher average, 25% rule, checked by hand).
- **Tests:** `node build/check/check_feedback.js cellar --dir <build_rel out>`: all pass (F25: 136 priced, 10 marked none; F28 $K tiles).
- **Files:** `tabs/cellar.src.html`, `tabs/build.js`, `data/cellar-market.json` (new), `build/original/cellar.html`, `build/check/rules.js`, `build/check/check_feedback.js`, `handoff/CHANGELOG.md`, `handoff/SOURCES.md`, `handoff/PRIMER.md`, `handoff/notes/CC-007-cellar-market-prices.md` (new).
- **Limits:** 10 rows have no price; prices are a 27–28 Nov 2026 snapshot; Wine-Searcher could not be read directly (bot check), so its averages come through Google.
- **Published:** 8FxjUAy9 version 56 (28 Nov 2026, about 05:15 UTC), built from this branch on top of CC-013 (v55); only `cellar.html` changed (sha256 b0c831da2b9a…).

## CC-015 · 2026-11-28 · My Cellar: collapsible groups in every view

- **Asked:** "allow the producer, cuvee and vintage to be collapsible in all the views if they are not the lowest level, so for cuvee > vintage, the vintage should not be collapsible and for producer > vintage > cuvee, cuvee should not be collapsible."
- **Changed:** every grouping level above the rows now folds with a chevron (click the chevron, the name or anywhere on the header). Producer › Cuvée › Vintage: producer cards and cuvée sections fold. Producer › Vintage › Cuvée: producer cards and vintage sections fold. Cuvée › Vintage: wine cards fold. The rows (vintages, or cuvées in the vintage-first view) never fold. Headers keep their bottle counts while folded. "Expand all" opens everything in the current view; "Collapse all" folds the top-level cards. Folds are remembered per view for the session; groups start open.
- **How:** `foldable(box, head, title, body, key, label)` in `tabs/cellar.src.html` moves the heading's text into a `button.fold` (aria-expanded, aria-controls) and hides the body (`.fbody`). Fold state lives in sessionStorage `cellar-fold`, keyed `<view>|p:<producer>`, `|c:<producer>|<wine>`, `|y:<producer>|<year>`, `|w:<wine>`. Producer-card contents now sit in a wrapper div so they can hide together.
- **Tests:** new checker rule F30 (every card and section above the rows folds in all three views, rows never fold, folding hides and shows the right rows, folds survive a re-render, Expand/Collapse all work). `node build/check/check_feedback.js cellar`: all 9 rules pass (F00, F19, F23-F28, F30).
- **Files:** `tabs/cellar.src.html` (CSS "collapsible groups", Expand/Collapse buttons in `#viewbar`, `foldable()`, `render()`), `build/original/cellar.html`, `build/check/rules.js` (F30), `build/check/check_feedback.js` (F30 in `checkCellar()`), `handoff/CHANGELOG.md`, `handoff/notes/CC-015-cellar-collapsible.md` (new).
- **Built on:** `claude/project-thread-6j5z5o` at 6f4322f (CC-007 final, live v56). CC-014 and F29 are the top-tabs thread's (branch `claude/project-thread-hapfu6`).
- **Published:** see the PR.

## CC-016 · 2026-11-28 · My Cellar: CT and WS links pinned on each row

- **Asked:** "abbreviate CT and WS and make sure that their position is fixed in pace, meaning they won't wrap around like it's doing right now."
- **Changed:** the CellarTracker and Wine-Searcher buttons now read **CT ↗** and **WS ↗** (full names on hover and for screen readers). They always sit at the right end of the market-price line; a long market note now wraps within its own space instead of pushing the links onto a line of their own. They keep the accent-coloured link style with an arrow, so "WS" (Wine-Searcher) can't be confused with the grey "WS" Wine Spectator score chip. The footnote explains CT and WS.
- **Tests:** new checker rule F31 (labels CT/WS with full names as title/label, links on the market line on every row at the same distance from the row edge, no wrapping at 1100 px and 390 px). `node build/check/check_feedback.js cellar`: all 10 rules pass.
- **Files:** `tabs/cellar.src.html` (`.vin.sub2`, `.acts`, `.lk .xa` CSS; link labels in `vinRows()`; footnote), `build/original/cellar.html`, `build/check/rules.js` (F31), `build/check/check_feedback.js` (F31 in `checkCellar()`), `handoff/CHANGELOG.md`, `handoff/notes/CC-016-cellar-ct-ws.md` (new).
- **Built on:** main b771c11. CC-014 / F29 are the top-tabs thread's (branch `claude/project-thread-hapfu6`); it does not touch the cellar page.

## CC-014 · 2026-11-28 · Top bar: only Old World, My Cellar and Wines to Try; region tabs open from the Old World pane

- **Asked:** "reorganize the tabs so that the top tabs are only old world, my cellar and wines to try. There might be other tabs in the future, but should be those 3 for now. The other tabs should be via navigation via the region pane. The region pane should be broken out by two groups - those have dedicated tabs and that don't. Within each group, still group by country. For each of the entry that has a tab, clicking on the tab should direct directly to that tab, clicking on the name will zoom in and open up the pane like it does right now."
- **Changed:**
  - **Top bar** (`build/build_rel.py`, new "Top-bar block" after the My Cellar block): `TOP=['oldworld','cellar','wines']`. Every other top-bar button is removed; the region tabs stay in `PAGES`/`TITLE`, so `#tab=` links, `#place=` links, saved tabs and links between pages still open them. While a region tab is open, the Old World button stays selected and reads "Old World › Burgundy" (a `#crumb` span); clicking it goes back to the map. Arrow keys move between the three top tabs. The default and unknown-tab fallback is now Old World (was Burgundy). The shell exposes `window.__hasTab(t)`.
  - **Old World region pane** (`build/oldworld/page.js`, `page.html`): two groups, "With their own tab" (France 7: Chablis, Burgundy, Jura, Northern Rhône, Southern Rhône, Loire Valley, Bordeaux; Spain 1: Rioja; Italy 1: Piedmont) then "On this map only" (France 11, Spain 14, Italy 19), each grouped by country with folding sections as before. In the first group the name does what it did (zoom to the region, open its overview), and a "TAB ↗" button beside it opens the region's tab directly. `tabExists()` asks the shell's `__hasTab` (falls back to the nav buttons, for the checker's stand-in shell). Folded sections are remembered under a new key `ow-nav-collapsed2` (group:country). `TABNAME` gained nrhone, srhone, piedmont, rioja and moved up so the pane can use it.
  - **Checker:** new rule F29 (top bar is exactly the three; pane groups own-tab then map-only; every non-top tab reachable from a TAB button; the name opens the overview and stays on Old World; the TAB button opens the tab and the top bar reads Old World › region). F19 now wants a nav button only for `TOP` tabs and fails a region tab that gets one back.
- **Why / context:** the top bar had twelve tabs and overflowed. Back buttons inside region pages (`build/backnav.js`) are untouched; they move within a page and never used the top bar.
- **Tests:** `node build/check/check_feedback.js --dir <build>`: all 12 tabs pass (oldworld 12 rules incl. F29, burgundy 12, chablis 12, bordeaux 20, nrhone 19, srhone 19, loire 20, jura 20, piedmont 20, rioja 19, cellar 7, wines 2). Playwright by hand: name click opens the Burgundy pane on Old World; TAB ↗ opens Burgundy with "Old World › Burgundy"; Old World returns to the map with Burgundy still selected; Rioja and Piedmont open from Spain/Italy.
- **Files:** `build/build_rel.py`, `build/oldworld/page.js`, `build/oldworld/page.html`, `build/check/rules.js` (F19 text, F29), `build/check/check_feedback.js` (TOPBAR, F19, F29 in `checkOverview()`), `handoff/PRIMER.md`, `handoff/CHANGELOG.md`, `handoff/notes/CC-014-top-tabs.md` (new).
- **Adding a future tab:** a region tab needs only `PAGES`/`TITLE` in `build_rel.py` and a `tab:` key on its region in `build/oldworld/regions*.js`; the Top-bar block strips any button its block adds. A tab that should sit on the top bar goes into `TOP`.
- **Published:** 8FxjUAy9 version 60 (28 Nov 2026, about 05:40 UTC): only `index.html` (sha256 7c7d95d28194…) and `oldworld.html` (sha256 a71b355c0f42…), built from this branch; `cellar.html` and every region page left as published (cellar = v59 from CC-017). Live `oldworld.html` before this matched main's build. Owner confirmed the publish on the thread card.

## CC-018 · 2026-11-28 · Opened region tabs join the top bar, closable; the three base tabs stay fixed

- **Asked:** "when you open the tab, actually include that tab on the top banner but allow the user to close it if they choose to. The instance should always initialize with only 3 tabs.", then "users should not have the ability to close the main three tabs (old world, my cellar and wines to try)", then "any new tabs that are opened should be between old world and my cellar".
- **Changed:** `build/build_rel.py` Top-bar block. Opening a region tab (TAB ↗ in the Old World pane, the pane's "Open the … tab" button, a link from another page, or a `#tab=` link) adds a tab for it to the top bar, between Old World and My Cellar (newest last), selected, with a × close button (`span.dtab#d-<key>` holding `button[role=tab]#t-<key>` and `button.tx[data-close]`). Closing it removes the tab and its frame; if it was the open tab, the atlas goes back to Old World. Old World, My Cellar and Wines to Try have no ×. The "Old World › region" crumb from CC-014 is gone (the opened tab replaces it). A fresh load always starts with only the three: a saved region tab in localStorage is not restored (an explicit `#tab=<region>` link still opens that region, as its own tab). Arrow keys move across whatever tabs are on the bar.
- **Tests:** checker F29 extended: the opened tab is selected and sits between Old World and My Cellar, it has a close button, the base three have none, closing returns to the three on Old World, and a fresh load with a saved region tab shows only the three. Playwright by hand: open Burgundy then Bordeaux → Old World, Burgundy, Bordeaux, My Cellar, Wines to Try; close the current one → Old World; reload → three tabs.
- **Files:** `build/build_rel.py`, `build/check/check_feedback.js`, `build/check/rules.js`, `handoff/CHANGELOG.md`, `handoff/notes/CC-014-top-tabs.md` (CC-018 section).
- **Published:** 8FxjUAy9 version 62 (28 Nov 2026, about 05:50 UTC): only `index.html` (sha256 6630bd69065b…), built from this branch merged with main c4cd317; everything else left as published (cellar.html = v61 from CC-017). Owner confirmed on the thread card.

## CC-017 · 2026-11-28 · My Cellar: summary tiles that never spill, in even rows

- **Asked:** "make sure the words never spill out of the chip regardless of the size and move the 214 of 230 bottles priced to a text that shows up when hovering over the chip so it doesn't take up as much space", then "when you wrap the chips, make sure they are always symmetrical, meaning it's always a 1x6, 2x3 or 3x2."
- **Changed:** the six summary tiles (Bottles, In cellar, Pending, Wines, Paid, Market value) now sit in a grid that is always even: one row of six when the page is at least 744 px wide, two rows of three from 384 px, three rows of two below that. Each tile's figure scales with the tile's width (24 px down to 15 px), labels wrap inside the tile, and the tile clips anything else, so "$17.8K" and "$36.5K" no longer run past the edge. "214 of 230 bottles priced" is no longer printed on the Market value tile; hovering (or focusing) the tile shows "$36,548 · 214 of 230 bottles priced; the rest are not counted".
- **Tests:** new checker rule F32 (no spill at 11 widths from 1400 to 320 px; rows always 1x6, 2x3 or 3x2; the priced note only in the hover title). `node build/check/check_feedback.js cellar`: all 11 rules pass.
- **Files:** `tabs/cellar.src.html` (`.stats` / `.stat` CSS, Market value tile in `stats()`), `build/original/cellar.html`, `build/check/rules.js` (F32), `build/check/check_feedback.js` (F32 in `checkCellar()`), `handoff/CHANGELOG.md`, `handoff/notes/CC-017-cellar-tiles.md` (new).
- **Built on:** main 182f87a.
- **Follow-up (same PR):** "for this hover text, show how many of the bottles are priced": the Paid tile's hover now reads "$17,781 · 133 of 230 bottles priced; the rest are not counted" (bottles with a price paid in CellarTracker), and F32 checks it too.
- **Published:** see the PR.

## CW-007 · 2026-11-28 · My Cellar for everyone with the link; no blank notch bar in tab pages on iPhone
- **Asked:** made in the Cowork atlas session (the owner's exact words are in that chat, not here). The code comments give the aims: anyone with the link sees the full cellar, and no blank notch bar over the tab pages on iPhone.
- **Changed:**
  - `tabs/cellar.src.html`: a saved copy of the cellar (`const SNAP`, filled at build time) is shown at once and whenever the database is missing, fails or returns no rows; signed-in viewers who can read the database get the live rows in its place. Before, signed-out visitors waited 10 s for an empty page.
  - `tabs/build.js`: pastes `data/cellar-export.json` into SNAP (`rows` = cellar data plus id, `meta` = `cellarMeta/sync`, `logs` = `cellarLog`). The shared shim now hides the page's own notch guard when the page is inside the tab bar (iOS reports the safe-area insets to frames too, so the guard drew a blank bar).
  - `PRIMER.md`: the saved copy in the cellar row.
- **Why / context:** the atlas is shared by link (owner's choice), so signed-out visitors saw an empty My Cellar; the band was a layout bug. Plain-English handoff: `handoff/notes/CW-007-cellar-saved-copy.md`.
- **Files:** `tabs/cellar.src.html`, `tabs/build.js`, `build/original/{burgundy,chablis,wines,cellar}.html`, `handoff/PRIMER.md`, `handoff/CHANGELOG.md`, `handoff/notes/CW-007-cellar-saved-copy.md` (new).
- **Limits:** refresh `data/cellar-export.json` and rebuild whenever the cellar is refreshed from CellarTracker, or signed-out visitors see an older copy. No checker rule for either change yet.
- **Published:** 8eZ1U8 version 1795847017-ae53 by the Cowork atlas session (28 Nov). This branch rebuilds the live burgundy, chablis, wines and cellar pages byte for byte; index.html and every other page are unchanged from `main` e5be145.

## CC-019 · 2026-11-28 · My Cellar: typical blends rechecked; 8 of the 10 unknown blends filled
- **Asked:** "resume the work". The open item was rechecking the cellar rows that showed only the producer's typical blend (after the owner's La Gravette 2019 catch, CC-011), and filling the wines still marked "Blend unknown".
- **Changed:** `tabs/cellar-blends.json` only (data, no code).
  - Typical → vintage figures: Beaucastel 1989, 1990, 1993 (the estate's own sheet for each vintage; all three give the same split, which the note says); Gouges La Perrière Blanc 2014 (Pinot Blanc 100%, two 2014 listings); Clos Cibonne Vignettes 2024 (Tibouren 90, Grenache 10, SommSelect's 2024 listing).
  - Still typical (no vintage figures found): Young Inglewood Cabernet Franc 2018/2019/2022 (the producer says 100% Cabernet Franc but not per vintage), Capezzana Vin Santo 2012 (2013 and 2017 name Trebbiano and San Colombano, no %), Latour 1993, Tondonia Blanco 2011, La Pialade 2020.
  - Unknown → typical: Alta Alella Dolç Mataró 2022 (the 2023 is solely Mataró); Château-Grillet Côtes du Rhône 2022 and 2024 (Decanter gives 100% Viognier for 2023).
  - Unknown → grapes, no %: Alta Alella Dolç de Neu (Xarel·lo, 2020 listing), Viñas de Garza El Sombrero (grapes listed for 2009 and 2011), Luigi Giusti Visciola (Lacrima with sour cherries, non-vintage), Château Pajzos 1993 (Furmint), La Spinetta Timorasso 2024 (Timorasso, importer's sheet).
  - Still unknown: Young Inglewood Vin Clair 2024 (nothing published), L'Autin Timorasso El Bertu 2021 (the one retailer page refused the fetch).
- **Coverage now:** 64 vintage, 10 typical, 48 rule, 21 grapes only, 2 unknown (was 59/12/48/16/10).
- **Tests:** `node build/check/check_feedback.js cellar wines`: all pass (cellar 11 of 11).
- **Files:** `tabs/cellar-blends.json`, `build/original/cellar.html`, `handoff/CHANGELOG.md`, `handoff/notes/CC-008-cellar-blends.md`.
- **Published:** 8FxjUAy9 version 63 (28 Nov 2026), built from main 83d7460 plus this change: `cellar.html` (sha256 66ed0fe0cb20…) and, because main's CW-007 was merged but not yet live, `burgundy.html`, `chablis.html`, `wines.html` from main. Every other page is left as published.

## CC-020 · 2026-11-28 · GitHub Pages deployment workflow

- **Asked:** "permanently hosted url via github pages"
- **Changed:** added `.github/workflows/pages.yml` to build all 13 pages into `_site/` with `python3 -I build/build_rel.py _site` (plus `.nojekyll`) and deploy them to GitHub Pages on every push to `main` or manual dispatch (`workflow_dispatch`).
- **Why / context:** keeps built HTML out of git history while publishing a permanently hosted static copy at `https://jingweizhang0302.github.io/Wine-Atlas/`. All inter-page links and iframe paths are relative, so the site works under the `/Wine-Atlas/` subpath without code changes.
- **Files:** `.github/workflows/pages.yml`, `handoff/CHANGELOG.md`.
- **Limits:** requires GitHub Pages to be enabled in repository Settings → Pages with Source set to "GitHub Actions". Outside `claude.ai`, My Cellar renders from its embedded saved snapshot (`CW-007`), and Wines to Try / live database sync are unavailable without the artifact database runtime.
- **Published:** pending merge and GitHub Pages activation.

## CC-021 · 2026-11-28 · Wines to Try: Private GitHub Gist sync and 15 preloaded wines outside claude.ai

- **Asked:** "go with option 3 with a private gist so the app doesn't refresh every single time and after that, preload the 15 wines"
- **Changed:**
  - `build/gist_db.js` (injected into `index.html` by `build/build_rel.py`, with `tabs/seed.json` embedded): activates only when `window.claude` is absent (e.g. on GitHub Pages; completely inert inside `claude.ai` and in the feedback checker's mock db). Exposes a `window.claude` `db`/`user` fallback backed by a private GitHub Gist (`wine-atlas-wines.json`), preloaded immediately with all 15 wines from `tabs/seed.json` in read-only mode. Connecting a GitHub token (`gist` scope) auto-discovers an existing `wine-atlas-wines.json` private Gist across devices or creates a new private Gist (`public: false`) preloaded with the 15 wines. Writes (`add`, `set`, `update`, `delete`) apply optimistically with a serialized `PATCH /gists/:id` queue and automatic rollback on failure, and sync live across Wines to Try and Burgundy/Chablis atlas stars with no repo commits or Pages rebuilds. Non-`wines` collections return empty so My Cellar renders its embedded `SNAP` snapshot immediately.
  - `build/wines_gist.js` (injected into `wines.html` by `build/build_rel.py`): adds a compact Private Gist sync bar above the add form (status, one-click GitHub token link, optional Gist ID, Sync now, Disconnect; hidden inside `claude.ai`).
- **Why / context:** GitHub Pages is static hosting; storing the list in a private GitHub Gist keeps edits private, instant (no Pages rebuilds), synced across devices via a browser-stored `gist`-only PAT, and shares the same `window.claude` contract with Burgundy/Chablis stars without modifying `build/original/`.
- **Files:** `build/gist_db.js`, `build/wines_gist.js`, `build/build_rel.py`, `handoff/CHANGELOG.md`.
- **Limits:** requires pasting a GitHub token with `gist` scope once per browser/device to unlock writes. Adding a new wine on GitHub Pages does not automatically trigger Claude research (shows "Details pending" until researched).
- **Published:** pending PR merge (auto-deploys to GitHub Pages via `.github/workflows/pages.yml`).

## CW-008 · 2026-11-28 · Wines to Try kept in sync with the private GitHub Gist from claude.ai
- **Asked:** "how do I make it so that if I enter any wine here for the wines to try page, it'll also show up in the github hosted website and update the github gist?", then "try option 2" (automatic, through a GitHub connector), then "ensure gist and claude app wines to try database is in sync. Yes, compare them first and build the function."
- **Changed:**
  - Compared first: the Gist `wine-atlas-wines.json` and the 8eZ1U8 `wines` collection held the same 15 wines (byte for byte `tabs/seed.json`).
  - `build/gist_sync.js` (tab shell): for the owner, through the "GitHub Gists" connector (`list_gists`, `get_gist`, `update_gist`), compares the atlas list, the Gist and the last synced list; writes atlas changes to the Gist when GitHub is unchanged; otherwise offers "Use GitHub list" / "Use atlas list". The Gist id is found at run time, never stored in the page.
  - `build/wines_gist_sync.js` (Wines to Try): the owner's sync bar above the add form, with the differences and a confirm step.
  - `build/build_rel.py` injects both; `build/check/gisttest.js` tests them with mocks (19 checks).
  - The artifact declares `mcp` for "GitHub Gists" with those three tools.
- **Why / context:** claude.ai pages cannot reach GitHub directly; the owner's connector does, with the owner's sign-in. Plain-English handoff: `handoff/notes/CW-008-wines-gist-sync.md`.
- **Files:** `build/gist_sync.js` (new), `build/wines_gist_sync.js` (new), `build/build_rel.py`, `build/check/gisttest.js` (new), `handoff/PRIMER.md`, `handoff/SOURCES.md`, `handoff/CHANGELOG.md`, `handoff/notes/CW-008-wines-gist-sync.md` (new).
- **Limits:** GitHub-side edits reach the atlas only when the owner opens it (or presses "Check GitHub") and confirms. The last-sync marker is per browser. No feedback-check rule yet.
- **Published:** see the PR (8eZ1U8 needs the `mcp` declaration first).

## CW-009 · 2026-11-28 · Wines to Try: "Save note" and "Remove" readable
- **Asked:** "update the buttons so that remove and save a note are easier to read" (screenshot of a wine card in dark mode).
- **Changed:** `tabs/wines.src.html`: the outlined buttons (Save note, Remove, Yes remove, Keep, Clear) get their own dark-theme selectors, so the rule that darkens the pink button's text no longer reaches them; they now have `--ink` text on a `--panel-2` fill with an `--ink-3` border, and the accent colour on hover and keyboard focus. Measured: dark mode text rgb(241,236,238) on rgb(42,36,40), was rgb(27,18,21) on the dark panel.
- **Why / context:** `:root[data-theme="dark"] .btn` is more specific than `.btn.ghost`. Plain-English handoff: `handoff/notes/CW-009-wines-readable-buttons.md`.
- **Files:** `tabs/wines.src.html`, `build/original/wines.html`, `handoff/CHANGELOG.md`, `handoff/notes/CW-009-wines-readable-buttons.md` (new).
- **Limits:** no checker rule for contrast.
- **Published:** 8eZ1U8 version 1795890229-8220 (wines.html only).

## CW-010 · 2026-11-28 · My Cellar kept in the private Gist like Wines to Try; baked copy removed
- **Asked:** "can you build the my cellar into a similar data structure as wines to try as opposed to a snapshot?" The owner then picked "Gist, no baked copy".
- **Changed:**
  - `build/gist_sync.js`: when the owner has the atlas open on claude.ai, it watches `cellar`, `cellarMeta` and `cellarLog` and writes them to the Gist file `wine-atlas-cellar.json` (`{cellar:{id:data}, cellarMeta:{...}, cellarLog:{...}}`, pretty-printed, keys sorted) about 1.5 s after any change, only when it differs from the Gist. One way: the atlas database is the cellar's only source. It never writes an empty cellar.
  - `build/wines_gist_sync.js`: the owner's bar adds "· My Cellar copied to the Gist (N rows)", or the error.
  - `build/gist_db.js` (GitHub Pages copy): reads `wine-atlas-cellar.json` with the wines file and serves the three cellar collections read-only; not connected → `not_granted`. Writes still touch only the wines file.
  - `tabs/cellar.src.html`, `tabs/build.js`: the CW-007 `SNAP` saved copy is gone. With no data the page says why: on GitHub "Connect your private Gist (on the Wines to Try tab) to see the cellar here.", on claude.ai signed out "Sign in to claude.ai to see the cellar." `cellar.html` 422,910 → 362,256 bytes.
- **Why / context:** the owner wanted the cellar to live as data, not a copy frozen into the page, and the GitHub site to show it. Plain-English handoff: `handoff/notes/CW-010-cellar-gist.md`.
- **Files:** `build/gist_sync.js`, `build/wines_gist_sync.js`, `build/gist_db.js`, `build/check/gisttest.js`, `tabs/cellar.src.html`, `tabs/build.js`, `build/original/cellar.html`, `handoff/PRIMER.md`, `handoff/SOURCES.md`, `handoff/CHANGELOG.md`, `handoff/notes/CW-010-cellar-gist.md` (new).
- **Limits:** the Gist copy updates only while the owner has the atlas open on claude.ai; GitHub-side cellar edits are not possible (read-only). Visitors to the public claude.ai link who are not signed in no longer see the cellar (owner's choice).
- **Published:** 8eZ1U8 version 1795898962-9f46 (index.html, wines.html, cellar.html).

## CW-011 · 2026-11-28 · My Cellar: note on where the list comes from and when it was read
- **Asked:** "On the my cellar page, also include a note on that it's pulling from the gist and when it was pulled"
- **Changed:** a second small line under "Last updated from CellarTracker" (`#src`):
  - GitHub Pages: "Pulled from your private GitHub Gist (wine-atlas-cellar.json) · <date, time>", the time this browser last read the Gist (`build/gist_db.js`: `cellarPulledAt`, kept in localStorage `wine-atlas-cellar-pulled-at` with the cached cellar; new `__gistDb.cellarInfo()` and `__gistDb.onCellar()`).
  - claude.ai, owner: "Live from the atlas database · copied to your private GitHub Gist <date, time>" (`build/gist_sync.js`: `S.cellar.at`, set whenever the Gist copy is confirmed equal or written). Other viewers: "Live from the atlas database". Hidden when the cellar cannot be shown.
- **Why / context:** the owner wanted the page to say the cellar comes from the Gist and when it was pulled.
- **Files:** `tabs/cellar.src.html`, `build/original/cellar.html`, `build/gist_db.js`, `build/gist_sync.js`, `build/check/gisttest.js` (30 checks), `handoff/PRIMER.md`, `handoff/CHANGELOG.md`, `handoff/notes/CW-011-cellar-source-note.md` (new).
- **Limits:** the GitHub time is when the page read the Gist (on load, connect, or refocus after 30 s), not when the atlas last wrote it.
- **Published:** 8eZ1U8 version 1795900317-8dad (index.html, cellar.html).

## CC-022 · 2026-11-28 · Full-repo bug fixes, dark-theme contrast, sync race protection & repo hygiene

- **Asked:** "Review the full repo, check for additional bugs, look for areas for optimization, refactor where needed, propose all changes and build a regression testing plan"
- **Changed:**
  - `build/gist_sync.js`, `build/gist_db.js` (B1, B4): snapshot `local` before `writeRemote()` and re-check dirty state after `busy` clears so concurrent edits during an in-flight `update_gist` never get skipped or misclassified as `"github-newer"`; use `db.doc("wines/" + id)` with fallback, ignore `s.metadata.fromCache` snapshots, clear cached `gistId` on write `tool_error`, paginate `/gists` up to 5 pages in `gist_db.js`, expose `collection("wines").doc(id)`, add `visibilitychange` auto-pull, and remove duplicate post-save `emitDocs`.
  - `tabs/cellar.src.html` (B6): add `--bad` dark-mode token and use `var(--ok)` / `var(--bad)` on `.mk .dl` for WCAG AA dark-mode contrast; guard external `a.href` links with `https?://` check. (B2/B10, which kept the baked `SNAP` copy's meta and log, were dropped when merging `main`: CW-010 removed that copy, so the page reads only the live database or the Gist.)
  - `tabs/wines.src.html` (B6): scope dark primary text to `.btn:not(.ghost)` so `.btn.ghost:hover` and `.btn.ghost:focus-visible` turn `--accent` pink in both `prefers-color-scheme: dark` and `data-theme="dark"`, with `--panel` fill inside `.mine`.
  - `tabs/build.js`, `tabs/shell.html`, `build/basemap/osm_addon.js`, `build/build_rel.py` (B3, B7, B8): unsubscribe parent `db` `onSnapshot` listeners on child `pagehide`, revoke Worker Blob URLs and terminate `OffscreenCanvas` workers on `pagehide` when region tabs close, clear `#loading` reliably across fast tab switches, add `role="presentation"` / `tabIndex = -1` on dynamic `.dtab` wrappers, and add fail-loudly assertions to `build_rel.py`.
  - `build/{bordeaux,jura,loire,rhone,piedmont,rioja}/page.js`, `build/loire/build.py`, `build/loire/mkpage.py` (B5, B6, B8): preserve active appellation `ctxApp(S.sel)` in `placeNow()` (and restore it in `__openPlace` on Piedmont/Rioja), use dark-aware `PALD` swatches in `legend()` + `reTheme()`, and stop `loire/build.py` from mutating tracked files on read-only builds.
  - `cellartracker/cellartracker-helper.js` (B9): surface explicit HTTP 429 rate-limit errors on `POST`, enforce integer `qty`, and validate custom `o.ids` against delivered bottles.
  - Repo hygiene (O2, B10): remove 10.86 MB of unused pre-v36 / scratch / `.bak` files (`osm_rhone.js`, `rh_data.js`, `split/mut/*`, `*.bak`, obsolete `build/build.py` & `build/basemap/build.py`), ignore `/_site/`, and update `README.md` / `PRIMER.md`.
- **Why / context:** Phase 1 of the approved full-repository audit and regression plan (`CC-022`–`CC-025`).
- **Files:** `build/gist_sync.js`, `build/gist_db.js`, `tabs/cellar.src.html`, `tabs/wines.src.html`, `tabs/shell.html`, `tabs/build.js`, `build/original/{index,burgundy,chablis,wines,cellar}.html`, `build/basemap/osm_addon.js`, `build/build_rel.py`, `build/{bordeaux,jura,loire,rhone,piedmont,rioja}/page.js`, `build/loire/{build,mkpage}.py`, `cellartracker/cellartracker-helper.js`, `.gitignore`, `README.md`, `handoff/PRIMER.md`, `handoff/CHANGELOG.md`, plus 12 removed dead files.
- **Limits:** automated regression checks for these fixes land in `CC-023` (PR 2). Merged with `main` after CW-010/CW-011: the cellar page keeps their live-only design, and `build/gist_sync.js` runs both `scheduleIfDirty()` and `cellarSync()` when a check ends; the cached-snapshot guard also covers the cellar collections.
- **Published:** deploys to GitHub Pages on merge to `main`.

## CW-012 · 2026-11-28 · GitHub Pages: the shell page fits phones
- **Asked:** "When opening the website, the page doesn't adjust to mobile like the artifact does. Please make it so that it adjusts."
- **Changed:** `.github/workflows/pages.yml` gets a step after the build that wraps `_site/index.html` in `<!doctype html>` and a head with `<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">` (only if it has no doctype yet).
- **Why / context:** `build_rel.py` writes the shell page as page content starting at `<title>`, the form claude.ai's artifact publish expects (it adds its own skeleton). GitHub Pages serves the file as is, so phones laid it out at 980 px in quirks mode and shrank everything. The 12 tab pages already carry a doctype and viewport (`tabs/build.js` and the region builds). The build output is left unwrapped so artifact publishing is unchanged.
- **Files:** `.github/workflows/pages.yml`, `handoff/CHANGELOG.md`, `handoff/notes/CW-012-pages-mobile-viewport.md` (new).
- **Checked:** the shell page wrapped this way, in Playwright's iPhone 13 profile: viewport 980 px / BackCompat before, 390 px / CSS1Compat after.
- **Limits:** takes effect on the next Pages deploy after merge. Not checked on the live Pages site yet.


## CC-026 · 2026-11-29 · Publish record: claude.ai atlas v64 from main 78a963a
- **Asked:** "git pull and republish based on the latest repo"
- **Changed:** no code. Built `main` 78a963a (through PR #30, CW-012) with `python3 build/build_rel.py` and published all 13 pages to 8FxjUAy9 as version 64 (version id 1795912692-a134), on top of v63 (main 83d7460 + PR #21). Capabilities carried forward unchanged (db with the three cellar rules, user). Project folder `/mnt/project-files/wine-atlas/` synced to the same commit (49 changed files copied; older files `main` lacks left in place).
- **Checked:** `node build/check/check_feedback.js`: all 12 tabs pass, 0 failures. `node build/check/gisttest.js .`: all pass.
- **Limits:** 8FxjUAy9 does not declare the `mcp` capability for the "GitHub Gists" connector (CW-008), so on this copy the Gist sync bar reports "unavailable" and My Cellar is not copied to the Gist; everything else works from the atlas database. Adding it means publishing with an explicit `capabilities` that keeps the three cellar db rules (done in CC-027). CC-023 to CC-025 were not yet on `main` at publish time; they have since landed (PRs #32–#34) but are not in v64.
- **Files:** `handoff/CHANGELOG.md`, `handoff/notes/CC-026-publish-v64.md` (new).
- **Published:** 8FxjUAy9 v64, 2026-11-29 00:37 UTC.

## CC-023 · 2026-11-29 · Regression test suite (F33–F38), Playwright tooling & CI/Pages gates

- **Asked:** "build a regression testing plan" (approved Phase 2 of the full-repo audit).
- **Changed:**
  - `package.json`, `package-lock.json` (R3): add `playwright@1.65.1` to `devDependencies` and standardize npm scripts (`build`, `check`, `check:quick`, `check:static`, `test:gist`, `test:gist-pages`).
  - `build/check/rules.js`, `build/check/check_feedback.js`: add `--jobs <N>` concurrent worker contexts (default `3`, deterministic report order), capture runtime `console.error` in `F00`, and implement rules `F33` (Wines to Try card expand, search/Country→Region cascade/Clear, CRUD, WCAG AA 4.5:1 button contrast + `:hover` accent highlight across light & dark modes), `F34` (My Cellar live Gist disconnected/connected states + `#src` provenance note + signed-out `claude.ai` state per `CW-010`/`CW-011`, plus dark-mode `.mk .dl` contrast ≥ 4.5:1), `F37` (fresh multi-appellation producer deep-link round-trip `location.hash`, Burgundy fresh `c~` deep link, rapid tab-switch `#loading` cleanup, and `.dtab` ARIA semantics), and `F38` (template marker & cross-JSON/URL hygiene).
  - `build/check/gist_pages_test.js` (new, F35): headless Playwright regression suite for GitHub Pages Private Gist DB (`CC-021`, `CW-010`–`CW-012`), covering 15 seed wines when disconnected, add-form interception, `/gists` page-2 auto-discovery, `public: false` Gist creation, optimistic add + HTTP 500 rollback, Burgundy `closeTab` listener detachment, absent/malformed `wine-atlas-cellar.json` resilience, disconnect clearing `#log`/`#src`, and `CW-012` mobile viewport (`CSS1Compat`, `390 px`).
  - `build/check/gisttest.js` (F36): add `--dir` CLI flag and combine `CW-008`/`CW-010`/`CW-011` Wines & My Cellar Gist sync checks with `CC-022`/`CC-023` regressions (empty `fromCache` guard, strict `db.doc("wines/"+id)` contract, mid-flight edit race follow-up push, and stale `gistId` write recovery for both `writeRemote` and `cellarSync`; 37 checks total).
  - `build/check/static_check.js` (new, F38): `<0.5 s` standalone validator for all 13 built HTML pages, unreplaced markers, 1:1 ID alignment across `cellar-{export,market,critics,blends}.json` + `seed.json`, `https?://` URL safety, and `--check-git` clean working tree verification.
  - `build/gist_sync.js`, `build/gist_db.js`, `build/wines_gist.js`, `build/wines_gist_sync.js`, `tabs/cellar.src.html` (`CW-010`/`CW-011` follow-up audit fixes): snapshot `cel` before `await` and clear stale `gistId` on `tool_error` in `cellarSync()`; wrap `readCellar()` `JSON.parse` in `try/catch` so corrupt cellar JSON never breaks Wines to Try; stamp `cellarPulledAt` / render `#src` on GitHub only when `wine-atlas-cellar.json` actually exists; clear & hide `#log` on disconnect/failure; detach parent `onCellar`/`onState` listeners on `pagehide`.
  - `build/oldworld/page.js`: fix negative `<svg viewBox>` overshoot in `flyTo(t)` (caught by the new `F00` `console.error` hook) by anchoring `t0` to the first `requestAnimationFrame` timestamp and clamping `u` to `[0, 1]`, and guard `resize` / `ResizeObserver` callbacks when `#wrap` is hidden (`0×0`).
  - `.github/workflows/ci.yml` (new), `.github/workflows/pages.yml`, `README.md`, `handoff/notes/CC-023-regression-suite-and-ci.md` (new): run `F00`–`F38` on every pull request and gate GitHub Pages deployment (preserving and asserting `CW-012`'s mobile viewport shell wrapper) before artifact upload.
- **Why / context:** Phase 2 of the approved full-repository audit and regression plan (`CC-022`–`CC-025`), rebased onto `main` after PRs #28–#31 (`CW-010`, `CW-011`, `CW-012`, `CC-026`) with follow-up audit fixes for the new Gist cellar sync code.
- **Files:** `package.json`, `package-lock.json`, `build/check/{rules,check_feedback,gisttest,gist_pages_test,static_check}.js`, `build/{gist_sync,gist_db,wines_gist,wines_gist_sync}.js`, `build/oldworld/page.js`, `tabs/cellar.src.html`, `build/original/cellar.html`, `.github/workflows/{ci,pages}.yml`, `README.md`, `handoff/CHANGELOG.md`, `handoff/notes/CC-023-regression-suite-and-ci.md`.
- **Limits:** full non-`--quick` `F09` label sweep runs selectively in CI when map or label sources change to keep PR checks fast (~3 min).
- **Published:** CI active on PRs; Pages gate active on `main`.

## CC-024 · 2026-11-29 · Startup CPU optimization, parallel build, cellar search debounce & 10-region search

- **Asked:** "look for areas for optimization, refactor where needed, propose all changes and build a regression testing plan" (approved Phase 3 of the full-repo audit).
- **Changed:**
  - `build/build_rel.py`, `build/addon.js`, `build/basemap/osm_addon.js`, `tabs/shell.html`, `tabs/build.js` (O1): pre-index `"v"`-level wines and memoize `plotWines(p)` before any `renderMap()` runs (eliminating ~21.6M unmemoized string scans across 3 startup `renderMap()` passes on Burgundy), drop redundant early `renderMap()` and duplicate `buildScale()` calls, defer below-the-fold `render(); buildVillageRank()` via `__flushInit()` with synchronous flush hooks (`location.hash`, `openResults`, `jumpVillage`, `pinOnMap`), and add Google Fonts `preconnect` links to `shell.html` and `tabs/build.js`.
  - `build/build_rel.py`, `build/xidx.py` (O3): run the 7 regional `build.py` subprocesses concurrently via `ThreadPoolExecutor` with a shared `WINE_ATLAS_XIDXS_CACHE` index file.
  - `tabs/cellar.src.html` (O4): debounce `#fq` text search input by `60 ms` (with immediate synchronous render when cleared) so fast typing does not rebuild 146 cellar rows on every keystroke.
  - `build/xidx.py` (new), `build/addon.js`, `build/build_rel.py`, `build/{bordeaux,jura,loire,rhone,piedmont,rioja}/build.py` (O5): expand cross-atlas `XIDXS` search from 2–3 hardcoded tabs to all 9 dedicated regional map tabs plus Old World map-only regions & AOCs (`Champagne`, `Alsace`, `Tuscany`, `Ribera del Duero`, `Priorat`, etc.).
- **Why / context:** Phase 3 of the approved full-repository audit and regression plan (`CC-022`–`CC-025`).
- **Files:** `build/xidx.py`, `build/build_rel.py`, `build/addon.js`, `build/basemap/osm_addon.js`, `build/{bordeaux,jura,loire,rhone,piedmont,rioja}/build.py`, `tabs/{shell.html,build.js,cellar.src.html}`, `build/original/{index,burgundy,chablis,wines,cellar}.html`, `README.md`, `handoff/CHANGELOG.md`, `handoff/notes/CC-024-perf-and-search.md`.
- **Limits:** none.
- **Published:** deploys to GitHub Pages on merge to `main`.

## CC-025 · 2026-11-29 · Shared regional map engine (`region_core.js` / `region_base.css`) & shared tab CSS/shim

- **Asked:** "refactor where needed, propose all changes and build a regression testing plan" (approved Phase 4 of the full-repo audit).
- **Changed:**
  - `build/region_core.js` (new), `build/region_base.css` (new), `build/{bordeaux,jura,loire,rhone,piedmont,rioja}/{page.js,page.html,build.py}` (R1): extract ~65% duplicated map geometry decoding (`dpath`), viewport clamping/animations (`clampVB`, `applyVB`, `setVB`), pan/pinch/wheel gestures, hover tooltip, Wine-Searcher/CellarTracker link & auction sync (`wsB`, `ctB`, `setWsAuctionB`), soil bars/keys, critic score strips (`scoreStripGrid`, `scoreStripList`), slope profiles (`profileSVG`), side drawer (`openDrawer`, `closeDrawer`), local + cross-atlas search, and deep-link sync (`placeNow`, `__openPlace`) into `build/region_core.js`, and ~250 lines of duplicated base styles into `build/region_base.css` (`/*@REGION_BASE_CSS@*/`), inlined at build time so every published `.html` file remains 100% self-contained.
  - Retire `build/loire/mkpage.py` and `build/piedmont/{mkpage,mkhtml}.py` (superseded by first-class `region_core.js` + `region_base.css` composition).
  - `tabs/shared.css` (new), `tabs/shim.js` (new), `tabs/{wines,cellar}.src.html`, `tabs/build.js` (R2): extract shared light/dark theme tokens and base typography (`/*@SHARED_TAB_CSS@*/`) into `tabs/shared.css` and the iframe runtime/link-routing shim into `tabs/shim.js`.
  - `build/check/{static_check,check_feedback}.js` (F38): guard `/*@REGION_BASE_CSS@*/` and `/*@SHARED_TAB_CSS@*/` against unreplaced markers.
  - `README.md`, `handoff/PRIMER.md`, `handoff/notes/CC-025-region-core-refactor.md` (new): document shared modules and retired generators.
- **Why / context:** Phase 4 of the approved full-repository audit and regression plan (`CC-022`–`CC-025`), eliminating ~3,200 lines of duplicated regional JS/CSS so future fixes apply once instead of six times.
- **Files:** `build/region_core.js`, `build/region_base.css`, `build/{bordeaux,jura,loire,rhone,piedmont,rioja}/{page.js,page.html,build.py}`, `tabs/{shared.css,shim.js,wines.src.html,cellar.src.html,build.js}`, `build/original/{wines,cellar}.html`, `build/check/{static_check,check_feedback}.js`, `README.md`, `handoff/{PRIMER.md,CHANGELOG.md}`, `handoff/notes/CC-025-region-core-refactor.md`, minus `build/loire/mkpage.py` and `build/piedmont/{mkpage,mkhtml}.py`.
- **Limits:** none.
- **Published:** deploys to GitHub Pages on merge to `main`.

## CC-027 · 2026-11-29 · claude.ai atlas connected to the GitHub Gist (v65)
- **Asked:** "sync github gist" (after CC-026 noted the Gist sync was off on 8FxjUAy9).
- **Changed:** no code. Republished 8FxjUAy9 as version 65 (version id 1795912879-60c3) with the `mcp` capability for "GitHub Gists" (`list_gists`, `get_gist`, `update_gist`), restated next to `db` (the three cellar rules, unchanged) and `user`. Pages unchanged from v64 (main 78a963a).
- **Checked:** before the sync went live, compared the atlas database with the private Gist (`wine-atlas-wines.json`, `wine-atlas-cellar.json`): the 15 wines and 146 cellar rows match exactly (keys sorted), so the first open finds them in sync and nothing is overwritten. `list_gists` returns the shape `build/gist_sync.js` reads (`id`, `files[name]`).
- **Limits:** the sync runs only when Jonathan opens the atlas on claude.ai and allows the connector the first time. Both claude.ai copies (8FxjUAy9 and 8eZ1U8) now write the same Gist: wines ask before overwriting a changed Gist, but the cellar copy is one way, so if the two copies' cellar databases ever differ, whichever is opened last wins the Gist file.
- **Files:** `handoff/CHANGELOG.md`, `handoff/notes/CC-027-gist-connector-v65.md` (new).
- **Published:** 8FxjUAy9 v65, 2026-11-29 00:48 UTC.

## CC-028 · 2026-11-28 · Merge the CC-026/CC-027 publish records into `main`
- **Asked:** "address any differences on those branches and propose any changes", then "open the PR".
- **Changed:** no code. Merged `claude/project-thread-dsmx5c` (CC-026 note and `Files:` line, CC-027 entry) into `main`, resolving the CHANGELOG conflict by keeping every entry (CC-026, CC-023, CC-024, CC-025, CC-027). Corrected the CC-026 entry and note, which said CC-023 to CC-025 were still pending and that 8FxjUAy9 had no Gist connector. Added the missing plain-English note for CC-027.
- **Checked:** `code/perf-and-search` and `code/region-core-refactor` were compared file by file with `main`: every file on them matches a version already in `main`'s history (squash merges `ed5c75a`, `8a2c58d`), so they hold no unmerged work.
- **Limits:** the claude.ai copy 8FxjUAy9 (v65) is still built from `main` 78a963a and lacks CC-023 to CC-025 until it is republished.
- **Files:** `handoff/CHANGELOG.md`, `handoff/notes/CC-026-publish-v64.md`, `handoff/notes/CC-027-gist-connector-v65.md` (new).
- **Published:** nothing to publish (documentation only).

## CC-029 · 2026-11-29 · Purchase prices from Gmail receipts written to CellarTracker; price push script
- **Asked:** "run through jingweizhang0302@gmail.com and find historical costs for all of the wines in my cellar (if there are multiple, log multiple entries in the database but aggregate and only show one with the average price in the atlas)", then "create the script that updates the prices back to the live Cellartracker website", then "update the changes in cellartracker to make sure that the gist and cellartracker match", then "yes, update them [store and purchase date] and update the script to do that as a default". On 29 Nov the owner chose to keep the purchase records themselves out of GitHub ("use the alternative method").
- **Changed:**
  - Read the owner's Gmail read-only (nothing sent, labelled or deleted) for order confirmations, invoices and auction win notices: 59 orders, 105 purchase records (one per wine per order), 101 wines. Price basis: per bottle before tax and shipping (auction lots: hammer plus buyer's premium per bottle); a wine bought more than once gets the bottle-weighted average.
  - The records are **not in the repo** (owner's choice): `data/cellar-orders.jsonl` (one order per line) and `data/cellar-purchases.json` (built from it by `build/cellar_purchases.py`) are listed in `.gitignore` and kept in the project folder (`wine-atlas-cc028/`). No order numbers or email links in them either.
  - `cellartracker/ct-push-prices.js` (new): runs in a signed-in CellarTracker tab. `CTP.load(json)`, `CTP.plan({overwrite})`, `CTP.table(plan)`, `CTP.apply(plan,{confirm:"yes, update CellarTracker"})`. Edits only the price on CellarTracker's own edit form (`purchase.asp`, Action=Edit), re-sending every other field, then re-reads the purchase export. Picks the receipt with the same bottle count, else the same store, else the wine's average; `overwrite` replaces a price only where a receipt matched. Paces requests 4 s apart; a read that gets 429 waits a minute and retries, but a save that gets 429 stops with a rate-limit error (AGENTS.md section 9), and re-running `plan()` lists only what is left.
  - Ran it with the owner's approval: 96 purchase records written (48 blank prices filled, 48 changed to the receipt price); every planned record re-read with the intended price, bottle counts and remaining bottles unchanged, no duplicates. CellarTracker re-creates a purchase under a new iPurchase id when it is saved, so match records by wine, size, store, date and quantity, not by id.
  - Store and purchase date (script v1.2, default `details:true`): `plan()` also sets a record's store and purchase date from a receipt, only when the receipt clearly is that purchase (the only receipt for the wine and size with the same bottle count, claimed by no other record, and the record's store is Unknown, blank or the same seller). The store is the owner's existing CellarTracker store with a matching name ("K&L Wine Auctions" is "KL Wine"), else the seller's name; CellarTracker accepts a new store name. Delivery date, quantity and location are untouched. `details:false` gives the old price-only run.
  - Two CellarTracker behaviours found on the run and handled in the script: it refuses a purchase date after the delivery date (the edit form comes back with "Validation Note: The delivery date cannot occur before the purchase date"), so `plan()` keeps CellarTracker's date there and `apply()` stops on any Validation Note; and it sometimes **takes a save but answers 429**, so `apply()` re-reads the export after a 429 save and carries on only if the save is there (never re-sends it). Saves are spaced 90 s apart by default (`gap`); `progress(done,total)` reports progress.
  - Ran it with the owner's yes (29 Nov): 72 CellarTracker purchase records saved between 04:58 and 07:56 UTC and every one re-read with the intended store and date, price, bottle count and remaining bottles unchanged, no duplicates (170 records before and after): 55 got a store (KL Wine 16, Williams Selyem 13, Young Inglewood Vineyards 9, Benchmark Wine Group 7, Total Wine 7, Ridge Vineyards 6, and 9 others), 17 only had their date corrected. Of the 75 planned, 3 K&L auction lots kept their date (receipt dated after CellarTracker's pending delivery date, nothing else to change) and the 2018 Rauzan-Ségla got its store (SommPicks) but kept its date. Almost every save was answered with 429 and taken anyway; the run waited and re-read the export each time. 66 records are still under Unknown (no receipt that clearly matches). The atlas database and the Gist have no store or date fields, so they did not change.
  - Atlas database (8FxjUAy9 `cellar`): the 94 rows whose price changed were updated to CellarTracker's bottle-weighted average over purchases with a price (the rule the rows were built with). The page then wrote the cellar to the Gist; checked 29 Nov 04:24 UTC: all 146 rows match CellarTracker, nothing else changed.
  - My Cellar shows Paid from the CellarTracker price as before (no page change); those prices now come from the receipts.
  - Checker rule F39: the purchase records stay out of the repo and the page. F40: the push script, run against a mock CellarTracker, sets store and date by default, keeps dates on or before delivery, checks a 429 save instead of re-sending it, and stops on a refused save.
- **Why:** receipts are the same basis as the Market price (CC-007), so "% vs paid" compares like with like; CellarTracker's own prices had been entered inconsistently (some with tax and shipping).
- **Limits:** 45 bottles still have no price anywhere (no receipt found). A few receipts were matched to a cellar row by judgement (named slightly differently on the receipt). Old CellarTracker prices are kept in the CellarTracker tab's localStorage (`ctp_plan_backup_2026-11-29`) for a revert.
- **Files:** `.gitignore`, `build/cellar_purchases.py`, `cellartracker/ct-push-prices.js`, `build/check/rules.js`, `build/check/check_feedback.js`, `README.md`, `handoff/notes/CC-029-cellar-purchases.md`.
- **Numbering:** first drafted as CC-028 / F33; renumbered CC-029 / F39 (F40 added later in the same PR) after rebasing on main, which had used CC-028 (publish-record merge) and F33-F38 (CC-023).
- **Published:** 8FxjUAy9 v66 (29 Nov 02:20 UTC) showed the receipt records on the page; v67 (04:30 UTC) removed them; republished from this branch rebased on main (see the PR).

## CW-013 · 2026-11-29 · My Cellar: 2015 Le Ragnaie Brunello critics from K&L
- **Asked:** "Update the critic's review for 2015 le ragnaie" (with the K&L product page 1474404; K&L blocks automated reading, so the owner sent screenshots of its Professional Reviews section).
- **Changed:** `tabs/cellar-critics.json` entry `3330481` (and the built `build/original/cellar.html`): James Suckling 96 kept; added Vinous 94 (Apr 2020), Wine Advocate 93 (Jan 2020), Wine & Spirits 93 (Apr 2020), Wine Spectator 93 (Jun 2020, initials BS), Wine Enthusiast 92 (May 2020, initials KO), Decanter 91 (Feb 2020); new summary line; K&L page added to the sources. Reviewer names are left out where K&L does not print them (initials only for Wine Spectator and Wine Enthusiast). Notes are paraphrased, with one short quote each.
- **Files:** `tabs/cellar-critics.json`, `build/original/cellar.html`, `handoff/CHANGELOG.md`.
- **Limits:** K&L shows only the start of the Vinous, Wine Advocate and Decanter reviews; no drinking windows were shown.
- **Published:** 8eZ1U8 version 1795969466-b1c7 (cellar.html).

## CW-014 · 2026-11-29 · Wines to Try: "Merge and keep both", and the differences shown field by field
- **Asked:** "build the wine to try function so that if there are merge conflicts, as opposed to taking the local version or the github gist version, you can include both (so a third button that says "merge and keep both")" and "when you do have to do that, show what the differences are".
- **Changed:**
  - `build/gist_sync.js`: `diffOf()` now also returns `rows` (each differing wine: only on GitHub / only in the atlas / different, with every differing field's atlas and GitHub values) and `merge` (the plan below). New `mergePlan(atlas, github, base)` and `mergeBoth()`, exposed as `__winesGist.mergeBoth()`; new status `merging`. The merge keeps every wine from both lists; a wine on both sides is combined field by field against the last synced list (`base`): the side that changed a field wins, a field only one side has is kept; where both changed the same field differently (or there is no base), the atlas version stays under its id and GitHub's is added as `<id>-github` named "<name> (GitHub version)", with `mergedFrom` set and `starred`, `source`, `atlasLink` removed so the atlas stars do not double. The result is written to the atlas database (sets only, no deletes) and to the Gist, then marked synced.
  - `build/wines_gist_sync.js`: third button "Merge and keep both" (primary) beside "Use GitHub list" and "Use atlas list"; its confirm line says how many wines are kept from each side, combined, or kept as two entries (and which details clashed), and the final count. A "What differs" list (open when six wines or fewer) shows each wine with its tag and, for changed wines, each field as "Atlas … · GitHub …" with readable field names.
  - `build/check/gisttest.js`: scenario 4b (differences listed field by field; merge keeps one-side wines, combines different fields, keeps both versions of a clashing field; atlas and Gist equal afterwards). 46 checks pass.
- **Files:** `build/gist_sync.js`, `build/wines_gist_sync.js`, `build/check/gisttest.js`, `handoff/CHANGELOG.md`.
- **Limits:** a wine deleted on one side and edited on the other comes back after a merge (by design: nothing is removed). Without a last-sync base on this browser every field difference counts as a clash and gets a second entry.
- **Published:** 8eZ1U8 version 1795983250-cf3c (index.html, wines.html; the two scripts were swapped in place in the live files).


## CC-030 · 2026-11-30 · Pull latest main into the project folder and republish 8FxjUAy9
- **Asked:** "git pull", then "after repo is at the latest, rebuild and republish the latest".
- **Changed:** nothing in the code. The project folder `/mnt/project-files/wine-atlas/` was copied up to main 759f389 (it was behind by CC-022 to CW-014: 65 tracked files differed or were missing; every folder copy matched an older git version, so no local edits were lost). Fresh `build_rel.py` build; static check 8/8, gisttest, gist_pages_test and check_feedback `--quick` all pass. Carries the CC-029 log-only results commit (7431024, from branch claude/project-thread-s4m5ar).
- **Why / context:** the live 8FxjUAy9 still had a pre-CW-013 `cellar.html` and pre-CW-014 `wines.html`; this publish brings in the Le Ragnaie 2015 critics and Wines to Try "Merge and keep both".
- **Files:** `handoff/CHANGELOG.md`.
- **Limits:** the folder still holds files main has deleted (`handoff/handoff.py`, `handoff/state.json`, `split/mut/*`, some old build scripts); left in place, not deleted. The repo's pinned Playwright has no browser in the cloud container; the checks ran with the preinstalled one.
- **Published:** 8FxjUAy9 version 69 (1796056638-0e1f), index.html + all 12 tab pages from main 759f389; capabilities carried forward (db cellar rules, mcp GitHub Gists, user).

## CW-015 · 2026-12-10 · My Cellar: the Gist is the master copy
- **Asked:** "Make the gist the mast[er] data source for wines in my cellar (similar to how the wines to try works) but before you do, review the latest updates to the code base that was pulled in and merged." Context: Claude could not update the public atlas 8eZ1U8's database from chat (the artifact server refuses data writes to a public artifact), so the two new Less is More Wine bottles could not reach My Cellar.
- **Reviewed first:** `main` 3addcda (PRs #36–#41 since 557b307): CC-026/027/028 publish records and Gist connector on 8FxjUAy9, CC-029 Gmail receipt prices and `ct-push-prices.js`, CW-013 Le Ragnaie critics, CW-014 Wines to Try "Merge and keep both", CC-030 republish. Live 8eZ1U8 `wines.html` and `cellar.html` were byte-identical to a build of `main`; `index.html` differed only by the claude.ai publish skeleton. CC-027 had flagged the risk this change removes: both claude.ai copies wrote the Gist cellar one way, so whichever was opened last won.
- **Changed:**
  - `build/gist_sync.js`: `wine-atlas-cellar.json` in the private Gist is now the master copy. On every Gist read (atlas opened, "Check GitHub", and, new, when the owner comes back to the tab after more than a minute: `visibilitychange`), the cellar collections are compared with the Gist file and the last synced copy (`localStorage` `atlas-cellar-gist-base`). The Gist changed, or there is no last sync in this browser, or both changed: the Gist wins and is brought into the database (`db.doc("<coll>/<id>")` set for each differing document, delete for each one the Gist lacks; `cellar`, then `cellarLog`, then `cellarMeta`). Only the atlas changed: it re-reads the Gist and copies the atlas to it only if the Gist is still unchanged. No cellar file yet: the atlas seeds it. Never empties the atlas from an empty Gist cellar, never writes over a cellar file it could not parse (or that the connector truncates), and holds back pushes for 8 s after a pull while its snapshots settle. Cellar state gains `how` (pulled / pushed / checked) and `changed`.
  - `build/wines_gist_sync.js`: the bar says "My Cellar in sync with the Gist (N rows)", "My Cellar brought in from the Gist (N rows)", or "Bringing My Cellar in from the Gist…".
  - `tabs/cellar.src.html` (+ `build/original/cellar.html`): the `#src` note for the owner reads "From your private GitHub Gist (wine-atlas-cellar.json) · in sync <time>"; viewers still see "Live from the atlas database".
  - `tabs/shell.html` (+ `build/original/index.html`): a `claude:search` meta description after the title (artifact page rule).
  - `build/check/gisttest.js`: F41 scenarios: a Gist change (row added, row removed, sync doc) is pulled and the Gist is not written back; both changed: the Gist wins, even when the atlas changed after the last read (re-read before push); an empty Gist cellar keeps the atlas and shows an error; an invalid file is not overwritten; a fresh browser whose cellar is older takes the Gist's. Mock database accepts cellar writes through `db.doc(path)` only.
  - README, PRIMER, AGENTS.md (section 3): the new rule and the new CellarTracker flow (Claude writes the Gist file).
- **Data (not in the repo):** the Gist file now has 147 rows / 231 bottles: added 2022 Tissot Arbois Les Bruyères ($76.50) and 2017 Cascina Baricchi Ça Va Sans Dire ($73.80), both delivered, store Less is More Wine (added to CellarTracker the same evening); removed 2019 Herson Family Persuasion (drunk 28 Nov in CellarTracker). Written with the GitHub Gists connector and read back byte-identical.
- **Checked:** `gisttest.js` all pass (exit 0, F41 included); `gist_pages_test.js` 15 pass; `check_feedback.js --quick` ALL PASS (12 tabs); `static_check.js --check-git` 8/8 after commit.
- **Limits:** 8FxjUAy9 still runs the old one-way code (it is published from the Claude Code session's account, which this session cannot write). Until it is republished from this branch, opening it as the owner copies its older database over the Gist cellar file. Republish it, or don't open it, before the Gist change has reached it. The database follows the Gist only while the owner has the atlas open on claude.ai; viewers see the database as of the owner's last visit. The "Request CellarTracker update" button still records in the database (read-only for Claude on a public atlas is fine: the button clears itself once `cellarMeta/sync.syncedAt` passes the request).
- **Files:** `build/gist_sync.js`, `build/wines_gist_sync.js`, `tabs/cellar.src.html`, `build/original/cellar.html`, `tabs/shell.html`, `build/original/index.html`, `build/check/gisttest.js`, `README.md`, `AGENTS.md`, `handoff/PRIMER.md`, `handoff/CHANGELOG.md`, `handoff/notes/CW-015-cellar-gist-master.md`.
- **Published:** 8eZ1U8 version 1796885781-46cf (index.html, wines.html, cellar.html from this branch), capabilities carried forward (db cellar rules, mcp GitHub Gists, user). 8FxjUAy9 not republished (see Limits).

## CW-016 · 2026-12-10 · My Cellar: search by the shop the wine was bought from
- **Asked:** "make it so that when I search in the search bar, it'll also search the wine shop where I purchased the wine"
- **Changed:**
  - Data (Gist `wine-atlas-cellar.json`, the master copy since CW-015): new optional field `stores` on a cellar row, the distinct CellarTracker store names of the purchases that still have bottles in that row (delivered purchases for `_c` rows, undelivered for `_p`), newest purchase first, "Unknown" and blanks left out. 94 of 147 rows have one; the other 53 are recorded as Unknown in CellarTracker. Built from CellarTracker's purchase export (`xlquery.asp?Table=Purchase`, `Remaining` > 0).
  - `tabs/cellar.src.html` (+ `build/original/cellar.html`): the search box (#fq) also matches `stores` (placeholder now "…region, grape or shop"), and each bottle line shows "From <shop>" so a match is visible. Values are rendered with textContent; at most 6 names, strings only.
  - `build/check/gisttest.js`: F42, searching "less is more" lists only the bottle bought there and shows "From Less is More Wine"; the placeholder mentions shops.
- **Why / context:** CellarTracker is where the shop is recorded (CC-029 filled many from receipts). Only the shop name is carried, not dates, order numbers or receipts (F39 still holds; the repo's `data/cellar-export.json` backup is unchanged).
- **Checked:** gisttest all pass (F41, F42), gist_pages_test pass, check_feedback --quick ALL PASS; Gist file read back byte-identical.
- **Limits:** the atlas database gets the shops when the owner next opens the claude.ai atlas (CW-015 pull). When refreshing from CellarTracker, rebuild `stores` from the purchase export too.
- **Files:** `tabs/cellar.src.html`, `build/original/cellar.html`, `build/check/gisttest.js`, `README.md`, `handoff/CHANGELOG.md`, `handoff/notes/CW-015-cellar-gist-master.md`.
- **Published:** 8eZ1U8 version 1796919841-c928 (cellar.html).

## CW-017 · 2026-12-10 · My Cellar: "Check GitHub" on the page, and what each update changed
- **Asked:** "can you also add a check github button on the my cellar page so I don't have to constantly go to wines to try to update? Also when update, show me what has been updated each time."
- **Changed:**
  - `build/cellar_changes.js` (new, inlined into index.html ahead of `gist_db.js` and `gist_sync.js` by `build_rel.py`): `window.__cellarChanges` with `diff(before, after)` (bottles added, removed, pending ones that arrived, bottles drunk from `cellarLog`, and each changed row with its fields as "Bottles: 1 → 2", "Shop: … → …", plus a new CellarTracker note), `record()` and `history()` (newest first, last 8 updates, localStorage `atlas-cellar-changes`, per browser; trims itself if storage is full). Empty updates are not recorded.
  - `build/gist_sync.js` (claude.ai): records the diff on every pull from the Gist (and on the rare push from the atlas); state `cellar.history` and `cellar.checkedAt` (time of the last Gist read).
  - `build/gist_db.js` (GitHub Pages): records the diff when a pull changes a cellar the browser already had (not on a first connect).
  - `tabs/cellar.src.html` (+ `build/original/cellar.html`): under the CellarTracker line, a "Check GitHub" button (claude.ai: owner only, calls `__winesGist.check()`; GitHub Pages: once the Gist is connected, calls `__gistDb.sync()`), a status line ("In sync with your GitHub Gist · checked <time>", "Bringing in changes from GitHub…", "· nothing new" after a check that found nothing, or the error), and "Recent updates": up to 5, each a collapsible line "<time> · from GitHub: 2 added, 1 removed, 94 changed" listing every item (the newest opens when it has 12 items or fewer; changed rows capped at 60 with "and N more"). Text only (textContent), listeners removed on pagehide.
  - `build/check/gisttest.js` F43: the button and the last update on claude.ai; a Gist change brought in from the cellar page's button and listed field by field; "nothing new"; hidden for viewers and on unconnected GitHub Pages; shown on connected GitHub Pages.
- **Checked:** gisttest 64 pass (exit 0), gist_pages_test pass, check_feedback --quick ALL PASS.
- **Limits:** the log lives in each browser, so a phone and a laptop each list the updates they themselves brought in. Updates before this version are not listed.
- **Files:** `build/cellar_changes.js` (new), `build/build_rel.py`, `build/gist_sync.js`, `build/gist_db.js`, `tabs/cellar.src.html`, `build/original/cellar.html`, `build/check/gisttest.js`, `README.md`, `handoff/CHANGELOG.md`.
- **Published:** 8eZ1U8 version 1796921123-8872 (index.html, cellar.html).

## CC-032 · 2026-12-17 · Tab bar: Burgundy no longer stays blank or jumps back to the Old World map
- **Asked:** "On the web app, when I click on burgundy tab from the main map, it would either not load or route back to the main map every now and then. It's not consistent. What's happening?"
- **Found:** the tab switching works every time when served locally (headless Chromium, opened, closed and reopened repeatedly), so the trouble comes from how the page arrives in the claude.ai viewer. Three weak spots in the shell (`index.html`) turned a slow or bad arrival into what the owner saw, each reproduced with the previous build:
  1. "Loading…" was removed for good once the first tab (Old World) had loaded, so Burgundy (9 MB, the largest tab after Loire) showed an empty pane until it arrived, with no sign it was coming ("not load").
  2. Each frame counted as loaded as soon as anything arrived in it. When `burgundy.html` came back as the tab bar page itself, the Burgundy tab showed a second tab bar with the Old World map inside it ("route back to the main map"); an empty error page stayed blank.
  3. The claude.ai viewer keeps the artifact's address in step with the page's `#hash`. Picking Burgundy on the map writes `#tab=oldworld&place=rg~burgundy~Burgundy`; a hashchange that brought that hash back after the Burgundy tab opened switched straight back to Old World.
- **Changed:** `build/build_rel.py`, new "Tab load guard block" on the shell:
  - one loading panel for the tab in front, "Loading Burgundy…" until that tab's own frame has loaded; after 15 s it reads "Still loading Burgundy…" with a "Try again" button;
  - each frame is checked on load (readable, not empty, not the tab bar page); a wrong page gets a fresh frame once (a new frame, so no browser history entry); a second failure says "The Burgundy tab did not load." with "Try again";
  - a tab bar page that finds itself inside one of its own tab frames hides itself and loads nothing (no second Old World map, no second Gist sync);
  - every hash the shell writes is remembered; a hashchange back to an earlier one is treated as an echo: ignored, and the current hash written again. New deep links still work.
  - `build/oldworld/page.js`: the "open tab" fallback no longer loads another tab's page into the Old World frame when the shell call fails (only when the page is open on its own).
- **Checks:** new rule F45 (`rules.js`, `check_feedback.js` `checkTabLoad`, on the overview page): stages a Burgundy file that comes back as the tab bar page once, an echo of the Old World hash, and an empty Chablis page with Try again. F37's `#loading` checks now test that the panel is hidden rather than removed.
- **Limits:** claude.ai itself could not be driven from the cloud session (the viewer refuses scripted clicks on claude.ai), so which of the three the owner hit is inferred from the symptoms, not seen. If Burgundy still misbehaves after publishing, the panel now says which state it is in, which narrows it down.
- **Files:** `build/build_rel.py`, `build/oldworld/page.js`, `build/check/check_feedback.js`, `build/check/rules.js`, `handoff/CHANGELOG.md`, `handoff/notes/CC-032-tab-load-guard.md`.
- **Published:** not published (PR only).

## CW-018 · 2026-12-15 · Piedmont: every Barolo and Barbaresco cru (MGA) drawn; cellar snapshot from the Gist
- **Asked:** the owner sent MGA maps (Enogea's Barolo commune map, Enogea + Consorzio maps of all Barolo DOCG MGAs, Enogea + Consorzio Barbaresco MGA map) to draw the crus on the Piedmont tab, then "create the PR" for the day's work, which also covers the 15 Dec cellar refresh from CellarTracker written to the Gist.
- **Changed:**
  - Piedmont draws all **241 official MGAs** (175 Barolo, 66 Barbaresco), traced by colour from the maps and fitted to the page with one scale-and-shift per map (atlas unit = 100 m, 1 unit² = 1 ha). This reverses the Nov "crus listed, not drawn" decision (C041 era).
  - Each village panel lists its **full MGA list** (Barolo 37, Castiglione Falletto 20, La Morra 39, Monforte 10, Serralunga 39, Verduno 11, Novello 7, Grinzane 8, Diano 3, Roddi 1; Barbaresco 25, Neive 20, Treiso 21, San Rocco Seno d'Elvio 4), best-known crus in bold; chips open the cru.
  - Cru outlines and italic labels show when a village is picked; others in the area are drawn faint. Clicking a cru (outline, chip or link) opens a **cru panel**: area as drawn, village(s), where it carries on into another village, and the atlas producers that bottle it. Picking a producer highlights the crus it bottles (`.cru.pick`). Hover tips, legend, "How to read it" and Sources text updated.
  - Ported into the build: `build/piedmont/mga.json` (new) is emitted as `const MGA=` right after `PIE` by `build/piedmont/build.py`; CSS + meta in `page.html`, logic in `page.js`. `python3 -I build/build_rel.py` now reproduces the published piedmont.html **byte for byte**; the other 12 pages are unchanged.
  - New rule **F44** (`rules.js` + `check_feedback.js`): 241 crus, every village list name has an outline, Barolo shows and lists all 37, a chip opens its panel and highlights it, picking a producer clears the cru and highlights its crus.
  - **Cellar snapshot:** `data/cellar-export.json` replaced with the Gist's `wine-atlas-cellar.json` as of the 15 Dec sync (147 rows, 231 bottles: 13 K&L bottles delivered, the Less is More bottles of 9 Dec, Herson 2019 gone). Market prices of the 8 rows that went pending → delivered (`_p` → `_c`) carried over; the two new wines (Tissot Les Bruyères 2022, Baricchi Ça Va Sans Dire 2017) get honest "not looked up yet" entries in `cellar-market.json`, `cellar-critics.json`, `cellar-blends.json`. `gisttest.js` now reads row and bottle counts from the snapshot instead of hard-coding 146/230.
- **Why / context:** the official MGA outlines are not open data (crumaps.it is all rights reserved; Regione Piemonte's layers are blocked from the container), so the owner supplied the maps. The tracing was done in a project thread on 2026-12-15 straight on the published artifact; this PR brings the repo level with it.
- **Checked:** static_check 8/8, gisttest 64 pass, gist_pages_test pass, check_feedback --quick ALL PASS on all 12 tabs, and the full (label-pass) check on piedmont: 23/23 including F09 and F44.
- **Limits:** cru edges are approximate (often 50–100 m) and areas are measured on the drawing; Monforte lists 10 of its 11 MGAs (the source map names only 10); Mantoetto (Cherasco) is drawn though its village is not. The tracing scripts are not in the repo: `mga.json` is the source of truth (format in `handoff/notes/CW-018-piedmont-mga-crus.md`). Market, critics and blends for the two new cellar wines are still to research.
- **Files:** `build/piedmont/{build.py,page.html,page.js,mga.json}`, `build/check/{rules.js,check_feedback.js,gisttest.js}`, `data/cellar-export.json`, `data/cellar-market.json`, `tabs/cellar-critics.json`, `tabs/cellar-blends.json`, `README.md`, `handoff/{CHANGELOG.md,PRIMER.md,SOURCES.md}`, `handoff/notes/CW-018-piedmont-mga-crus.md`.
- **Published:** piedmont.html on 8eZ1U8 (artifact 3dee373d…), version 1797374025-ea51. Not yet republished: 8FxjUAy9, and cellar.html with the new market/critics/blends entries.

## CC-033 · 2026-12-17 · Tab bar: no Old World page in the Burgundy tab on iPhone; "Loading…" clears sooner
- **Asked:** after CC-032 went live: "it now shows loading burgundy", then "it showed loading burgundy but then still loaded the full map view", with an iPhone screenshot of the GitHub Pages site: the Burgundy tab selected, the Old World page inside it.
- **Found:**
  - The Burgundy frame held `oldworld.html`. CC-032 only rejected the tab bar page, an empty page or an unreadable one, so another tab's page passed. The likeliest way it got there: the tab frames had no `name`, and Safari (like Firefox) puts the pages of a reloaded or restored browser tab back into unnamed frames by their order, so the second frame made could get the page the second frame had before.
  - The "Loading <tab>…" panel waited for the frame's `load` event, which also waits for every font, image and frame the page asks for; a page that was already on screen stayed covered.
- **Changed:** `build/build_rel.py`, Tab load guard block:
  - each tab frame gets a name of its own, `wa-<tab>` (`wa-<tab>-<n>` when it is loaded again);
  - a frame showing another tab's page (its file name is another tab's) counts as the wrong page and is loaded again in a fresh frame, as for the tab bar page;
  - the panel clears once the frame's page has been read in (`readyState` not "loading", checked every 250 ms), not at `load`.
- **Checks:** F45 adds two cases: the real Burgundy page asks for an image that never arrives (the panel must clear within 12 s), and the new Jura frame is pointed at `oldworld.html` (must end on `jura.html`, frame named `wa-jura…`). Both fail on the CC-032 build and pass now.
- **Limits:** Safari itself is not in the test browsers, so the frame-order cause is inferred from the screenshot and known browser behaviour; the wrong-page check catches it whatever put it there.
- **Files:** `build/build_rel.py`, `build/check/check_feedback.js`, `build/check/rules.js`, `handoff/CHANGELOG.md`, `handoff/notes/CC-032-tab-load-guard.md`.
- **Published:** not yet (PR).

## CC-034 · 2026-12-17 · Phones: Burgundy no longer runs out of memory
- **Asked:** after CC-033: "it is being run on chrome on iphone and it's not restored, it's a new page load that has this issue" (the Burgundy tab showing the Old World page, on a fresh load).
- **Found:** the Burgundy tab takes the page from about 170 MB to about 1.15 GB in Chromium (1.3 GB with an iPhone 13's screen), almost all of it outside JavaScript: the base map (`build/basemap/osm_addon.js`) starts up to three painting workers (`hardwareConcurrency − 1`, so three on an iPhone), and each decodes and keeps its own copy of the whole base map, about 240 MB each in Burgundy. Loire, Bordeaux and Piedmont are similar. That is more than iOS lets one page use, so iOS closes the page and Chrome loads it again. A reload that comes back on `#tab=burgundy` makes the Burgundy frame first, and the browser can put back the page the first frame had before (Old World): the screenshot. On claude.ai the reload drops `#tab=` and lands on Old World ("routes back to the main map"); during the crash and reload the tab is blank ("not load").
- **Changed:** `build/basemap/osm_addon.js`: one worker on touch-first devices (`pointer:coarse`) and on devices that report 4 GB or less (`navigator.deviceMemory`); three as before elsewhere. `__osmStats().workers` reports the count. In iPhone 13 emulation the Burgundy tab now peaks around 840 MB (was 1.3 GB), Loire around 680 MB.
- **Checks:** new rule F46 (phone context of `check_feedback.js`): every map tab runs one base map worker on a phone.
- **Limits:** about 840 MB is still a lot for a phone; the remaining cost is the main page's own copy of the base map and the Burgundy map itself. Opening several map tabs on a phone adds them up, since tabs stay loaded until closed with ×. Measured in Chromium, not on an iPhone.
- **Files:** `build/basemap/osm_addon.js`, `build/check/check_feedback.js`, `build/check/rules.js`, `handoff/CHANGELOG.md`.
- **Published:** not yet (PR #45).

## AG-001 · 2026-12-17 · Phone memory & efficiency overhaul
- **Asked:** "the app uses a lot of memory when on phone, can you run through and optimize to ensure that it uses less memory and runs more efficiently? If trade offs are needed, let me know."
- **Found (Chromium `memory-infra` on iPhone 13 emulation, 390×844 @ 3× DPR):**
  - **Canvas & GPU backing-store explosion (150–700+ MB per map tab):** `osm_addon.js` allocated `OVC` + 3× `BUF` up to `9e6` px (34.3 MB each) at `3×` DPR + `30%` pan margin, duplicated *every* canvas into a full-size offscreen `BARE` copy (even on the 7 regions that never call `__osmReletter`), never released hidden `BUF` backing stores (`width=0, height=0`), pinned compositor textures with `will-change: transform`, and had a startup `ovPending` race that painted `OVC` and `BUF` simultaneously. Zoomed Bordeaux alone hit 412 MB `Renderer:canvas` + 316 MB `GPU Process:gpu`.
  - **Eager `Path2D` & parse bloat (~80–120 MB per map tab):** `CORE.init(L)` split every feature into millions of substrings, concatenated full + coarse SVG path strings for all 11 layers at once, eagerly built `Path2D` objects for every cell of every layer (even deep-zoom roads never drawn at overview), and left `OSMB.L` (3–10 MB) alive on the main thread.
  - **Pinned 5–12 MB inline script source buffers (`partition_alloc`):** Every map page concatenated its giant data bundle (`osm_*.js`, `*_data.js`) into the same `<script>` tag as `page.js` / `osm_addon.js`, keeping both the DOM `Text` node and a UTF-16 `ScriptSourceCode` pinned permanently in memory because closures inside that script stay alive.
  - **Multi-tab stacking & layout cost:** Hidden tab iframes kept all their canvases and `Path2D` caches alive when switching tabs (4 tabs hit ~1.0 GB combined); Burgundy's 17,737 below-the-fold `.vcard` DOM nodes consumed ~52 MB `blink_gc`; `region_core.js` called `getBoundingClientRect()` on every touch drag/pinch frame and ran `applyVB()` twice per pinch move.
- **Changed:**
  - `build/basemap/osm_addon.js`: zero-copy charCode integer scanner indexing feature byte-spans (`Int32Array`) into 24×24 cells; lazy per-cell `Path2D` decoding via direct `moveTo`/`lineTo` with a bounded LRU cache (`MAX_COST` smaller on `lowMem`); free `OSMB.L = null` on the main thread after worker init; remove `<script data-wa-bundle>` DOM nodes after execution; zero worker `OffscreenCanvas` after `transferToImageBitmap()`; replace all full-size `BARE` canvases with one viewport-sized transparent label canvas (`LBLC`); actively release (`width=0, height=0`) hidden `BUF` canvases; fix startup `ovPending` double-paint race; pre-bucket `OSMB.P` by class; add `__osmSuspend()` / `__osmResume()` + `visibilitychange` + `pagehide` cleanup.
  - Phone (`lowMem`) pixel budget in `osm_addon.js`: cap base-map `dpr` at 2 (SVG vineyards & labels remain full native 3× vector), cap `MAXA` at `1.6e6` overview / `2.5e6` detail (vs `9e6` desktop), pan margin `18%` rest / `8%` mid-gesture (vs `30%` / `12%`), and 2 detail buffers (vs 3).
  - `build/build_rel.py` + `build/{bordeaux,jura,loire,piedmont,rhone,rioja}/build.py`: emit static data bundles in separate `<script data-wa-bundle="1">` tags with zero closures so engines can GC their source strings; shell `show(tab)` / `closeTab(t)` / `reload(tab)` call `__osmSuspend()` / `__osmResume()` and clear loading timers cleanly.
  - `build/region_core.js`: cache `svgMap` bounds during touch gestures and `ResizeObserver` for `clampVB`, and combine pinch pan+zoom into a single `applyVB()` call per frame.
  - `build/addon.css` + `build/region_base.css`: add `content-visibility: auto; contain-intrinsic-size: auto 420px` to Burgundy/Chablis `.vcard` cards (halving Burgundy `blink_gc`: 52 → 27 MB) and drop permanent `will-change: transform` on `.osmcv`.
- **Measured impact (iPhone 13 emulation, Chromium `memory-infra`):**
  - Burgundy load: `Renderer:canvas` 157.5 → 21.8 MB (−86%), `GPU` 79.2 → 29.5 MB (−63%), `malloc` 251.9 → 109.6 MB (−56%), `partition_alloc` 81.2 → 43.6 MB (−46%), `blink_gc` 52.0 → 27.2 MB (−48%).
  - Bordeaux zoomed in: `Renderer:canvas` 412.1 → 45.0 MB (−89%), `GPU` 316.4 → 65.3 MB (−79%), `malloc` 487.2 → 195.2 MB (−60%).
  - Multi-tab (`oldworld` + `burgundy` + `bordeaux` + `loire`): `Renderer:canvas` 305.7 → 7.1 MB (−98%), `GPU` 171.2 → 14.6 MB (−91%), `malloc` 591.5 → 162.7 MB (−72%), `partition_alloc` 132.2 → 82.9 MB (−37%), combined non-overlapping allocators ~1,001 → ~340 MB (−66%).
- **Trade-offs:** on touch-first / ≤4 GB devices (`lowMem`), the *background* base map renders at 2× Retina (~307 PPI on iPhone) instead of 3× (foreground SVG vineyards, borders and labels stay native 3×), fast pans beyond 18% of screen width briefly show the overview map for ~100 ms before sharpening (vs 30%), and switching back to a previously opened map tab repaints its base map in ~100–200 ms while preserving exact scroll, zoom, selection and filters.
- **Checks:** expanded rule F46 (`rules.js` + `check_feedback.js`) to assert 1 worker, freed `OSMB.L`, removed data `<script>` nodes, bounded phone canvas memory (≤30 MB), and hidden-tab suspend (`0 MB`) → resume (`>0 MB`) across every map tab.
- **Limits:** measured in Chromium iPhone 13 emulation, not physical iOS WebKit; background region tab iframes still keep their DOM/JS heap (~25–50 MB each) until closed with `×` (a further optional trade-off would auto-unload background region iframes on phones).
- **Files:** `build/basemap/osm_addon.js`, `build/build_rel.py`, `build/{bordeaux,jura,loire,piedmont,rhone,rioja}/build.py`, `build/region_core.js`, `build/addon.css`, `build/region_base.css`, `build/check/{rules.js,check_feedback.js}`, `handoff/CHANGELOG.md`, `handoff/notes/AG-001-phone-memory-optimization.md`.
- **Published:** not yet (PR on `ag/phone-memory-perf`).

## CC-035 · 2026-12-17 · Base map keeps painting after a worker fails (AG-001 follow-up)
- **Asked:** "git pull and verify the changes that antigravity made", then, after the review found one regression, "yes, open pr for it".
- **Found:** AG-001 passes the whole gate (static 8/8, both Gist suites, all 12 tabs, F46 on all 9 map tabs). One regression: AG-001 sets `OSMB.L = null` once the workers have the base map, but `fallback()` (a worker reporting `fail`, e.g. an OffscreenCanvas it could not allocate, or `onerror`) still relied on `startLocal()` reading `OSMB.L`. With it gone, `startLocal()` did nothing, the workers were terminated, and `send()` built a job with no strips that never finished: the base map stopped updating for the rest of the visit (`__osmMode()` = "0 workers"). Before AG-001 the page took over painting ("page").
- **Changed:** `build/basemap/osm_addon.js`: the worker answers a new `raw` message with its copy of the data; `fallback()` asks a worker still running for it (the one that sent `fail` still has it), puts it back in `OSMB.L` and paints on the page; if no worker answers within 4 s, or none is left, the overview already on show stays and nothing hangs. `send()` no longer starts a job with no workers. `__osmFallback()` lets the checks trigger the path.
- **Checks:** new rule F47 (phone context of `check_feedback.js`): after `__osmFallback()` every map tab ends up in "page" mode with the data back and a painted canvas.
- **Limits:** a worker that crashes outright with no other worker left (one worker on phones) cannot hand the data back; the page then keeps the overview picture instead of repainting closer views.
- **Files:** `build/basemap/osm_addon.js`, `build/check/check_feedback.js`, `build/check/rules.js`, `handoff/CHANGELOG.md`.
- **Published:** not yet.

## AG-002 · 2026-12-17 · Base map worker fallback failover & state cleanup (CC-035 follow-up)
- **Asked:** after reviewing PR #47 (`CC-035`): "does the logic of the latest pr make sense?" → "can you fix those bugs?"
- **Found:** four edge cases in `CC-035`'s `fallback()` / `toLocal()` rescue path in `build/basemap/osm_addon.js`:
  1. If the worker chosen to rescue `OSMB.L` died (`wk.onerror`) mid-rescue, `fallback()` returned early (`if (core || rescue) return;`) instead of trying another surviving worker, stalling for 4 s and failing to recover on multi-worker desktop even when healthy sibling workers remained.
  2. If a worker replied `{ t: "raw", L: null }` (not yet initialized), `toLocal()` terminated all workers instead of asking the next untried live worker.
  3. `fallback()` and `toLocal()` cleared `job`/`queued` but left `pendingW`, `ovPending`, and `ovWant` stale if fallback fired mid-paint.
  4. `pagehide` did not clear a pending `rescue` timeout.
- **Changed:** `build/basemap/osm_addon.js`:
  - Track `rescueWk` and per-worker `__rawTried`; prefer a healthy sibling (`w !== failedWk`) when picking a rescue worker.
  - When `rescueWk` dies (`wk.onerror`), replies with empty `L`, throws on `postMessage`, or hits the 4 s timeout, immediately clear `rescue` and fail over to the next untried live worker (falling into `toLocal()` immediately once none remain).
  - Hoist `pendingW`/`ovPending`/`ovWant` declarations before `toLocal()` and reset them in both `fallback()` and `toLocal()`; clear `rescue` on `pagehide`.
- **Checks:** extended rule `F47` (`rules.js` + `check_feedback.js`) to test desktop mid-rescue failover (`window.__osmFallback({ failFirst: true })`, terminating the first rescue worker and firing `onerror` so a sibling must recover within 3 s) alongside the existing phone fallback check.
- **Limits:** if the lone worker on a phone dies outright (hard process/OOM crash) after `OSMB.L` was freed, keeping `ready = false` with the existing overview canvas remains intentional so the main thread does not re-allocate 6–10 MB during an OOM.
- **Files:** `build/basemap/osm_addon.js`, `build/check/check_feedback.js`, `build/check/rules.js`, `handoff/CHANGELOG.md`, `handoff/notes/AG-002-fallback-rescue-fixes.md`.
- **Published:** not yet (branch `ag/cc035-fallback-fixes`).

## CC-036 · 2026-12-29 · Map navigation: steady picking and moving on every map
- **Asked:** "Take a look at each of the maps first on burgundy and other maps, the navigation is very fidgety, like I can't seem to select the village region easily. Can you fix that?"
- **Found (real mouse input in Chromium, 1440×900):**
  - Burgundy, opening view: most villages are 7 to 25 px across and covered by climats of 1 to 3 px. A click on a village's middle picked a climat, or fell in a gap; one that wobbled 4 px picked nothing on any of the 37 villages tried.
  - A click on bare ground flew back out a level, or to the whole map, on Burgundy, Chablis and the six region maps. On the region maps a click on another company's (grey) vines or on the open appellation's own ground also moved the camera.
  - Wheel events were not limited: one large scroll event zoomed the Old World map 27×. Speeds differed per map (0.0016 to 0.0024 per px; pinch 0.004 to 0.011).
  - The scroll a Mac trackpad keeps sending after the fingers lift cancelled the flight to a place just clicked. The second click of a double click picked whatever had flown under the pointer.
  - Old World counted the pointer's path, not its distance, so a jittery press never became a click, and a flight was not cancelled by a drag.
  - Piedmont: the hairlines of 241 crus lay over the villages and took their clicks; with a cru picked, the first click on another village only closed the cru.
- **Changed:**
  - `build/mapnav.js` (new): one set of wheel, trackpad, drag, pinch and click handling for all ten maps. Click tolerance 6 px (touch 10), eased and limited zoom, scroll tail ignored after a click or drag, double click picks once, a page scroll that carries the map under the pointer keeps scrolling the page. `MAPNAV.near` finds the nearest thing a few pixels away.
  - `build/burgundy_nav.js` (new, Burgundy and Chablis): while climats are too small to aim at, the whole village answers, up to 16 px beside it; hovering names it and lights it up, and a click opens the one named. Region names (Côte de Nuits, …) and village names are clickable. Climats and lieux-dits show a name tip in the village view. `build_rel.py` takes the original page's own listeners out (asserted).
  - `build/region_core.js`: near misses pick the nearest area (14 px) or plot (7 px), shown by a tip and an outline before the click; region and appellation names are clickable; opening a place from a view already deep inside it leaves the camera alone.
  - Bare ground now only lets go of the open producer, village or climat; the camera never moves. This replaces C019's "Clicking empty ground steps back a level". The way out is a new **All** button under + and − (new on Burgundy and Chablis, which had none), the button above the map, or zooming out.
  - `build/oldworld/page.js`: the shared gestures, the same near-miss help, eased + and −.
- **Checks:** new rule F48 on all ten maps (`checkNav` in `check_feedback.js`).
- **Limits:** tested with Chromium mouse, wheel and touch events, not on a physical trackpad. Where two appellations share the same ground (Côte de Beaune inside Beaune, Blagny inside Meursault) the opening view offers the smaller or nearer one; zoom in once, use the village list or search for the other.
- **Files:** `build/mapnav.js`, `build/burgundy_nav.js`, `build/build_rel.py`, `build/addon.css`, `build/region_core.js`, `build/region_base.css`, `build/{bordeaux,jura,loire,piedmont,rhone,rioja,oldworld}/build.py`, `build/piedmont/page.{js,html}`, `build/oldworld/page.{js,html}`, `build/check/{rules.js,check_feedback.js}`, `.github/workflows/ci.yml`, `README.md`, `handoff/PRIMER.md`, `handoff/CHANGELOG.md`, `handoff/notes/CC-036-map-navigation.md`.
- **Published:** 29 Dec 2026, 8FxjUAy9 version 1798581817-db55, from this branch (ten map pages; index, cellar and wines unchanged).

## CC-038 · 2026-12-29 · Drinking windows in My Cellar: over the hill, drink now or hold
- **Asked:** "add estimated drinking window for each cuvee (and if they are over the hill, drink now or hold)", after the map navigation fix (CC-036).
- **Changed:**
  - `tabs/cellar-windows.json` (new): a window for all 146 wines and vintages in the cellar, keyed by `iWine`: 56 from critics' published windows, 13 from the producer's own guide, 77 our estimate with the reasoning. `tabs/build.js` embeds it in `#windows-data` and fails if the marker is missing.
  - `tabs/cellar.src.html`: label and years on every row; three filter buttons with bottle counts; "Drink first" sort; counts per cuvée heading; a Drinking window section in the pane after the grapes; a footnote on what the labels mean. A window set in CellarTracker wins.
- **Why / context:** the label comes from today's year, so it moves on each January with no rebuild. On 29 Dec 2026: 20 bottles over the hill, 173 drink now, 38 hold.
- **Checks:** new rule F50 (`rules.js`, `check_feedback.js`): labels and counts against the data, filters, sort, pane, contrast in all three theme states, fit at 390 and 320 px. `static_check.js` and F38 check that every wine has a valid window and that links are http(s).
- **Limits:** more than half the windows are estimates, marked "est."; all assume good storage. CellarTracker's community windows were not used.
- **Files:** `tabs/{cellar.src.html,build.js,cellar-windows.json}`, `build/original/cellar.html`, `build/check/{rules.js,check_feedback.js,static_check.js}`, `README.md`, `handoff/{CHANGELOG.md,PRIMER.md,SOURCES.md}`, `handoff/notes/CC-038-drinking-windows.md`.
- **Published:** 29 Dec 2026, artifact 8FxjUAy9 version 1798582040-c433: `cellar.html` only, on top of the map navigation fix (CC-036, version 1798581817-db55).

## CC-037 · 2026-12-29 · My Cellar on the maps
- **Asked:** "After that, add the cellar on map", in the same message as the navigation fix (CC-036) and the drinking windows (CC-038). The idea picked: mark the producers and vineyards owned, and link each bottle to its place.
- **Changed:**
  - `build/cellar_places.js` (new, in the shell): matches each cellar wine to a place by exact name, against an index made from the maps' own data at build time (`build/xidx.py`, `places_index()`). Falls back to the appellation, then the region, rather than guess an estate. Holds one cellar listener for all maps.
  - `build/cellar_map.js` (new, on all ten map pages): gold markers with the number of bottles, shared where places are too close to tell apart; gold outlines round the vines; "In your cellar" in the panels; a "My bottles" button, remembered in the browser. A drag or the wheel on a marker goes to the map.
  - `build/oldworld/page.js`: slots for "In your cellar" and a small `window.__ow` for the markers. The first panel counts bottles per region and says how many come from places with no map.
  - `tabs/cellar.src.html`: a Map link beside CT and WS, "On the map" in the pane, and `window.__openCellar(query)`, which the maps use to show one wine.
- **Checked against the cellar backup (147 rows, 231 bottles):** all 129 French, Italian and Spanish bottles have a place. The other 102 come from places with no map: California 89, Hungary 7, Lebanon 4, South Africa 1, Mexico 1.
- **Checks:** rule F49 on every map tab and My Cellar (markers, click, drag, panel lists, "My bottles", dark contrast, nothing shown when the cellar can't be read, Map link there and back); matcher cases in `static_check.js`.
- **Follow-up the same day (13 wines added to the live cellar since the 15 Dec backup):** the maps read the live cellar, so they were already marked and the 7 that left were gone. Four now open something closer: Château La Fleur de Gay is the map's Lafleur de Gay; a "Mâcon + village" wine goes to Mâcon-Villages; a regional Burgundy (Bourgogne, Hautes-Côtes) opens its grower. `build_rel.py`: a grower opened from another tab waits until that tab is ready, so its Back button and bottles are there. F49 also changes the cellar while a map is open and checks that the markers follow. Live cellar on 29 Dec: 233 bottles, 131 on a map, 102 with none.
- **Limits:** a producer with no vines on the map is marked in the middle of its appellation, and the marker says so. Judgement calls: Domaine des Tours goes to Château des Tours (same owner), Château-Grillet's Côtes du Rhône to Château-Grillet, second wines to their château.
- **Files:** `build/{cellar_places,cellar_map}.js`, `build/{build_rel,xidx}.py`, `build/oldworld/page.js`, `tabs/cellar.src.html`, `build/original/cellar.html` (generated), `build/check/{rules,check_feedback,static_check}.js`, `README.md`, `handoff/PRIMER.md`, `handoff/notes/CC-037-cellar-on-maps.md`.
- **Published:** 29 Dec 2026, artifact 8FxjUAy9 version 1798582414-4db4, from this branch, which holds CC-036 and CC-038 too. The follow-up is live as version 1798583526-4a41, from this branch with CC-039 merged in; wines.html was left as the Wines to Try thread had just saved it.

## CC-039 · 2026-12-29 · Drinking windows for the 13 newest wines, and "No window yet"
- **Asked:** "why are there bottles that are missing drinking windows? like the PYCM bottles"
- **Found:** CC-038 researched the wines in `data/cellar-export.json` (15 Dec). The live cellar has 13 wines (23 bottles) added since.
- **Changed:**
  - `tabs/cellar-windows.json`: windows for all 13 (4 critics, 1 producer, 8 our estimates).
  - `tabs/cellar.src.html`: a bottle with no entry says "No window yet" on its row, and a fourth button lists them, shown only when there are any.
  - `AGENTS.md`: whoever adds a bottle to the Gist also researches its window.
- **Why / context:** an automatic guide by type of wine was tried and dropped, because it called many mature wines over the hill (numbers in the note).
- **Checks:** F50 also opens My Cellar with a bottle nobody has researched.
- **Limits:** the same 13 wines still have no grapes, critics' scores or market price, so `data/cellar-export.json` is not refreshed here.
- **Files:** `tabs/{cellar-windows.json,cellar.src.html}`, `build/original/cellar.html`, `build/check/{rules.js,check_feedback.js}`, `AGENTS.md`, `handoff/CHANGELOG.md`, `handoff/notes/CC-038-drinking-windows.md`.
- **Published:** 29 Dec 2026, artifact 8FxjUAy9 version 1798582730-4fd4: `cellar.html` only, on top of the cellar maps (CC-037, version 1798582414-4db4).

## CC-040 · 2026-12-29 · Wines to Try as a buying shortlist
- **Asked:** "how would a buying shortlist different from want to try?", then "yes, make that change" to the answer: keep one list, and show each wine's target price, the best offer found (shop and date) and what the owner already has that is similar, with a filter for wines at or under target.
- **Changed:**
  - `tabs/wines.src.html`: a buying section in each open card (target price to edit, best offer, "You already own"), a summary line on the closed card, and the "At or under target" button. New fields in the `wines` records: `targetUsd`, `targetBy`, `targetNote`, `offers`, `offersChecked`.
  - `build/wines_gist_sync.js`: plain names for the new fields when the owner has to choose between the atlas and GitHub.
  - `tabs/build.js`: `--wines` rebuilds this page alone.
- **Data (29 Dec, in the atlas database and the owner's Gist, not in this repository):** offers for all 20 wines on the list and a suggested target for 19, 10% under the usual US price. The Gist held 3 wines and 2 researched sheets that the atlas database did not have; they are now in both.
- **Checks:** new rule F51 on made-up wines and a made-up cellar (labels, filter, saving and clearing a target, order of what is owned, old and undated prices, an unreadable cellar, contrast in all three theme states, fit at 390 and 320 px).
- **Limits:** offers are a snapshot, not a live feed; some come from saved copies of shop pages, and the page shows their date or says it is not known. Shipping and tax are not included. Four of the 20 have only offers for cases of six.
- **Files:** `tabs/{wines.src.html,build.js}`, `build/original/wines.html` (generated), `build/wines_gist_sync.js`, `build/check/{rules.js,check_feedback.js}`, `README.md`, `handoff/{CHANGELOG.md,PRIMER.md}`, `handoff/notes/CC-040-buying-shortlist.md`.
- **Published:** 29 Dec 2026, artifact 8FxjUAy9 version 1798583495-36cc: `wines.html` only, on top of version 1798582730-4fd4 (CC-039). The other pages were updated after it from the CC-037 branch (version 1798583526-4a41).

## CC-041 · 2026-12-30 · A California tab, outside the Old World
- **Asked:** "build the california tab but make sure the world map doesn't get messed up, maybe have it as its own tab outside of the old world". Scores: "don't ever reference vivino for score going forward".
- **Changed:**
  - `build/california/` (new) builds `california.html`: nine regions, 120 AVAs with the smaller ones inside the larger, 200 wineries at their doors, 63 famous vineyards, about 67,000 mapped vineyard fields; panels with grapes and styles, top wines by AVA, rough prices and bottles, Wine Enthusiast scores by vintage (187 of 200 wineries), and terrain.
  - `build/build_rel.py`: a fourth fixed top-bar tab, between Old World and My Cellar.
  - My Cellar on the maps: all 89 California bottles are placed, at the winery or at the famous vineyard on the label. The Old World panel says how many are in California and links there.
  - `build/region_core.js`, `build/backnav.js`: a famous vineyard can be picked and linked to (`place=vs~…`), and an AVA goes back to the AVA it sits in.
- **Why / context:** the Old World map and its data are untouched; its page differs only by the shared cellar script.
- **Checks:** new rule F52 (own button reachable at 1400, 390 and 320 px; the Old World map keeps its 53 regions, none American); F29, F12, F19 and F37 know the fourth tab; California wines in F49 and in the `static_check.js` matcher cases.
- **Limits:** no plots or owners (no open statewide register). Vineyard fields cover all grapes, so some in the Central Valley are table or raisin grapes. Famous vineyards are points, and 7 of them mark only the AVA. Tiers, prices, bottle counts and the choice of wineries are our own estimates. Southern California, the San Joaquin Valley south of Lodi and the far north are not on the map.
- **Files:** `build/california/`, `build/{build_rel,xidx}.py`, `build/{region_core,backnav,cellar_places,cellar_map}.js`, `build/check/{rules,check_feedback,static_check}.js`, `tabs/shell.html` and `build/original/index.html` (page description), `.github/workflows/ci.yml`, `.gitignore`, `README.md`, `handoff/{CHANGELOG,PRIMER,SOURCES}.md`, `handoff/notes/CC-041-california-tab.md`.
- **Published:** 30 Dec 2026, artifact 8FxjUAy9 version 1798596904-189c: every page except `cellar.html` and `wines.html`, built with the Savoie map (CC-042) in it. Two `publish_files` calls, because all the pages together pass the 64 MB limit of one.

## CC-042 · 2026-12-30 · A Savoie map
- **Asked:** "also build me a savoie map". Scores: "don't ever reference vivino for score going forward".
- **Changed:**
  - `build/savoie/` (new) builds `savoie.html`: six sectors, 28 crus and areas, 75 producers at their wineries, with wines, rough prices, bottles, published hectares, critics' scores (critic named on each) and terrain. Crus are shaded by wine colour.
  - Linked from Savoie on the Old World map, from search on every map, and from My Cellar: a Savoie bottle opens its producer, or its cru if the producer isn't on the map.
  - `build/xidx.py`, `build/cellar_places.js`: an appellation can carry other names, so "Vin de Savoie Apremont" on a bottle finds Apremont.
- **Follow-up the same day:** 135 Wine Enthusiast scores, and two producers they cover, Les Rocailles (Pierre Boniface) and Famille Richel. Older reviews are folded in the panels.
- **Second follow-up the same day (the owner opened the French government sites to the cloud session):**
  - Crus are on INAO's own plot-by-plot outlines. Chignin-Bergeron and Marestel are areas of their own, and land that may carry several names says so. Land with only the regional name has areas of its own ("Vin de Savoie (Chambéry)" and so on).
  - 34 producers show the vines their companies own, 1,183 plots and 249 ha, in the colour of their dot, with how sure we are of the match. Grey is other companies; green is vineyard whose owner is not public.
  - Rock under every cru and every plot, a "Colour by soil" button and a geology map layer.
  - Seven more producers, found through the land register: Les Fils de René Quenard, L'Épervière, Philippe Chapot, Vignobles Perceval, Château de la Violette, Château de la Mar, Domaine de Senoche.
- **Why / context:** cru villages, colours and grapes follow INAO's rules. CC-041 is the California tab, made at the same time on its own branch.
- **Checks:** new rule F53 (every official cru on INAO's outline, shared land, owners and rock per cru, every producer's dot and plots, wines by cru, critic named on every score, no Vivino); a Savoie wine in F49; three matcher cases in `static_check.js`.
- **Limits:** most growers rent or own in their own names, which France does not publish, so 41 producers have no plots. The mapped vineyard (2,634 ha) is more than the roughly 2,000 ha in production. INAO's file marks Crépy only at Douvaine and Monthoux on 0.8 ha, so we added the delimited land of the other villages in their rules. 23 producers have a published score; Decanter's and Jancis Robinson's member-only scores are not used. Prices, tiers and bottle counts are our estimates.
- **Files:** `build/savoie/`, `build/{build_rel,xidx}.py`, `build/{appinfo_data,cellar_places}.js`, `build/oldworld/{page,regions}.js`, `build/check/{rules,check_feedback,static_check}.js`, `.github/workflows/ci.yml`, `README.md`, `handoff/{CHANGELOG,PRIMER,SOURCES}.md`, `handoff/notes/CC-042-savoie-map.md`.
- **Published:** 30 Dec 2026, artifact 8FxjUAy9 version 1798596156-89bb: every page except `cellar.html` and `wines.html`, which did not change. The follow-up went up as version 1798598002-0093, from a build that also holds California (CC-041): every page except `oldworld.html`, `cellar.html` and `wines.html`. The second follow-up is version 1798600487-1ec7, the same pages again.

## CC-043 · 2026-12-30 · California wineries drawn as their land, not as pins
- **Asked:** "can you draw out the winery on the california map as opposed to a pin on the map?"
- **Changed:**
  - `build/california/land.py`, `estates.py`, `land_data.js` (new): 188 of the 200 wineries are drawn as the property they stand on, with the vines there in darker green, their buildings, and the winery's own building solid. 11 work from a town street or a business park and are drawn as that building. Jonata keeps its dot, and its panel says why.
  - A winery is a dot only while its land would be too small to see. The outline is solid when the match is confirmed (166) and dashed when it is only likely (22 whole properties, and part of 14 others).
  - A winery's panel has "Its land": hectares and acres, vines on it, how we matched it, and that it may own or rent more. Six wineries whose land is in separate places have a "Show all of its land" button.
  - Wineries' names and "Zoom to the winery" now go to the winery's own building and land. Six wineries that stood in the wrong place were moved: Peay, Pisoni, Bernardus, Chalone, Philip Togni, Bryant. So were the Pisoni, Sleepy Hollow and Double L vineyards.
- **Why / context:** California publishes property lines but not who owns them, so this shows where a winery stands and never claims to show all it owns. Read as the land and vines together with the buildings; the buildings alone would have been the narrower reading.
- **Checks:** new rule F54 (every winery drawn, dashed when only likely, said in the panel, opens on a click, name clear of the building; dots kept in the whole-state view).
- **Limits:** property lines and the crop map are up to about 20 m out against each other. Napa's list is from 2018 and Monterey's ranch map from 2017. The solid building is our best guess. Estates on several properties under other addresses are not complete (Quintessa, for one).
- **Files:** `build/california/{land,estates,vineyards,producers,build}.py`, `build/california/{page.js,page.html,land_data.js,ca_data.js}`, `build/check/{rules,check_feedback}.js`, `.gitignore`, `README.md`, `handoff/{CHANGELOG,PRIMER,SOURCES}.md`, `handoff/notes/CC-043-california-winery-land.md`.
- **Published:** 30 Dec 2026, artifact 8FxjUAy9 version 1798656822-5716: `california.html` only, no other page changed.

## CC-044 · 2026-12-30 · The atlas opens faster
- **Asked:** "why is loading the artifact taking so long now?", "the load time on the website is also materially longer now", then "can you optimize the loading?"
- **Changed:**
  - A fresh open always starts on Old World. It used to reopen the last top-bar tab, which since CC-041 could be California (11 MB). A `#tab=` link or a reload still opens its tab. The shell no longer saves `wine-atlas-tab`.
  - `build/latedata.py` (new), the last build step on every map page: the base map and the vineyards with no named owner move behind the page's scripts as plain text. The map, search and clicks work after the first 0.7 to 2.3 MB instead of the whole 2 to 13 MB. Then the vineyards and the streets are drawn as they arrive. Pages stay self-contained, with the same data.
  - `build/region_core.js`: `dpath()` rewritten (twice as fast, same shapes); unnamed vineyards drawn from a text rewrite and a transform; geology shapes and the cross-atlas search list are made when first used.
  - Burgundy and Chablis, by asserted edits in `build_rel.py`: the "which domaines bottle this vineyard" table looks only at the wines of that village (same result), and the village cards are built right after the map shows.
- **Measured** (4 times slower processor, 20 Mbps, middle of 3 runs, until the tab can be used): California 5.3 s to 1.8 s, Burgundy 5.8 to 2.7, Southern Rhône 5.0 to 1.5, Loire 4.6 to 1.3. With streets and vineyards all drawn: 6.3 to 4.3, 6.9 to 5.3, 5.8 to 3.3, 5.7 to 5.3. A plain visit that used to reopen California (4.8 s) now opens Old World (0.8 s).
- **Checks:** `static_check.js` keeps the heavy layers at the end and the first part under 2.6 MB. New rule F55: a fresh open starts on Old World and downloads no other map; each map works with its heavy layers held back; nothing is missing once they are in. Before and after screenshots of the maps compared pixel by pixel (light, dark, phone; whole region, close in, closer in, geology).
- **Files:** `build/{latedata,build_rel}.py`, `build/{region_core,addon}.js`, `build/region_base.css`, `build/basemap/osm_addon.js`, `build/{bordeaux,jura,loire,rhone,rioja,savoie}/page.js`, `build/check/{rules,check_feedback,static_check}.js`, `README.md`, `AGENTS.md`, `handoff/{CHANGELOG,PRIMER}.md`, `handoff/notes/CC-044-faster-loading.md`.
- **Published:** 30 Dec 2026, artifact 8FxjUAy9 version 1798660600-fd5e: all 15 pages. Not timed on claude.ai itself, which needs the owner to be signed in.
