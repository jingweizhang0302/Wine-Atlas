# CC-027: claude.ai atlas v65 connected to the GitHub Gist

## Context
After CC-026 republished the claude.ai copy of the atlas (8FxjUAy9) as v64, its Gist sync bar showed "unavailable" because that copy had never been given the GitHub Gists connector. Jonathan asked to "sync github gist".

## What changed, in plain English
No code changed. 8FxjUAy9 was republished as version 65 with permission to use the "GitHub Gists" connector (list, read and update Gists), alongside the database rules it already had (the three My Cellar rules, unchanged) and the signed-in user. The pages are the same as v64 (built from `main` 78a963a).

Before turning it on, the atlas database was compared with the private Gist: the 15 wines and 146 cellar rows matched exactly, so the first sync found nothing to overwrite.

## Intention
Let both claude.ai copies (8FxjUAy9 and 8eZ1U8) read and write the same private Gist, the same way GitHub Pages already does.

## Conflicts and what you may need to do
- Only `handoff/CHANGELOG.md` and this note are touched.
- The sync runs only when the atlas is opened on claude.ai and the connector is allowed the first time.
- Both copies now write the same Gist. Wines ask before overwriting a changed Gist, but the cellar copy is one way: if the two copies' cellar databases ever differ, whichever copy is opened last wins the Gist file.
- v65 is built from `main` 78a963a, so it does not include CC-023 to CC-025. Republish from the current `main` to bring them to claude.ai.
