# CC-029 · Purchase prices from Gmail written to CellarTracker, and the script that does it

## Context
The owner asked for the historical cost of every wine in the cellar from his Gmail, every purchase
kept as its own record but one average price per wine shown, then for a script that writes those
prices back to CellarTracker, then for CellarTracker and the Gist to match, and finally for the store
and purchase date from the receipts to be written too, by default. The owner chose to keep the purchase
records (read from their email) out of GitHub.

## What changed, in plain English
- The receipts were read by hand from Gmail (read-only). The records are in `data/cellar-orders.jsonl`
  and `data/cellar-purchases.json`, which are **ignored by git** and kept in the project folder
  (`wine-atlas-cc028/`). Do not commit them, and do not bundle them into a page (checker F39).
- `build/cellar_purchases.py` builds `data/cellar-purchases.json` from the orders file, when you have it.
- `cellartracker/ct-push-prices.js` writes a price per CellarTracker purchase record through
  CellarTracker's own edit form, in the owner's signed-in tab. It was run on 29 Nov with the owner's
  yes: 96 records updated and checked.
- Since v1.2 the script also sets the **store and purchase date** by default, but only where the
  receipt clearly is that purchase (same wine, size and bottle count, no other candidate, and the
  record's store is Unknown or the same seller). `plan({details:false})` is the old price-only run.
  Second run, 29 Nov: 72 CellarTracker purchase records saved between 04:58 and 07:56 UTC and every one re-read with the intended store and date, price, bottle count and remaining bottles unchanged, no duplicates (170 records before and after): 55 got a store (KL Wine 16, Williams Selyem 13, Young Inglewood Vineyards 9, Benchmark Wine Group 7, Total Wine 7, Ridge Vineyards 6, and 9 others), 17 only had their date corrected. Of the 75 planned, 3 K&L auction lots kept their date (receipt dated after CellarTracker's pending delivery date, nothing else to change) and the 2018 Rauzan-Ségla got its store (SommPicks) but kept its date. Almost every save was answered with 429 and taken anyway; the run waited and re-read the export each time. 66 records are still under Unknown (no receipt that clearly matches). The atlas database and the Gist have no store or date fields, so they did not change.
- The atlas database and the Gist were brought in line with CellarTracker afterwards. My Cellar still
  shows Paid from the CellarTracker price; that price now comes from the receipts.

## Intention
Paid reflects what was actually paid, kept in CellarTracker (the source of truth for the cellar),
without putting email-derived records in the repo.

## Conflicts and what you may need to do
- No page code changed. If you refresh the cellar from CellarTracker, the new prices come with it.
- CellarTracker gives a purchase a new iPurchase id each time it is edited: never key anything on it.
- Do not run `CTP.apply` without the owner's explicit yes; it changes his live CellarTracker data.
  CellarTracker allows about one save a minute (the script waits 90 s between saves).
- Two CellarTracker quirks the script handles: it refuses a purchase date after the delivery date
  (returns the form with a "Validation Note"), and it sometimes saves an edit while answering 429.
  After a 429 save the script re-reads the export rather than sending the save again.
- `build/check/check_feedback.js` / `rules.js`: F39 and F40 added; if you also added a rule, renumber yours.
