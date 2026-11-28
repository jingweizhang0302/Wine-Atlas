# CC-006 · Critics' scores in My Cellar

## Context
The owner asked for critics' ratings for every wine in their cellar, with Wine Advocate, Jeb Dunnuck, Decanter, Jancis Robinson and Vinous as the ones that matter most. They wanted to know who actually wrote each review when it isn't the critic the publication is named after. They also wanted the written notes and a summary. Scores go on the list, and the notes open in a pane when you click a wine. A separate change (CC-007, market prices) is being made at the same time on another branch and touches the same page.

## What changed, in plain English
- On My Cellar, under each vintage, there is now a line of score chips, such as "WA 100 · JD 100 · Dec 97 · JS 98 · Notes ›". The five named critics always come first, in that order.
- Clicking the line opens a pane on the right (a sheet from the bottom on a phone). It shows:
  - a short summary of what the critics agree on,
  - the scores at a glance,
  - one card per review, with the publication, the score, the reviewer, a short quote and a one-line gist.
- If a reviewer was not named by the source, the card says "likely <name> (inferred: …)" or "Reviewer not named by the source".
- Wines with nothing found say "No critics' scores found". The pane then gives the reason, for example "too young to be reviewed" or "Decanter's review is behind its paywall".
- There is a new sort, "Critics' top score".
- The data sits in `tabs/cellar-critics.json`, keyed by the CellarTracker wine id (`iWine`). It is not in the database: `tabs/build.js` pastes it into the page when it builds. `node tabs/build.js --cellar` builds just this page.
- The feedback checker has a new rule, F23. It opens My Cellar with a stand-in database made from `data/cellar-export.json` and checks that the score lines and the pane work.

## Intention
- Show critics' views beside the bottles without anyone having to look them up.
- Be honest about gaps: no score is invented, and every wine without one says why.
- Keep quotes short, because the page is shared by link and the reviews are paid content.

## Conflicts and what you may need to do
- `tabs/cellar.src.html`: CC-007 (market prices) changes only `stats()` and the market span in the rows. This change adds CSS, the pane markup before the foot, a `#critics-data` script tag, a block of JS after the `FACETS` line, the sort option, and `critLine(r)` appended to each vintage row. If both are merged, keep both sides; whichever PR goes second rebases.
- If your copy rebuilds `cellar.html` another way, make sure the build still replaces `<script type="application/json" id="critics-data">null</script>` with the JSON. Without that step the page still works, but every row says no scores.
- New bottles: a wine whose `iWine` is not in the JSON shows "No critics' scores found". Add an entry to `tabs/cellar-critics.json` (same shape) and rebuild.
- Nothing in the database changed, so the `db` capability and its rules stay as they are.
