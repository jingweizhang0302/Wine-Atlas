# Wine Atlas

The source of the Wine Atlas, published both as a private `claude.ai` artifact and on GitHub Pages
(`https://jingweizhang0302.github.io/Wine-Atlas/`), with tabs for Old World map, Burgundy, Chablis,
Bordeaux, Northern and Southern Rhône, Loire, Jura, Piedmont, Rioja, My Cellar and Wines to Try.

This repository is the tracking source for the atlas. Every change goes in as a pull
request, with its context in `handoff/CHANGELOG.md`. Before this repository existed the
atlas moved between its two copies as zip "handoff packages"; the history of those is
the first commits here (see "History").

Start with **`handoff/PRIMER.md`**: what the atlas is, every file, how to build, check
and publish, and the owner's standing preferences.

## Build

```sh
python3 build/build_rel.py [outdir]     # writes the 13 published pages (index.html + 12 tab pages; default: repo root)
node build/check/check_feedback.js      # every tab against every request the owner has made
node build/check/gisttest.js [outdir]   # Wines to Try <-> Private GitHub Gist sync checks
```

The pages (`index.html`, `burgundy.html`, `cellar.html`, …) are not tracked: the build reproduces the
published ones byte for byte from what is in `build/`, and `.github/workflows/pages.yml` deploys `_site/`
to GitHub Pages on every push to `main`. Publishing to `claude.ai` is described in the
primer ("How to update the artifact").

## Working on it

1. Branch from `main`.
2. Change `build/` (never `build/original/`, the imported base layer — except the four pages `full-build.sh` regenerates).
3. Build, run the feedback check, fix failures.
4. Append a `## Cnnn` entry to `handoff/CHANGELOG.md` (asked / changed / why / files /
   limits / published).
5. Open a pull request. Publish the artifact from the merged `main`.

## The Burgundy and Chablis pipeline

`build/original/burgundy.html`, `chablis.html`, `index.html` and `wines.html` are not only
imported: the Cowork copy regenerates them from the original atlas source.

- `audit/` — apply steps `audit/apply.js … apply46.js` patch `audit/atlas.v28.html`.
- `split/` — makes the Burgundy and Chablis pages and checks them (`split/hak.js` needs Playwright + Chromium).
- `tabs/build.js` — wraps them as tab pages.
- `prod/`, `ej/simp.txt`, `vendor/polygon-clipping/` — data read by the apply steps.
- `cellartracker/cellartracker-helper.js` — helper run inside a signed-in CellarTracker tab (see its header).

```sh
npm install                          # acorn, used by split/
bash full-build.sh                   # apply steps + split + tabs -> build/original/, then build/build_rel.py
```

## Two Claude sessions share this repository

- Never commit straight to `main`: work on your own branch (`cowork/…` or `code/…`), merge `main` into it, open a pull request.
- Change log IDs carry a session prefix for new work (`CW-` Cowork, `CC-` Claude Code) so numbers don't collide.
- Nothing personal goes in: no email addresses, account names or passwords. Never fetch or scrape wine-searcher.com.

## What is not in the repo

See `.gitignore`. In short:

| Left out | Size | Why |
|---|---|---|
| Built pages, `/*.html` | ~80 MB per build | `build/build_rel.py` rebuilds them exactly; tracking them would add ~80 MB to history per change. |
| `rhone.html` | 9.5 MB | Old v33 page, replaced by `nrhone.html` / `srhone.html` in v36. |
| `build/*/raw/stage.pkl`, `build/loire/raw/aoc.pkl` | 3–37 MB each, 87 MB total | Intermediate files written by `process.py` / `aoc.py` / `data.py`. Only needed to rerun the data scripts, which also need big downloads that are not kept (Overture parquet ~460 MB, DEM ~130 MB). |
| `handoff/packages/`, `handoff/objects/` | 384 MB, 18 MB | The zip packages and their content store. They stay in the project folder. |
| `*.bak`, `__pycache__/`, checker reports | small | Old copies and generated output. |

Everything else is tracked as ordinary files, including the base map and data bundles
(`osm_*.js`, `*_data.js`, up to ~11 MB) and the raw register extracts in `build/*/raw/`
(up to ~13 MB). No file is near GitHub's 100 MB limit, so Git LFS is not used.
`.gitattributes` keeps those bundles out of diffs.

## History

| Commit / tag | State |
|---|---|
| Import the original atlas pages | `build/original/`, as imported on 2026-11-24 |
| `handoff-2026-11-25-full` | Package 2026-11-25-full: C001–C011, artifact v1–v11 |
| `handoff-2026-11-26-incremental` | Package 2026-11-26-incremental: C012–C047, artifact v12–v43. Both copies have this state (merge base). |
| Track the atlas in GitHub | C048–C050 |

## Data and licences

The code is MIT (see `LICENSE`). The data is not ours to relicense: each source keeps its
own licence and attribution (OpenStreetMap/Overture under ODbL, Copernicus DEM, French
public registers under Licence Ouverte, the EU PDO inventory under CC BY 4.0, critics'
scores used for reference only). `handoff/SOURCES.md` lists every source with its URL and
licence. `build/original/` is the imported earlier atlas the rest is layered on.
