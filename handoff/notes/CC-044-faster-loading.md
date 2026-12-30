# CC-044: The atlas opens faster (Claude Code, 30 Dec 2026)

## Context
The owner asked "why is loading the artifact taking so long now?", said the website had slowed down too, and then asked "can you
optimize the loading?" Two things made it slow:

1. A plain visit reopened the last top-bar tab. Since the California tab (CC-041) that could be an 11 MB page, where every
   top-bar page used to be under 1 MB.
2. Each map page had to download and run all of itself before anything in it worked. 60 to 85% of a map page is the base map
   (streets, woods, water, town names), and on some pages 2 to 3 MB more is vineyard with no named owner.

## What changed, in plain English
- A plain visit always starts on Old World. A link to a tab, or reloading the page, still opens that tab. The atlas no longer
  goes back to California by itself. The owner was told this before asking for the change.
- A map page now shows its own map first. You can search, zoom and click at once. The unnamed vineyards and the streets are drawn
  a moment later, as they arrive. Nothing was taken out: every shape, street and town name is still in the page, and before and
  after screenshots match.
- Burgundy and Chablis work out faster which domaines bottle which vineyard, and build the village cards under the map just after
  the map shows.
- The geology map is built when its button is first pressed.

## Intention, and how it works
- `build/latedata.py` is the last step for every map page. It moves the base map and the unnamed vineyards behind all the page's
  scripts, as `<script type="text/plain">` blocks, which a browser keeps but does not run. Each page is still one self-contained file.
- Before those blocks the page says it is ready (`window.__waReady`, and `parent.__tabReady` in the tab bar), so "Loading" goes away.
- `__lateUnk()` in `region_core.js` draws the vineyards batch by batch. `__osmData()` in `osm_addon.js` starts the base map.
- The unnamed vineyards are drawn in hundredths and scaled down by the path's transform, because rewriting them as text is about 15
  times faster than doing the sums. Their hatching therefore uses `#hatchU`, a scaled copy of `#hatch`.

## Conflicts and what you may need to do
- This branch stands on PR 54 (California winery land, CC-043) and holds its commits.
- **A new map page** needs nothing extra: add its key to the "My Cellar on the maps" loop in `build_rel.py`, as before, and
  `latedata.late()` runs on it. If its `B.unk` or `OSMB` has another shape, the build stops with a message.
- **Code that reads `OSMB.L`, `OSMB.P` or `B.unk`** can no longer do so when the page starts. Wait for `__osmStats().waiting` to be false.
  `OSMB.C` (the box the base map covers) is still there from the start.
- **The geology shapes** are made by `drawGeo()` in `region_core.js`. A page's `buildMap()` only leaves an empty `#gGeo`.
- **Anything added to the end of a map page** must go in before `latedata.late()`, or it waits for the whole file.
- `static_check.js` fails if a heavy layer comes back to the front, or if a page needs more than 2.6 MB before it works. Rule F55
  opens each map with its heavy layers held back and checks that it works, then that nothing is missing once they are in.
