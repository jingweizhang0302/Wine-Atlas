# CC-037: My Cellar on the maps (Claude Code, 29 Dec 2026)

## Context
The owner asked: "add the cellar on map". The idea they picked was to mark the producers and vineyards they own, and link
each bottle to its place. It was asked for in the same message as the map navigation fix (CC-036) and the drinking windows
(CC-038), and this branch is built on top of both.

## What changed, in plain English
- Every map shows a gold marker with the number of bottles over each producer or vineyard the owner has wine from, and a gold
  outline round its vines. Places too close together share one paler marker; clicking it zooms in or opens their appellation.
- Clicking a marker opens that place. Its panel has an "In your cellar" box listing the bottles, and each one opens My Cellar
  filtered to it. Appellation, region and whole-map panels list the places instead. The Old World map counts bottles per region,
  and says how many come from places with no map (California and so on).
- A "My bottles" button at the top left of the map hides and shows the markers. The choice is remembered in the browser.
- My Cellar has a "Map" link beside CT and WS on every wine that has a place on a map, and an "On the map" section in the pane.
- Nothing shows when the cellar can't be read (signed out, or the Gist not connected). The cellar is only read, never written.

## Intention
- `build/cellar_places.js` runs once, in the shell. It matches a cellar row to a place by exact names (accents, "Château" and
  the like set aside), against an index that `build/xidx.py` makes from the maps' own data at build time. There is no list of
  the owner's wines in it, so new bottles find their place without any edit. When in doubt it falls back to the appellation,
  then to the region: it should never point at the wrong estate.
- `build/cellar_map.js` runs on every map page. The markers are HTML buttons in a layer over the map, not part of its SVG, so
  they survive redraws and don't get in the way of the map's own click handling. It follows the map by watching the SVG's
  `viewBox` attribute.
- A regional Burgundy (Bourgogne, Hautes-Côtes) has no place of its own, so it opens its grower and has no marker.
- Judgement calls: Domaine des Tours (Vaucluse) goes to Château des Tours, the same owner's estate; Château-Grillet's Côtes du
  Rhône goes to Château-Grillet; second wines go to their château.

## Conflicts and what you may need to do
- Both scripts are added by `build/build_rel.py`; nothing under `build/original/` was edited by hand. `build/original/cellar.html`
  is generated: on a conflict, merge `tabs/cellar.src.html`, then run `node tabs/build.js --cellar` and copy the result over.
- `build/mapnav.js` (CC-036) has one added line: `MAPNAV.hold`, so that a click on a marker also lets go of a trackpad scroll that is
  still arriving. A press that starts on a marker and moves past `MAPNAV.CLICK` is passed on to the map as a drag.
- `cellar_map.js` wraps `infoCh`, `infoApp`, `infoReg`, `infoHome`, `infoClimat0`, `infoPlot0`, `infoVillage0`, `infoDefault0` and
  `openDom`, and calls `__openPlace`, `openApp`, `openReg`, `setVB` and `fitBox`. If you rename one, change it there too.
- The Old World page exposes `window.__ow` and writes its own "In your cellar" slots (`mcSlot`), because its code is private.
- A new region tab gets markers once its key is added in three places: the "My Cellar on the maps" block in `build_rel.py`,
  `places_index()` in `xidx.py`, and a test wine in `F49_ROWS` in `check_feedback.js`.
- In the My Cellar pane the order is grapes, drinking window, "On the map", critics (rules F24 and F50 check the first two).
- Rule F49 in the feedback check and the matcher cases in `static_check.js` hold all this in place.
