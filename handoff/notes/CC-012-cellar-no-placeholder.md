# CC-012 · My Cellar: no "None of the five" chip

## Context
My Cellar's score line puts the five critics the owner named (Wine Advocate, Jeb Dunnuck, Decanter, Jancis Robinson, Vinous) first, highlighted. When none of them had scored a wine, the line showed a dashed "None of the five" chip before the other critics. The owner asked for that chip to go, keeping the highlight on the five.

## What changed, in plain English
- `tabs/cellar.src.html`, `critLine()`: the line that added the "None of the five" chip is removed. Nothing else on the row changes.
- Checker rule F26 (`build/check/rules.js`, tested in `checkCellar()` in `build/check/check_feedback.js`): fails if any score line shows that placeholder or if no row highlights the five.
- `build/original/cellar.html` rebuilt with `node tabs/build.js --cellar`.

## Intention
A wine scored only by other critics just shows those chips and "Notes ›". The five named critics still stand out where they have scored.

## Conflicts and what you may need to do
- The market-prices branch (CC-007, `claude/project-thread-6j5z5o`) also edits `tabs/cellar.src.html` and adds rule F25. This change is one deleted line in `critLine()`, so it should merge cleanly; keep both sides in `rules.js`, `check_feedback.js` and `CHANGELOG.md` and rebuild `build/original/cellar.html`.
