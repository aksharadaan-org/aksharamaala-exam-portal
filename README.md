# Aksharamaala Exam Portal

Students choose qualities to practise, complete a baseline exam and track their progress through four practice stages. This starter uses fictional learners and questions.

[Try the student preview](https://aksharadaan-org.github.io/aksharamaala-exam-portal/student.html#phone) · [Run locally](#first-run) · [Contribute a change](#from-a-jira-story-to-main) · [Open the guide](https://aksharadaan-org.github.io/aksharamaala-exam-portal/)

## Mobile preview

These wireframes show the planned student experience. The [Expo starter](mobile/App.tsx) currently checks mock sign-in. The [browser walkthrough](https://aksharadaan-org.github.io/aksharamaala-exam-portal/student.html) simulates the full journey and keeps its data in your browser.

<p align="center">
  <a href="docs/images/stages.svg"><img src="docs/images/stages.svg" width="31%" alt="Start Baseline with two questions. Practice stages 1 to 4 are locked."></a>
  <a href="docs/images/question.svg"><img src="docs/images/question.svg" width="31%" alt="Question 1 of 2. The learner selects Listen first before saving."></a>
  <a href="docs/images/result.svg"><img src="docs/images/result.svg" width="31%" alt="Submitted baseline result. Both selected qualities earned one point each."></a>
</p>

**Try a two-question exam.** Open **Exam tile**, use `demo-a` and enter `246810`. Save the sample profile, select `d1q1`, open **Dimension 2** and select `d2q2`, then save your choices. Pick **Listen first** for both questions. Review and submit to see **2 / 2**. Return to **Stages** to see Practice 1 unlock.

## How the app works

The phone app talks only to the student API. The API checks who is signed in, applies the exam rules and calculates scores.

```mermaid
flowchart TD
    student["Student"] -->|Taps and answers| app["Phone app<br/>Expo and React Native"]
    app -->|"Request + session token"| api["Student API<br/>Node.js on port 4177"]
    api -->|"Saved, result or error"| app
    api -->|"Student-scoped SQL"| db["PostgreSQL 17<br/>Local Supabase in Docker"]
    db -->|"Questions and records"| api

    classDef start fill:#dbeafe,stroke:#93b4de,color:#1e3a8a
    classDef step fill:#eef1f5,stroke:#a4acb5,color:#202830
    classDef success fill:#dcfce7,stroke:#89c9a2,color:#166534
    class student start
    class app,api step
    class db success
```

For example, when a student saves an answer, the API checks that the attempt belongs to them and is still open, then stores the choice. The app should show **Saved** only after the API confirms it. After submission, the database refuses changes to the answers and scores.

The API and database work today. The phone app currently covers only the sign-in check, and the exam screens still need to be built.

## From a Jira story to main

Start with the acceptance criteria in your Jira story. For example, if the story asks you to handle a failed save, show that the answer stays selected and that retrying saves it once.

```mermaid
flowchart TD
    story["Intern picks up a Jira story"] --> branch["Update main and create a feature branch"]
    branch --> build["Implement the change and run npm run verify"]
    build --> pr["Push the branch and open a pull request"]
    pr --> ci["GitHub Actions runs the affected checks"]
    ci -->|Failed| fix["Fix the issue, test and push to the same branch"]
    fix --> ci
    ci -->|Passed| review["Akankshg-ByteWizard or aksharadaan-dev reviews"]
    review -->|Changes requested| fix
    review -->|Approved| ready["Resolve comments and check the branch is current"]
    ready -->|Behind main| update["Update the branch and rerun checks"]
    update --> ci
    ready -->|Ready| merge["Intern clicks Squash and merge"]
    merge --> done["Main is updated"]
    done --> finish["Link the merged PR in Jira and update the story"]

    classDef start fill:#dbeafe,stroke:#93b4de,color:#1e3a8a
    classDef step fill:#eef1f5,stroke:#a4acb5,color:#202830
    classDef owner fill:#fef3c7,stroke:#dbb555,color:#92400e
    classDef success fill:#dcfce7,stroke:#89c9a2,color:#166534
    class story start
    class branch,build,pr,ci,fix,ready,update step
    class review owner
    class merge,done,finish success
```

- **Open one pull request (PR) per change.** Include the Jira key in the title, the behavior you tested and any checks you skipped. Attach a screenshot for a visible change using fictional data.
- **Keep the PR open while you fix it.** Push corrections to the same branch. If GitHub dismisses a stale approval, ask a [code owner](.github/CODEOWNERS) to review the updated change.
- **Merge your own approved PR.** Wait for the required checks, including **Exam portal CI result**, and resolve review conversations. After the merge, teammates can [refresh their local setup](#receive-a-teammates-merged-change).

## First run

Install Node.js 22.13 or later on the 22 line and start Docker Desktop. The local Node API connects to PostgreSQL 17 in Supabase running in Docker. You can run everything without a Supabase cloud account or access to UAT or production.

Open a terminal in the repository root. The first Supabase start downloads Docker images and can take several minutes.

```sh
npm ci
npm --prefix mobile ci
npm run db:start
npm run db:refresh
npm run verify
npm start
```

Leave the API running. Open a second terminal in the repository root and start Expo.

```sh
npm --prefix mobile start
```

Open an iOS simulator or Android emulator and tap **Check mock sign-in**. With fresh demo data, you should see **Connected as Learner A**. A physical phone needs separate API networking configuration because the API binds to your computer's loopback address.

To read the guide offline, open [docs/index.html](docs/index.html) in a browser or serve `docs/` with a static file server.

## Working with Codex or Claude Code

Open this repository as your project folder. Both assistants use the [shared project instructions](AGENTS.md). You can read the [assistant guide](contributing/agent-guide.md) and copy the [handoff template](contributing/handoff.md) into `.local/handoffs/` for your own work. Only the [two maintainers](.github/CODEOWNERS) may change the instructions, agent configuration, guide or template. Send suggested corrections to them and keep local notes out of pull requests.

## What runs where

| Part | Local address or setting |
| --- | --- |
| Student API | `http://127.0.0.1:4177/v1` |
| Supabase Studio | `http://127.0.0.1:56323` |
| Supabase gateway | `http://127.0.0.1:56321` (not the student API) |
| PostgreSQL | `127.0.0.1:56322` |
| Database / schema | `postgres` / `exam` |
| Local database user / password | `postgres` / `postgres` — disposable development credentials |
| Docker project | `aksharamaala-exam-portal` |
| Configuration | `supabase/config.jsonc` |

The CLI is pinned in package-lock.json and installed by npm ci. Supabase runs PostgreSQL, the Data API, and Studio. Auth, Storage, Realtime, Edge Runtime, mail testing, and analytics are disabled until the app needs them. Docker publishes these development ports on all host interfaces by default. Keep access limited with your computer/network firewall; do not expose them to the internet. Studio is an administrator tool: use the student API to test student permissions.

The Node API uses `pg` and keeps the existing HTTP contract. Demo handles `demo-a` and `demo-b` use code `246810`; sessions expire after an hour or on API restart. This is mock sign-in, not Supabase Auth. Per-request transactions assume `exam_runtime` and set the verified learner ID for row-level policies. The `exam` schema is not exposed through the Supabase Data API. No database password or Supabase service key belongs in the mobile app.

## Everyday commands

```sh
npm run db:start
npm run db:refresh
npm run verify
npm start
```

`npm run db:stop` pauses this Supabase project and preserves local data. `npm run db:status` prints local addresses and development keys; do not paste that output into shared issues. `npm run db:shell` opens psql in the exam project's container. In Studio choose the `exam` schema in Table Editor, or run SQL in SQL Editor:

```sql
SHOW server_version;
SELECT name FROM public.exam_migrations ORDER BY name;
SELECT count(*) FROM exam.qualities;
```

Expect PostgreSQL 17, migrations `0001` to `0004` in order, and 24 qualities.

## Receive a teammate's merged change

Stop the API with Ctrl+C. Update your branch through your normal Git workflow. Then run `npm ci`, `npm --prefix mobile ci`, `npm run db:start`, `npm run db:refresh`, and `npm run verify`. Restart the API.

From a **clean main branch with origin configured**, `npm run sync` performs Git fetch and fast-forward, installs changed root/mobile lockfiles, starts local Supabase, and applies pending migrations. Run it yourself only when you intend to update Git. It refuses a dirty checkout or diverged main. All checkouts with this project ID share the same local database; an older branch missing applied migrations will be rejected.

## Change the database

Add the next numbered SQL file under `db/migrations/`, for example `NNNN_feedback.sql` with the next number filled in. Never modify a merged migration. Use `exam.` table names, stable fictional IDs, and additive upgrades that preserve existing attempts. Add an upgrade test, refresh twice, and run verification before opening a pull request.

There is **one application migration system**: `db/migrate.mjs` records filename/checksum pairs in `public.exam_migrations`. Supabase's own application migration and seed runners are disabled. Do not put exam SQL in `supabase/migrations`, run `supabase db reset`, or use cloud login/link/push commands for this starter. `npm run db:refresh` checks PostgreSQL 17, filename order and hashes, and applies pending SQL in one locked transaction. A failed batch rolls back.

## Reset only when your local exam records can be discarded

Stop the API first. This command erases local exam students, attempts, answers, and results, then recreates fictional fixtures:

```sh
npm run reset -- --confirm-local-reset
```

Reset is transactional: a failed rebuild restores the previous exam data. Other schemas and other Supabase projects are not reset. Normal refresh and stop do not erase exam records.

## Moving from the old standalone Docker database

The old database at port 55432 and volume `aksharamaala-exam-portal_exam_data` are separate. This setup starts with fresh fictional fixtures in Supabase; it does not copy old attempts automatically. `db/legacy-compose.yaml` is kept only for inspecting or backing up the old sandbox. See the guide's **Run and update locally** page for explicit old-data backup and restore steps. Never import an export of real students.

## Continuous integration

`.github/workflows/check.yml` checks changed paths on each pull request and push to `main`. API, database, tests, contracts, Supabase configuration, or root dependency changes run the PostgreSQL integration job; mobile or contract changes run mobile TypeScript. A manual workflow run checks both. The stable **Exam portal CI result** job succeeds only when every selected check succeeds, so it can be required by branch protection even for a docs-only pull request. The database job starts a fresh local Supabase stack, applies migrations twice, tests the API, and removes only the runner's disposable Supabase volumes. No cloud secrets are required. Passing CI is not a mobile release or device test.

This starter has no Supabase Edge Functions or Storage buckets. The existing platform's private bucket belongs to that platform and is not created or deployed from this repository. If the exam app later needs its own Edge Functions or private files, first add local implementations, access rules, migrations, and tests. Add a separate deployment workflow only after an exam-specific environment and its permissions have been agreed; CI should not deploy this starter to the platform's UAT or production project.

The tests cover the student journey, stage windows, repeated submission, locked results after submission, migration upgrades and rollback, student row isolation, Data API access boundaries, and scoped reset rollback. Test databases are temporary; normal local attempts remain in `postgres`.
