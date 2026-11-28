# CC-016 · My Cellar: CT and WS links pinned on each row

## Context
On My Cellar rows the "CellarTracker" and "Wine-Searcher" buttons wrapped onto their own line whenever the market note was long. The owner asked (28 Nov) to abbreviate them to CT and WS and keep them in a fixed place.

## What changed, in plain English
- The buttons read "CT ↗" and "WS ↗"; hovering shows the full name, and screen readers hear "CellarTracker (opens in a new tab)" and "Wine-Searcher (opens in a new tab)".
- The market line no longer wraps the links: the market text takes the space on the left and wraps inside it, and the links stay at the right end on every row, at desktop and phone widths.
- They stay accent-coloured outlined links with an arrow, unlike the grey score chips, because "WS" is also the Wine Spectator chip.
- Checker rule F31 guards this.

## Intention
A tidy, predictable row: the links are always in the same spot, so the eye finds them without hunting.

## Conflicts and what you may need to do
- Small CSS changes (`.vin.sub2`, `.vin.sub2 .mk`, `.acts`, `.lk .xa`) and the two link lines in `vinRows()` in `tabs/cellar.src.html`, plus one footnote sentence. If your copy restyled the row links, keep the labels and the nowrap layout from here.
- IDs: this is CC-016 / F31. CC-014 / F29 belong to the top-tabs thread. CHANGELOG conflicts are appended entries: keep both.
- `build/original/cellar.html` is a build output: on conflict, rebuild with `node tabs/build.js --cellar` and copy `tabs/out/cellar.html` over it.
