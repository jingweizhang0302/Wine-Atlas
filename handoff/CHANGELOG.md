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
