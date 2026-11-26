# Wine Atlas: primer for a Claude picking this up

This is the standing background for the Wine Atlas. Every handoff package includes it. The
change log (CHANGELOG.md, or the "Changes in this package" section of a package's HANDOFF.md)
says what changed and why. This file says what the thing is and how to work on it.

## What it is

- A private claude.ai artifact: https://claude.ai/artifact/8FxjUAy9QeE78biFA7KL6x
  - It belongs to the project owner.
  - It has three tabs: **Burgundy**, **Chablis** and **Wines to Try**.
  - Capabilities: `db` and `user`.
- It was imported on 2026-11-24 from an older public "Wine Atlas" shared from outside the organisation:
  https://claude.ai/artifact/8eZ1U8fJPfyLVs4zmQpuVc.
  - The owner can't edit that one, and its database wasn't readable.
  - Those imported pages are `build/original/*.html`. Everything since is layered on top of them.
- **Database:** collection `wines`, shared by the Wines to Try list and the atlas stars.
  - Fields: name, category, status (to-try/tried), researched, producer, appellation, grapes, priceUsd, myNote, source/atlasLink, …
  - It was empty on 2026-11-25.
  - It lives in the artifact, not in these files. Read and write it with the ArtifactData tool on the URL above.

## Files

The paths below are relative to the `wine-atlas/` folder. A full package's `files/` mirrors this layout.

| Path | What it is |
|---|---|
| `index.html` | The tab shell (iframes). This is the page that gets published. |
| `burgundy.html`, `chablis.html`, `wines.html` | Built pages, published alongside `index.html`. |
| `bordeaux.html` | Bordeaux page (v16), built by `build/bordeaux/build.py`, which `build_rel.py` calls at the end. Not derived from any original page: its own HTML (`page.html`) and script (`page.js`), plus the shared `basemap/osm_addon.js`. |
| `oldworld.html` | Old World map (France, Spain, Italy; v31), the first tab (key `oldworld`), built by `build/oldworld/build.py` (called by `build_rel.py`). Regions link to the other tabs by tab key (`regions.js`). |
| `jura.html` | Jura page (v30), built by `build/jura/build.py` (called by `build_rel.py`) from the Bordeaux page's code. Pipeline: `process.py` → `data.py` → `bmap.py` → `build.py`; producers and register links in `domaines.py`, wine facts in `wineinfo.py`. |
| `piedmont.html` | Piedmont page (v40), tab key `piedmont`, built by `build/piedmont/build.py` (called by `build_rel.py`) from the Jura page's code. Pipeline: `data.py <dem> <ov>` → `bmap.py <ov>` → `mkpage.py` → `mkhtml.py` → `build.py`; villages, crus and producers in `producers.py`, wine facts in `wineinfo.py`, styles and grapes in `appinfo.py`. No owner register in Italy: producers are winery dots tied to the villages of their crus. See C041. |
| `nrhone.html`, `srhone.html` | Northern and Southern Rhône pages (v37; one page per region, was `rhone.html` v33), tab keys `nrhone`/`srhone`, both built by `build/rhone/build.py` (called by `build_rel.py`). Pipeline: `process.py` → `scores.py` → `data.py <dem> <ov> north|south` → `bmap.py <ov> north|south` → `build.py`; domaines in `domaines.py`, wine facts and top wines in `wineinfo.py`, styles and grapes in `appinfo.py`. See C034, C039. |
| `rioja.html` | Rioja page (C042), tab key `rioja`, built by `build/rioja/build.py` (called by `build_rel.py`) from the Rhône page's code. Pipeline: `process.py <overture dir>` → `data.py <dem dir>` → `bmap.py <overture dir>` → `build.py`. Bodegas in `bodegas.py`, prices in `wineinfo.py`, grapes and styles by zone in `appinfo.py`, Viñedos Singulares in `raw/vs_2022.tsv`. No plots: Spain keeps vineyard owners private. |
| `build/oldworld/` | Old World sources: `geo.py <download dir>` (writes `ow_data.js` from INAO commune lists in `raw/`, commune outlines, the EU wine PDO inventory `EU_PDO.gpkg` and Natural Earth), `regions.js` (France pane text), `regions_es_it.js` (Spain/Italy), `page.html`, `page.js`. |
| `build/bordeaux/` | Bordeaux sources. `chateaux.py` (regions, appellations, ~125 châteaux with classification and register-owner links), `process.py` (joins `raw/` into `raw/stage.pkl`), `data.py <demdir> <ovdir>` (writes `bdx_data.js`), `bmap.py <ovdir>` (writes `osm_bordeaux.js`), `vint_bdx.json` (Wine Spectator scores + own-words notes), `raw/` (register rows, cadastre geometry, INAO outlines, BRGM geology as fetched). |
| `build/original/*.html` | The pages exactly as imported. Never edit them. They are the base layer. |
| `build/build_rel.py` | **The build.** It writes the four pages from `build/original` plus the pieces below. Usage: `python3 build/build_rel.py [outdir]`. |
| `build/addon.js`, `build/addon.css` | Main add-on, appended before `</body>`: terrain, vintages, ownership, registry plots, search, links, outline fixes. It works by wrapping the page's own global functions (renderMap, markSel, zoomTo, prodBlock, growersFor, infoClimat0, …). |
| `build/basemap/osm_addon.js` | The street base map and the map speed work: canvas rendering, setVB/applyVB replacements, plotWines memo. |
| `build/ter_*.js` | Terrain per climat (Copernicus GLO-30 DEM). |
| `build/vint.js` | Vintage scores and notes. |
| `build/reg_*.js` | Land registry plots, `REGP`. |
| `build/idx_*.json` | Cross-atlas search index. |
| `build/basemap/osm_*.js` | Base map data, `OSMB`. |
| `build/*.py`, `build/basemap/*.py` | Scripts that made the data files. They need raw downloads that are not kept: Overture parquet is about 460 MB and the DEM about 130 MB. See "Data sources". |
| `build/build.py`, `build/basemap/build.py` | Older copies of the build with a hard-coded scratch path. Use `build_rel.py` instead. |
| `build/registry/p3.txt`, `namesg.json` | Raw registry extract (parcels and owner names) that `regclip*.py` / `regpack.py` turn into `reg_*.js`. |
| `build/*.js` (audit, auditreg, dumprf, shotzoom, strips, ov), `build/basemap/perf.js`, `regsync.js` | Playwright checks: outline audit, screenshots, frame-rate test, zoom-sync test. Serve the folder with `python3 -m http.server 8765` first. |
| `build/check/` | **The feedback check** (`check_feedback.js`, rules in `rules.js`): every tab against every request the owner has made. See "Feedback check" below. |

Besides the appended block, the build changes the original pages in three places. All three
are asserted in `build_rel.py`, so a mismatch fails loudly:

1. `index.html`: `#tab=…&place=kind~slug~name` deep links.
2. `kfold()` is memoised (speed).
3. The region-chip click moves the map first and re-renders the cards 470 ms later (smoothness).

## How to update the artifact

1. Make changes in `build/` (add-ons or data). Never change `build/original`.
2. Run `python3 build/build_rel.py`, then `node build/check/check_feedback.js`. Fix every failure before publishing, or say in the change log why it stays. Check anything else by hand with Playwright.
   - Use `applyVB(v)` (and set `vbCur`) to move the map in tests. Setting the viewBox attribute directly skips the zoom classes and line widths.
3. Publish with the Artifact tool, to the same URL:
   - `file_path` = `index.html`
   - `files` = {`burgundy.html`, `chablis.html`, `wines.html`, `bordeaux.html`, `oldworld.html`, `jura.html`, `nrhone.html`, `srhone.html`, `loire.html`, `piedmont.html`, `rioja.html`} (files left out stay as published)
   - Leave capabilities out so db and user carry over.
   - The Artifact tool only reads files under the working directory or scratchpad: copy the built pages there first.
   - Only the owner's account can update this URL. Anyone else must publish a new artifact and say so.
4. Append an entry to `handoff/CHANGELOG.md` (format at the top of that file), so the next package carries the context.

## Feedback check (run it for every change and every new tab)

`node build/check/check_feedback.js` opens each tab in the shell in headless Chromium (no server needed; it answers requests from the folder itself) and tests it against the owner's past requests. It writes `build/check/report.md` and exits 1 if any rule fails.

- **New tabs are found on their own**: every key in index.html's `PAGES`, plus any top-level `*.html` not yet in the shell (checked in a stand-in shell, failing F19 until it is added).
- **Rules apply by page family**, detected from what the page defines, not by tab name. A region tab built from the Bordeaux page's code (`infoCh`, `infoApp`, `CH`, `APPS`, `REG`, `S`, `#clist [data-go]`, `#cdrawer`, `backnav.js`, `osm_addon.js`) gets every region rule. A page that fits no family fails F00, so a new tab must keep that contract.
- **The rules** (`rules.js`, each with its source request): list rows open the side drawer · the map fills the pane and the base map covers the view at home, zoomed out and at all four edges (`OSMB.C`) · merged estates split (exceptions listed in `MERGED_OK` with the reason) · Wine-Searcher links `/1/usa-ca/-/ndpe` with the shared auction box (`input[data-wsauct]`, localStorage `atlas-ws-auction`) · critics' score grid by vintage (`ul.scores`) · top wine with WS/CT, tier, price, bottles · Old World grape chips white/red/both · appellation panels list grapes and styles as colour-coded chips (`data-gcol="r|w|p|b"` on grape chips, `data-wstyle="r|w|p"` on style chips) · labels 7-18 px on screen and not overlapping (SVG labels and the base map's town names) · back buttons on producer and appellation panels (`.bk-btn`) · Old World borders and a link to every region tab · no "Copy link" · no selection box · plot hover names (`.maptip`) · other appellations grey and clickable · slope profiles in metres · deep links · tab in the shell, the publish list and the build.
- `node build/check/check_feedback.js piedmont` checks one tab; `--dir <folder>` checks pages built elsewhere (`python3 build/build_rel.py <folder>` first); `--quick` skips the slow label pass.
- **When the owner asks for something new**, add a rule to `rules.js` and its check to `check_feedback.js` in the same change, so it is held on every tab from then on.
- `handoff.py` runs the check on the published pages and puts the report in each package.

## Data sources (and what was reachable)

- **Climat outlines:** OpenStreetMap, plus the original atlas's own reference-map tracings (dashed).
  - The 2026-11-24 audit fixes are applied at runtime in addon.js. The Chambertin and Clos de Bèze overlap and the Clos de Vougeot premier-cru overlap are fixed.
- **Terrain:** Copernicus GLO-30 DEM, from the public `copernicus-dem-30m` S3 bucket.
- **Vintages:** Wine Spectator scores, with notes in our own words from Wine Spectator and Jancis Robinson. Those sites only opened in the built-in browser on the owner's Mac.
- **Real plot ownership:** Etalab cadastre parcels joined to the DGFiP "parcelles des personnes morales" file (companies only).
  - Individuals are not public and are drawn hatched.
  - It was fetched through the built-in browser, because data.gouv hosts are blocked from the cloud container.
  - Plots cover 577 of 650 climats. The rest show schematic strips, labelled as schematic.
  - Register owner names (often GFA/GFV holding companies) are linked to atlas domaines only by strict name match.
  - One manual alias: Vignoble des Cabottes = Bouchard Père & Fils, confirmed by the owner.
- **Base map:** OpenStreetMap via Overture Maps release 2026-11-18.0 on `overturemaps-us-west-2` S3, read with pyarrow over HTTP ranges (`ovt.py`) and thinned per page (`basemap.py`).
  - Overpass, geofabrik, jsdelivr and unpkg are blocked from the container.

## Known limitations

- Ownership needs care:
  - The schematic strips have the right shares but invented positions.
  - Registry ownership misses individuals.
  - Owner-name matching is strict, so some domaines don't link.
- Small outline mismatches remain in Chambolle (Les Combottes, Les Véroilles, Les Feusselottes).
- The Enfant Jésus registry block is 4.46 ha, against the 3.92 ha usually quoted.
- Burgundy's page is about 6.7 MB because of the base map data.
- After a zoom stops, the base map redraws once at the new scale, so fine detail sharpens a moment later.
- Not built from the Burgundy Atlas comparison: vineyard-vs-vineyard compare and image export. The "Copy link" button was removed at the owner's request.

## Owner preferences seen so far

- Ask before editing or deleting the owner's existing files.
- The owner prefers fixes judged against Burgundy Atlas (burgundyatlas.com) when drawing vineyards.
- They want the map smooth: performance regressions get noticed.
