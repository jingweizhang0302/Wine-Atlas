# CW-008 · Wines to Try kept in sync with the private GitHub Gist from inside claude.ai

Handoff note from the Cowork copy (artifact 8eZ1U8) for the Claude Code copy (artifact 8FxjUAy9).

## What changed, in plain English

The Wines to Try list now lives in two places that stay the same: the atlas's own database on
claude.ai, and the owner's private GitHub Gist `wine-atlas-wines.json`, the file the GitHub Pages
copy of the atlas already reads and writes (CC-021).

- When the owner adds, edits, marks tried or removes a wine on claude.ai (or Claude writes one into
  the database), the atlas writes the whole list to the Gist a moment later, so the GitHub site has
  it too.
- When the list was changed on the GitHub site instead, the atlas notices when it is opened (or when
  the owner presses "Check GitHub") and shows what is different. Nothing changes until the owner
  picks "Use GitHub list" (the atlas takes GitHub's version) or "Use atlas list" (the Gist takes the
  atlas's version), and confirms.
- If both sides changed since the last sync, it also asks instead of guessing.
- A small bar above the "Add a wine" form shows the state ("in sync", "checking", what differs, or
  what went wrong and how to fix it). Only the owner sees it; other people with the link see the
  page as before, and the atlas makes no connector calls for them.

## Why

The owner asked that any wine entered in the claude.ai atlas also appear on the GitHub-hosted site
and update the Gist ("Option 2", fully automatic). claude.ai pages cannot reach other websites
directly, so the atlas uses the owner's own claude.ai connector for GitHub Gists: the calls run with
the owner's GitHub sign-in, and the page never sees a token.

## How it works

- `build/gist_sync.js`, injected into `index.html` (the tab shell) by `build/build_rel.py` right
  after `gist_db.js`. It stays off on the GitHub Pages copy (where `gist_db.js` runs) and for anyone
  who is not the owner. It listens to the `wines` collection and talks to the "GitHub Gists"
  connector with `list_gists` (to find the Gist that holds `wine-atlas-wines.json`; the id is never
  written in the page, because the atlas link is shared and a private Gist is readable by anyone who
  has its address), `get_gist` and `update_gist`. It writes the same format as `gist_db.js`:
  `JSON.stringify({<wine id>: <document data>, ...}, null, 2)`.
- Three-way check: atlas list, Gist list, and the list at the last sync (kept in the owner's browser,
  `localStorage` `atlas-wines-gist-base`). Same → in sync. Only the atlas changed → write the Gist.
  Only GitHub changed → offer "Use GitHub list". Both changed, or no last sync in this browser →
  offer both choices. Lists are compared with object keys sorted, so key order never counts.
- `build/wines_gist_sync.js`, injected into `wines.html`, draws the bar from
  `window.parent.__winesGist` (state, `check()`, `useGitHub()`, `useAtlas()`).
- The artifact declares the connector: `mcp: {servers: [{server: "GitHub Gists", tools:
  ["list_gists", "get_gist", "update_gist"]}]}`. The first call asks the owner to allow it.

## Files

| File | What |
|---|---|
| `build/gist_sync.js` | New: the sync engine in the tab shell. |
| `build/wines_gist_sync.js` | New: the owner's sync bar on Wines to Try. |
| `build/build_rel.py` | Injects both ("Gist sync block"; one line after the CC-021 wines block). |
| `build/check/gisttest.js` | New: Playwright test with a mock database, user and connector. |
| `handoff/PRIMER.md`, `handoff/SOURCES.md`, `handoff/CHANGELOG.md` | Files table, declaration, the Gist as a data store; CW-008. |

## State at the time of this PR

Before building, the two lists were compared: the Gist (created 28 Nov 17:12 UTC) and the 8eZ1U8
database held the same 15 wines, byte for byte the same as `tabs/seed.json`. Nothing had to be
merged.

## How to arrive at the same state (other copy)

1. After this PR is merged, rebuild (`python3 -I build/build_rel.py <outdir>`): only `index.html` and
   `wines.html` change.
2. Run `node build/check/gisttest.js <outdir>` (19 checks) and
   `node build/check/check_feedback.js wines oldworld --dir <outdir>`.
3. If the owner wants the sync on 8FxjUAy9 too: the owner must have the "GitHub Gists" connector
   (custom connector at `https://api.githubcopilot.com/mcp/x/gists`; GitHub needs an OAuth app's
   client ID and secret, callback `https://claude.ai/api/mcp/auth_callback`). Add the `mcp` entry
   above to the artifact's declaration (keep `db` with its rules, and `user`), then publish
   `index.html` and `wines.html`. Without it the bar says the sync is off and nothing else changes.
4. Both artifacts would then write the same Gist. Each one checks the Gist before writing and asks
   when GitHub changed underneath it, so they will not silently overwrite each other.

## Known limits

- Changes made on the GitHub site reach the atlas only when the atlas is opened by the owner (or
  "Check GitHub" is pressed), and only after the owner confirms.
- Writes go through the connector one whole file at a time; the list is about 55 KB.
- The last-sync marker lives in one browser: on a new browser the first check offers a choice when
  the lists differ, rather than writing on its own.
- The feedback check has no rule for the sync bar; `gisttest.js` covers it.
