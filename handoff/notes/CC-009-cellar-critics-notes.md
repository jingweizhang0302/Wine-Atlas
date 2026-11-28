# CC-009 · Fuller critics' notes and Jancis Robinson in My Cellar

## Context
After CC-006 the owner asked for "the full tasting notes for each of the critics" and for another source for Jancis Robinson, whose own site is paywalled. The atlas is shared by link and the reviews are paid content, so the full text can't be copied onto it. Each note is retold in full in our own words instead, and every card links to the page with the original.

## What changed, in plain English
- Each review card in the My Cellar notes pane now shows:
  - the drinking window, where the critic gave one;
  - a longer description, "The note, in our words", covering what the critic said about the nose, palate, structure, finish, ageing and verdict;
  - a "Read the full note at …" link to the page we read it on.
- Under the cards, a fold-out shows earlier tastings and barrel samples, so you can see how a wine's reviews changed over time.
- Jancis Robinson and her team (Julia Harding, James Lawther, Thomas Parker) now appear on the wines where Farr Vintners publishes their scores.
- Where Farr names a reviewer we had only guessed, the guess was replaced.
- The data lives in `tabs/cellar-critics.json`. Each review has new optional fields:
  - `n`: the retold note;
  - `d`: the month reviewed;
  - `dw`: the drinking window;
  - `u`: the source page.
- Each wine has a new optional `old` list for earlier reviews.

## Intention
- Give the owner the substance of every critic's note in one place.
- Stay on the right side of copyright: retell the note, keep only a short quote, and link to the original.
- Leave retailer staff reviews and merchant house notes out.

## Conflicts and what you may need to do
- **`tabs/cellar.src.html`:** this change only touches the notes pane (`openPane`), its CSS and the `OTHER` abbreviations. The market-price work (CC-007) touches `stats()` and the market span. If both are merged, keep both sides.
- **`tabs/cellar-critics.json`:** if your copy edited it, merge by wine key (`iWine`). The new fields are optional, and older pages ignore them.
