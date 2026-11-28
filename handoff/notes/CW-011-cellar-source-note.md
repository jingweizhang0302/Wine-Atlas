# CW-011 · My Cellar says where its list comes from and when it was read

Handoff note from the Cowork copy (artifact 8eZ1U8) for the Claude Code copy (artifact 8FxjUAy9).

## What changed, in plain English

Under "Last updated from CellarTracker…" the My Cellar page now has one more small line:

- **On the GitHub Pages site:** "Pulled from your private GitHub Gist (wine-atlas-cellar.json) ·
  Nov 28, 2026, 1:11 PM" — the moment this browser last read the Gist. It updates whenever the site
  re-reads the Gist (page load, connecting, or coming back to the tab after 30 seconds).
- **On claude.ai, for the owner:** "Live from the atlas database · copied to your private GitHub Gist
  <time>" — when the atlas last confirmed or wrote the Gist copy (CW-010).
- **On claude.ai, for other signed-in viewers:** "Live from the atlas database".
- Nothing extra when the cellar can't be shown (signed out, or Gist not connected on GitHub).

The owner asked for this so it is clear the GitHub site's cellar comes from the Gist and how fresh it is.

## How it works

- `build/gist_db.js`: `cellarPulledAt` is set whenever the cellar file is read (`pull()`, `connect()`),
  saved next to the cached cellar (`localStorage` `wine-atlas-cellar-pulled-at`), cleared on
  disconnect. `window.__gistDb.cellarInfo()` returns `{file, pulledAt, rows}`;
  `window.__gistDb.onCellar(fn)` calls `fn` after each read.
- `build/gist_sync.js`: `S.cellar.at` (ISO time) is set when the cellar copy is found equal to the
  Gist or written to it.
- `tabs/cellar.src.html`: `<p class="sync src" id="src">` and `renderSrc()`, called from `render()`
  and from the parent's `__gistDb.onCellar` / `__winesGist.onState`.

## To reach the same state

Pull, rebuild (`bash full-build.sh`, `build/build_rel.py`), publish `index.html` and `cellar.html`.
`node build/check/gisttest.js <builddir>` has four new checks (owner, viewer, GitHub connected and not).
