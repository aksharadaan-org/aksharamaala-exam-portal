---
name: exam-handoff
description: Write or refresh the local handoff note for an exam portal task before switching sessions or assistants.
argument-hint: "[EXAM-key or task name]"
disable-model-invocation: true
---

Write the handoff note for: $ARGUMENTS

If no task is named above, use the ticket from this conversation. If that is unclear, ask.

1. Read "Switch assistants" in `contributing/agent-guide.md` and the template `contributing/handoff.md`.
2. Use `.local/handoffs/<task>.md`. If it exists, read it first and keep prior decisions that still apply.
3. Fill in the template from this session. Check each claim against the current files. List a command as passed only if it ran here and passed.
4. Leave out keys, tokens, private links, real names and raw logs.
5. Stop editing the implementation. Reply with the note's path and the next action.
