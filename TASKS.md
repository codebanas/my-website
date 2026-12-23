# Tasks

Shared task tracker for **Codebanas** (`codebanas/my-website`), maintained by **ChatGPT**, **Gemini**, and **Antigravity**.

## Workflow Rules
- Check this file before starting any task to avoid duplicate or conflicting work.
- Use separate branches when working simultaneously.
- Update task status and responsible AI when starting, pausing, or completing work.

---

## Ongoing Work
- [ ] **Reduce browser tab favicon logo size** — *ChatGPT* — Branch: `chatgpt/favicon-tab-size`
  - Increase transparent padding in the light, dark, and automatic favicon SVGs, preserving the original mark and colors; update theme favicon cache version. Gemini's requested change was not present on GitHub at task start.

## Pending Tasks
*None currently pending.*

## Completed Tasks
- [x] **Merge shared AI team workflow rules into `AGENTS.md`** — *ChatGPT* (2026-12-22) — Commit: `1169238ce79bb9c70a9b9410a6e26db34870731f`
  - Preserved all existing website rules verbatim and appended cross-agent synchronization, task coordination, branching, verification, security, and reporting instructions. No website code or design was changed.
- [x] **Retain mobile app shared-memory files** — *User / ChatGPT* (2026-12-22)
  - Leave `codebanas/Codebanas-App` documentation intact for future mobile development; do not mix its rules with this website.
- [x] **Initialize shared project memory (`CHANGELOG.md` and `TASKS.md`) on `codebanas/my-website`** — *Gemini* (2026-12-22)
  - Created `CHANGELOG.md` and `TASKS.md` in the repository root without modifying website code or overwriting `AGENTS.md`.

## Known Issues & Notes
- Gemini initially could not read the full `AGENTS.md`. ChatGPT subsequently retrieved it and completed the workflow merge without removing existing preferences.
- All three agents must read the latest shared files to stay synchronized; private chat sessions and uncommitted work are not automatically shared.
