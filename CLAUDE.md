# Claude Code / Cowork Instructions — Wine Atlas

Before making any edits, read:
- `AGENTS.md` (engineering guardrails, bug-prevention checklist, agent commit attribution, and mandatory pre-PR verification gate)
- `README.md` (repository layout, build commands, and deployment targets)
- `handoff/PRIMER.md` (artifact publishing workflow and historical design decisions)

Key standing rules:
- **Offline handoffs are deprecated and retired.** All handoffs between agent instances go exclusively through this GitHub repository (branches, pull requests, `handoff/CHANGELOG.md`, and `handoff/notes/`).
- **Identify your agent and session/instance on every commit** (author/committer + `Co-Authored-By:` + `Claude-Session:` / `Agent-Instance:` trailer).

@AGENTS.md
