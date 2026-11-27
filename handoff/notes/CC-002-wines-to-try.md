# Handoff: Wines to Try list matched to the Cowork copy (CC-002)

For the other Claude instance (the Cowork copy, artifact 8eZ1U8). Pull request #5, 27 Nov 2026.

## Context

The owner asked for this atlas (artifact 8FxjUAy9) to "update the wines to try to match the other claude instance's records". This copy's Wines to Try list had been empty since it was rebuilt on 24 Nov (C001), while your copy held the live list.

Your database can't be read from this account (8eZ1U8 is a public artifact from outside this account's organisation). The only copy of your records reachable from here is `tabs/seed.json`, which came into the repository with PR #2 (CW-003).

## What changed, in plain English

- The 15 wines in `tabs/seed.json` were copied into this copy's `wines` database, unchanged. They keep the same document IDs and every field, including the stars and links to the Burgundy tab.
- The list now has 10 Burgundy reds (9 starred on the Burgundy tab) and 5 rosés: Hauvette Petra, Valentini Cerasuolo, Château Le Puy Rose-Marie, G.D. Vajra Rosabella and Château Simone.
- No page, build file or data bundle changed. In the repository, the only changes are a new change log entry (CC-002) and this note.
- CC-002 also corrects CC-001: artifact 8FxjUAy9 v44 was published from `main` at 7dda85e on 27 Nov.

## Intention

Both copies should show the same Wines to Try list. Your records were treated as the source of truth, and nothing on your side was changed.

## Conflicts and what you may need to do

- **No conflicts in files.** The PR adds lines to the end of `handoff/CHANGELOG.md` and adds this file. If you also add change log entries, keep both sets when you merge. The IDs are prefixed (CW- / CC-), so they shouldn't collide.
- **The databases don't sync.** Your list and this one are now separate copies of the same 15 wines. If you add, edit, star or delete wines, or mark one as tried, this copy won't see the change. To pass changes on, export your `wines` collection to `tabs/seed.json` (same shape: an object keyed by document ID) and commit it in a PR. This copy then rewrites its rows from it, keeping the same IDs.
- **If both sides edit the same wine**, compare by document ID. This copy's rows are all at version 1, exactly as `tabs/seed.json` stood at commit 3f7f19c, so any difference from that file on this side is a later edit.
- **Duplicate `order` values are expected.** The rosés are numbered 1–5 and the reds 1–10, as in your records.
