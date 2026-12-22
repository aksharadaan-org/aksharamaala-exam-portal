# Aksharamaala Exam Portal

Shared project instructions for Codex and Claude Code. Work from the standalone exam portal root. The [assistant guide](contributing/agent-guide.md) has setup instructions, example prompts, a review checklist and the handoff procedure.

## Start a task

1. Identify the requested behavior, acceptance criteria and evidence. Use the supplied issue text or an authorized EXAM issue. A key alone may be ambiguous. Read the relevant implementation, tests and design page before changing behavior.
2. Work only inside this checkout with fictional records. Keep other project code, real students, private planning exports, credentials, tokens, database dumps and local tool state out of commits, prompts, screenshots and logs. Redact service output, including Supabase keys.
3. Leave **all Git and GitHub CLI commands** to the human, including status, diff, fetch, commit and push. Provide commands for them to run when needed. `npm run sync` calls Git internally. Use direct file reads, editor comparisons, or a user-supplied diff. Preserve work already present. Carry these constraints into delegated tasks.
4. Keep Jira and GitHub updates, publishing, deployments and messages under explicit human direction. Use the local database only. Keep the current sandbox and data intact. A reset discards attempts and requires an explicit request.
5. If switching assistants, read the designated `.local/handoffs/` note and check it against current files. Use a single writer per file. Coordinate changes to shared entry points, contracts, lockfiles, migrations and running services.
6. Treat assistant instructions as read-only during contributor work. Only the two maintainers in [CODEOWNERS](.github/CODEOWNERS) may change `AGENTS.md`, `CLAUDE.md`, assistant overrides, `.codex/`, `.claude/`, `contributing/agent-guide.md` and `contributing/handoff.md`. Report a needed correction to a maintainer. Write task notes only in `.local/handoffs/` and leave other local notes alone.

## Map of the checkout

| Area | Where to look | Current behavior |
| --- | --- | --- |
| Student app | `mobile/App.tsx`, `mobile/package.json`, `mobile/app.json` | Expo 54, React Native, strict TypeScript. The starting screen checks demo sign-in. |
| HTTP | `api/server.mjs`, `contracts/student.ts` | Node ESM and built-in HTTP at `127.0.0.1:4177/v1`. TypeScript covers part of the student response model. Check wire behavior in the handler. |
| Persistence | `db/store.mjs`, `db/migrate.mjs`, `db/migrations/`, `supabase/config.jsonc` | Node uses `pg` against local Supabase PostgreSQL 17 on `56322`. Mobile uses HTTP. |
| Examples | `docs/student.html`, `docs/staff.html`, `docs/workflows.html`, `docs/wiring.html` | Browser simulations. Staff endpoints, host integration and pilot sign-in are designs. Check shipped code before claiming support. |
| Verification | `tests/`, `docs/acceptance.html`, `.github/workflows/check.yml` | Node integration tests, mobile type check, manual scenarios and path-selected CI. |

## Preserve these behaviors

- Derive the learner from the server session. Keep `withStudent`, transaction-local `exam_runtime` and `exam.student`, row-level policies and serialized writes per learner. Use parameterized queries. Check responses for another learner's data and answer keys.
- Grade is a string. Choice `0` is valid. `null` means unanswered. Use stable IDs across English and Telugu. Show a save as confirmed only after the matching response. Keep missing scores distinct from zero.
- Selections are additive. Existing attempts keep their question IDs. An attempt ID alone grants no editing rights. Follow server stage state, inclusive opening and exclusive closing. Preserve retry-safe submission and immutable results.
- Keep local Supabase's Data API away from `exam` and the migration ledger. Append the next consecutive `NNNN_name.sql` in `db/migrations/`. Preserve merged SQL and checksums. Qualify `exam.` objects and review grants, row policies and upgrade tests. See the [migration procedure](contributing/agent-guide.md#database-changes).
- Make the smallest coherent change for the request. Update affected types, callers, tests and examples together. Keep simulated UI behavior labeled. Use the current package manager and update the matching lockfile when dependencies change.

## Verify and hand off

Run from the root using Node 22.13+ on the 22 line. Install both dependency trees on a fresh checkout with `npm ci` and `npm --prefix mobile ci`. Check for an existing local stack before starting another. Use `npm run db:start` and `npm run db:refresh` for setup.

- Backend or database work — `npm run check` and `npm test` with the local stack ready. For migrations, refresh twice and prove the upgrade preserves existing records.
- Mobile work — `npm run check:mobile` plus the relevant device or simulator journey. For shared contracts or cross-layer changes run `npm run verify`. The full command includes the backend checks and mobile TypeScript.
- Guide changes — exercise affected links and previews. For CI changes, verify which jobs run and how the final result handles a selected failure. Use the [verification matrix](contributing/agent-guide.md#verification-matrix).
- Report files changed, checks actually run, observed results, skipped checks with reasons and any remaining decision. Use the [handoff template](contributing/handoff.md) when the next session needs context. Keep durable project decisions in the relevant code, tests and guide.
