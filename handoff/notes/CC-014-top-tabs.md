# CC-014 · Top bar: three tabs; region tabs open from the Old World pane

## Context
The atlas top bar had grown to twelve tabs (Old World, Burgundy, Chablis, Bordeaux, Northern Rhône, Southern Rhône, Loire, Jura, Piedmont, Rioja, My Cellar, Wines to Try) and overflowed the screen. The owner asked for only Old World, My Cellar and Wines to Try on top, with the region tabs reached from the Old World map's region pane. That pane is now split into regions that have their own tab and regions that are on the map only, each still grouped by country. For a region with a tab, a TAB button goes straight to the tab, and the name zooms in and opens the overview pane as before.

## What changed, in plain English
- `build/build_rel.py`: a new "Top-bar block" right after the My Cellar block. It removes every top-bar button that is not in `TOP = oldworld, cellar, wines`, leaving `PAGES` and `TITLE` alone, so all the region pages still load and every old link still works. When a region tab is open, the Old World button stays highlighted and shows the region's name after it ("Old World › Burgundy"); clicking it returns to the map. The shell now starts on Old World when nothing is saved, and gives the pages `window.__hasTab(key)`.
- `build/oldworld/page.js` and `page.html`: the region list is built in two groups, "With their own tab" and "On this map only", with France/Spain/Italy folding sections inside each. Tabbed regions get a small "TAB ↗" button next to the name. The TAB marks on the map labels stay. The page asks the shell's `__hasTab` whether a tab exists, since region tabs no longer have nav buttons.
- `build/check/rules.js` and `check_feedback.js`: new rule F29 tests all of this; F19 expects nav buttons only for the three top tabs.

## Intention
Three calm top tabs, with the Old World map as the way into every region atlas. More top-bar tabs may come later: add their key to `TOP` on purpose. New region tabs need no top-bar button: give them `PAGES`/`TITLE` entries and a `tab:` key on their region in `build/oldworld/regions*.js`.

## Conflicts and what you may need to do
- My Cellar branches (CC-007 market prices, CC-013/CC-015 producer groups) only touch `tabs/cellar.src.html`, `build/original/cellar.html`, `data/`, and their own rules (F25, F27, F28, F30). This change does not touch the cellar. In `rules.js`, `check_feedback.js` and `CHANGELOG.md` keep both sides.
- If your copy adds a new region tab block to `build_rel.py`, keep it above the Top-bar block (the block must run last on the shell so it can strip the button). If the block's `assert order==TOP` fires, a tab button was added in an unexpected place.
- The pane's folded-sections key changed from `ow-nav-collapsed` to `ow-nav-collapsed2`, so viewers see every section open once.

## CC-018 follow-up: opened region tabs join the top bar
- **Context:** the owner wanted an opened region tab to show on the top bar, closable, with the three base tabs never closable and opened tabs placed between Old World and My Cellar. Every fresh load starts with only the three.
- **What changed:** only the shell's Top-bar block in `build/build_rel.py` (`addTab`, `closeTab`, `window.__closeTab`; the CC-014 crumb was removed) and rule F29.
- **Conflicts:** none expected with the My Cellar work. If your copy changed the shell's `show()` or the start-up lines, re-run `build_rel.py`: each replacement in the Top-bar block asserts its anchor once, so a moved anchor stops the build with the text it looked for.
