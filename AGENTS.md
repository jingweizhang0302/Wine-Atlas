# Wine Atlas — Engineering Best Practices & Agent Guardrails

Standing engineering rules for every coding agent working on this repository. Every rule below comes from real regressions found and fixed during the full-repository audit (`CC-022`–`CC-025`) and concurrent `main` changes (`CW-010`–`CW-012`).

Read this alongside `README.md` (architecture & build commands) and `handoff/PRIMER.md` (artifact publishing & history).

---

## 1. Non-Negotiable Architecture & Repo Invariants

1. **Never edit generated files directly.**
   - Do not hand-edit `build/original/*.html` or built top-level `*.html` outputs.
   - Edit `tabs/*.src.html`, `tabs/{shared.css,shim.js,build.js}`, or `build/**`, rebuild via `node tabs/build.js` + `python3 -I build/build_rel.py <outdir>`, and copy `tabs/out/*.html` → `build/original/` only when tab sources change.
2. **Every built `.html` page must remain 100% self-contained.**
   - `claude.ai` Artifacts and GitHub Pages publish single-file HTML pages per tab. Shared code (`build/region_core.js`, `build/region_base.css`, `tabs/shared.css`, `tabs/shim.js`) must be inlined at build time — never loaded via external `<script src>` or `<link href>` URLs.
3. **Read-only builds must never dirty git-tracked files.**
   - Running `python3 -I build/build_rel.py /tmp/site` must leave `git status` clean. Never invoke code-generation scripts during a release build that overwrite tracked source files.
   - Always assert every template `.replace()` in build scripts (`assert marker in src`) so silent drift fails the build loudly.
   - Never include literal replacement marker tokens (e.g. `/*@REGION_BASE_CSS@*/`, `/*@SHARED_TAB_CSS@*/`) inside comments of the injected file itself — static checks verify no marker survives in built HTML.
4. **Never push to `main` or merge PRs; always sync against latest `origin/main` first.**
   - Multiple agents land PRs concurrently. Before coding and before final verification, fetch `origin/main` and inspect recent commits (`git log --oneline origin/main -n 10`) so your work covers new features and never reintroduces reverted behavior (e.g. `CW-010` removing baked `SNAP`).
5. **All handoffs happen through GitHub — offline handoffs are deprecated and retired.**
   - Do **not** create offline zip packages, `HANDOFF.md`, `handoff/packages/`, `handoff/state.json`, or run `handoff.py` (all retired and removed from the repo; historical snapshots live in git history and tags `handoff-2026-11-25-full` / `handoff-2026-11-26-incremental`).
   - Every agent instance coordinates exclusively through GitHub branches, pull requests, `handoff/CHANGELOG.md`, and `handoff/notes/`.
   - Use distinct branch prefixes (`code/…` Claude Code, `cowork/…` Cowork, `ag/…` Antigravity) and changelog ID prefixes (`CC-nnn`, `CW-nnn`, `AG-nnn`) so concurrent sessions never collide.
6. **Always identify your agent and instance on every commit.**
   - Every commit authored by a coding agent must identify both the agent and the session/instance it is committing from (matching the Claude Code / Cowork convention):
     - Set commit author/committer to the agent identity (e.g. `Claude <noreply@anthropic.com>` or `Antigravity <noreply@antigravity.google>`).
     - Include explicit commit trailers:
       - **Claude Code / Cowork**: `Co-Authored-By: Claude <model> <noreply@anthropic.com>` and `Claude-Session: <session URL or ID>`
       - **Antigravity**: `Co-Authored-By: Antigravity (Google DeepMind) <noreply@antigravity.google>` and `Agent-Instance: Antigravity (<conversation-id>)`
       - **Other coding agents**: `Co-Authored-By: <Agent/Model> <noreply@...>` and `Agent-Instance: <Agent> (<session-or-instance-id>)`
7. **Preserve privacy & external-site constraints.**
   - Never commit personal info, tokens, or CellarTracker credentials.
   - Never scrape or fetch `wine-searcher.com` from scripts or agents.

---

## 2. Async State, Sync Engines & Persistence (`build/gist_sync.js`, `build/gist_db.js`)

Bugs prevented: `B1` (mid-flight edit race inverting sync to `"github-newer"`), `B4` (`fromCache` wipe, asymmetric stale `gistId` recovery, page-1-only `/gists`), `CW-010`/`CW-011` (`cellarSync` mutation race & malformed cellar JSON breaking Wines to Try).

| Anti-Pattern (Don't) | Best Practice (Do) |
|---|---|
| `await writeRemote(local); markSynced(local);` — if `local` mutates during `await`, `markSynced` marks unsent edits as synced. | **Snapshot before every `await`**: `const sent = JSON.parse(JSON.stringify(local)); await writeRemote(sent); markSynced(sent);` |
| Only scheduling sync when `S.status === "synced"` — edits arriving during `"checking"` / `"pushing"` get silently dropped. | **Re-check dirty state in `finally`**: `finally { busy = false; if (dirty()) scheduleSync(); }` |
| Handling error recovery only on reads (`readRemote`), forgetting writes (`writeRemote`, `cellarSync`). | **Make error recovery symmetric across read & write paths**: clear cached `gistId` / `localStorage` on `tool_error` / 404 in *every* remote caller so retries re-discover the Gist cleanly. |
| Calling `JSON.parse(file.content)` bare when reading secondary Gist files (`wine-atlas-cellar.json`). | **Isolate optional file parsing in `try/catch`** and return `{ data, present }`. One corrupt or missing secondary file must never break primary Wines to Try sync or fabricate a pull timestamp (`pulledAt`). |
| Treating Firestore `onSnapshot` cache emissions as authoritative remote state. | **Guard `if (snap.metadata && snap.metadata.fromCache) return;`** before comparing/pushing to external storage. |
| Fetching only page 1 of a paginated API (`/gists?per_page=100`). | **Paginate defensively** (e.g., up to 5 pages or until `< per_page`) when discovering user resources. |
| Using `db.collection("wines").doc(id)` when the host runtime only guarantees `db.doc("wines/" + id)`. | **Stick to the minimal documented host API contract** (`db.doc(coll + "/" + id)`), and make test mocks enforce that exact minimal surface (do not add extra convenience methods to mocks that mask real-runtime bugs). |

---

## 3. Dual-Runtime Parity (`claude.ai` vs. GitHub Pages) & State Transitions

Bugs prevented: `B2` (empty snapshots wiping metadata/logs), `CW-010`/`CW-011` (stale `#log` / fake `#src` on disconnect or absent cellar file), `CW-012` (missing `<!doctype html>` + viewport meta breaking mobile layout).

- **Always enumerate all 4 runtime/auth states** when touching `wines`, `cellar`, or shell sync:
  1. `claude.ai` **owner** (live DB + MCP Gist sync)
  2. `claude.ai` **signed-out / viewer** (no MCP, no owner writes, empty or denied cellar snapshots)
  3. **GitHub Pages disconnected** (read-only seed wines, cellar prompts to connect Gist, `#src` and `#log` hidden & cleared)
  4. **GitHub Pages connected** (live `gist_db.js`, including the edge case where `wine-atlas-wines.json` exists but `wine-atlas-cellar.json` is absent or malformed)
- **The Gist's `wine-atlas-cellar.json` is the master copy of My Cellar (CW-015).** Update the cellar by writing that file (GitHub Gists connector), not the artifact database. In `build/gist_sync.js` the Gist wins whenever it changed or there is no last sync; the atlas may only write the file when the Gist is unchanged since the last sync, after re-reading it, and never from an empty view or over a file it could not parse. **When you add a bottle to that file, also research its entry in `tabs/cellar-windows.json` (CC-039)** and rebuild, or it shows "No window yet"; compare against the live cellar, not `data/cellar-export.json`, which can be weeks old.
- **Reset *all* derived UI regions on disconnect / failure.**
  - Clearing the main list is not enough: also clear and hide secondary sections (`#log`, `#src`, `#req`, status banners) whenever transitioning to `failed` or disconnected.
- **Never rely solely on `window.focus` for refresh.**
  - Inside nested iframes and mobile browsers, `window.focus` on the parent shell often never fires. Pair it with `document.addEventListener("visibilitychange", ...)` checking `document.visibilityState === "visible"`.
- **Keep mobile wrapper HTML valid.**
  - Any HTML served directly to mobile browsers (such as `_site/index.html` in `.github/workflows/pages.yml`) must start with `<!doctype html>` (`document.compatMode === "CSS1Compat"`) and include `<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">`.

---

## 4. Parent–Iframe Lifecycle & Resource Cleanup

Bugs prevented: `B3` (30–50 MB detached Burgundy/Chablis `Window` + `OffscreenCanvas` Web Worker leaks on `closeTab`), `B7` (`#loading` overlay stuck after rapid tab switches), `CW-011` (parent `__gistDb.onCellar` / `__winesGist.onState` listener leaks).

- **Every subscription from a child iframe to the parent shell MUST unsubscribe on `pagehide`.**
  - This includes `db.collection(...).onSnapshot(...)`, `parent.__gistDb.onCellar(...)`, `parent.__winesGist.onState(...)`, and `window.addEventListener("storage", ...)`.
  - Pattern:
    ```js
    const unsubs = [];
    const u = parentObj.onEvent(handler);
    if (typeof u === "function") unsubs.push(u);
    window.addEventListener("pagehide", () => {
      while (unsubs.length) { try { unsubs.pop()(); } catch (e) {} }
    }, { once: true });
    ```
- **Clean up Workers and Blob URLs.**
  - Call `URL.revokeObjectURL(url)` right after spawning `Worker`s, and call `w.terminate()` for every worker on `pagehide`.
- **Never rely on a single `{ once: true }` `load` callback to clear shared shell UI.**
  - Track per-iframe readiness (`frame.dataset.loaded = "1"`) and synchronize `#loading` visibility in *both* the `load` handler and `show(tab)`.

---

## 5. CSS Specificity, Dark Mode & Accessibility

Bugs prevented: `B6` (`:root[data-theme="dark"] .btn.ghost` overriding `:hover` / `:focus-visible`; `--panel-2` button on `--panel-2` card; `.mk .dl.up/.dn` failing WCAG AA contrast; regional map legends stuck on light `PAL`), `B7` (`role="tablist"` ARIA semantics).

- **Never raise selector specificity on base component rules inside dark-theme overrides.**
  - **Don't**: `:root[data-theme="dark"] .btn.ghost { color: ... }` (specificity `0,4,0` — silently defeats `.btn.ghost:hover` at `0,3,0`).
  - **Do**: Override CSS custom properties on `:root[data-theme="dark"]` and `@media (prefers-color-scheme: dark)` (`--ink`, `--panel`, `--ok`, `--bad`, `--accent`), or exclude variants cleanly (`.btn:not(.ghost)`).
- **Never hardcode light-mode hex colors in component rules.**
  - Always use theme tokens (`var(--ok)`, `var(--bad)`, `var(--ink-2)`). Verify text contrast is `>= 4.5:1` (WCAG AA) across **all three** theme states: light, `prefers-color-scheme: dark`, and explicit `data-theme="dark"`.
- **Check surface separation for nested containers.**
  - Interactive buttons inside tinted containers (e.g., `.mine .btn.ghost`) must use a contrasting surface token (`var(--panel)` inside `--panel-2`) so button boundaries remain visible.
- **Sync JS-drawn legends and canvas/SVG palettes inside `reTheme()`.**
  - Any JS function reading color palettes (`PAL` vs. `PALD`) must check `dark()` dynamically and be re-invoked from `reTheme()`.
- **Test computed styles, not just DOM presence.**
  - Verify `:hover` / `:focus-visible` color changes and computed contrast ratios programmatically in Playwright (`getComputedStyle`).

---

## 6. SVG/Canvas Animations, Geometry & Hidden-Tab Layouts

Bugs prevented: `oldworld` `F00` negative `<svg viewBox>` dimensions in `flyTo(t)`, hidden-tab `0×0` resize glitches.

- **Never initialize animation `t0 = performance.now()` before `requestAnimationFrame`.**
  - The first `rAF` timestamp `now` can precede `performance.now()` (especially under headless Chromium or frame pipelining), making `u = (now - t0) / D < 0` and causing cubic easing to overshoot `<svg viewBox>` width/height negative.
  - **Do**:
    ```js
    let t0 = null;
    function step(now) {
      if (t0 === null) t0 = now;
      const u = Math.max(0, Math.min(1, (now - t0) / D));
      // ...
    }
    ```
- **Guard resize/layout callbacks against `0×0` containers.**
  - Hidden iframes (`display: none`) report `clientWidth === 0` or `getBoundingClientRect().width === 0`. Always early-return when `w <= 0 || h <= 0` before computing aspect-fitted `viewBox` or canvas dimensions.

---

## 7. Preventing Copy-Paste Drift Across Regions & Tabs

Bugs prevented: `B5` (`placeNow()` dropping secondary appellation slugs across 6 duplicated `page.js` files), `B6` (5 duplicated `legend()` implementations), `R1`/`R2` (~3,200 lines of duplicated JS/CSS).

- **Put shared regional map behavior in `build/region_core.js` and `build/region_base.css`** (once `CC-025` is merged) — never copy-paste shared pan/zoom, drawer, search, WS/CT link, or deep-link code into individual `build/<region>/page.{js,html}` files.
- **Put shared list-tab styling and iframe runtime shims in `tabs/shared.css` and `tabs/shim.js`.**
- **When fixing a bug in one region or tab, grep the whole repo (`rg`) for the same pattern before committing** so no sibling page keeps the defect.

---

## 8. Performance & Hot-Path Discipline

Bugs prevented: `O1` (Burgundy cold load `6.8 s` → `347 ms` by eliminating 3× unmemoized `renderMap()` scans and deferring below-the-fold DOM), `O3` (parallel build), `O4` (My Cellar keystroke lag & redundant startup renders).

- **Memoize/pre-index before the first render, not in a late add-on.**
  - Pre-compute lookup maps (e.g., village-level wine index, `plotWines` cache) *before* the initial `renderMap()` runs, and avoid redundant startup `renderMap()` / `buildScale()` / `emitDocs()` calls.
- **Defer below-the-fold work with a synchronous flush hook.**
  - Heavy secondary lists (`render()`, `buildVillageRank()`) can run on the next macrotask (`setTimeout(..., 0)`), provided deep links, search, and jump handlers call `__flushInit()` synchronously first.
- **Keep heavy data behind the scripts (CC-044).**
  - `build/latedata.py` puts the base map and unnamed vineyards at the end of each map page, after the ready signal. Never move them back to the front, never read `OSMB.L`, `OSMB.P` or `B.unk` at startup, and add new page code before `latedata.late()` runs. `static_check.js` and rule F55 enforce it.
  - A fresh open starts on Old World. Never reopen a heavy tab by itself.
- **Debounce live-search `<input>` handlers on large lists (50–80 ms)**, while rendering synchronously when cleared (`!q`).

---

## 9. Security & External Write Safety (`cellartracker/cellartracker-helper.js`, `tabs/*.src.html`)

Bugs prevented: `B9` (swallowing HTTP 429 on non-idempotent CellarTracker `POST`s; unvalidated caller `ids`), `B10` (unguarded `a.href` URLs).

- **Validate external URL schemes before assigning `a.href`:** always require `/^https?:\/\//i.test(url)` (never allow `javascript:` or `data:` from JSON/DB payloads).
- **Never swallow HTTP 429 or blindly auto-retry non-idempotent `POST` mutations.**
  - Surface a clear rate-limit error so the caller re-checks remote state before deciding whether to retry.
- **Validate caller-supplied IDs and quantities (`Number.isInteger(qty) && qty > 0`) against live fetched inventory** before previewing or executing mutating operations.

---

## 10. Mandatory Pre-PR Verification Gate

Run all applicable checks against a fresh temporary build directory before opening or updating a PR (never rely on visual inspection or partial checks alone):

```bash
# 1. If tabs/*.src.html or tabs/{shared.css,shim.js,build.js} changed:
node tabs/build.js
for f in index burgundy chablis wines cellar; do cp tabs/out/$f.html build/original/$f.html; done

# 2. Fresh release build into /tmp
rm -rf /tmp/site && python3 -I build/build_rel.py /tmp/site

# 3. Static & git-hygiene checks (<1 s — must be 8/8 PASS)
node build/check/static_check.js --dir /tmp/site --check-git

# 4. Playwright Gist & feedback suites (0 failures required)
node build/check/gisttest.js --dir /tmp/site
node build/check/gist_pages_test.js --dir /tmp/site
node build/check/check_feedback.js --dir /tmp/site --out /tmp/rep --quick --jobs 4
# Also run without --quick on any map tab whose labels/geometry/CSS changed:
# node build/check/check_feedback.js --dir /tmp/site --out /tmp/rep --jobs 4 <tab>

# 5. Clean up temp dirs
rm -rf /tmp/site /tmp/rep
```

### Same-PR Documentation & Regression Rule
- **Every new user-facing behavior or bug fix must add a regression assertion** in `build/check/rules.js` + `check_feedback.js`, `gisttest.js`, `gist_pages_test.js`, or `static_check.js` in the **same PR** so future models cannot silently reintroduce the bug.
- **Update `handoff/CHANGELOG.md`** (and `README.md` / `handoff/PRIMER.md` / `handoff/notes/` when architecture, build commands, or contracts change) in the **same PR**.
- **Clean up temporary directories (`/tmp/site*`) and temporary local branches** before finishing.
