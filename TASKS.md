# Tasks

Shared task tracker for **Codebanas** (`codebanas/my-website`), maintained by **ChatGPT**, **Gemini**, and **Antigravity**.

## Workflow Rules
- Check this file before starting any task to avoid duplicate or conflicting work.
- Use separate branches when working simultaneously.
- Update task status and responsible AI when starting, pausing, or completing work.

---

## Ongoing Work
*None currently in progress.*

## Pending Tasks
- [ ] **Merge shared AI team workflow rules into `AGENTS.md`** — *Unassigned*
  - Preserve existing `AGENTS.md` contents (`SHA: 27def8d8e9478f2e61ae5371c04c04d2d2a26b57`) and append the ChatGPT / Gemini / Antigravity shared-team workflow, Codebanas design system rules, and safety/branching standards.
- [ ] **Optional cleanup in `codebanas/Codebanas-App`** — *Unassigned*
  - Remove or leave the `CHANGELOG.md` and `TASKS.md` files created during initial setup (commit `b12c1c2535192adb3951ae9903f12229dabc3d91`) if you only want shared memory tracked on `my-website`.

## Completed Tasks
- [x] **Initialize shared project memory (`CHANGELOG.md` and `TASKS.md`) on `codebanas/my-website`** — *Gemini* (2026-12-22)
  - Created `CHANGELOG.md` and `TASKS.md` in the repository root without modifying website code or overwriting `AGENTS.md`.

## Known Issues & Notes
- `AGENTS.md` already exists in the repository root (`SHA: 27def8d8e9478f2e61ae5371c04c04d2d2a26b57`), but its full text body was not returned by the GitHub MCP `get_file_contents` tool in Gemini's session. It was intentionally left untouched to avoid overwriting existing instructions.
