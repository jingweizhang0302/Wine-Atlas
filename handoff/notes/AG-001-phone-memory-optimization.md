# AG-001 · Phone memory & efficiency overhaul

## Context
After CC-034 reduced the base map to one worker on phones (bringing Burgundy down from ~1.3 GB to ~840 MB in iPhone 13 emulation), the owner asked for a full pass to cut phone memory further and make the app run more efficiently, flagging any trade-offs.

## What was using the memory
Profiling every tab in Chromium `memory-infra` under iPhone 13 emulation (390×844 @ 3× DPR) showed four main memory sinks:

1. **Canvas & GPU backing stores (150–700+ MB per map tab):**
   - `osm_addon.js` painted up to 4 canvases (`OVC` + 3 `BUF`) at `3×` DPR with a `30%` margin on every side (`2.56×` viewport area) up to `9e6` pixels (34.3 MB each).
   - Every canvas was duplicated into a full-size offscreen `BARE` copy so `__osmReletter()` could redraw town names — even on the 7 region tabs that never call `__osmReletter()`.
   - Hidden `BUF` canvases kept their 34 MB backing stores allocated forever instead of resizing to `0×0`, and `will-change: transform` pinned compositor layers.
   - On startup, an async `ovPending` race caused `refresh()` to paint both `OVC` and a redundant full-screen `BUF` back-to-back.
2. **Eager `Path2D` construction & main-thread `OSMB.L` (~80–120 MB per map tab):**
   - `CORE.init()` expanded 6–10 MB of delta-coded coordinates into millions of intermediate strings and eagerly built both full-detail and coarse `Path2D` objects for every cell of all 11 layers up front (even deep-zoom roads never drawn at overview).
   - `OSMB.L` (3–10 MB) stayed pinned on the main thread after being sent to the worker.
3. **Retained inline script source buffers (~20–36 MB per map tab in `partition_alloc`):**
   - Every map page concatenated its 5–12 MB static data bundle (`osm_*.js`, `*_data.js`) into the same `<script>` tag as long-lived functions (`region_core.js`, `page.js`, `osm_addon.js`), preventing V8/JSC from freeing the raw script source string and keeping the DOM `Text` node alive.
4. **Multi-tab stacking, Burgundy off-screen DOM, and touch layout thrashing:**
   - Switching tabs left hidden map iframes holding all their canvases and `Path2D` caches (~1 GB across 4 open tabs).
   - Burgundy's 17,737 below-the-fold `.vcard` DOM nodes held ~52 MB in `blink_gc`.
   - `region_core.js` called `getBoundingClientRect()` on every touch drag/pinch frame and ran `applyVB()` twice per pinch event.

## What changed
- **Lazy `Path2D` + zero-copy cell index (`build/basemap/osm_addon.js`):** `CORE.init()` scans integer tokens directly with zero intermediate string splitting, stores compact `Int32Array` byte-span indices per 24×24 cell, builds `Path2D` objects lazily via `moveTo`/`lineTo` on demand with a bounded LRU cache, zeroes the worker's `OffscreenCanvas` after transfer, and frees `OSMB.L` on the main thread once workers are ready.
- **Lean canvas lifecycle (`build/basemap/osm_addon.js`, `build/addon.css`, `build/region_base.css`):**
  - Replaced all full-size `BARE` duplicate canvases with a single lightweight viewport-sized transparent label overlay canvas (`LBLC`).
  - Actively release (`width = 0; height = 0`) hidden detail buffers immediately when dismissed, fixed the startup `ovPending` double-paint race, pre-bucketed `OSMB.P` by zoom class, and removed permanent `will-change: transform` from `.osmcv`.
  - Added phone-appropriate pixel budgets on `lowMem` devices (`pointer:coarse` or `deviceMemory <= 4`): `dpr` capped at `2`, `MAXA` at `1.6e6` overview / `2.5e6` detail, pan margin `18%` rest / `8%` mid-gesture, and 2 detail buffers.
- **Hidden-tab suspension (`build/build_rel.py`, `build/basemap/osm_addon.js`):** switching tabs or backgrounding the browser calls `__osmSuspend()`, releasing all canvases to `0×0` and clearing the worker's `Path2D` cache while keeping scroll, zoom, selection and filters intact; switching back calls `__osmResume()`. `closeTab()` and `reload()` also clear timers and suspend before removing the frame.
- **Disposable data `<script>` tags (`build/build_rel.py`, `build/*/build.py`):** static data bundles now sit in separate `<script data-wa-bundle="1">` tags with zero closures and are removed from the DOM immediately after startup.
- **Burgundy DOM & touch efficiency (`build/addon.css`, `build/region_core.js`):** added `content-visibility: auto; contain-intrinsic-size: auto 420px` to `.vcard` cards; cached `svgMap` bounds during drag/pinch and combined pinch pan+zoom into a single `applyVB()` call.

## Measured results (Chromium `memory-infra`, iPhone 13 emulation)
| Scenario | Metric | Before (CC-034) | After (AG-001) | Change |
|---|---|---:|---:|---:|
| Burgundy (load) | `Renderer:canvas` | 157.5 MB | 21.8 MB | −86% |
| Burgundy (load) | `GPU Process:gpu` | 79.2 MB | 29.5 MB | −63% |
| Burgundy (load) | `Renderer:malloc` | 251.9 MB | 109.6 MB | −56% |
| Burgundy (load) | `Renderer:partition_alloc` | 81.2 MB | 43.6 MB | −46% |
| Burgundy (load) | `Renderer:blink_gc` | 52.0 MB | 27.2 MB | −48% |
| Bordeaux (zoomed) | `Renderer:canvas` | 412.1 MB | 45.0 MB | −89% |
| Bordeaux (zoomed) | `GPU Process:gpu` | 316.4 MB | 65.3 MB | −79% |
| Bordeaux (zoomed) | `Renderer:malloc` | 487.2 MB | 195.2 MB | −60% |
| 4 tabs (`oldworld`→`burgundy`→`bordeaux`→`loire`) | `Renderer:canvas` | 305.7 MB | 7.1 MB | −98% |
| 4 tabs (`oldworld`→`burgundy`→`bordeaux`→`loire`) | `GPU Process:gpu` | 171.2 MB | 14.6 MB | −91% |
| 4 tabs (`oldworld`→`burgundy`→`bordeaux`→`loire`) | Combined allocators | ~1,001 MB | ~340 MB | −66% |

## Trade-offs
1. **Base-map resolution on 3× phones (included):** On touch-first / ≤4 GB devices, the *background* street/woodland/water canvas caps at 2× Retina (~307 PPI on iPhone) instead of 3× (~460 PPI). All foreground vineyard plots, boundaries, and labels are vector SVG and remain native 3×.
2. **Tighter pan margin on phones (included):** Pre-painted margin around the screen is 18% per side instead of 30%; a fast swipe beyond 18% briefly shows the overview layer for ~100 ms before the sharper tile lands.
3. **Hidden-tab base-map repaint (included):** Returning to a previously opened map tab repaints its base map in ~100–200 ms instead of keeping old canvas bitmaps in RAM; all UI state (zoom, scroll, selection, filters) is preserved.
4. **Not included (optional further trade-off):** Auto-unloading background region iframes on phones would save another ~30–60 MB per extra open region tab, at the cost of reloading the page and resetting scroll/filters when switching back.

## Verification
Rule **F46** in `build/check/rules.js` and `build/check/check_feedback.js` now asserts on every map tab in phone emulation: `<= 1` base-map worker, freed main-thread `OSMB.L`, removed `script[data-wa-bundle]` nodes, total phone canvas memory `<= 30 MB`, and full hidden-tab suspend (`0 MB`) → resume (`> 0 MB`) round-trip.
