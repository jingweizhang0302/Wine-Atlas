# CC-023 · Automated regression suite (F33–F38), CI & Pages deploy gates, and CW-010/011/012 hardening

## What changed, in plain English

Every pull request and every GitHub Pages deploy is now checked automatically in headless Chromium before anything goes live:

- **Faster parallel browser checker (`--jobs <N>`) & new rules `F33`–`F38`**:
  - `F33` checks Wines to Try end to end (expanding study sheets, search, Country → Region filter cascade, adding/saving notes/marking tried/removing, and dark-mode button contrast).
  - `F34` checks My Cellar's live Gist and signed-out states (`CW-010`/`CW-011`), `#src` provenance note, and dark-mode price-delta contrast.
  - `F35` (`build/check/gist_pages_test.js`) tests the GitHub Pages Private Gist mode (preloaded 15 wines, connect/create/auto-discover across pages, rollback on write failure, absent/malformed cellar file safety, disconnect cleanup, and `CW-012` phone viewport rendering).
  - `F36` (`build/check/gisttest.js`) tests `claude.ai` two-way Wines sync and one-way My Cellar copy, including mid-flight edits and stale Gist ID recovery.
  - `F37` tests deep-link round-trips and shell tab-switch lifecycle.
  - `F38` (`build/check/static_check.js`) verifies all 13 built pages, template markers, 1:1 JSON dataset alignment, and `http(s)://` URL safety in under half a second.
- **Bugs caught and fixed during the audit**:
  - `build/oldworld/page.js`: fixed a negative `<svg viewBox>` animation overshoot caught by the new `F00` `console.error` check, and ignored `0×0` resizes while the tab is hidden.
  - `build/gist_sync.js` & `build/gist_db.js` (`CW-010`/`CW-011` follow-up): `cellarSync()` now snapshots data before awaiting and clears a stale Gist ID on `tool_error`; `readCellar()` catches malformed cellar JSON so Wines to Try still loads, and `cellarPulledAt` / `#src` only show when `wine-atlas-cellar.json` actually exists in the Gist.
  - `tabs/cellar.src.html` & `build/wines_gist*.js`: disconnecting the Gist now also clears and hides `#log`, and parent `onCellar`/`onState` listeners detach cleanly on `pagehide`.

## Files

- `package.json`, `package-lock.json`
- `build/check/{rules,check_feedback,gisttest,gist_pages_test,static_check}.js`
- `build/{gist_sync,gist_db,wines_gist,wines_gist_sync}.js`, `build/oldworld/page.js`
- `tabs/cellar.src.html`, `build/original/cellar.html`
- `.github/workflows/{ci,pages}.yml`, `README.md`, `handoff/CHANGELOG.md`
