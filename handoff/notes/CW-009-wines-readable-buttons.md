# CW-009 · Wines to Try: "Save note" and "Remove" readable

Handoff note from the Cowork copy (artifact 8eZ1U8) for the Claude Code copy (artifact 8FxjUAy9).
On the same branch as CW-008.

## What changed, in plain English

The outlined buttons on Wines to Try ("Save note", "Remove", "Yes, remove", "Keep", "Clear") were
hard to read in dark mode: near-black text on the dark panel. They now have light text on a slightly
lighter fill with a visible border in dark mode, dark text in light mode, and turn pink on hover or
keyboard focus. The pink "Mark as tried" button is unchanged.

## Why

The owner asked for "Remove" and "Save note" to be easier to read (screenshot of a wine card in dark
mode). Cause: the dark-theme rule that gives the pink `.btn` dark text
(`:root[data-theme="dark"] .btn{color:#1b1215}`, and its prefers-color-scheme twin) is more specific
than `.btn.ghost`, so the outlined buttons inherited the dark text.

## Files

| File | What |
|---|---|
| `tabs/wines.src.html` | `.btn.ghost` rules: own dark-theme selectors, `--panel-2` fill, `--ink` text, `--ink-3` border, accent on hover/focus. |
| `build/original/wines.html` | Rebuilt by `full-build.sh` (only this page changes). |
| `handoff/CHANGELOG.md` | CW-009. |

## How to arrive at the same state (other copy)

1. After merge, rebuild (`python3 -I build/build_rel.py <outdir>`; `build/original/wines.html` already
   holds the pipeline output): only `wines.html` changes.
2. `node build/check/check_feedback.js wines --dir <outdir>`; publish `wines.html`.

## Known limits

- No checker rule for button contrast.
