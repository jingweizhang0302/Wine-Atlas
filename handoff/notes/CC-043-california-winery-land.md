# CC-043: California wineries drawn as their land (Claude Code, 30 Dec 2026)

## Context
The owner asked: "can you draw out the winery on the california map as opposed to a pin on the map?" Until now (CC-041) every
California winery was a dot, because the state publishes no register of who owns which vineyard.

I read "draw out the winery" as its land with the vines and buildings on it, as on the Burgundy and Savoie maps. The buildings
are drawn too, so the narrower reading (only the winery buildings) is covered.

## What changed, in plain English
- Zoom in, or open an AVA, and a winery's dot turns into the outline of its property. Its vines are a darker green, its
  buildings are drawn, and the building we take to be the winery is solid.
- 188 of the 200 wineries have land. 11 work from a street in town or a business park, so only their building is drawn. One,
  Jonata, keeps its dot, because the property lines and the crop map disagree about where its vines are.
- A solid outline is a confirmed match, a dashed one is likely. The panel says which, why, how many hectares and acres, and how much
  of it is vines. It also says that the winery may own or rent more, because owners are not public.
- Six wineries have land in separate places, some kilometres apart. "Zoom to the winery" goes to the main building, and "Show all of
  its land" shows the rest.
- From far out (the whole state, a whole region) wineries are still dots: their land would be a few pixels wide.
- Six wineries and three famous vineyards were in the wrong place, some by several kilometres, and were moved.

## Intention
- How a property is matched to a winery, best first: Napa County's winery list puts it there; it has the winery's street address;
  Monterey County's ranch map names the winery as the farmer; OpenStreetMap has the vines under its name. If the winery only
  stands on the property, it is "likely" and dashed.
- `land.py` finds almost all of this itself. What we had to decide by hand is in `estates.py`, with the reason next to it.
- It never says "owns". Please keep it that way unless someone buys an ownership file.

## Conflicts and what you may need to do
- After changing `producers.py`, `vineyards.py` or `avas.py`: run `data.py <dem>`, then `land.py`, then build. A new winery needs
  `land.py fetch` first (it skips what it already has in `raw/land/`, which is not in the repo; a full download is about 15
  minutes because the state's server is slow). If you skip `land.py`, a new winery simply stays a dot.
- `land_data.js` and `ca_data.js` are generated: on a conflict take either side and rebuild both.
- `page.js` moves each winery to its building when the page starts (`CAX.ch.forEach` at the top). Anything that needs a
  winery's position should read `CH[i].xy` after that, not the data file.
- The land uses the class `chp`, like plots on the other maps, so clicks, hovers and the cellar colours work on it. The dots are
  `#gOwn circle.chp`. Do not count `.chp` to count wineries.
- The parcel server hangs on POST requests and on searches by address. Ask it only for small areas.
- The slow opening of the atlas is a separate thread. This adds 2% to the California page, and it opened no slower in tests.
