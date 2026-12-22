@AGENTS.md

## Claude Code

- `.claude/settings.json` blocks Git, GitHub CLI and `npm run sync`, and edits to the merged migrations. It prompts before stack start, stop, status and reset. If a call is blocked, give the human the command to run. Do not look for another way to run it.
- Built-in skills that need Git, such as `/code-review`, do not fit this checkout. For a review, use the `exam-reviewer` agent with the changed paths, acceptance criteria and any supplied patch.
- `exam-mapper` and `exam-reviewer` read their roles from `.codex/agents/`. Change a role there so both assistants stay in step. Use these agents when the human asks for them.
- `/exam-handoff EXAM-123` writes the local handoff note.
- Keep project decisions in shared files, not in Claude's private memory, so Codex can see them.
