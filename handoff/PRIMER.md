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

Besides the appended block, the build changes the original pages in three places. All three
are asserted in `build_rel.py`, so a mismatch fails loudly:

1. `index.html`: `#tab=…&place=kind~slug~name` deep links.
2. `kfold()` is memoised (speed).
3. The region-chip click moves the map first and re-renders the cards 470 ms later (smoothness).

## How to update the artifact

1. Make changes in `build/` (add-ons or data). Never change `build/original`.
2. Run `python3 build/build_rel.py`, then check the result with Playwright on a local server.
   - Use `applyVB(v)` (and set `vbCur`) to move the map in tests. Setting the viewBox attribute directly skips the zoom classes and line widths.
3. Publish with the Artifact tool, to the same URL:
   - `file_path` = `index.html`
   - `files` = {`burgundy.html`, `chablis.html`, `wines.html`}
   - Leave capabilities out so db and user carry over.
   - Only the owner's account can update this URL. Anyone else must publish a new artifact and say so.
4. Append an entry to `handoff/CHANGELOG.md` (format at the top of that file), so the next package carries the context.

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
