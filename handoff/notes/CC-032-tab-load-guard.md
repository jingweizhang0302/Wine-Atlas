# CC-032 · Tab bar: Burgundy no longer stays blank or jumps back to the Old World map

## Context
The owner (17 Dec) said that clicking the Burgundy tab from the Old World map on claude.ai would
"either not load or route back to the main map every now and then".

## What was going on
Locally the shell opens Burgundy every time. On claude.ai the page arrives through the viewer, and
three weak spots in the shell turned a slow or bad arrival into the two symptoms:

- **Blank pane:** the "Loading…" message was deleted after the first tab loaded, so the 9 MB
  Burgundy page showed nothing at all until it arrived.
- **Old World map inside Burgundy:** a frame counted as loaded whatever arrived in it. If the
  Burgundy file came back as the tab bar page, that page started over on Old World inside the
  Burgundy tab.
- **Jumping back to Old World:** picking Burgundy on the map writes
  `#tab=oldworld&place=rg~burgundy~Burgundy`. The viewer keeps its address in step with the page's
  hash; if that old hash came back after the Burgundy tab opened, the shell took it as a link and
  switched back.

## What changed
- Each tab shows "Loading <tab>…" until its own page has loaded; after 15 s, "Still loading" and
  a "Try again" button.
- A tab that loads the wrong page (the tab bar itself, or an empty page) is loaded once more; if it
  fails again it says so, with "Try again".
- A hash the shell wrote earlier coming back is ignored (the current one is written again). New
  deep links are unaffected.

## Checks
Rule F45 in `check_feedback.js` stages each failure (wrong page once, echoed hash, empty page and
Try again). F37 now checks that the loading panel is hidden, since it is no longer removed.

## Follow-up (CC-033, same day)
On the owner's iPhone (GitHub Pages) the Burgundy tab came up with the Old World page inside it,
which the first fix let through because it only looked for the tab bar page. Now:
- every tab frame has its own name (`wa-burgundy`), so Safari can't put a restored page into the
  wrong frame by position;
- a frame showing another tab's page is loaded again;
- "Loading Burgundy…" goes away as soon as the page has been read in, instead of waiting for
  every image and font.
