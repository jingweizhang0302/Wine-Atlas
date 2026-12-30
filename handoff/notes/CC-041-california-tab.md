# CC-041: a California tab, outside the Old World (Claude Code, 30 Dec 2026)

## Context
The owner asked: "build the california tab but make sure the world map doesn't get messed up, maybe have it as its own tab
outside of the old world". 89 bottles in My Cellar are from California and had no map. In the same project they set a rule for
scores: "don't ever reference vivino for score going forward".

I read "the world map" as the Old World tab, and "its own tab outside of the old world" as a button that is always in the top
bar. That makes four fixed tabs, where CC-014 had three: Old World, California, My Cellar, Wines to Try.

## What changed, in plain English
- There is a new tab, California (`california.html`), always in the top bar. Nothing about it is on the Old World map: that map
  keeps its 53 regions, its look and its behaviour. Only one line under "In your cellar" there is new: it says how many
  bottles are in California, with a link to the tab.
- The map goes from nine regions (Mendocino down to Santa Barbara, plus the Sierra Foothills and Lodi) to 120 official
  appellations (AVAs) to 200 wineries. It also marks 63 famous vineyards, such as To Kalon, Monte Bello and Rochioli.
  Green is every vineyard field in the state's own crop map, about 67,000 of them.
- An AVA inside a larger AVA is shown that way: indented in the lists, and with a Back button to the larger one.
- A winery's panel has its best-known wine, a rough price, bottles a year, Wine Enthusiast's scores by vintage, and its top wines
  AVA by AVA when it bottles more than one (the owner's 26 Nov request).
- All 89 California bottles are on the map. A wine named after a famous vineyard goes to that vineyard if its producer is
  known to bottle it, and also shows in the producer's panel. The rest go to the winery.

## Intention
- `producers.py`, `vineyards.py`, `avas.py` and `avawines.py` are the files to edit. Then run `data.py <dem dir>` (about a minute)
  and build. Scores are in `raw/we_scores.json`, keyed by winery name, for that winery's best-known wine only.
- Winery owners' plots are not drawn: California has no open statewide register. Tiers, prices, bottle counts and the choice of
  wineries are our own judgement, and the page says so.
- Left out on purpose: Southern California, the San Joaquin Valley south of Lodi and the far north (the map would have to
  shrink a lot), and the umbrella AVAs North Coast, Central Coast, San Francisco Bay and Northern Sonoma.
- A famous vineyard can be selected (`S.vs` in `region_core.js`), with its own place kind `vs` in links and in search.

## Conflicts and what you may need to do
- The top bar is `TOP` in `build_rel.py`. Rules F12, F19, F29 and the new F52 expect these four tabs. A new region of
  France, Italy or Spain still goes on the Old World map, not here.
- F52 counts the Old World regions (53). If you add one on purpose, change that number in `check_feedback.js`.
- Shared files touched: `region_core.js` (vineyard selection), `backnav.js` (an AVA's parent comes from the data),
  `cellar_places.js` and `cellar_map.js` (California rows, vineyards, the line on the Old World map), `xidx.py`. On a conflict with
  another new region in these lists, keep both sides.
- Do not name a class on this page `wide`: the base map puts that class on the map itself when it is zoomed out, and it
  switched off clicks on regions until the checker caught it. Here it is `.vwide`.
- California is not on the Old World map, so a bottle placed there has no `ow`. Anything that counts bottles on the Old World map
  must use `summary().away` for these.
- This branch also holds the Savoie map (CC-042), merged in so that the owner has one pull request.
