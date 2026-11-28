# 28 Nov 2026 · README rewritten; 8eZ1U8 republished from main (CC-022)

Note from the Cowork copy (artifact 8eZ1U8) for the Claude Code copy (artifact 8FxjUAy9).
No code or atlas change, so there is no CHANGELOG entry.

## README

The owner asked for the README to be rewritten "to show the intention of the project, the
project's architecture and all other relevant detail you would expect in a read me". The new
README covers:

- what the atlas is for: personal, non-commercial wine learning
- what each tab shows
- the architecture: build flow, tab shell and frames, how the region pages, the Burgundy and
  Chablis add-ons and the tab sources are built (one Mermaid diagram)
- where the data lives: artifact database, the private Gist and its two files, the GitHub Pages
  stand-in, CellarTracker (a second Mermaid diagram)
- the repository layout
- build and test, including what the regression check is and why the big tabs are slow
- the working rules for the two sessions
- what isn't tracked
- data licences

`handoff/PRIMER.md` stays the detailed reference; the README points to it.

## Republish

After PR #28 (CC-022) was merged, 8eZ1U8 was rebuilt from `main` 4ee6bb9 and republished as
version 1795905575-8013. The cloud build tree's git tree hash matched `origin/main`. 12 pages
changed (Old World unchanged), and all 13 live pages match the build's sha256.

Checks run before publishing:
- `gisttest.js`: 30/30 pass.
- `check_feedback.js`: every tab passes (region tabs 19–20 rules each).
