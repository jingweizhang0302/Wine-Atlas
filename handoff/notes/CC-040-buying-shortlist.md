# CC-040 · Wines to Try is now also the buying shortlist

## Context
On 29 Dec the owner asked how a buying shortlist would differ from Wines to Try. The answer was: not a
second list, but the same list with the three things you need when you buy. They said "yes, make that
change".

## What changed
Each wine on the list now shows:
- **Your target price.** It can be typed in and saved. Until the owner sets one it is a suggestion, and
  says how it was worked out.
- **The best offer found**, with the shop, the vintage and the day it was checked. A check more than two
  weeks old says it may have changed, and a price with no known date says so.
- **What you already own that is close to it**, read live from My Cellar: this wine, then the same
  vineyard, producer and appellation, then the same grape and region. Each bottle is listed once, in the
  closest group. A click opens it in My Cellar.

A line on the closed card sums this up, and **At or under target** above the list filters it.

## Where it lives
Everything is in `tabs/wines.src.html` (look for "buying shortlist (CC-040)"). The data is in the wine
records, so it syncs through the Gist like any other field:

| Field | Meaning |
|---|---|
| `targetUsd` | The most to pay for one 750 ml bottle, or null |
| `targetBy` | `you` once the owner has saved one, `suggested` when Claude worked it out |
| `targetNote` | Why, for a suggested target; finishes the sentence "Suggested: …" |
| `offers` | `[{usd, shop, url, vintage, checked, note, min}]`: US shops, price per 750 ml bottle, `checked` as `YYYY-MM-DD` |
| `offersChecked` | The last day anyone looked, also when nothing was for sale |

- `min` above 1 means the shop only sells it by that many bottles. It never counts as at target, and is
  the best offer only when no single bottle is for sale.
- Leave `checked` out when the date of the price is not known. Don't use today's date for it.

## Refreshing the offers
1. Look on US shops' own product pages. **Never read wine-searcher.com** (the page only links to a search
   there), and don't use Vivino.
2. Many shop pages come back as saved copies. Use the date of the copy as `checked`, not today's date.
3. Suggested target: 10% under the median single-bottle US price seen, sold-out listings included, rounded
   down to $5 (to $1 under $50). With fewer than two prices use the researched `priceUsd`; with neither,
   leave the target out and say so in `targetNote`.
4. **Never change a target with `targetBy: "you"`.**
5. Write the database first, then the same content to the Gist, so the owner isn't asked to choose a side.

## Intention: please keep
- The best offer, the label and the "already own" groups are worked out by the page and never stored, so
  they can't go out of step with the list or the cellar.
- The closed card leaves out the grape and region group. Every Burgundy on the list would say the same.
- **Targets, offers and the owner's bottles stay out of this public repository**: `tabs/seed.json` has none
  of the new fields, and the tests use made-up wines.
- Saving a target redraws the list, so a note still being typed is put back (`dataset.was`).
- When the cellar can't be read (signed out, or GitHub not connected) the page says nothing about bottles
  owned, rather than "nothing like it".

## Conflicts and what you may need to do
- **One pull request, #52, holds this change and the three before it** (the owner asked for the PRs to be
  squashed into one): CC-038 and CC-039 (drinking windows, was #49), CC-036 (map navigation, was #50) and
  CC-037 (cellar on the maps, was #51). Those three are closed without merging; nothing in them is missing here.
  If you started work from one of their branches, move it onto `main` once #52 is merged.
- On a conflict in `rules.js`, `check_feedback.js` or `CHANGELOG.md`, keep both sides.
- `build/original/wines.html` is generated: merge `tabs/wines.src.html`, then run `node tabs/build.js --wines`
  and copy `tabs/out/wines.html` over it. `--wines` is new and rebuilds only this page.
- The other copy of the atlas needs the merged `wines.html` published. Its database doesn't have the new
  data, so its Wines to Try page will say that GitHub has a newer list: choose the GitHub one.
- Rule F51 in the feedback check holds all this in place.
