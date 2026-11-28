# CC-007 · Market prices in My Cellar

## Context
The owner asked to "research the average market price for every wine" in My Cellar, then added "don't use vivino, use general google search and find the median" and "use average and median to triangulate the most reasonable price". Later (28 Nov): "just show these in $1000s so $17.8K and $28.7K" for the Paid and Market value tiles. Other My Cellar work ran at the same time: critics (CC-006/009), blends (CC-008/011), no placeholder chip (CC-012) and producer grouping (CC-013, PR #14, built on this branch's first commit).

## What changed, in plain English
- Each vintage row shows "Market ~$X" next to "Paid", with how far it is above or below what was paid (green up, red down) and a small note (median, listings, Wine-Searcher average, date). Hover the note for how the price was settled.
- Rows with no usable price say "No market price found" and why. Nothing is guessed.
- The stats row has a "Market value" tile (market price × bottles, for bottles that have one) with "N of M bottles priced". Paid and Market value show in thousands with one decimal ($17.8K); hover for the exact figure.
- The data is in `data/cellar-market.json`, keyed by the cellar row id (`w<iWine>_<size>_<c|p>`). `tabs/build.js` pastes it into `const MARKET=/*@CELLAR_MARKET@*/null;` when it builds. A `marketPrice` field on a database row would override it (not used yet).
- Checker rules: F25 (every row in `data/cellar-export.json` has an entry, a positive price or `none` with a reason; the page bundles it and shows Market and Market value) and F28 (tiles in $K).

## How the prices were found
One Google search per row from the owner's browser ("<vintage> <wine> <size> price"), reading US single-bottle listings and the Wine-Searcher average shown in the results or Google's summary. Median and average within 25% → midpoint. Otherwise the median if 4+ listings, else the average, and every large gap checked by hand against the listings and ranges shown (method `range` when the typical range was used). Packs, magnums and other sizes are left out; Vivino is not used. En primeur 2025s are futures prices. Winery-only prices are marked "winery price" (method `single`).

## Coverage on 28 Nov 2026
136 of 146 rows priced, 10 marked none: Williams Selyem mailing-list wines with no public price (Vin Gris 2025, Maria's and Antonio's Field Blends 2024), Carlisle Zinfandel 2024 and Sabina 2013 (Vivino only), Palmer 1993 (one $1,499 listing), Château-Grillet Côtes du Rhône 2024 (the only figure looked like the Château-Grillet appellation wine), and three rows with nothing found. 214 of 230 bottles priced: market value about $36.5K against $17.8K paid for all bottles. Low-confidence prices carry a note (thin markets such as Gouges Clos des Porrets 2007 at $462).

## Intention
- Show at a glance what the cellar is worth now and which bottles have gained or lost, with every figure traceable to a dated search.

## Conflicts and what you may need to do
- `tabs/cellar.src.html`: `MARKET`/`mkt()` after `const n=...`; `money`/`kmoney` helpers; the Market value tile in `stats()`; the `.mk` span in each vintage row (now inside `vinRows()` after CC-013); `.mk .dl` CSS; one foot sentence. Keep both sides.
- `tabs/build.js`: the MKT injection just before cellar.html is written, next to the critics and blends blocks.
- `build/check/*`: F25 (`checkCellarMarket`, called after `checkStatic`) and F28 inside it. F27 is CC-013's.
- New bottles: add an entry to `data/cellar-market.json` or F25 fails. Prices date quickly; re-research on request, not automatically.

## Published state
- 8FxjUAy9 v55 (published by the CC-013 thread) had this code with 109 of 146 rows. The full data and $K tiles go out in the next version, built from this branch on top of CC-013.
