# AG-002 · Base map worker fallback failover & state cleanup (CC-035 follow-up)

## Context
Reviewing PR #47 (`CC-035`), the core `raw`-rescue design is sound, but four edge cases remained in `build/basemap/osm_addon.js`:

1. **Mid-rescue worker death:** If the worker asked for `{ t: "raw" }` crashed (`wk.onerror`), `fallback()` returned early because `rescue` was already set — stalling for 4 s and failing to recover on multi-worker desktop even when healthy sibling workers were still alive.
2. **Empty `raw` reply:** If a worker answered `{ t: "raw", L: null }` (e.g. before finishing `init`), `toLocal()` terminated all workers instead of trying the next untried live worker.
3. **Stale pending paint flags:** `fallback()` and `toLocal()` cleared `job`/`queued` but left `pendingW`, `ovPending`, and `ovWant` set when a worker failed mid-paint.
4. **Dangling timer on `pagehide`:** Closing a tab mid-rescue left the 4 s `rescue` timer scheduled.

## What changed
- `build/basemap/osm_addon.js`:
  - Tracks `rescueWk` and per-worker `__rawTried`, preferring a healthy sibling (`w !== failedWk`) over the worker that errored.
  - Immediately clears `rescue` and fails over to the next untried live worker if `rescueWk` dies (`wk.onerror`), returns `L == null`, throws on `postMessage`, or times out (calling `toLocal()` right away once no live untried workers remain).
  - Resets `pendingW`, `ovPending`, and `ovWant` in both `fallback()` and `toLocal()`, and clears `rescue` on `pagehide`.
- `build/check/{rules.js,check_feedback.js}` (`F47`):
  - Adds a multi-worker desktop failover assertion (`window.__osmFallback({ failFirst: true })` terminates the first rescue worker and fires `onerror`, asserting a sibling rescues `OSMB.L` and paints in `"page"` mode in under 3 s) alongside the phone single-worker fallback test.

## Intentional limit
On phones (1 worker), if that lone worker dies outright from a hard OOM/process crash after `OSMB.L` was freed, keeping the existing overview canvas (`ready = false`) rather than retaining a duplicate 6–10 MB `OSMB.L` copy on the main thread remains intentional so normal phone memory stays minimal.
