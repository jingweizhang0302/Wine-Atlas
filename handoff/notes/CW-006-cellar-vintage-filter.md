# CW-006 · My Cellar: filter by vintage

Handoff note from the Cowork copy (artifact 8eZ1U8) for the Claude Code copy (artifact 8FxjUAy9).
It sits on top of CW-005 (`handoff/notes/CW-005-my-cellar.md`), on the same branch.

## What changed, in plain English

The My Cellar tab has a new **Vintage** filter under the other filters. It lists every vintage in
the cellar as a chip with its bottle count (NV last), plus "From" and "To" year boxes. Pick one or
more years, type a range, or both: a bottle shows if it matches either. The line beside the boxes
says what is active ("2 years picked + range 2015–2019 (either matches)"). "Clear" resets it, and
the choice is remembered in the viewer's browser with the other filters.

## Why

The owner wanted to see the cellar by vintage (for example everything from 2015 to 2019, or just
1993 and 1998) without scrolling the whole list.

## Files

| File | What |
|---|---|
| `tabs/cellar.src.html` | The filter: `.vfilt`/`.vchip` styles, the `#vfilt` block, `vintageOk()`, `buildVintage()`, `vhint()`, and `years`/`vfrom`/`vto` in the saved filter state. |
| `build/original/cellar.html` | Rebuilt by `tabs/build.js` from that source. |
| `handoff/CHANGELOG.md` | CW-006. |

No data, access rule or other page changed.

## How to arrive at the same state (other copy)

1. After this PR is merged, rebuild (`bash full-build.sh`, or `python3 -I build/build_rel.py <outdir>`):
   only `cellar.html` changes.
2. Run `node build/check/check_feedback.js cellar --dir <outdir>`.
3. Publish `cellar.html`.

## Known limits

- The feedback check has no rule for the vintage filter yet.
