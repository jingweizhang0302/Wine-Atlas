# CC-008 · Grape blends in My Cellar

## Context
The owner asked: "For each of the wine in my cellar, include the grape blend and % for each of the grapes used if that's available." Blends change from year to year for many of these wines (Bordeaux above all), so the figures are kept per vintage, not per wine. Two other changes to My Cellar were being made at the same time: critics' scores (CC-006, PR #11) and market prices (CC-007, not pushed when this was written). This branch is built on top of PR #11's branch, so it already contains CC-006.

## What changed, in plain English
- Under each vintage row in My Cellar there is now a "Grapes" line, for example "Cabernet Sauvignon 88% · Merlot 12%", followed by a small tag and the source site.
- The tag says how much to trust the figures:
  - **Vintage figures** (green): published for that vintage by the producer, or by a retailer or critic quoting it. En primeur 2025s and unreleased Monte Bellos carry the planned blend, which the note says.
  - **Typical blend** (amber): the producer's usual blend, because the vintage's own figures were not found.
  - **Appellation rule** (amber): what the label or appellation requires, for example Barolo is 100% Nebbiolo, and US wines named for a grape are at least 75% that grape.
  - **No % published** (amber): the grapes are named but nobody publishes the split (Musar red, Domaine des Tours, Justin Trilateral).
  - **Blend unknown** (dashed): nothing found; the line shows what CellarTracker lists instead.
- Where sources disagree (Brane-Cantenac 2009, Rauzan-Ségla 2018, Trotanoy 2017, L'Evangile 2025), the line uses one figure and a note gives the other.
- Grape names are searchable in the My Cellar search box.
- The data sits in `tabs/cellar-blends.json`, keyed by the CellarTracker wine id (`iWine`), with each wine's sources. `tabs/build.js` pastes it into `<script type="application/json" id="blends-data">` when it builds, the same way as the critics' file. `node tabs/build.js --cellar` builds only this page.
- The feedback checker has a new rule, F24: every vintage row has a tagged grape line, at least one shows percentages, and every wine in `data/cellar-export.json` has an entry in the JSON.

## Coverage on 28 Nov 2026
Of 145 wines: 57 have figures for their vintage, 14 the producer's typical blend, 48 the appellation or label rule, 16 grapes without percentages, and 10 are still unknown. 82 wines show at least one percentage. The 10 unknowns (Alta Alella Dolç de Neu and Dolç Mataró, Viñas de Garza El Sombrero, Luigi Giusti Visciola, Young Inglewood Vin Clair, Château-Grillet Côtes du Rhône 2022 and 2024, La Spinetta and L'Autin Timorasso, Château Pajzos 1993) were not checked because the session's web-fetch limit (100 pages an hour, shared) ran out; they are the first to fill in a later pass.

## Intention
- Show what is in each bottle without looking it up.
- Never estimate a percentage: every number comes from a source listed in the JSON, and every gap says so.

## Conflicts and what you may need to do
- `tabs/cellar.src.html`: this change adds a CSS block after `.crbtn .go`, a `#blends-data` script tag right after `#critics-data`, a JS block (`BL`, `blendLine`) just before `let lastFocus=null;`, `blendLine(r)` in the row append (`v.append(row,row2,blendLine(r),critLine(r))`), `blendText(r)` in the search haystack, and one sentence at the end of the foot. CC-007 (market prices) touches `stats()` and the market span; keep both sides.
- `tabs/build.js`: a second embed block (BMARK) just before the cellar page is written. Keep it next to the critics' block.
- `build/check/rules.js` and `check_feedback.js`: F24 is added inside `checkCellar()`, before F23's result line. If your copy has other rules numbered F24, renumber this one.
- New bottles: a wine whose `iWine` is not in the JSON shows "Blend unknown" with CellarTracker's varietal, and F24 fails until the JSON gets an entry (same shape: `k`, `b` as [grape, percent or null], `src`, optional `n`).
- Nothing in the database changed; the `db` capability and its rules stay as they are.

## Published state
- 8FxjUAy9 version 50 = live version 49's `cellar.html` plus this change. Version 49 came from the critics' thread (CC-006 follow-up: full notes in our words, "Read the full note" links, an "Earlier tastings" section) and was not in git when this was written. If you rebuild `cellar.html` from this branch alone you lose that follow-up; rebuild from a branch that holds both.

## CC-010 follow-up: grapes moved into the pane
- The owner found the Grapes line with its tag too busy on the list. The list rows no longer show grapes. Each vintage year is a button that opens the side pane, which now starts with the grape blend (grapes with %, the tag, the source and the note) and then the critics' notes. The score line opens the same pane.
- Code: `blendLine()` became `blendSection()`, called at the top of `openPane()`; the row's year `<span class="y">` became `<button class="vbtn y">`. CSS `.vin.blend` rules were replaced by `.vbtn`, `.psec`, `.grl`, `.grm`, `.grn`, `.pch`.
- Conflicts: if your copy still appends `blendLine(r)` to the rows, drop it; F24 now fails if a grape line is on the list.
- Published: 8FxjUAy9 version 52 = this branch's build.

## CC-011 follow-up: La Gravette 2019 and La Conseillante 2006
- The owner pointed out that La Gravette de Certan 2019 is 100% Merlot. It had the producer's typical blend; it now carries the 2019 figures (critics quoted by JJ Buckley). La Conseillante 2006 also moved from typical to its vintage figures (85/15). Data change only, in `tabs/cellar-blends.json`.
- Coverage is now 59 vintage, 12 typical, 48 rule, 16 grapes only, 10 unknown.
- Conflicts: if your copy of the JSON still has `"k":"t"` for iWine 4033517 or 359453, take this branch's entries.
- Published: 8FxjUAy9 version 53 = this branch's build.

## CC-019 follow-up: typical blends rechecked, unknowns filled
- Data only, in `tabs/cellar-blends.json`. Beaucastel 1989/1990/1993, Gouges La Perrière Blanc 2014 and Clos Cibonne 2024 move from typical to vintage figures. Eight of the ten unknowns now have a typical blend or a grape list. Still unknown: Young Inglewood Vin Clair 2024 and L'Autin Timorasso El Bertu 2021.
- Coverage: 64 vintage, 10 typical, 48 rule, 21 grapes only, 2 unknown.
- Conflicts: none expected. If another branch edits the same iWine entries, take the entry whose `src` is tied to the bottle's vintage.
- Published: 8FxjUAy9 version 63. It also carried CW-007's merged pages (burgundy, chablis, wines and the saved copy in cellar), which were not live before.
- The scratchpad generator used for CC-008 is no longer kept; edit the JSON directly.
