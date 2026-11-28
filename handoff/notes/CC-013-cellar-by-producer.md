# CC-013 · My Cellar grouped by producer, with a view selector

## Context
The owner asked (28 Nov) for My Cellar to be grouped Producer › Cuvée › Vintage instead of one card per wine, plus a second view Producer › Vintage › Cuvée, with a selector between them. A minute later he asked to keep the old Cuvée › Vintage list as a third option in the same selector.

## What changed, in plain English
- A "Group" selector sits above the bottle count with three buttons. The first, Producer › Cuvée › Vintage, is the default.
- Producer cards use CellarTracker's `producer` field. A cuvée's name is the wine name with the producer's name removed from the front (Williams Selyem Pinot Noir Weir Vineyard → Pinot Noir Weir Vineyard); when nothing is left the full name is kept (Opus One).
- In the vintage-first view, the rows under each year lead with the cuvée name, which opens the same detail pane as the year button does in the other views.
- Nothing a row shows was dropped: paid, market price and ± vs paid (CC-007), links, critics' chips with the five highlighted and no placeholder (CC-006/CC-012), the pane with grapes and notes (CC-008/CC-010).
- Checker rule F27 guards the three views.

## Intention
Group the cellar the way the owner thinks about it (by château or producer first) without losing the old view or any per-row detail.

## Conflicts and what you may need to do
- The row markup moved from inside `render()` into a new function `vinRows(r, lead)` in `tabs/cellar.src.html`. If your copy changed the per-vintage row (for example the `.mk` market span or the score line) inside the old `for(const g of groups){ … }` loop, make the same change in `vinRows()` instead and take this version of `render()`.
- `flt` gained a `view` field ("pcv", "pvc" or "cv"); the Clear button keeps it.
- This branch sits on top of CC-007 (market prices, branch `claude/project-thread-6j5z5o`). CC-007's last commit only touches `data/cellar-market.json`, CHANGELOG, its own note, SOURCES and PRIMER; a CHANGELOG conflict there is just two appended entries: keep both.
- `build/original/cellar.html` is a build output: on any conflict, rebuild with `node tabs/build.js --cellar` and copy `tabs/out/cellar.html` over it.
