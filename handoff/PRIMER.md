# Wine Atlas: primer for coding agents picking this up

This is the standing background for the Wine Atlas. `handoff/CHANGELOG.md` and `handoff/notes/`
say what changed and why; `AGENTS.md` (and `CLAUDE.md`) hold the standing engineering guardrails
and pre-PR verification gate. This file says what the thing is and how to work on it.

## What it is

- A private claude.ai artifact: https://claude.ai/artifact/8FxjUAy9QeE78biFA7KL6x
  - It belongs to the project owner.
  - It has one tab per region plus Wines to Try (the page list is under "Files"; it started with Burgundy, Chablis and Wines to Try).
  - Capabilities: `db` and `user`.
- It was imported on 2026-11-24 from an older public "Wine Atlas" shared from outside the organisation:
  https://claude.ai/artifact/8eZ1U8fJPfyLVs4zmQpuVc.
  - The owner can't edit that one, and its database wasn't readable.
  - Those imported pages are `build/original/*.html`. Everything since is layered on top of them.
- **Database:** collection `wines`, shared by the Wines to Try list and the atlas stars.
  - **Gist sync (CW-008):** inside claude.ai the list is also kept in the owner's private GitHub Gist `wine-atlas-wines.json` (the file the GitHub Pages copy uses, CC-021), through the owner's "GitHub Gists" connector. `build/gist_sync.js` (in index.html) compares the two on load, writes atlas changes to the Gist when GitHub hasn't changed, and otherwise offers a choice on the Wines to Try page (`build/wines_gist_sync.js`). Owner only; needs the artifact's `mcp` capability (see "How to update").
- **Database, My Cellar (CW-005):** collections `cellar` (one row per CellarTracker export row), `cellarMeta` (`sync`), `cellarLog` (bottles drunk) and `cellarRequests` (refresh requests from the page). Rules: `cellar`, `cellarMeta`, `cellarLog` read `view`, write `owner`; `cellarRequests` has no rule (default). Snapshot in `data/cellar-export.json` (repo backup and seed for another artifact; not embedded in the page since CW-010). The owner's private Gist file `wine-atlas-cellar.json` (CW-010) is the master copy since CW-015: Claude writes CellarTracker changes there and the database follows it (see `handoff/notes/CW-015-cellar-gist-master.md`).
  - Fields: name, category, status (to-try/tried), researched, producer, appellation, grapes, priceUsd, myNote, source/atlasLink, …
  - Buying shortlist fields (CC-040): `targetUsd`, `targetBy` (`you` or `suggested`), `targetNote`, `offers` (`[{usd, shop, url, vintage, checked, note, min}]`), `offersChecked`. The page works out the best offer, "At or under target" and "You already own" itself; none of that is stored. Contract and how to refresh the offers: `handoff/notes/CC-040-buying-shortlist.md`. `node tabs/build.js --wines` rebuilds this page alone.
  - It was empty on 2026-11-25.
  - It lives in the artifact, not in these files. Read and write it with the ArtifactData tool on the URL above.

## The repository (sole source of truth & handoffs)

Since 2026-11-27 the atlas is tracked in GitHub: https://github.com/jingweizhang0302/Wine-Atlas.
The repository holds everything in this folder except what `.gitignore` leaves out (built
pages, `stage.pkl` files, caches); its README lists what and why.

- **Every change goes in as a pull request** from a branch off `main`, with its change log
  entry in the same pull request. The branch is the review; merging is the owner's call.
- **All agent handoffs go through GitHub.** Every coding agent instance (Claude Code, Cowork,
  Antigravity, etc.) works from a clone of this repository and submits pull requests. Always
  `git fetch origin main` before starting work and before final verification.
- **Identify your agent and instance on every commit** (author/committer + `Co-Authored-By:` +
  `Claude-Session:` or `Agent-Instance:` trailer; see `AGENTS.md`).
- **Offline handoff packages are deprecated and retired.** `handoff.py`, `handoff/state.json`,
  `handoff/log_page.html`, and zip packages under `handoff/packages/` are no longer used or
  maintained (historical pre-repo snapshots remain in git history and in tags
  `handoff-2026-11-25-full` and `handoff-2026-11-26-incremental`).
- **Publish from `main`**: build with `build/build_rel.py` from a checkout of `main`, run the
  feedback check, then publish as below. The built pages are not tracked; the build
  reproduces the published ones byte for byte.
- **The project folder** `/mnt/project-files/wine-atlas/` is a working copy that can fall
  behind `main`. Before building or publishing from it, bring it up to date from `main`.

## Files

The paths below are relative to the repository root (`wine-atlas/`).

| Path | What it is |
|---|---|
| `index.html` | The tab shell (iframes). This is the page that gets published. |
| `burgundy.html`, `chablis.html`, `wines.html` | Built pages, published alongside `index.html`. |
| `bordeaux.html` | Bordeaux page (v16), built by `build/bordeaux/build.py`, which `build_rel.py` calls at the end. Not derived from any original page: its own HTML (`page.html`) and script (`page.js`), plus the shared `basemap/osm_addon.js`. |
| `oldworld.html` | Old World map (France, Spain, Italy; v31), the first tab (key `oldworld`), built by `build/oldworld/build.py` (called by `build_rel.py`). Regions link to the other tabs by tab key (`regions.js`). Since CC-014 the top bar holds only `TOP` (Old World, California since CC-041, My Cellar, Wines to Try); region tabs have no button and open from the TAB ↗ buttons in this page's region pane. |
| `jura.html` | Jura page (v30), built by `build/jura/build.py` (called by `build_rel.py`) with the shared `build/region_core.js` + `build/region_base.css`. Pipeline: `process.py` → `data.py` → `bmap.py` → `build.py`; producers and register links in `domaines.py`, wine facts in `wineinfo.py`. |
| `piedmont.html` | Piedmont page (v40), tab key `piedmont`, built by `build/piedmont/build.py` (called by `build_rel.py`) with the shared `build/region_core.js` + `build/region_base.css`. Pipeline: `data.py <dem> <ov>` → `bmap.py <ov>` → `build.py`; villages, crus and producers in `producers.py`, wine facts in `wineinfo.py`, styles and grapes in `appinfo.py`. No owner register in Italy: producers are winery dots tied to the villages of their crus. Since CW-018 all 241 Barolo/Barbaresco MGAs are drawn from `build/piedmont/mga.json` (traced from the owner's Enogea/Consorzio maps; emitted as `const MGA=` after `PIE`), with full per-village lists, cru panels and producer→cru highlighting (rule F44). See C041, CC-025, CW-018. |
| `nrhone.html`, `srhone.html` | Northern and Southern Rhône pages (v37; one page per region, was `rhone.html` v33), tab keys `nrhone`/`srhone`, both built by `build/rhone/build.py` (called by `build_rel.py`) with `build/region_core.js` + `build/region_base.css`. Pipeline: `process.py` → `scores.py` → `data.py <dem> <ov> north|south` → `bmap.py <ov> north|south` → `build.py`; domaines in `domaines.py`, wine facts and top wines in `wineinfo.py`, styles and grapes in `appinfo.py`. See C034, C039. |
| `rioja.html` | Rioja page (C042), tab key `rioja`, built by `build/rioja/build.py` (called by `build_rel.py`) with `build/region_core.js` + `build/region_base.css`. Pipeline: `process.py <overture dir>` → `data.py <dem dir>` → `bmap.py <overture dir>` → `build.py`. Bodegas in `bodegas.py`, prices in `wineinfo.py`, grapes and styles by zone in `appinfo.py`, Viñedos Singulares in `raw/vs_2022.tsv`. No plots: Spain keeps vineyard owners private. |
| `california.html` | California page (CC-041), tab key `california`, built by `build/california/build.py` (called by `build_rel.py`) with `build/region_core.js` + `build/region_base.css`. It is a fixed top-bar tab (in `TOP`), not a region of the Old World map. Pipeline: `fetch.py <ov> pre`, `fetch.py <ov> base`, `fetch.py <ov>/east far` → `process.py` → `data.py <dem>` → `bmap.py <ov>` → `build.py`. AVAs and regions in `avas.py`, wineries in `producers.py`, famous vineyards in `vineyards.py`, each winery's top wines by AVA in `avawines.py`, grapes and styles in `appinfo.py`, Wine Enthusiast scores in `raw/we_scores.json`. No owners: California has no open register. Since CC-043 each winery is drawn as the property it stands on: `land.py fetch` (downloads to the ignored `raw/land/`, about 15 min) then `land.py` → `land_data.js` (`CAL`, by winery name), with what we settled by hand in `estates.py`; run `land.py` again after `data.py`, because it uses the same fields and names. Winery dots (`#gOwn`) hide when `sizeMarks()` finds the land big enough (`LANDPX`). AVAs nest (`APPS[i].pa`, `UNDER`), and a famous vineyard can be picked (`S.vs`, `selectVs`, `infoVs`, place kind `vs`). |
| `savoie.html` | Savoie page (CC-042), tab key `savoie`, built by `build/savoie/build.py` (called by `build_rel.py`) with `build/region_core.js` + `build/region_base.css`. Pipeline: `bmap.py <overture dir>` → `basemap/farmap.py`; `fetch.py <work dir>` (INAO outlines, company-owned vines, their plots) and `geol.py <work dir> <overture dir>` (BRGM geology) → `raw/`; then `data.py <dem dir> <overture dir>` → `build.py`. Only `data.py` is needed after an edit to `domaines.py` (sectors, crus, producers, their registered companies) or `scores.py`. Official village lists for the base map in `communes.py`, grapes and styles in the shared `appinfo_data.js`. One piece of land may carry several cru names: `data.py` keeps it as one cell, shown under its first cru on the sector map and inside every cru it belongs to once picked. |
| `cellar.html` | My Cellar tab (CW-005), tab key `cellar`, just before Wines to Try: the owner's CellarTracker collection read from the artifact database (collections `cellar`, `cellarMeta`, `cellarLog`, `cellarRequests`). Source `tabs/cellar.src.html`, wrapped by `tabs/build.js`, copied to `build/original/cellar.html` by `full-build.sh`, added to the shell by `build_rel.py` (My Cellar block). Data snapshot and access rules: `data/cellar-export.json`; how to load it and when to contact CellarTracker: `handoff/notes/CW-005-my-cellar.md`. Critics' scores (CC-006) are static, not in the database: `tabs/cellar-critics.json`, keyed by CellarTracker `iWine`, embedded by `tabs/build.js` into `<script id="critics-data">`; see `handoff/notes/CC-006-cellar-critics.md`. Grape blends (CC-008) work the same way: `tabs/cellar-blends.json`, keyed by `iWine`, embedded into `<script id="blends-data">`; see `handoff/notes/CC-008-cellar-blends.md`. Drinking windows (CC-038) too: `tabs/cellar-windows.json`, keyed by `iWine`, embedded into `<script id="windows-data">`; the page works out over the hill / drink now / hold from today's year; see `handoff/notes/CC-038-drinking-windows.md`. Market prices (CC-007): `data/cellar-market.json`, keyed by cellar row id, embedded into `const MARKET=` by `tabs/build.js`; see `handoff/notes/CC-007-cellar-market-prices.md`. No saved copy is baked into the page any more (CW-010 removed the CW-007 `SNAP`): signed-out visitors on claude.ai see "Sign in to claude.ai to see the cellar." Second copy (CW-010): the owner's private Gist file `wine-atlas-cellar.json` (`{cellar, cellarMeta, cellarLog}`, each `{id: data}`), the master copy since CW-015: Claude writes CellarTracker changes into it with the GitHub Gists connector, and `build/gist_sync.js` brings it into the database whenever the owner has the atlas open (the Gist wins; the database is copied to the Gist only when the Gist is unchanged since the last sync). The GitHub Pages copy reads it through `build/gist_db.js` once the Gist is connected (read-only there); see `handoff/notes/CW-010-cellar-gist.md`. A line under the CellarTracker date (CW-011, `#src`) says where the list came from and when: on GitHub the time the Gist was last read (`__gistDb.cellarInfo()`), on claude.ai, for the owner, "From your private GitHub Gist (wine-atlas-cellar.json) · in sync <time>" once the database matches the Gist (CW-015), otherwise and for viewers "Live from the atlas database". |
| `build/oldworld/` | Old World sources: `geo.py <download dir>` (writes `ow_data.js` from INAO commune lists in `raw/`, commune outlines, the EU wine PDO inventory `EU_PDO.gpkg` and Natural Earth), `regions.js` (France pane text), `regions_es_it.js` (Spain/Italy), `page.html`, `page.js`. |
| `build/bordeaux/` | Bordeaux sources. `chateaux.py` (regions, appellations, ~125 châteaux with classification and register-owner links), `process.py` (joins `raw/` into `raw/stage.pkl`), `data.py <demdir> <ovdir>` (writes `bdx_data.js`), `bmap.py <ovdir>` (writes `osm_bordeaux.js`), `vint_bdx.json` (Wine Spectator scores + own-words notes), `raw/` (register rows, cadastre geometry, INAO outlines, BRGM geology as fetched). |
| `build/original/*.html` | The pages exactly as imported. Never edit them. They are the base layer. |
| `build/build_rel.py` | **The build.** It writes the four pages from `build/original` plus the pieces below. Usage: `python3 build/build_rel.py [outdir]`. |
| `build/latedata.py` | The last step on every map page (CC-044): moves the base map (`OSMB.L`, `OSMB.P`) and the vineyards with no named owner (`B.unk`) behind the page's scripts, so the map works before they arrive. Don't read those when a page starts; wait for `__osmStats().waiting` to be false. See `handoff/notes/CC-044-faster-loading.md`. |
| `build/addon.js`, `build/addon.css` | Main add-on, appended before `</body>`: terrain, vintages, ownership, registry plots, search, links, outline fixes. It works by wrapping the page's own global functions (renderMap, markSel, zoomTo, prodBlock, growersFor, infoClimat0, …). |
| `build/basemap/osm_addon.js` | The street base map and the map speed work: canvas rendering, setVB/applyVB replacements, plotWines memo. |
| `build/ter_*.js` | Terrain per climat (Copernicus GLO-30 DEM). |
| `build/vint.js` | Vintage scores and notes. |
| `build/reg_*.js` | Land registry plots, `REGP`. |
| `build/idx_*.json` | Cross-atlas search index. |
| `build/basemap/osm_*.js` | Base map data, `OSMB`. |
| `build/*.py`, `build/basemap/*.py` | Scripts that made the data files. They need raw downloads that are not kept: Overture parquet is about 460 MB and the DEM about 130 MB. See "Data sources". |
| `build/registry/p3.txt`, `namesg.json` | Raw registry extract (parcels and owner names) that `regclip*.py` / `regpack.py` turn into `reg_*.js`. |
| `build/*.js` (audit, auditreg, dumprf, shotzoom, strips, ov), `build/basemap/perf.js`, `regsync.js` | Playwright checks: outline audit, screenshots, frame-rate test, zoom-sync test. Serve the folder with `python3 -m http.server 8765` first. |
| `build/gist_sync.js`, `build/wines_gist_sync.js` | Wines to Try ⇄ private Gist sync inside claude.ai (CW-008): the engine in the tab shell (injected into index.html by `build_rel.py`, after `gist_db.js`), and the owner's sync bar on the Wines to Try page (injected into wines.html). Test: `node build/check/gisttest.js <builddir>` (mock db, user and connector). See `handoff/notes/CW-008-wines-gist-sync.md`. |
| `build/cellar_places.js`, `build/cellar_map.js` | My Cellar on the maps (CC-037), both added by `build_rel.py`. `cellar_places.js` goes into index.html with the index from `xidx.places_index()` and exposes `window.__cellarPlaces` (match, forTab, summary, goCellar, open, on); it holds the only cellar listener the maps use. `cellar_map.js` goes at the end of every map page: HTML markers over the map, the "My bottles" button, gold outlines, and the "In your cellar" slots (`.mycel-slot[data-mc]`) it adds by wrapping the page's info functions. It never writes the cellar. |
| `build/check/` | **The feedback check** (`check_feedback.js`, rules in `rules.js`): every tab against every request the owner has made. See "Feedback check" below. |

Besides the appended block, the build changes the original pages in three places. All three
are asserted in `build_rel.py`, so a mismatch fails loudly:

1. `index.html`: `#tab=…&place=kind~slug~name` deep links.
2. `kfold()` is memoised (speed).
3. The region-chip click moves the map first and re-renders the cards 470 ms later (smoothness).

**Map gestures (CC-036):** `build/mapnav.js` holds the mouse, trackpad and touch handling for all twelve maps, inlined before `region_core.js`, `oldworld/page.js` and `burgundy_nav.js`. Don't add wheel, pointer or click listeners to a map; pass options to `MAPNAV.attach`. `build/burgundy_nav.js` decides what a hover or click picks on Burgundy and Chablis (whole villages until climats are big enough to aim at). A click on bare ground never moves the camera on any map. Rule F48 checks this.

## How to update the artifact

1. Make changes in `build/` (add-ons or data). Never change `build/original`.
2. Run `python3 build/build_rel.py`, then `node build/check/check_feedback.js`. Fix every failure before publishing, or say in the change log why it stays. Check anything else by hand with Playwright.
   - Use `applyVB(v)` (and set `vbCur`) to move the map in tests. Setting the viewBox attribute directly skips the zoom classes and line widths.
3. Publish with the Artifact tool, to the same URL:
   - `file_path` = `index.html`
   - `files` = {`burgundy.html`, `chablis.html`, `wines.html`, `bordeaux.html`, `oldworld.html`, `jura.html`, `nrhone.html`, `srhone.html`, `loire.html`, `piedmont.html`, `rioja.html`, `savoie.html`, `california.html`, `cellar.html`} (files left out stay as published)
   - Leave capabilities out so db and user carry over.
   - The artifact's declaration must include `mcp: {servers: [{server: "GitHub Gists", tools: ["list_gists", "get_gist", "update_gist"]}]}` for the Gist sync (CW-008), next to `db` (with its cellar rules) and `user`. Declare before publishing code that uses it.
   - The Artifact tool only reads files under the working directory or scratchpad: copy the built pages there first.
   - Only the owner's account can update this URL. Anyone else must publish a new artifact and say so.
4. Append an entry to `handoff/CHANGELOG.md` (format at the top of that file), in the same pull request as the change (see "The repository").

## Feedback check (run it for every change and every new tab)

`node build/check/check_feedback.js` opens each tab in the shell in headless Chromium (no server needed; it answers requests from the folder itself) and tests it against the owner's past requests. It writes `build/check/report.md` and exits 1 if any rule fails.

- **New tabs are found on their own**: every key in index.html's `PAGES`, plus any top-level `*.html` not yet in the shell (checked in a stand-in shell, failing F19 until it is added).
- **Rules apply by page family**, detected from what the page defines, not by tab name. A region tab built from the Bordeaux page's code (`infoCh`, `infoApp`, `CH`, `APPS`, `REG`, `S`, `#clist [data-go]`, `#cdrawer`, `backnav.js`, `osm_addon.js`) gets every region rule. A page that fits no family fails F00, so a new tab must keep that contract.
- **The rules** (`rules.js`, each with its source request): list rows open the side drawer · the map fills the pane and the base map covers the view at home, zoomed out and at all four edges (`OSMB.C`) · merged estates split (exceptions listed in `MERGED_OK` with the reason) · Wine-Searcher links `/1/usa-ca/-/ndpe` with the shared auction box (`input[data-wsauct]`, localStorage `atlas-ws-auction`) · critics' score grid by vintage (`ul.scores`) · top wine with WS/CT, tier, price, bottles · Old World grape chips white/red/both · appellation panels list grapes and styles as colour-coded chips (`data-gcol="r|w|p|b"` on grape chips, `data-wstyle="r|w|p"` on style chips) · labels 7-18 px on screen and not overlapping (SVG labels and the base map's town names) · back buttons on producer and appellation panels (`.bk-btn`) · Old World borders and a link to every region tab · no "Copy link" · no selection box · plot hover names (`.maptip`) · other appellations grey and clickable · slope profiles in metres · deep links · tab in the shell, the publish list and the build.
- `node build/check/check_feedback.js piedmont` checks one tab; `--dir <folder>` checks pages built elsewhere (`python3 build/build_rel.py <folder>` first); `--quick` skips the slow label pass.
- **When the owner asks for something new**, add a rule to `rules.js` and its check to `check_feedback.js` in the same change, so it is held on every tab from then on.

## Multi-agent handoffs (GitHub only)

Offline zip handoffs (`handoff.py`, `handoff/state.json`, `handoff/log_page.html`, and `handoff/packages/`) are **deprecated and retired**. All handoffs between coding agent instances happen exclusively through this GitHub repository:

- **Sync first:** `git fetch origin main` before branching and before final verification.
- **Pull requests & notes:** open a PR per change with a `handoff/CHANGELOG.md` entry (`CC-` Claude Code, `CW-` Cowork, `AG-` Antigravity) and a plain-English note in `handoff/notes/`.
- **Commit attribution:** identify the agent and instance/session on every commit (author/committer + `Co-Authored-By:` + `Claude-Session:` or `Agent-Instance:` trailer; see `AGENTS.md`).
- **Historical archive:** pre-repo zip handoffs (`C001`–`C050`) remain preserved in git history and in tags `handoff-2026-11-25-full` and `handoff-2026-11-26-incremental`.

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

- Piedmont cru (MGA) outlines are traced from maps and fitted with one scale-and-shift per map, so edges can be off by 50–100 m; Monforte lists 10 of 11 MGAs. `mga.json` is hand-made data: edit it, don't regenerate it (no tracing script in the repo).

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
