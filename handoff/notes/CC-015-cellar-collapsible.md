# CC-015 · My Cellar: collapsible groups

## Context
After CC-013 grouped My Cellar by producer with three views, the owner asked (28 Nov) for every level that is not the lowest to fold: producer and cuvée in Producer › Cuvée › Vintage, producer and vintage in Producer › Vintage › Cuvée, the wine card in Cuvée › Vintage. The rows themselves (vintages, or cuvées in the vintage-first view) must not fold.

## What changed, in plain English
- Each card and section header has a chevron; clicking it, the name or the header folds the group. The header keeps its bottle count when folded.
- "Expand all" and "Collapse all" sit next to the view selector. Collapse all folds the top-level cards; Expand all opens everything.
- Folds are remembered per view for the browser session. Everything starts open.
- Checker rule F30 guards this.

## Intention
Make a long cellar (65 producers) easy to scan and drill into, without hiding any detail by default.

## Conflicts and what you may need to do
- All changes are in `tabs/cellar.src.html`: a CSS block, two buttons inside `#viewbar`, a `foldable()` helper after the view-selector listener, and small edits in `render()` where each card or section is built (producer-card contents now go into a wrapper `pb` instead of straight into the card). If your copy changed how cards or sections are built in `render()`, keep your change and call `foldable()` on the card/section the same way.
- Rule IDs: CC-014 and F29 belong to the top-tabs thread; this is CC-015 / F30. If both land, the CHANGELOG conflict is two appended entries: keep both.
- `build/original/cellar.html` is a build output: on conflict, rebuild with `node tabs/build.js --cellar` and copy `tabs/out/cellar.html` over it.
