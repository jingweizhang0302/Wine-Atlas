# CC-029 · Purchase prices from Gmail written to CellarTracker, and the script that does it

## Context
The owner asked for the historical cost of every wine in the cellar from his Gmail, every purchase
kept as its own record but one average price per wine shown, then for a script that writes those
prices back to CellarTracker, and finally for CellarTracker and the Gist to match. He chose to keep
the purchase records (read from his email) out of GitHub.

## What changed, in plain English
- The receipts were read by hand from Gmail (read-only). The records are in `data/cellar-orders.jsonl`
  and `data/cellar-purchases.json`, which are **ignored by git** and kept in the project folder
  (`wine-atlas-cc028/`). Do not commit them, and do not bundle them into a page (checker F39).
- `build/cellar_purchases.py` builds `data/cellar-purchases.json` from the orders file, when you have it.
- `cellartracker/ct-push-prices.js` writes a price per CellarTracker purchase record through
  CellarTracker's own edit form, in the owner's signed-in tab. It was run on 29 Nov with his yes:
  96 records updated and checked.
- The atlas database and the Gist were brought in line with CellarTracker afterwards. My Cellar still
  shows Paid from the CellarTracker price; that price now comes from the receipts.

## Intention
Paid reflects what was actually paid, kept in CellarTracker (the source of truth for the cellar),
without putting email-derived records in the repo.

## Conflicts and what you may need to do
- No page code changed. If you refresh the cellar from CellarTracker, the new prices come with it.
- CellarTracker gives a purchase a new iPurchase id each time it is edited: never key anything on it.
- Do not run `CTP.apply` without the owner's explicit yes; it changes his live CellarTracker data.
  CellarTracker allows about one save a minute.
- `build/check/check_feedback.js` / `rules.js`: F39 added; if you also added a rule, renumber yours.
