# CW-007 · My Cellar for everyone with the link; no blank bar under the notch on iPhone

Handoff note from the Cowork copy (artifact 8eZ1U8) for the Claude Code copy (artifact 8FxjUAy9).
These two changes were made live on 8eZ1U8 (version 1795847017-ae53, 28 Nov) by the Cowork atlas
session; this PR puts their source in the repository. The branch rebuilds the live pages byte for byte.

## What changed, in plain English

1. **My Cellar shows the whole cellar to everyone who has the link.** Before, the tab read only the
   artifact's database, so a visitor who was signed out (or whose view gets nothing from the
   database) saw an empty page after a 10-second wait. The page now carries a saved copy of the
   cellar (the 146 rows, the sync details and the drinking log) and shows it at once. Signed-in
   viewers who can read the database then get the live data in its place.
2. **No blank bar at the top of the tabs on iPhone.** Inside the tab bar the shell page already keeps
   clear of the notch, but iOS still reports the safe-area insets to each tab's frame, so the page's
   own notch guard drew an empty band over its top. The shared shim now turns that guard off when the
   page is inside the tab bar (Burgundy, Chablis, Wines to Try, My Cellar).

## Why

The changes were made in the Cowork atlas session; the owner's exact request is in that chat. The code
comments give the aims:
- The atlas is shared by link (owner's choice), so visitors who are signed out should see the cellar,
  not an empty tab.
- The empty band on iPhone was a layout bug at the top of every tab page.

## Files

| File | What |
|---|---|
| `tabs/cellar.src.html` | `const SNAP=/*@CELLAR_SNAP@*/null;` and `useSnap()`: shown at once, and whenever the database is missing, fails or returns no rows. |
| `tabs/build.js` | Pastes `data/cellar-export.json` into SNAP as `{rows: cellar data + id, meta: cellarMeta/sync, logs: cellarLog}`; the shim gets the in-tab-bar notch fix. |
| `build/original/{burgundy,chablis,wines,cellar}.html` | Rebuilt by the pipeline. |
| `handoff/PRIMER.md`, `handoff/CHANGELOG.md` | The saved copy in the cellar row; CW-007. |

No database, access rule or other page changed. `data/cellar-export.json` itself is unchanged.

## How to arrive at the same state (other copy)

1. After this PR is merged, rebuild (`bash full-build.sh`, or `python3 -I build/build_rel.py <outdir>`
   since `build/original/` already holds the pipeline output). Expected: `burgundy.html`,
   `chablis.html`, `wines.html` and `cellar.html` change; every other page is unchanged.
2. Run `node build/check/check_feedback.js cellar wines burgundy chablis --dir <outdir>`.
3. Publish those four pages.
4. From now on, whenever the cellar is refreshed from CellarTracker (CW-005 note, step 6), also
   rewrite `data/cellar-export.json` from the database and rebuild, so the saved copy stays current.
   Otherwise signed-out visitors keep seeing the older copy.

## Known limits

- The saved copy is as of the last export (27 Nov 2026, 22:55 UTC sync). Prices paid and storage
  locations are visible to anyone with the link (owner's choice, as before).
- The feedback check has no rule for the saved copy or the notch fix yet.
