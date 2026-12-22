# Aksharamaala Exam Portal

A standalone student exam starter with fictional data. Expo calls a local Node API; the API reads and writes PostgreSQL 17 inside **local Supabase running in Docker**. Supabase Studio lets contributors inspect their own records. No Supabase cloud account, production credentials, or UAT database is needed.

## Working with Codex or Claude Code

Open this repository as your project folder. Both assistants use the [shared project instructions](AGENTS.md). You can read the [assistant guide](contributing/agent-guide.md) and copy the [handoff template](contributing/handoff.md) into `.local/handoffs/` for your own work. Only the [two maintainers](.github/CODEOWNERS) may change the instructions, agent configuration, guide or template. Send suggested corrections to them and keep local notes out of pull requests.

## First run

Install Node 22 and Docker Desktop. Start Docker Desktop. Open a terminal in this repository's root folder. The first Supabase start downloads Docker images and can take several minutes.

```sh
npm ci
npm --prefix mobile ci
npm run db:start
npm run db:refresh
npm run verify
npm start
```

Keep the API terminal open. In another terminal at the repository root:

```sh
npm --prefix mobile start
```

Use an iOS simulator or an Android emulator with its SDK installed. The current mobile starter checks the API connection; complete student screens are designs in the guide. A physical phone needs separate API networking configuration because the API binds to your computer's loopback address.

Open the local guide by serving `docs/` with any static file server, or open `docs/index.html`. The browser previews use browser storage and do not contact Supabase.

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
