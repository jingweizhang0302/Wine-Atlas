# CC-038 · My Cellar: a drinking window for every wine, and whether to open it or hold it

## Context
The owner (29 Dec) asked to "add estimated drinking window for each cuvee (and if they are over the
hill, drink now or hold)". CellarTracker's own begin and end years are blank on every bottle, and
critics' notes gave a window for only about half the wines.

## What changed
- **Every vintage row** in My Cellar shows a label, **Over the hill**, **Drink now** or **Hold**,
  with the first and last year of the window. "est." after the years means it is our estimate;
  "last year" means the window closes this year.
- **Three buttons** under the summary tiles count the bottles in each group and filter the list.
- **Sort has "Drink first"**: windows that end soonest first, then the bottles to hold.
- **A cuvée with several vintages** says at its heading how many bottles fall in each group.
- **The detail pane** has a "Drinking window" section after the grapes: where the window comes from,
  the reasoning, the published windows behind it, and links.
- On 29 Dec 2026 the 231 bottles split into 20 over the hill, 173 drink now and 38 hold.

## Where the windows come from
`tabs/cellar-windows.json`, keyed by CellarTracker `iWine`, put into the page by `tabs/build.js`
(`#windows-data`), like the critics' scores and the grape blends.

- `f`, `t`: first and last year (`f` is left out only for wines with no vintage)
- `k`: `c` critics (56 wines): the median start and median end of the windows critics published for
  that wine and vintage; where a later tasting clearly outweighs an old one, `n` says so.
  `p` producer (13): the winery's own guide, mostly Williams Selyem's "When to drink" page.
  `e` our estimate (77): from the grape, place, vintage and similar wines; `n` always says from what.
- `w`: the published windows used, `[who, from, to]`; `src`: pages read that are not already in
  `tabs/cellar-critics.json`

## Intention: please keep
- **The label is worked out from today's year, not stored.** It moves on by itself each January, so
  the counts will change on 1 January 2027. Don't write the label into the JSON.
- **A begin or end year set in CellarTracker wins** over the researched window.
- **An estimate is always marked as one**, on the row and in the pane.
- **A new bottle needs an entry here.** Until it has one the page says "No window yet" and shows a
  fourth button that lists such bottles (CC-039). `static_check.js` and F50 only know the bottles in
  `data/cellar-export.json`, so they can pass while the live cellar has gaps: compare with the Gist or
  the artifact database.
- The six summary tiles stay six (rule F32), which is why the counts are buttons below them.
- CellarTracker's community windows were not used: CellarTracker is contacted only when the owner asks.

## If you hit a conflict
- CC-037 (cellar on the maps) also edits `tabs/cellar.src.html`: a "Map" link inside `.acts`, an
  "On the map" section in `openPane`, and `window.__openCellar`. Keep both. In the pane the grapes
  come first (rule F24) and the Drinking window straight after them (rule F50), so "On the map" goes
  after the Drinking window.
- `build/original/cellar.html` is generated: don't merge it by hand. Merge the source, then run
  `node tabs/build.js --cellar` and copy `tabs/out/cellar.html` over it.
- CC-036 (map navigation) uses rule F48 and CC-037 uses F49; this one is F50.

## Follow-up (CC-039, same day)
The owner asked "why are there bottles that are missing drinking windows? like the PYCM bottles". The
windows had been researched from `data/cellar-export.json` (15 Dec), and 13 wines (23 bottles) joined
the live cellar after that. All 13 now have a window.

We tried an automatic guide by type of wine for bottles nobody has researched yet and dropped it:
against the 144 dated wines already researched it gave the same label for 112, and most of its misses
called mature wines over the hill that are not (1990 Beaucastel, 1998 Musar, 2007 Opus One). An honest
"No window yet" is better than a wrong "Over the hill".

The same 13 wines still have no entry in `tabs/cellar-blends.json`, `tabs/cellar-critics.json` or
`data/cellar-market.json`. Refresh `data/cellar-export.json` together with those, or F24, F25 and
`static_check.js` fail.
