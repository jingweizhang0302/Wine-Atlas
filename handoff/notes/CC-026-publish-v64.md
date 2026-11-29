# CC-026: claude.ai atlas v64 published from main 78a963a

## Context
Jonathan asked to "git pull and republish based on the latest repo". The claude.ai copy of the atlas (8FxjUAy9) was on v63, built from main 83d7460 plus PR #21. Main has since gained PRs #22 to #30 (Gist sync, My Cellar from the Gist, bug fixes, README, phone layout for GitHub Pages).

## What changed, in plain English
No code changed. The only file in this PR is `handoff/CHANGELOG.md` (plus this note), recording that the atlas was rebuilt from main 78a963a with `python3 build/build_rel.py` and published to 8FxjUAy9 as version 64. The feedback checker passed on all 12 tabs and the Gist tests passed. The database settings (the three My Cellar read/write rules) were kept as they were.

## Intention
Keep a record of which commit the claude.ai copy shows, so either copy can tell what is live.

## Conflicts and what you may need to do
- Only `handoff/CHANGELOG.md` is touched, with a new entry appended at the end. If your branch also appends entries, keep both, in date order.
- The ID CC-026 skipped CC-023 to CC-025 because they were reserved for the CC-022 audit plan's later phases. They have since landed on `main` (PRs #32–#34), after v64 was built, so v64 does not include them.
- At v64, 8FxjUAy9 did not have the GitHub Gists connector (`mcp` capability), so the Gist sync there showed "unavailable". CC-027 (v65) added it; no action is needed on your copy (8eZ1U8), which already had it.
