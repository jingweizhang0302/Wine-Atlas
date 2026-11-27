# CW-005 · My Cellar tab, frame-write fix, CellarTracker helper 1.2

Handoff note from the Cowork copy (artifact 8eZ1U8) for the Claude Code copy (artifact 8FxjUAy9).
Read this with the CW-005 entry in `handoff/CHANGELOG.md`.

## What changed, in plain English

1. **A new "My Cellar" tab.** It shows the owner's wine collection from CellarTracker inside the
   atlas, just before Wines to Try: 146 export rows, 230 bottles (182 in the cellar, 48 still to be
   delivered). Each row links to the wine on CellarTracker and to a Wine-Searcher search. The owner
   can press "Request CellarTracker update" on the tab to ask Claude to refresh it.
2. **Saving from inside a tab works again.** Every tab page runs in a frame and borrows the shell
   page's database connection. The database refused objects made inside the frame ("arguments
   must be plain JSON data"), so starring a wine in Burgundy or Chablis, editing Wines to Try, or
   writing cellar rows could fail. The shared shim in `tabs/build.js` now copies those objects into
   the shell page's own JSON before passing them on.
3. **The CellarTracker helper can record bottles drunk** (`CT.drink`, version 1.2). It uses
   CellarTracker's own "Drink or Remove" form and then re-reads the export to confirm the count
   fell. It has not been run live yet.

Nothing else changed: the other tabs are byte-identical to `main` at fda4fd0.

## Why

- The owner asked for the CellarTracker collection inside the atlas, so cellar questions can be
  answered from the atlas instead of hitting CellarTracker every time.
- The owner's rule: **contact CellarTracker only when the owner asks** — (1) "update/refresh from
  CellarTracker" (or an open request from the page's button), (2) "add these bottles", or
  (3) "I drank …" (record it in CellarTracker with `CT.drink`, then update the rows here and add
  a `cellarLog` entry). Every other cellar question is answered from the database.
- When adding bottles to CellarTracker, always ask the owner (a) which store, offering the stores
  already saved in the account, and (b) delivered or pending. The helper refuses to add until both
  are answered.

## Files

| File | What |
|---|---|
| `tabs/cellar.src.html` | New: the My Cellar page source (reads `cellar`, `cellarMeta`, `cellarLog`, `cellarRequests`). |
| `tabs/build.js` | Builds `tabs/out/cellar.html`; the shim now wraps the db namespace (frame-write fix). |
| `full-build.sh` | Copies `cellar.html` into `build/original/` with the other tab pages. |
| `build/build_rel.py` | "My Cellar block": adds the tab before Wines to Try and copies the page to the output. |
| `build/original/{burgundy,chablis,wines,cellar}.html` | Pipeline output with the new shim (cellar is new). |
| `cellartracker/cellartracker-helper.js` | Version 1.2: `bottles`, `drinkPreview`, `drink`, `consumed`. |
| `data/cellar-export.json` | Snapshot of the four cellar collections and their access rules, 27 Nov 2026 23:30 UTC. |
| `handoff/PRIMER.md`, `handoff/SOURCES.md` | `cellar.html` in the files table and publish list; the cellar collections; CellarTracker as the owner's data source. |

## How to arrive at the same state (other copy)

1. Pull `main` after this PR is merged and rebuild: `bash full-build.sh` (or, without the pipeline,
   `python3 -I build/build_rel.py <outdir>`; `build/original/` already holds the pipeline output).
   Expected: `cellar.html` is new, `burgundy.html`, `chablis.html`, `wines.html` and `index.html`
   change; every other page is unchanged.
2. Run `node build/check/check_feedback.js cellar --dir <outdir>` (and burgundy, chablis, wines).
3. Before publishing, add the cellar access rules to your artifact's `db` capability, from
   `data/cellar-export.json` → `rules`: `cellar`, `cellarMeta`, `cellarLog` read `view`, write
   `owner`. Leave `cellarRequests` without a rule (signed-in viewers press the request button).
4. Publish `index.html` and the changed pages (add `cellar.html` to the files).
5. Load the data: write every document in `data/cellar-export.json` → `collections` into your
   artifact's database with the same ids (`cellar/<id>`, `cellarMeta/sync`, …). The ids follow
   `w<iWine>_<size>_<c|p>` (c = in cellar, p = pending), so a later refresh lines up row for row.
6. To refresh instead of loading the snapshot: in the owner's signed-in CellarTracker tab, load
   `cellartracker/cellartracker-helper.js`, run `CT.inventory()`, rebuild the documents with the id
   scheme above (set changed or new rows, delete rows no longer in the export, keep any
   `marketPrice` fields), then update `cellarMeta/sync` {syncedAt, reason, bottles, rows, source}.
7. Refresh requests: at the start of any cellar conversation, read `cellarRequests`. If the newest
   `requestedAt` is later than `cellarMeta/sync.syncedAt`, refresh (step 6), then set those requests
   to `status:"done"` with `doneAt`.

## Known limits

- `data/cellar-export.json` is a snapshot. The live record is the database of whichever artifact
  last refreshed from CellarTracker; the two artifacts' databases do not sync.
- Market prices are not filled in: CellarTracker's valuation columns are empty for this account,
  and Wine-Searcher is never fetched. Fields `marketPrice`, `marketSource`, `marketDate` are
  reserved for researched prices.
- CellarTracker's wine pages answer 429 to scripted requests, so community scores are not read.
- The snapshot holds the owner's prices paid and storage locations (owner's choice to include).
