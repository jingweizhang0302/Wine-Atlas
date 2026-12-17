# CW-018 · Piedmont: every Barolo and Barbaresco cru drawn, and the 15 Dec cellar snapshot

## Context
Until now the Piedmont tab listed only the best-known crus (MGAs) of each village and drew none
of them, because the official MGA outlines are not open data (crumaps.it is all rights reserved,
and Regione Piemonte's open layers can't be reached from the build container). On 15 Dec 2026 the
owner supplied the maps themselves: Enogea's map of the Barolo commune, Enogea's and the
Consorzio's maps of all Barolo DOCG MGAs, and Enogea's labeled Barbaresco MGA map with the
Consorzio's. A project thread traced them and edited the published artifact directly
(8eZ1U8 / artifact 3dee373d…, version 1797374025-ea51). This PR brings the repo level with that page
so a rebuild keeps it, and adds the day's cellar refresh.

## What the owner sees now (plain English)
- Pick Barolo or Barbaresco, then a village: every one of its official crus is outlined and named
  on the map, and the panel lists the full count (for example Barolo 37, La Morra 39,
  Serralunga 39, Neive 20, Treiso 21) with the famous ones in bold.
- Click a cru (on the map, in the list, or from another panel): it lights up and a cru panel shows
  its village(s), its size as drawn, where it carries on into the next village, and which producers
  in the atlas bottle it.
- Pick a producer: the crus it bottles light up, and its villages are outlined as before.
- Sources and "How to read it" say where the outlines come from and how rough they are.

## Intent behind the choices
- Owner's maps over open data: there is no open MGA layer, and the owner asked for the crus drawn.
  Tracing by colour with **one scale-and-shift per map** (anchored on the Barolo commune) keeps
  every cru consistent with its neighbours; edges can still be 50–100 m out and may spill past the
  simplified village outlines. Areas are measured on the drawing (atlas unit = 100 m, so 1 unit² = 1 ha).
- Full official lists in every village panel, so the page answers "which crus does this village
  have?" completely; best-known crus stay bold so the panel still reads at a glance.
- Monforte shows 10 of its 11 MGAs, because the source map names only 10. Mantoetto (Cherasco's
  only MGA) is drawn even though Cherasco's village area is not.

## How it is built (what another Claude needs)
- **Data:** `build/piedmont/mga.json` = `{ "mga": [...], "vm": {...} }`.
  - `mga[i] = [name, [village keys], path, [label x, label y], region ("barolo"|"barbaresco"), area_ha]`.
    `path` uses the same encoding as `pie_data.js` (`data.py` `enc`): polygons separated by spaces,
    rings by `;`, each ring `x0,y0,dx,dy,…` in hundredths of an atlas unit; draw with the page's `dpath()`.
    A cru crossing two villages has one entry per village (same name), linked in its panel.
  - `vm[villageKey] = [MGA names]` — the official list per village (keys = `APPS[].k`, e.g. `b-barolo`,
    `bb-neive`). 245 listings for 241 outlines (some crus sit in two villages).
  - Hand-made: there is no tracing script in the repo. Edit the JSON; don't try to regenerate it.
- **Build:** `build/piedmont/build.py` reads `mga.json`, asserts its shape (≥ 241 crus), and emits
  `const MGA={…};` right after `PIE`. `page.html` holds the `.cru`/`.lm` CSS and the meta;
  `page.js` holds the layer (`#gCru`, labels), `cruKey/cruIdx/cruVill/cruProducers`, `infoCru`,
  `selectCru`, the `S.cru` state (cleared by `goHome/openReg/openApp/pin/unpin`), and the
  `onInfoClick` / `onMapClick` hooks. Producer crus are matched to MGAs by `cruKey` (accents,
  "(part)", "S." → "San" normalised).
- **Check:** rule **F44**. `python3 -I build/build_rel.py /tmp/site` gives a piedmont.html identical
  to the published one; the other 12 pages are unchanged by this PR's Piedmont part.

## Cellar snapshot (15 Dec sync)
- The Gist's `wine-atlas-cellar.json` is the master copy (CW-015). Today Claude refreshed it from
  CellarTracker: 13 K&L bottles delivered (Dominique Laurent 1995 Clos St. Jacques ×2,
  1998 Cazetiers ×3, 1998 Vaucrains ×6; 2016 Brane-Cantenac ×2), no other changes. Compared with the
  last snapshot in the repo (27 Nov) it also has the Less is More bottles (Tissot Les Bruyères 2022,
  Baricchi Ça Va Sans Dire 2017), the Travaglini and La Spinetta bottles delivered, and Herson 2019 gone.
- `data/cellar-export.json` is now that file (147 rows, 231 bottles), in the old export shape.
- Keeping the checks honest: rows that only went pending → delivered (`_p` → `_c`) keep their market
  price; the two new wines get "not looked up yet" entries (`none` in market and critics, `k:"u"` in
  blends) — no guesses. Herson's market entry was dropped (F25 needs 1:1); its critics and blends stay.
- `gisttest.js` now takes row/bottle counts from the snapshot, so the next snapshot needs no test edits.

## Still to do / conflicts to watch
- Republish 8FxjUAy9 (piedmont.html) and cellar.html on both copies when convenient; the published
  cellar.html still has the 27 Nov market file, so the 8 delivered rows show no market price there.
- Research market price, critics and blend for Tissot Les Bruyères 2022 and Baricchi Ça Va Sans Dire 2017.
- Anyone touching `build/piedmont/page.js` should keep the `S.cru` reset wrapper and run
  `node build/check/check_feedback.js piedmont` (full, not `--quick`: crus add many labels to F09).
