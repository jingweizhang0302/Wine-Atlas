# Wine Atlas

A personal, interactive atlas for learning about wine. It's built to study the classic Old World
regions, and California, vineyard by vineyard and to keep track of what's in the cellar and what to try next. It
is a personal learning project, not a commercial one.

- **On claude.ai:** a Claude artifact with its own database. There are two copies, one per Claude
  session (see [Multiple agent instances, one repository](#multiple-agent-instances-one-repository-github-only-handoffs)).
- **On GitHub Pages:** https://jingweizhang0302.github.io/Wine-Atlas/ is built from `main` on every
  push.

## What's in it

The atlas is one page with a tab bar. The top bar holds **Old World**, **California**, **My
Cellar** and **Wines to Try**. Each European region tab opens from the Old World map's region pane;
California is a tab of its own, outside the Old World map.

| Tab | Key | What it shows |
|---|---|---|
| Old World | `oldworld` | France, Spain and Italy: appellations from the EU PDO inventory, grapes and styles, and links into each region tab. |
| Burgundy | `burgundy` | Every climat in the Côte d'Or: grand and premier crus, producers, terrain (elevation, slope, aspect), vintage scores and notes, and real plot ownership from the French land registry. |
| Chablis | `chablis` | Same design as Burgundy, for Chablis. |
| Bordeaux | `bordeaux` | Regions, appellations and about 125 châteaux with classifications, register owners and geology. |
| Northern / Southern Rhône | `nrhone` / `srhone` | Appellations, domaines, top wines, grapes and styles. |
| Loire | `loire` | Appellations along the Loire, with producers and wine facts. |
| Jura | `jura` | Appellations, producers and register links. |
| Piedmont | `piedmont` | Villages, all 241 Barolo and Barbaresco crus (MGAs) drawn, and producers. |
| Rioja | `rioja` | Zones, bodegas, prices and Viñedos Singulares. |
| Savoie | `savoie` | The named crus on INAO's official outlines, 75 producers at their wineries, company-owned plots, soils, grapes, prices and critics' scores. |
| California | `california` | Nine regions from Mendocino to Santa Barbara: 120 AVAs, 200 wineries drawn as the land they stand on with its vines and buildings, 63 famous vineyards and every mapped vineyard field, with top wines by AVA, scores and prices. |
| My Cellar | `cellar` | The owner's CellarTracker collection. Group it by producer, cuvée or vintage, with critics' scores, grape blends, market prices and a drinking window for every wine (over the hill, drink now or hold); search covers the shop each bottle was bought from. "Check GitHub" on the page pulls the latest from the Gist and lists what each update changed. |
| Wines to Try | `wines` | A running list of wines to try that doubles as a buying shortlist: each wine has a target price, the best offer found (shop and date checked) and the bottles in My Cellar that are close to it, and "At or under target" filters the list. Notes, and atlas "stars" on producers add to the same list. |

All region tabs share one map engine: a canvas street base map from OpenStreetMap/Overture,
fast zoom, list rows that open a side drawer, Wine-Searcher and CellarTracker links, and
deep links (`#tab=…&place=kind~slug~name`).

## Architecture

```mermaid
flowchart LR
  subgraph Sources["Data sources (fetched once, processed offline)"]
    OSM[OpenStreetMap / Overture]
    DEM[Copernicus DEM]
    REG[French registers: cadastre, INAO, DGFiP]
    EU[EU PDO inventory]
    CRIT[Critics' scores / vintages]
  end
  subgraph Repo["This repository"]
    PY["build/&lt;region&gt;/*.py<br/>data → *_data.js, osm_*.js"]
    ORIG["build/original/*.html<br/>base layer"]
    TABS["tabs/*.src.html<br/>cellar, wines"]
    REL["build/build_rel.py<br/>THE BUILD"]
  end
  subgraph Out["15 pages"]
    IDX["index.html<br/>tab shell"]
    PAGES["oldworld · burgundy · chablis · bordeaux<br/>nrhone · srhone · loire · jura · piedmont<br/>rioja · savoie · california · cellar · wines"]
  end
  Sources --> PY --> REL
  ORIG --> REL
  TABS -->|tabs/build.js, full-build.sh| ORIG
  REL --> IDX & PAGES
  Out -->|Artifact tool| CAI[claude.ai artifact]
  Out -->|GitHub Actions| GHP[GitHub Pages]
```

### The pages

- **`index.html`** is the tab shell. Each tab is a page loaded in its own iframe. The shell owns
  the runtime (database, user, connectors) and the tab pages borrow it through
  `window.parent`. `tabs/shim.js` (inlined by `tabs/build.js`) makes database calls work from
  inside a frame and cleans up listeners on `pagehide`.
- **Region pages** (Bordeaux, Rhône, Loire, Jura, Piedmont, Rioja, California, Old World) are each built by
  `build/<region>/build.py` from their own `page.html` and `page.js` plus the data files. The
  producer/village map tabs inline the shared map engine (`build/region_core.js`) and base styles
  (`build/region_base.css`) at build time, plus the shared base map in `build/basemap/osm_addon.js`.
- **Every map page shows its map first** (CC-044). `build/latedata.py`, the last build step, moves the
  two heaviest layers (the base map, and vineyard with no named owner) behind the page's scripts as
  plain text. The page works after the first 0.7 to 2.3 MB and draws those layers as they arrive.
- **Burgundy and Chablis** start from the imported original atlas (`build/original/`). Add-ons
  are layered on top: `build/addon.js` and `addon.css`, terrain `ter_*.js`, vintages `vint.js`,
  registry plots `reg_*.js` and the search index `idx_*.json`. They work by wrapping the page's
  own functions. `build_rel.py` asserts every place where it edits the originals, so any
  mismatch fails loudly.
- **My Cellar and Wines to Try** are written as `tabs/cellar.src.html` and `tabs/wines.src.html`,
  sharing theme tokens and base typography via `tabs/shared.css`. `tabs/build.js` wraps them and
  adds the static extras: critics' scores (`tabs/cellar-critics.json`), blends
  (`tabs/cellar-blends.json`), drinking windows (`tabs/cellar-windows.json`) and market prices
  (`data/cellar-market.json`).

### Where the data lives

```mermaid
flowchart LR
  CT[CellarTracker<br/>owner's account] -->|Claude, only when asked| GIST2
  subgraph CAI[claude.ai artifact]
    DB[(artifact database<br/>wines · cellar · cellarMeta<br/>cellarLog · cellarRequests)]
    SYNC[build/gist_sync.js<br/>owner only]
  end
  DB <--> SYNC
  SYNC <-->|"GitHub Gists connector<br/>wines: two-way, asks on conflict"| GIST[(Owner's private Gist<br/>wine-atlas-wines.json)]
  GIST2[(same Gist<br/>wine-atlas-cellar.json<br/>master copy of the cellar)] -->|"cellar: Gist wins"| SYNC
  SYNC -.->|"only if the Gist is unchanged<br/>since the last sync"| GIST2
  subgraph GHP[GitHub Pages copy]
    GDB[build/gist_db.js<br/>stand-in for the database]
  end
  GIST <-->|owner's token| GDB
  GIST2 -->|read-only| GDB
```

- **On claude.ai** the artifact database holds what the pages show. `wines` holds Wines to Try
  and the atlas stars. `cellar`, `cellarMeta` and `cellarLog` hold My Cellar: anyone with access
  can read them, only the owner can write. Since CW-015 they follow the Gist (below).
  `cellarRequests` holds the page's "Request CellarTracker update" button presses.
- **The owner's private GitHub Gist** holds a second copy so the GitHub Pages site can show the
  same data:
  - Wines to Try (`wine-atlas-wines.json`) syncs both ways. `build/gist_sync.js` compares the
    atlas, the Gist and the last synced list. When only one side changed, it copies that side
    across. When both changed, it asks the owner on the Wines to Try page. The shortlist's target
    prices and offers (CC-040) are fields of the same wine records; what they are and how to
    refresh them is in `handoff/notes/CC-040-buying-shortlist.md`.
  - My Cellar (`wine-atlas-cellar.json`) is the **master copy** of the cellar (CW-015). Claude
    writes CellarTracker changes straight into this file with the GitHub Gists connector. Whenever
    the owner has the atlas open (and again when they come back to it), `build/gist_sync.js`
    compares the file, the atlas database and the last synced copy: if the Gist changed (or the
    browser has no last sync yet, or both changed), the Gist wins and is brought into the
    database; only if the atlas changed and the Gist did not is the atlas copied to the Gist (it
    re-reads the Gist first). It never empties either side from an empty copy and never writes
    over a cellar file it could not read. So both claude.ai copies (8eZ1U8, 8FxjUAy9) follow the
    Gist, and a stale copy can no longer overwrite it.
  - The calls go through the owner's claude.ai "GitHub Gists" connector. The page never sees
    a token, and the Gist id is never written into the pages.
- **On GitHub Pages** there is no `window.claude`, so `build/gist_db.js` stands in for the
  database:
  - Before the Gist is connected, it shows the 15 wines in `tabs/seed.json`.
  - Once the owner connects the Gist with a token (stored only in that browser), it reads and
    writes the wines and reads the cellar.
- **CellarTracker** is contacted only when the owner asks: to refresh, to add bottles or to
  record bottles drunk. Claude does this with `cellartracker/cellartracker-helper.js`, run
  inside the owner's signed-in tab, then writes the result into the Gist's
  `wine-atlas-cellar.json` (CW-015); the atlas brings it in the next time the owner opens it.
  Answers to other cellar questions come from the Gist copy. `data/cellar-export.json` is a JSON backup of the cellar collections, used to seed
  a new copy; each PR refreshes it from the Gist (last: 2026-12-15, CW-018).
- **Purchase prices** (CC-029) were read from the owner's Gmail receipts and written into
  CellarTracker with `cellartracker/ct-push-prices.js` (only with the owner's yes), so they reach
  the atlas as the CellarTracker price. By default the script also sets each record's store and
  purchase date from the receipt, where the receipt clearly is that purchase. The receipt records themselves are kept out of the repo
  (`.gitignore`, owner's choice); `build/cellar_purchases.py` rebuilds them where the orders file exists.
- **Static data** is built into the pages: base maps, outlines, terrain, registry plots,
  producers, critics' scores and vintages. It comes from the sources in
  [Data and licences](#data-and-licences).

## Repository layout

| Path | What it is |
|---|---|
| `build/build_rel.py` | **The build.** Writes the 15 pages, running the 9 regional `build.py` scripts in parallel. |
| `build/latedata.py` | Last step on every map page: the heavy layers go to the end of the file so the map works before they arrive (CC-044). |
| `build/xidx.py` | Builds the shared 12-region cross-atlas search index (`XIDXS`) across all dedicated map tabs plus Old World map-only regions & AOCs. |
| `build/original/` | The base layer. Don't edit these pages by hand, except `burgundy`, `chablis`, `index`, `wines` and `cellar`, which `full-build.sh` regenerates. |
| `build/region_core.js`, `region_base.css` | Shared regional map engine and base styles inlined into the six regional map tabs at build time. |
| `build/mapnav.js`, `burgundy_nav.js` | Mouse, trackpad and touch handling shared by all twelve maps, and what a hover or click picks on Burgundy and Chablis (CC-036). |
| `build/<region>/` | One folder per region: data scripts (`process.py`, `data.py`, `bmap.py`, …), curated content (`chateaux.py`, `domaines.py`, `producers.py`, `bodegas.py`, `wineinfo.py`, `appinfo.py`), raw register extracts in `raw/`, and `page.html` / `page.js` / `build.py`. |
| `build/basemap/` | The shared canvas base map (`osm_addon.js`) and the base map data. |
| `build/addon.*`, `ter_*`, `vint.*`, `reg_*`, `idx_*` | Burgundy and Chablis add-ons and their data. |
| `build/gist_db.js`, `gist_sync.js`, `wines_gist*.js` | The Gist stand-in for GitHub Pages, and the sync engine and sync bar on claude.ai. |
| `build/cellar_places.js`, `cellar_map.js` | My Cellar on the maps (CC-037): the first runs in the shell and matches each cellar wine to a producer, vineyard or region, using an index `build/xidx.py` makes at build time; the second is added to every map page and draws the markers and the "In your cellar" lists. |
| `build/check/` | Tests: `check_feedback.js` (`--jobs <N>`) with `rules.js` (`F00`–`F54`), `static_check.js` (`F38`), `gist_pages_test.js` (`F35`), and `gisttest.js` (`F36`). |
| `tabs/` | Sources for My Cellar and Wines to Try, shared theme CSS (`shared.css`), frame runtime shim (`shim.js`), wrapper (`build.js`), shell template (`shell.html`), and seed wines. |
| `audit/`, `split/`, `prod/`, `ej/`, `vendor/` | The Burgundy and Chablis pipeline: apply steps that patch `audit/atlas.v28.html`, the splitter that makes the two pages, and the data the steps read. |
| `data/` | JSON snapshots: the cellar backup and market prices. |
| `cellartracker/` | The CellarTracker helper script (see its header). |
| `handoff/` | `PRIMER.md` (full background), `CHANGELOG.md` (every change, with the reasoning behind it), `SOURCES.md` (every data source and its licence), and `notes/` (a plain-English note for each change). Offline zip handoffs (`handoff.py`, `packages/`, `state.json`) are deprecated and retired. |
| `AGENTS.md`, `CLAUDE.md` | Standing engineering guardrails, agent commit attribution rules, and mandatory pre-PR verification gate for all coding agents. |
| `.github/workflows/ci.yml` | Runs `static_check.js`, `gisttest.js`, `gist_pages_test.js`, and `check_feedback.js` on every pull request. |
| `.github/workflows/pages.yml` | Builds `_site/` with `build_rel.py`, wraps `_site/index.html` for mobile viewports (`CW-012`), runs the verification gate, and deploys to GitHub Pages on every push to `main`. |

The built pages aren't tracked: `build_rel.py` reproduces the published pages byte for byte.

## Build and test

```sh
python3 -I build/build_rel.py [outdir]                                 # the 15 pages (default: repo root)
node build/check/static_check.js --dir outdir --check-git              # <0.5 s static build & JSON hygiene (F38)
node build/check/gisttest.js --dir outdir                              # claude.ai Gist sync tests (F36)
node build/check/gist_pages_test.js --dir outdir                       # GitHub Pages Private Gist & CW-012 tests (F35)
node build/check/check_feedback.js [tab…] [--dir outdir] [--jobs 3]    # full browser regression check (F00–F38)
```

Equivalent npm scripts are defined in `package.json` (`npm run build`, `check:static`, `test:gist`, `test:gist-pages`, `check:quick`, `check`).

The full pipeline, which also regenerates the Burgundy, Chablis, shell, Wines to Try and My
Cellar base pages, needs Node with `npm install` (`acorn` + `playwright`), Chromium, and Python
with shapely:

```sh
npm install
bash full-build.sh        # apply steps → split → tabs/build.js → build/original/, then build_rel.py
```

The region data scripts (`build/<region>/process.py`, `data.py`, `bmap.py`) need large raw
downloads that aren't kept: Overture parquet (about 460 MB) and the DEM (about 130 MB). They
only need to run when a region's data changes. Their outputs (`*_data.js`, `osm_*.js`) are
tracked.

### The regression check

`build/check/check_feedback.js` opens every tab in headless Chromium and tests it against
`build/check/rules.js`. Each rule records one thing the owner asked for, along with the request
it came from. Examples: list rows open the drawer, the base map covers the view at every edge,
the score grid is laid out by vintage, Wine-Searcher links use the right format, and the cellar
views and dark-theme contrast are correct. Rules apply by page family, so a new region built
from the shared code gets all the region rules automatically. When the owner asks for something
new, add a rule in the same change so it holds on every tab from then on.

Check one tab at a time (`check_feedback.js loire`), run tabs in parallel (`--jobs 4`), or use
`--quick` to skip the label pass.

## Working on it

1. Branch from the latest `origin/main`. Use agent branch prefixes (`code/…` Claude Code,
   `cowork/…` Cowork, `ag/…` Antigravity, or `docs/…`). Never commit straight to `main`.
2. Read `AGENTS.md` before editing. Change only tracked sources (`build/`, `tabs/`, or the
   pipeline) — never hand-edit built output.
3. Build, then run the regression check and Gist sync tests. Fix every failure.
4. Identify your agent and instance on every commit (author/committer + `Co-Authored-By:` +
   `Claude-Session:` / `Agent-Instance:` trailer; see `AGENTS.md`).
5. Add a `## CW-nnn` / `## CC-nnn` / `## AG-nnn` entry to `handoff/CHANGELOG.md` (asked /
   changed / why / files / limits / published) and a plain-English note in `handoff/notes/`.
   Update `PRIMER.md` and `SOURCES.md` where they're affected.
6. Open a pull request. After merging, GitHub Pages deploys by itself. Publish the claude.ai
   artifact from a build of the merged `main` (steps in `handoff/PRIMER.md`, "How to update the
   artifact").

### Multiple agent instances, one repository (GitHub-only handoffs)

All coding agent instances collaborate exclusively through this GitHub repository (branches,
pull requests, `handoff/CHANGELOG.md`, and `handoff/notes/`). **Offline zip handoffs
(`handoff.py`, `handoff/packages/`, `handoff/state.json`, `handoff/log_page.html`) are
deprecated and retired.**

- Claude Code publishes `8FxjUAy9…` (`CC-` changelog prefix, `code/…` branches).
- Cowork publishes `8eZ1U8…` (`CW-` changelog prefix, `cowork/…` branches).
- Antigravity and other coding agents contribute via pull requests (`AG-` changelog prefix,
  `ag/…` or `docs/…` branches).

Every agent identifies itself and its session/instance on every commit so history and reviews
stay traceable across instances. The pre-repo history (legacy zip "handoff packages",
C001–C050) remains preserved in the earliest commits and in tags `handoff-2026-11-25-full` and
`handoff-2026-11-26-incremental`.

### House rules

- Nothing personal goes in the repo: no email addresses, account names, tokens or passwords.
  The Gist id is looked up at run time, never committed.
- Never fetch or scrape wine-searcher.com. The atlas only links to it.
- Contact CellarTracker only when the owner asks.
- Personal, non-commercial use only.

## What isn't in the repo

See `.gitignore`.

| Left out | Why |
|---|---|
| Built pages (`/*.html`, `_site/`) | About 80 MB per build. `build_rel.py` rebuilds them exactly. |
| `build/*/raw/stage.pkl`, `build/loire/raw/aoc.pkl` | Intermediate files (87 MB in total), only needed to rerun the data scripts. |
| Raw downloads (Overture parquet, DEM tiles) | Hundreds of MB, and they can be fetched again (see `handoff/SOURCES.md`). |
| `handoff/packages/`, `handoff/objects/` | Deprecated offline zip handoff folders (kept ignored so stale local directories stay untracked). |
| Checker reports, `*.bak`, `__pycache__/` | Generated output and old copies. |

Base map and data bundles (up to about 13 MB each) are ordinary tracked files. Nothing is near
GitHub's 100 MB limit, so Git LFS isn't used, and `.gitattributes` keeps the bundles out of
diffs.

## Data and licences

The code is MIT (see `LICENSE`). The data isn't ours to relicense: each source keeps its own
licence and attribution.

- OpenStreetMap and Overture: ODbL.
- Copernicus GLO-30 DEM: Copernicus licence, with attribution.
- French public registers (Etalab cadastre, DGFiP legal-entity parcels, INAO): Licence Ouverte.
- EU wine PDO inventory: CC BY 4.0.
- Critics' scores and vintage ratings: used for reference only, with short quotes and notes in
  our own words.
- The owner's CellarTracker data is private.

`handoff/SOURCES.md` lists every source with its URL, its licence and where it's used.
`build/original/` is the earlier atlas that everything else is layered on.
