# Working on the exam portal with Codex and Claude Code

Start both assistants in the **same standalone exam portal checkout**. Give one assistant a concrete task and use the other for review or for the next part of the work. The files in the checkout carry the shared context. A short local note carries decisions and work in progress between sessions.

[Start a session](#start-a-session) · [Set up locally](#set-up-locally) · [Pick up a story](#pick-up-a-story) · [Follow the student journey](#follow-the-student-journey) · [Change the database](#database-changes) · [Verify](#verification-matrix) · [Review](#review-checklist) · [Switch assistants](#switch-assistants) · [Troubleshoot](#troubleshooting)

## Start a session

Open the folder containing [AGENTS.md](../AGENTS.md), [package.json](../package.json), [mobile/](../mobile/) and [supabase/config.jsonc](../supabase/config.jsonc). In the desktop app, select that folder for a new Codex session. For terminal use, start in the same folder and run `codex` or `claude` with the respective client installed and signed in. Use individual accounts. [Codex CLI setup](https://learn.chatgpt.com/docs/codex/cli)

**Maintainers own the files below.** Contributors may read them and use a local copy of the handoff template. If a rule needs updating, tell a [maintainer](../.github/CODEOWNERS) which file and why. For example, when adding a migration, leave the Claude permissions update to a maintainer after the migration merges.

| File | What it supplies | When a maintainer updates it |
| --- | --- | --- |
| [AGENTS.md](../AGENTS.md) | Shared instructions, repository boundaries and checks | A durable rule or supported workflow changes |
| [CLAUDE.md](../CLAUDE.md) | Imports the shared instructions with `@AGENTS.md` | Claude-specific guidance below the import changes |
| This guide | How to plan, implement, verify, review and hand off an issue | A procedure, prompt or troubleshooting step changes |
| [Handoff template](handoff.md) | The structure of a task note under the ignored `.local/` directory | The fields required at handoff change |
| [Mapper](../.codex/agents/exam_mapper.toml) and [reviewer](../.codex/agents/exam_reviewer.toml) | Optional project roles, shared by Codex and Claude Code | Their actual responsibilities change |
| [Claude settings](../.claude/settings.json) | Claude Code permissions. Blocks Git and edits to merged migrations, and asks before stack changes | A permission changes or a new migration merges. Add that file to the blocked list |
| [Claude mapper](../.claude/agents/exam-mapper.md) and [reviewer](../.claude/agents/exam-reviewer.md) | Read-only Claude Code agents that load the Codex role files | Claude tool access or descriptions change |
| [Claude handoff skill](../.claude/skills/exam-handoff/SKILL.md) | `/exam-handoff EXAM-123` writes the local note | The handoff procedure changes |

Codex discovers project instructions at session startup. A same-directory `AGENTS.override.md` takes precedence. Start a fresh session after editing the instructions. In Claude Code, use `/memory` to inspect loaded files. Keep the import in place when adding Claude-specific guidance. [Codex project instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [Claude Code project memory](https://code.claude.com/docs/en/memory)

### Check the connection to the repo

Use this as your first prompt in either client.

```text
Read the project instructions. Use file reads only. Identify the current mobile entry point,
the student API port, the migration directory, the command that runs all automated checks
and who runs Git. Explain which student and staff screens are implemented today.
Cite a file for each answer.
```

Expect `mobile/App.tsx`, `4177`, `db/migrations/`, `npm run verify` and human-run Git. The starting mobile screen checks connectivity. The guide contains clickable prototypes. If the answer describes another app, check the selected folder and explicitly open `AGENTS.md`.

## Set up locally

Use the commands below from the root. Node 22.13 or later on the 22 line satisfies the [root engine setting](../package.json). The root and [Expo project](../mobile/package.json) each have their own dependency lockfile. Install on a fresh checkout or when the respective lockfile changes. Running `npm ci` replaces that directory's installed dependencies.

```sh
node --version
npm --version
npm ci
npm --prefix mobile ci
```

For the API, integration tests and database, start Docker Desktop or your local Docker engine. Once Docker is ready, run `docker info` and inspect `npm run db:status` locally. The pinned Supabase CLI can print development keys. A stopped project can return a nonzero status. If the project is already healthy, coordinate with the session using it and begin with the refresh commands. Otherwise start it first.

```sh
npm run db:start
npm run db:refresh
npm run db:refresh
npm run verify
```

The first refresh applies pending changes. The second should say `Database is current.`. Verification runs Node syntax checks, PostgreSQL integration tests and mobile TypeScript in sequence. For a guide-only or isolated UI task use the [smaller checks](#verification-matrix) that exercise it.

Start the API in one terminal with `npm start`. In another terminal at the same root, run `npm --prefix mobile start`. With an emulator or simulator running, use Expo's Android or iOS option and press **Check mock sign-in**. A successful check shows the current name of `demo-a`. The name can change when someone edits the profile.

| Service | Address | Use |
| --- | --- | --- |
| Student HTTP API | `http://127.0.0.1:4177/v1` | Host and iOS simulator. Android emulator uses `http://10.0.2.2:4177/v1`. |
| PostgreSQL 17 | `127.0.0.1:56322` | The Node service and integration tests connect through `db/store.mjs`. |
| Supabase Studio | `http://127.0.0.1:56323` | Inspect the local `exam` schema as an administrator. |
| Supabase gateway | `http://127.0.0.1:56321` | Local Data API for configured schemas. Exam operations go through port 4177. |

A physical phone needs a separately configured path to the API on the host. Keep the database and Studio private. Stop only processes you started, using Ctrl+C for Expo and the API. Use `npm run db:stop` when everyone using this stack has finished. Ordinary stop preserves records. See [README](../README.md) for the service lifecycle.

## Pick up a story

1. Give the assistant the issue key, title, intended result, acceptance checks and scope of this session. If Jira is connected, request the specific issue. Otherwise paste a sanitized ticket description. Use the title and available criteria to confirm the intended work.
2. Trace the existing path in the checkout. Compare the current implementation, tests and the target design. Identify where the current flow stops and which behavior needs building.
3. Choose a change the contributor can demonstrate independently. For a missing backend use a clearly labeled local fixture that matches the agreed response. State which checks still need a real service or device.
4. Agree on the files each contributor will edit. Give one person ownership of shared files such as `mobile/App.tsx`, `api/server.mjs`, lockfiles, shared types and the next SQL migration. Put separate screens and logic in focused modules. Preserve unrelated edits.
5. Implement the requested behavior, including its failure state. Test through the normal entry point when available. Update affected examples and contracts. Report the evidence against the ticket.

### Copyable implementation prompt

```text
Work on the following exam portal story in this checkout.
[Paste the title, scope and acceptance criteria.]

Read AGENTS.md and the matching implementation, test and design files.
Identify what already works. Implement the requested change, preserve existing edits,
and run the relevant verification matrix. Use fictional records only. Leave Git to me.
For each acceptance criterion, list the observed result, test or demo evidence,
and anything still needed. Include a short review summary and exact changed paths.
```

### Seven ways to start from this checkout

These are independent first changes. Use the actual ticket for the full definition of done. An isolated view can supply an early demo while integration remains open.

| Area | First change | Evidence to collect |
| --- | --- | --- |
| API examples | Trace one success and one error in [the handler](../api/server.mjs) against [the contract guide](../docs/contracts.html). | Redacted status, payload shape and matching test. Label proposed staff responses. |
| Sign-in | Build a handle and code form with an injectable client. Use the existing challenge and session routes. | Invalid code, retry and success. Confirm double taps produce one request. |
| Profile | Render the fixture profile and school list and validate fields. | Grade 13 fails. Saving a valid grade and rereading the profile returns the saved string. |
| Qualities | Group an existing response by dimension. Preserve numeric selected flags. | Show 24 fixture qualities, four groups of six and an empty response. |
| Stage cards | Render five cards using the state and times supplied by the service. | A locked stage has a reason and a submitted stage opens its result even after close. |
| Launch links | Test a pure parser using the [proposed entry flow](../docs/wiring.html) and [Expo scheme](../mobile/app.json). | Accept `assessmentlab://stage/0` and stage 4. Reject stage 5 and credential-bearing links. |
| Staff roster | Render a preview with two fictional schools and mock permissions. | Compare school viewer and programme administrator views. Record server authorization as separate evidence. |

### Use the two project roles

Ask for a role by name in a local Codex session that supports project agents. In Claude Code the same roles are named `exam-mapper` and `exam-reviewer`. The primary assistant owns implementation. Both role files instruct the agents to inspect files only. In Codex they inherit the parent session's permissions. In Claude Code they are limited to reading and searching files. Keep the review scope explicit. [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)

```text
Use exam_mapper to trace saving an answer from the proposed screen through HTTP,
the database and the tests. Show the first missing integration point and the smallest
safe change. Return the map before editing.
```

```text
Use exam_reviewer to check the files listed below against the supplied ticket.
Read the files and supplied patch only. For each material issue give the failing case,
path, line, impact and a regression check. Report what still needs device evidence.
[Paste the paths, acceptance criteria and any relevant patch.]
```

For a client without these roles, give the same task directly to the assistant. A second session can review a finished change while the first writer pauses. For a focused change, one session can also run the checklist itself.

## Follow the student journey

The [browser student walkthrough](../docs/student.html) illustrates the target flow. The [mobile entry point](../mobile/App.tsx) currently performs the first three requests with a demo account. Its helper supports GET and POST and collapses errors into a connectivity message. When extending the client, handle the actual method, status and JSON error code for each operation. [Student types](../contracts/student.ts) cover only some responses.

All paths below are relative to `/v1`. The first two are public demo operations. Subsequent requests use the returned bearer token. Keep tokens in memory or approved device storage and redact them from evidence.

| Operation | What to send or read | Important behavior |
| --- | --- | --- |
| `POST /challenges` | `handle` is `demo-a` or `demo-b` | Five-minute challenge. An unknown handle gives `422 unknown_demo_handle`. |
| `POST /sessions` | Returned `challenge` and demo code string `246810` | Success consumes the challenge. An invalid or reused challenge gives `401 invalid_code`. |
| `GET /me`, `DELETE /session` | Restore the profile or sign out | The in-memory session lasts one hour or until API restart or logout. Protected calls return `401 sign_in` on expiry. |
| `GET /schools`, `PATCH /me` | Send `name`, `grade`, `school` and `locale` together | Trimmed name 1–50 characters, grade string 1–12, known school and `en` or `te`. Derive district from school. Extra fields give `422 invalid_profile`. |
| `GET /qualities`, `PUT /selections` | Read `selected` as 0 or 1. Send `{"qualities":["d1q1","d2q2"]}` | Send 1–24 known IDs. Repeated additions are safe. A new choice enters a future attempt. |
| `GET /stages` | Stage 0 is Baseline. Practice runs from 1 to 4. | Server checks submitted, expired, upcoming, locked and draft in order, then defaults to available. Display device-local dates while respecting the server decision. |
| `POST /attempts` | Send an integer stage, for example `{"stage":0}` | An existing attempt returns its ID before the window check. For a new one handle `choose_quality`, `stage_locked` and `window_closed`. |
| `GET /attempts/{id}` | Read items, choices, submitted timestamp and scores | A foreign ID returns `404 missing`. Check stage state before enabling edits. The server keeps answer keys private. |
| `PUT /attempts/{id}/answers` | Send the exact question ID and choice 0 or 1 | `null` means unanswered. Show Saved on acknowledgment. An expired draft rejects saves with `409 window_closed`. Submitted answers return `409 closed`. |
| `POST /attempts/{id}/submit` | Send `{}` after confirmation | `409 incomplete` means answers are missing. If the response is lost, reload that attempt and check `submitted`. Replay returns the stored scores. |
| `GET /progress` | Match by stage and quality ID | Drafts have no result. Sum earned and possible before rounding a percentage. Keep real zero scores distinct from missing comparisons. |

A repeatable backend example is in [journey.test.mjs](../tests/journey.test.mjs). It creates a temporary database, selects two qualities, saves indexes 0 and 1, submits concurrently and checks that the same result comes back. The fixture yields one of two points. Test a second learner against the first learner's attempt to check isolation. The injected clock in `createApi` controls stage times. Login expiry uses `Date.now()`.

### Product boundaries

- [Student preview](../docs/student.js) persists browser state and simulates saves and scoring. [Staff preview](../docs/staff.js) uses tab memory, so reloading clears the simulated changes. Test each in a fresh browser profile when reproducibility matters.
- The [staff service design](../docs/contracts.html) covers staff access, roster, content publication, scheduling and reports. A future service must resolve school access from an authenticated staff session and apply that scope to reads, writes and downloads. A browser role switch only simulates a view.
- The [report definitions](../docs/storage.html) require historical roster membership and selection time. The fixture example gives programme completion of 1/2 and Cloud completion of 1/1. Missing paired observations give no trend. Test equivalent filters in JSON and CSV when those routes exist.
- The [launch design](../docs/wiring.html) uses a separate sample host. Validate only the stage destination, authenticate, reload availability and consume a valid intent once. Keep account identifiers and credentials out of launch URLs.
- Use the [acceptance guide](../docs/acceptance.html) for pilot decisions, including curriculum, scoring, translations, identity, consent, retention, retakes, schedules and reporting. Keep demo defaults explicit until the product owner supplies the applicable decision.

## Database changes

Read [the migration runner](../db/migrate.mjs), [connection wrapper](../db/store.mjs), [schema](../db/migrations/0001_schema.sql), [fictional data](../db/migrations/0002_fixtures.sql), [row policies](../db/migrations/0003_access.sql) and [submission lock](../db/migrations/0004_lock_submitted_attempts.sql). The lock rejects changes to a submitted attempt, its answers and its scores with SQLSTATE `23514`. Insert fixture answers and scores before setting `submitted`. Local Supabase supplies the database. The project uses its own SQL runner and ledger, `public.exam_migrations`. Supabase migration and seed execution are disabled in this checkout.

1. Identify the data that must survive an upgrade, including saved answers, submitted scores and ownership. Coordinate the next four-digit prefix with other writers. Checkouts sharing the configured project ID also share a database. A change applied by one branch can make another branch's history look incomplete.
2. Add one consecutive migration under `db/migrations/` with a lowercase name, such as `NNNN_add_selection_time.sql` with the digits filled in. The runner starts each file with `public` on the search path. Qualify tables as `exam.table_name`. Preserve the filename and bytes of previously applied migrations.
3. Plan how to handle pre-existing rows before adding constraints. Use fictional IDs for examples. Existing attempts reference question IDs and the service joins current question text and scoring keys. For content revisions, preserve the old question and key for in-flight attempts. Changing live rows in place would change their behavior.
4. Set grants and row policies for new objects explicitly. The original table grant applies to tables that existed at grant time. Keep student queries inside `withStudent` with the transaction-local role and verified identity. Preserve the per-learner write lock for starts, saves and submissions. Check both allowed and denied reads and writes, including direct runtime-role queries.
5. Use `nextMigration` from [the database helper](../tests/database.mjs) to name temporary migrations when extending [migration tests](../tests/migrations.test.mjs) and [Supabase tests](../tests/supabase.test.mjs). It numbers them after the copied history, so the tests keep working when a real migration is added. Assert the expected SQL failure, preserved data and checksum rejection.
6. Refresh twice and run verification. A failed batch should roll back. When history differs, inspect the filenames and the applied ledger with the owner. Preserve the old database and resolve the checkout mismatch. Reset rebuilds local exam data and belongs only in an explicitly requested discard operation.

For a read-only check on a running local stack, use `npm run db:shell` and then these queries.

```sql
SHOW server_version;
SELECT name FROM public.exam_migrations ORDER BY name;
SELECT dimension, count(*) FROM exam.qualities GROUP BY dimension ORDER BY dimension;
SELECT count(*) FROM exam.stage_windows;
```

Expect PostgreSQL 17, the ordered history, four groups of six demo qualities and five windows for the starter. Check permissions using the tests below because Studio and the local shell have administrative access.

## Verification matrix

Select checks for the affected behavior. Run commands from the repo root. Include exact commands and observations in your summary.

| Change | Local check | Evidence to look for |
| --- | --- | --- |
| Student API and session behavior | During development use `node --test tests/journey.test.mjs`. Finish with `npm run check` and `npm test`. | Two accounts, stage boundaries, retries and private answers. Add focused cases for any new behavior. |
| SQL, database access or Supabase config | `npm run db:refresh` twice, then `npm run verify` | Second refresh is current. Upgrade, rollback and isolated access still work. |
| Role or policy regression | `node --test tests/rls.test.mjs tests/supabase.test.mjs` | Runtime queries see only permitted records. Data API roles lack access to the exam schema and ledger. |
| Expo UI | `npm run check:mobile` and the affected emulator or device flow | Record platform, demo account, interaction and visible result. Verify a failure and recovery in addition to success. |
| Shared types or cross-layer changes | `npm run verify` and a request through the changed client | Check serialized fields against actual responses. A type declaration alone cannot validate runtime JSON. |
| Browser preview or static docs | Open [the guide](../docs/index.html) or serve `docs/` locally. Follow changed links and use the affected controls. | Student draft survives refresh. Staff demo edits clear on reload. Check a narrow viewport and both languages where applicable. |
| Agent instructions | Check file references, prompt examples, imports and any changed TOML. Start a fresh session and use the first prompt. | Correct repo, implemented boundaries, human-run Git and verification commands. |
| CI or tooling | Inspect [the workflow](../.github/workflows/check.yml), the affected scripts and the scenario table below. | Record which suites were actually selected. Distinguish local checks from hosted results. |

The [database helper](../tests/database.mjs) creates and removes isolated test databases. The Data API permission check also reads privileges in the refreshed local `postgres` database. The journey tests start their own HTTP servers on temporary ports. You can run them while the demo API is idle or stopped.

### Continuous integration

For normal pull requests to `main` and pushes to `main`, the workflow selects checks by changed paths. When more than one row applies, combine the suites.

| Changed path or event | Database and API | Mobile TypeScript |
| --- | --- | --- |
| `api/`, `db/`, `tests/`, `supabase/`, root package or lockfile | Run | Skip |
| `mobile/` including its package and lockfile | Skip | Run |
| `contracts/`, `.nvmrc`, `.github/workflows/check.yml` | Run | Run |
| Only `docs/`, ordinary Markdown or an authorized assistant configuration change | Skip | Skip |
| Manual workflow run | Run | Run |

On pull requests, **Detect changed files** rejects local notes and checks changes to assistant instructions, settings, the guide, the template and the files enforcing this policy. Both the PR author and the account that triggered the run must be named maintainers for those changes. A contributor who sees this failure should remove the restricted changes and send the suggestion separately.

The stable job **Exam portal CI result** depends on detection and checks all selected results. The database job checks merged migration history on pull requests, refreshes twice and tests on a fresh stack. Its cleanup deletes disposable CI data. Use the ordinary stop command locally. If adding a new source directory such as a staff application, add its checks to path detection and the final job alongside the implementation.

## Review checklist

Read the issue and any supplied patch. Use the relevant checks below for a self-review or a second assistant. Cite the path and line for each finding, a concrete trigger, the user-visible impact and the smallest check that would catch a recurrence.

- **Scope.** Which acceptance criteria now pass? Which rely on a fixture, a simulated service or another pending change? Is the implemented flow reachable from the expected entry point?
- **Session.** Sign in as one learner, sign out and return as another. Clear old account state, including pending requests, screen history and data that could arrive after logout.
- **Attempt.** Check index zero, an unanswered item, a saved edit, an interrupted save, reopening a draft, an expired window and a lost submission response. Compare the attempt ID, timestamp and scores on replay.
- **Privacy.** Inspect actual student response fields, server-side identity, role checks, logs, exported data and URLs. Use only the fictional fixtures for evidence.
- **Data.** For a schema change, prove both fresh installation and upgrade with existing attempts. Check that failed SQL leaves the prior state usable.
- **UI.** Check loading, empty, error and retry states. Exercise large text, a screen reader and English/Telugu switching on affected flows. Preserve question and choice while changing language.
- **Handoff.** Record the changed files, evidence, untested paths and the next decision. For a human-prepared PR, include the ticket key, observed behavior, test commands and any migration or device notes. Human reviewers follow [CODEOWNERS](../.github/CODEOWNERS) and the active repository settings.

## Switch assistants

Use this when moving from Codex to Claude Code or back. A fresh session can see files available in its own checkout. Conversation history, private memories and credentials stay with their respective tools. Keep durable public decisions with the relevant code and tests. Keep temporary plans outside the shared history.

### End the writing session

Ask the current assistant to complete its file writes, record actual evidence and pause editing. The following prompt works in either client. Replace `EXAM-123` with the current key or a descriptive local task name.

```text
Write a handoff for EXAM-123 using contributing/handoff.md.
Create .local/handoffs/EXAM-123.md if needed. If it already exists, read it and
preserve relevant prior decisions. Include the ticket summary, acceptance criteria,
files I should inspect, decisions, commands and observed results, work still open,
any running services and the next action. Remove sensitive details. Stop editing
the implementation once you have handed it over.
```

For a manual first copy in a macOS or Linux shell, run the following in the checkout. The copy command preserves an existing note.

```sh
mkdir -p .local/handoffs
if [ ! -e .local/handoffs/EXAM-123.md ]
then
  cp -n contributing/handoff.md .local/handoffs/EXAM-123.md
fi
```

The existing [.gitignore](../.gitignore) covers `.local/`. Keep the working note out of `docs/`, which can be published. Another checkout or computer needs the sanitized note and the corresponding code changes through an approved transfer.

### Resume in the other client

Open the same exam portal folder and start the new session. In a terminal where Claude Code is installed, run `claude`. To return to Codex, use the desktop app or run `codex` if its CLI is installed.

```text
Read AGENTS.md and .local/handoffs/EXAM-123.md. Compare the note with the actual
files and supplied acceptance criteria. Point out any stale assumption. Continue
from the first unfinished step, preserve existing work and run the relevant checks.
Refresh the handoff with what you actually verified. Leave Git commands to me.
```

For a second opinion on a change, replace the continuation request with “Review only. Use the review checklist in contributing/agent-guide.md and report findings with paths and evidence.” Give the reviewer the relevant patch if you need a before-and-after comparison.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| The assistant describes a different project | Open the folder with the exam portal root package. Start a fresh session and confirm the instruction file, working directory and any overrides. |
| A project agent is unavailable | Check the client supports project agents and can see `.codex/agents/`. Use the role prompt directly while checking local configuration. |
| The API reports `EADDRINUSE` on port 4177 | On macOS inspect `lsof -nP -iTCP:4177 -sTCP:LISTEN`. Reuse the intended service. For a suspended API in your own terminal use `jobs`, bring the correct job to the foreground and stop it with Ctrl+C. |
| Expo starts but the device cannot sign in | Check the API terminal, platform-specific host and simulator networking. A Metro QR code connects to the bundler. The student API has its own host and port. |
| Database connection refused or a missing migration ledger | Confirm Docker is running and the expected local project is healthy. Use `npm run db:start` and `npm run db:refresh`. Check port 56322 against [the local config](../supabase/config.jsonc). |
| Migration order or checksum error | Inspect the existing history and coordinate the correct checkout or next SQL filename with the maintainer. Keep the ledger intact. |
| API works but browser edits do not appear on the device | Browser prototypes have separate storage. Use the student API or an emulator to check persisted exam work. |

If a command fails, preserve the first relevant error with secrets removed. Record what was attempted and any checks that could still run. Hand the human only the specific remaining action or decision.
