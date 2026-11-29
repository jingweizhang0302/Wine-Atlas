# CC-025 · Shared regional map engine (`region_core.js` / `region_base.css`) & shared tab CSS/shim

## What changed, in plain English

Previously, the six regional map pages (Bordeaux, Rhône, Loire, Jura, Piedmont, Rioja) each carried their own copy of ~250 lines of CSS and ~260 lines of map/gesture/drawer/search/link JavaScript, and Loire/Piedmont relied on brittle regex patchers (`mkpage.py` / `mkhtml.py`) copied from earlier regions. Similarly, Wines to Try and My Cellar duplicated their light/dark theme tokens, and `tabs/build.js` embedded the frame shim as an escaped string.

- **Shared regional map engine (`build/region_core.js` + `build/region_base.css`)**: Extracted common polyline decoding, viewport clamping & animations, pan/pinch/wheel gestures, hover tooltip, Wine-Searcher/CellarTracker links & auction sync, soil bars, critic score strips, slope profiles, side drawer, cross-atlas search, and deep-link sync into one module, inlined at build time by each `build/<region>/build.py`. Every published `.html` page remains 100% self-contained.
- **Retired fragile string-patch generators**: Removed `build/loire/mkpage.py` and `build/piedmont/{mkpage,mkhtml}.py` (net `-3,200` duplicated lines removed).
- **Shared tab theme & shim (`tabs/shared.css` + `tabs/shim.js`)**: Extracted shared light/dark theme tokens and base typography for Wines to Try and My Cellar into `tabs/shared.css` (`/*@SHARED_TAB_CSS@*/`), and moved the iframe runtime shim out of `tabs/build.js` into `tabs/shim.js`.
- **Build safety (`F38`)**: Added `/*@REGION_BASE_CSS@*/` and `/*@SHARED_TAB_CSS@*/` to `static_check.js` and `check_feedback.js` so unreplaced markers fail builds immediately.

## Files

- `build/region_core.js`, `build/region_base.css` (new)
- `build/{bordeaux,jura,loire,rhone,piedmont,rioja}/{page.js,page.html,build.py}`
- `tabs/{shared.css,shim.js}` (new), `tabs/{wines.src.html,cellar.src.html,build.js}`, `build/original/{wines,cellar}.html`
- `build/check/{static_check,check_feedback}.js`, `README.md`, `handoff/{PRIMER.md,CHANGELOG.md}`
- Removed: `build/loire/mkpage.py`, `build/piedmont/{mkpage,mkhtml}.py`
