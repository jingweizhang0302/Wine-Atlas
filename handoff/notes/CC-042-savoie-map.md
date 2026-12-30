# CC-042: a Savoie map (Claude Code, 30 Dec 2026)

## Context
The owner asked: "also build me a savoie map". Savoie was on the Old World map only as an outline with a short description.
In the same conversation they set a rule for scores: "don't ever reference vivino for score going forward".

## What changed, in plain English
- There is a new tab, Savoie (`savoie.html`), made like the Jura and Rioja tabs. It opens from Savoie on the Old World map, from
  search, and from any Savoie bottle in My Cellar. It has no fixed button in the top bar, like the other regions.
- The map goes from six sectors to 28 crus and areas to 75 producers. Every named cru is an area of its own, on the outline INAO
  (the French appellation office) publishes plot by plot: the 16 of Vin de Savoie, the four of Roussette de Savoie, and Seyssel.
  Land that may only be sold as plain Vin de Savoie is shown too. Crus are shaded by what they make: yellow for white, red for red,
  striped for both.
- Some ground may carry several cru names, depending on the grape (Chignin, Chignin-Bergeron, Montmélian and Arbin overlap a lot). The
  sector map shows it under one of them; when you pick a cru you see all of its land, and the panel says what it shares.
- Producers are dots at their wineries. Where a producer's company owns vines, its plots are drawn in the same colour as its dot: 34
  producers, about 249 ha. Grey plots belong to other companies, green is vineyard whose owner is not public. The panel names the
  company and says how sure we are of the match.
- Each cru and each plot says what rock it stands on, and there are buttons to colour the plots by soil and to show the geology map.
- A panel also shows the best-known wine, a rough price, bottles a year, critics' scores, the wines cru by cru, published hectares and
  the lie of the land.
- Scores come from Wine Enthusiast, Jamie Goode, Decanter, Falstaff and Vinography, and each one names its critic. Where we found
  none that is free to read, the panel says so (52 of the 75 producers). Panels show the ten newest and fold the older ones.

## Intention
- It went up in three steps on one day: first with approximate outlines and dots only, then with Wine Enthusiast's scores, then with
  the official outlines, plots and geology, once the owner had opened the French government sites to the cloud session (INAO and
  land-register plots through data.geopf.fr, the company-owner file, and BRGM's geology through data.cquest.org).
- Only companies tied to a producer are named in the repo. Every other owner is stored as "other company", and private owners never
  appear in the source at all.
- Village lists, colours and grapes come from INAO's rules for the three appellations, not from memory.
- `domaines.py` is the file to edit to add or correct a producer, `scores.py` for a score. Then run `data.py` (about half a minute).
- `fetch.py` and `geol.py` rebuild `raw/` from the government files. They are only needed when those files are updated, about once a year.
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
- Rule F53 checks the map; F20 says "n/a" here, because nobody publishes how a grower's whole vineyard splits between crus (only its
  company-owned part is known).
