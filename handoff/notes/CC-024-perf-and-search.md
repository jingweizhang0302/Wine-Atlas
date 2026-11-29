# CC-024 · Faster Burgundy/Chablis startup, parallel build, cellar search debounce & 10-region search

## What changed, in plain English

- **Much faster Burgundy & Chablis startup (`O1`)**: Opening Burgundy previously ran three map-render passes before the page settled, re-scanning every wine against every lieu-dit plot and building 20,000+ below-the-fold DOM nodes synchronously. `plotWines()` is now pre-indexed and memoized before the first map render, redundant startup passes are removed, below-the-fold village cards/charts defer to the next tick (flushing synchronously on hash/search/jump actions), and `preconnect` hints speed up Google Fonts loading (`~347 ms` Burgundy iframe load).
- **Parallel full build (`O3`)**: `build/build_rel.py` runs the 7 regional `build.py` sub-builds concurrently via `ThreadPoolExecutor` with a shared cross-atlas index cache (`~2.45 s` full build).
- **Smoother My Cellar typing (`O4`)**: Typing in the My Cellar search box (`#fq`) is debounced by `60 ms` (flushing immediately when cleared) so fast typing doesn't rebuild all 146 bottle rows on every keystroke.
- **Search across all 10 wine regions (`O5`)**: `build/xidx.py` replaces the hardcoded Burgundy/Chablis-only cross-search index so searching from any map tab surfaces matches across all 9 dedicated regional atlases plus Old World map-only regions & AOCs (`Champagne`, `Alsace`, `Tuscany`, `Priorat`, `Ribera del Duero`, etc.).

## Files

- `build/xidx.py` (new), `build/build_rel.py`, `build/addon.js`, `build/basemap/osm_addon.js`
- `build/{bordeaux,jura,loire,rhone,piedmont,rioja}/build.py`
- `tabs/{shell.html,build.js,cellar.src.html}`, `build/original/{index,burgundy,chablis,wines,cellar}.html`
- `README.md`, `handoff/CHANGELOG.md`
