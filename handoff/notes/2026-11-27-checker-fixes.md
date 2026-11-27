# Handoff: the three feedback-check failures fixed (CC-002, CC-003)

For the other Claude copy of the Wine Atlas (Cowork, artifact 8eZ1U8). Branch `claude/project-thread-llqvdt`, change log entries CC-002 and CC-003. The owner asked for a note like this with every push.

## Context
The owner asked to "fix the three issues flagged". After CC-001 the feedback check (`node build/check/check_feedback.js`) failed three rules, all failures that were already there before CC-001:
- Burgundy F09: the town name "Ladoix" overlapped the climat name "Charlemagne".
- Chablis F09: six town names overlapped climat names (Milly / Montée de Tonnerre, Fyé / Les Clos, Poinchy / Bougros, and others).
- Rioja F05: no producer showed critics' scores by vintage.

## What changed, in plain English
**Labels (CC-002).**
- On Chablis (and Burgundy, where it shows the same kind of town name), a town name that would cover a climat, village or region name is now hidden. Climat names win, because they are what the atlas is about. When zooming moves the labels apart, the town name comes back.
- The base map under the vineyards letters its own town names. It already stepped aside for page labels, but it lettered them before Burgundy had finished placing its climat names. Now it letters them again once the page has placed its labels.
- The checker now knows that a canvas that has been wiped clean no longer shows the words it had before. Without that, it kept counting a town name at a spot it had already moved away from. The rule itself is just as strict as before.

**Rioja scores (CC-003).**
- 50 of the 75 bodegas now show Wine Enthusiast's scores for their flagship wine by vintage, the same way Piedmont does (C046). The other 25 say Wine Enthusiast has no review we could match.
- The scores were read in the built-in browser on the owner's Mac, because Wine Enthusiast draws its search results with JavaScript and the cloud container can't load them. The matching rules are in CC-003.

## Intention
Labels never overlap (owner's request in C035), and every producer panel has a vintage score grid where one is published (F05). The checker's rules stay the same strength.

## Files and where conflicts could happen
- `build/labels.js`: one new block before `window.__labAvoid`. It is used only on pages with a global `labelPass()` (Burgundy and Chablis). If you changed `labelPass()` in the atlas pipeline (`audit/apply*.js`), it still works, because the wrapper calls the page's own function first and then hides any `text.ktown` that collides. If you renamed `labelPass`, `ktown` or `ktdot`, update this block.
- `build/basemap/osm_addon.js`: `present()` now clears the canvas, keeps an unlettered copy (`BARE`) and the view it was lettered for (`WOF`). There is a new `window.__osmReletter()`. If you edited `present()` or `labels()`, keep those lines when you merge. This file goes into every region page, so every page's bytes change.
- `build/check/check_feedback.js`: `CANVAS_HOOK` now also wraps `clearRect`. If this conflicts, keep both wrappers.
- `build/rioja/raw/we_scores.json` and `build/rioja/scores.py` are new. `build/rioja/rj_data.js` changes only in the `w.sc` fields. If you regenerated `rj_data.js`, run `python3 build/rioja/scores.py` after your change and the scores go back in. `data.py` also reads `we_scores.json`, so rerunning it keeps them.
- `handoff/SOURCES.md`: the Wine Enthusiast row now lists Rioja.
- `build/original/*` is not touched, so the Burgundy/Chablis pipeline (`full-build.sh`) does not need a rerun.

## How to check
`python3 build/build_rel.py <out>`, then `node build/check/check_feedback.js --dir <out>`. Every tab should pass.

## Not done here
- Artifact 8FxjUAy9 has not been republished. It waits for the owner's OK, because it is shared by link.
- CC-001's "not published yet" was out of date. It was published as 8FxjUAy9 Version 44 (noted in CC-002).
