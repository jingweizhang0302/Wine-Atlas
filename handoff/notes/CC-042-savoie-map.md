# CC-042: a Savoie map (Claude Code, 30 Dec 2026)

## Context
The owner asked: "also build me a savoie map". Savoie was on the Old World map only as an outline with a short description.
In the same conversation they set a rule for scores: "don't ever reference vivino for score going forward".

## What changed, in plain English
- There is a new tab, Savoie (`savoie.html`), made like the Jura and Rioja tabs. It opens from Savoie on the Old World map, from
  search, and from any Savoie bottle in My Cellar. It has no fixed button in the top bar, like the other regions.
- The map goes from six sectors to 22 crus and areas to 68 producers. Every named cru is there: the 16 of Vin de Savoie, the four of
  Roussette de Savoie, and Seyssel. Two are drawn with their neighbour because they share its slopes: Chignin-Bergeron with Chignin,
  and Marestel with Jongieux. Crus are shaded by what they make: yellow for white, red for red, striped for both.
- Producers are dots at their wineries, not plots. A panel shows the best-known wine, a rough price, bottles a year, critics' scores,
  the wines cru by cru, published hectares and the lie of the land.
- Scores come from Wine Enthusiast, Jamie Goode, Decanter, Falstaff and Vinography, and each one names its critic. Where we found
  none that is free to read, the panel says so (45 of the 68 producers). Panels show the ten newest and fold the older ones.

## Intention
- A first version from sources a cloud session can reach. The French government sites (INAO outlines, the land register, the
  company-owner file, geology) are blocked there, so cru outlines are drawn round the vineyard OpenStreetMap maps in each cru's
  official villages, and the page says they are approximate. When those sites can be reached, the Jura pipeline
  (`build/jura/process.py`, `data.py`) is the model for real outlines, company plots and geology (départements 73, 74, 01, 38).
- Village lists, colours and grapes come from INAO's rules for the three appellations, not from memory.
- `domaines.py` is the file to edit to add or correct a producer, `scores.py` for a score. Then run `data.py`.
- Wine Enthusiast's scores are in `raw/we_scores.tsv`, titles as listed; `scores.py` matches them to producers and tidies the names. They
  were read in the browser on the owner's computer, because the results page is filled in by its own script.

## Conflicts and what you may need to do
- Every map page changes when built, because each one holds the search index of all the others. If two branches add regions, merge
  both, rebuild once, and publish all pages from that build.
- The new key `savoie` was added in: `build_rel.py` (Savoie block, `SUB_BUILDS`, the "My Cellar on the maps" list), `xidx.py`
  (`all_indices`, `places_index`), `cellar_places.js` (`TABS_FOR`, `TABN`), `oldworld/regions.js` (`tab:"savoie"`),
  `oldworld/page.js` (`TABNAME`), `appinfo_data.js`, `static_check.js` (`PAGES`), and `ci.yml`. On a conflict in one of these lists,
  keep both sides.
- `places_index()` can now give an appellation other names (`al`), so "Vin de Savoie Apremont" on a bottle finds Apremont.
- `F49_ROWS` has one more test wine, so the Old World count it expects went from 25 to 27. If another branch adds a row too, add
  two for each French, Italian or Spanish wine.
- `osm_savoie.js` was widened with `build/basemap/farmap.py` (about six minutes). Run it again only if `bmap.py` is run again.
- Rule F53 checks the map; F20 says "n/a" here, because nobody publishes how a grower's hectares split between crus.
