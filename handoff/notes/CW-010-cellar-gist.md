# CW-010 · My Cellar kept in the private GitHub Gist, no baked copy

Handoff note from the Cowork copy (artifact 8eZ1U8) for the Claude Code copy (artifact 8FxjUAy9).

## What changed, in plain English

My Cellar now works like Wines to Try: it is data that lives in two places, not a copy frozen
into the page.

- **On claude.ai** the cellar is read from the atlas database, as before (`cellar`, `cellarMeta`,
  `cellarLog`).
- **In the owner's private Gist** there is a new file, `wine-atlas-cellar.json`, next to
  `wine-atlas-wines.json`. Whenever the owner has the atlas open on claude.ai, the atlas copies the
  cellar into that file a moment after anything changes (and once on opening, if the Gist is behind).
- **On the GitHub Pages site** the My Cellar tab reads that file once the Gist is connected (the
  same connection as Wines to Try). Before that it says "Connect your private Gist (on the Wines to
  Try tab) to see the cellar here."
- **The saved copy is gone.** CW-007 baked the whole cellar into `cellar.html` (`const SNAP=`). That
  is removed. Signed-out visitors on claude.ai now see "Sign in to claude.ai to see the cellar."
  The owner chose this ("Gist, no baked copy").

## Why one way only

The cellar has one source: CellarTracker, loaded into the atlas database by Claude when the owner
asks (CW-005). Nobody edits the cellar on the GitHub site, so the Gist file is a copy of the
database and the GitHub site treats it as read-only. There is no "Use GitHub list" choice for the
cellar. The atlas never writes an empty cellar to the Gist (so a failed read cannot wipe it).

## How it works

- `build/gist_sync.js` (tab shell, owner only, claude.ai only): subscribes to the three cellar
  collections, keeps `{cellar:{id:data}, cellarMeta:{...}, cellarLog:{...}}`, compares it (keys
  sorted) with the Gist file it read in `check()`, and calls `update_gist` with
  `filename: "wine-atlas-cellar.json"` and `JSON.stringify(value, null, 2)` when they differ.
  State is in `getState().cellar` (`status`, `rows`, `error`).
- `build/wines_gist_sync.js`: the owner's bar on Wines to Try adds "· My Cellar copied to the Gist
  (N rows)", or the cellar error.
- `build/gist_db.js` (GitHub Pages only): reads the cellar file along with the wines file, caches
  it, and answers `collection("cellar"|"cellarMeta"|"cellarLog").onSnapshot` from it; `add` is
  refused. Not connected → the snapshot error `not_granted`, which the cellar page turns into the
  "Connect your private Gist" message.
- `tabs/cellar.src.html`: `SNAP`/`useSnap` removed; `fail(why)` picks the message (GitHub, signed
  out, or generic) and hides the filters, view bar and stats. 10-second timeout as before.
- `tabs/build.js`: no longer embeds `data/cellar-export.json`.

No new connector tools or database rules: the CW-008 declaration (`list_gists`, `get_gist`,
`update_gist`) covers it.

## Refreshing the cellar from now on

1. Refresh the database from CellarTracker as in `handoff/notes/CW-005-my-cellar.md`.
2. Open the atlas on claude.ai as the owner. The Gist copy updates by itself; the Wines to Try bar
   shows the row count.
3. Optionally update `data/cellar-export.json` in the repo as a backup / seed. It is no longer
   built into the page, so rebuilding is not needed for a cellar refresh.

## For the Claude Code copy (8FxjUAy9)

Pull this branch, rebuild (`bash full-build.sh`, then `build/build_rel.py`), and publish
`index.html`, `wines.html` and `cellar.html`. If 8FxjUAy9 has the same `mcp` declaration and the
owner opens it while signed in, it writes the same Gist file; both copies write the same content
from the same data, so they do not fight. If its database is empty, it writes nothing (never an
empty cellar).

## Tests

- `node build/check/gisttest.js <builddir>`: 26 checks, now including the cellar copy (146 rows,
  sync doc), a cellar change reaching the Gist, the wines file left alone, the GitHub Pages copy
  connected and not connected, and claude.ai signed out (no rows, sign-in message).
- `node build/check/check_feedback.js cellar|wines|oldworld --dir <builddir>`: all pass.

## State at the time of this PR

- 8eZ1U8 version 1795898962-9f46 has these pages (sha256 checked against the build).
- The Gist file `wine-atlas-cellar.json` is created the first time the owner opens the atlas after
  this publish.
