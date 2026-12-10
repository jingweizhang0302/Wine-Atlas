# CW-015 · My Cellar: the Gist is the master copy

## Context
The owner added two bottles to CellarTracker (Less is More Wine, 9 Dec) and asked for the atlas to
be updated. The public claude.ai atlas (8eZ1U8) refuses database writes from chat, so Claude could
not update My Cellar there. The owner asked to make the private Gist the master copy of the cellar,
"similar to how the wines to try works", after a review of what had just been merged.

## What changed, in plain English
- The file `wine-atlas-cellar.json` in the owner's private Gist is now **the** cellar. Claude
  updates it (GitHub Gists connector: `get_gist`, then `update_gist` with the whole file) after
  every CellarTracker change: refresh, bottles added, bottles drunk.
- The claude.ai atlas follows that file. When the owner opens the atlas (or comes back to it), the
  shell (`build/gist_sync.js`) compares the database, the Gist and the last synced copy kept in that
  browser:
  - the Gist changed, or this browser has never synced, or both changed → the Gist wins and is
    copied into the database (only the documents that differ; ones the Gist lacks are deleted);
  - only the database changed → the shell re-reads the Gist and, if it is still unchanged, copies
    the database to it (this keeps a private copy whose database Claude can write working);
  - no cellar file yet → the database seeds it.
  Safety: an empty Gist cellar never empties the database; a file that does not parse is never
  overwritten; pushes wait 8 s after a pull.
- The GitHub Pages site already read the Gist, so it shows Claude's update at once.
- Wording: the Wines to Try sync bar says "My Cellar in sync with the Gist" / "brought in from the
  Gist"; My Cellar's source note says "From your private GitHub Gist (wine-atlas-cellar.json) · in
  sync …" for the owner.

## How Claude updates the cellar now
1. CellarTracker work as before (`cellartracker/cellartracker-helper.js` in the owner's tab).
2. Rebuild the changed rows with the usual id scheme `w<iWine>_<size>_<c|p>` and fields (including `stores`,
   CW-016: shop names from the purchase export for purchases with bottles remaining, "Unknown" left out); update
   `cellarMeta.sync` (bottles, rows, reason, syncedAt).
3. `get_gist` → edit `wine-atlas-cellar.json` → `update_gist` with the whole file (compact JSON is
   fine) → `get_gist` again and compare.
4. Tell the owner the atlas picks it up the next time they open it on claude.ai.
Never write the cellar collections of the public atlas directly; it is refused, and it is no longer
the master.

## Conflicts and what you may need to do
- **8FxjUAy9 (Claude Code session's copy) still has the old one-way code.** Republish it from this
  branch (or main once merged) before the owner opens it; until then, opening it as the owner
  overwrites the Gist cellar with its older database. After republishing it follows the Gist too.
- The base key is per browser and per artifact origin, so the first open of each copy after this
  change has no base: by design the Gist wins there.
- If you add a writer to the cellar collections inside the page, remember the atlas copies to the
  Gist only when the Gist is unchanged since the last sync.
