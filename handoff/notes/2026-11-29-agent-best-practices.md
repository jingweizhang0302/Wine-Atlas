# 2026-11-29 — Agent Best Practices, Commit Attribution & Offline Handoff Deprecation

## What changed
- Added root `AGENTS.md` and `CLAUDE.md` capturing concrete engineering guardrails, `Don't / Do` rules, agent commit-attribution requirements, and the mandatory pre-PR verification gate distilled from real bugs fixed across `CC-022`–`CC-025` and `CW-010`–`CW-012`.
- Deprecated and removed the retired offline zip-handoff tooling (`handoff/handoff.py`, `handoff/state.json`, `handoff/log_page.html`), preserving pre-repo history in git history and tags `handoff-2026-11-25-full` / `handoff-2026-11-26-incremental`.
- Updated `README.md`, `handoff/PRIMER.md`, and `.gitignore` so every coding agent instance (Claude Code, Cowork, Antigravity, etc.) uses GitHub exclusively for handoffs and identifies its agent + session/instance on every commit (`Author`/`Commit` + `Co-Authored-By:` + `Claude-Session:` / `Agent-Instance:`).

## Why
1. Without root `AGENTS.md` / `CLAUDE.md`, new coding sessions had no auto-loaded guardrails against recurring bugs (async snapshot/mutation races across `await`, asymmetric stale-Gist error recovery, iframe `pagehide` listener/Worker leaks, dark-mode CSS specificity overrides, `requestAnimationFrame` `t0` negative-`viewBox` overshoots, copy-paste drift across regional pages, and unverified runtime states across `claude.ai` vs. GitHub Pages).
2. All agent instances now collaborate directly on this GitHub repository, so keeping `handoff.py` / `state.json` / `log_page.html` only risked accidental offline package generation or stale instructions.
3. Explicit agent & instance commit attribution makes multi-agent git history and PR reviews transparent across all coding instances.
