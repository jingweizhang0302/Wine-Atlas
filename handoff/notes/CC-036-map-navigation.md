# CC-036: steady map navigation on every map

## Context
Jonathan, 29 Dec 2026: "the navigation is very fidgety, like I can't seem to select the village region easily." Tested on every map, he was right: on Burgundy's opening view a village is about ten pixels wide and hidden under climats of one to three pixels, small wobbles cancelled clicks, near misses threw the view back out, and leftover trackpad scroll stopped the flight to a place just clicked.

## What changed, in plain English
- All ten maps now share one file for mouse, trackpad and touch: `build/mapnav.js`.
- On Burgundy and Chablis, the whole village answers until climats are big enough to aim at. Its name shows by the pointer and it lights up, and a click opens exactly that one.
- On every map, a click a few pixels beside something small still picks it, and the map shows beforehand what that will be.
- Clicking bare ground no longer moves the map. An **All** button under + and − goes back to the whole map.
- Scrolling zooms at one speed on every map and cannot jump.

## Intention
What you point at is what you get, and the camera only moves when you ask it to.

## Conflicts and what you may need to do
- **Don't add wheel, pointer or click listeners to a map.** Pass options to `MAPNAV.attach` or change `mapnav.js`.
- `build/region_core.js`: the section "pan, pinch & wheel zoom" through "hover tooltip" was rewritten. `ptrs`, `moved`, `downT` and `endPtr` are gone; `drag` and `pinch` are still set during a gesture, because the base map reads them. `clickAt(t)`, `zoomAt`, `toMap`, `setVB`, `applyVB`, `pin`, `openApp` and `openReg` keep their names and arguments. If you have changes in that section, keep this version and re-apply yours on top.
- Burgundy and Chablis: `build_rel.py` removes the original's own map listeners and its `zoomAt`; `build/burgundy_nav.js` replaces them. If `build/original/*.html` changes there, the build stops with "map gestures".
- A new region tab must add `mapnav.js` before `region_core.js` in its `build.py`, as the others do.
- Rule F48 checks all of this; run it for any new map.
