# CC-017 · My Cellar: summary tiles that never spill, in even rows

## Context
The six summary tiles at the top of My Cellar shrank as the page narrowed, so "$17.8K" and "$36.5K" ran past their tile edges, and the Market value tile carried a four-line "214 of 230 bottles priced" note. The owner asked (28 Nov) that text never spill at any size, that the priced note move to a hover, and that wrapped tiles always form even rows (1x6, 2x3 or 3x2).

## What changed, in plain English
- The tiles are a grid with a fixed number of columns: 6 when the page is at least 744 px wide, 3 from 384 px, 2 below. Six tiles therefore always make 1, 2 or 3 full rows.
- The big figure in each tile shrinks with the tile (container query units, 24 px down to 15 px); labels wrap inside; the tile clips anything else.
- The Market value tile no longer prints "N of M bottles priced". Hovering or focusing it shows the exact total and the note. The Paid tile's hover does the same for bottles with a price paid (133 of 230 on 28 Nov).
- Checker rule F32 guards this.

## Intention
A clean, balanced row of figures at every screen size.

## Conflicts and what you may need to do
- `.stats` / `.stat` CSS near the top of `tabs/cellar.src.html`, and the Market value branch inside `stats()`. If you add or remove a tile, the even-row rule changes: with N tiles pick column counts that divide N, and update F32's expected count.
- IDs: CC-017 / F32. CHANGELOG conflicts are appended entries: keep both.
- `build/original/cellar.html` is a build output: on conflict, rebuild with `node tabs/build.js --cellar` and copy `tabs/out/cellar.html` over it.
