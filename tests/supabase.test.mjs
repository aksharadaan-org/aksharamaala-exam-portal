import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, cp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { localPool } from '../db/store.mjs';
import { migrate } from '../db/migrate.mjs';
import { testDatabase, nextMigration } from './database.mjs';

test('local Supabase exposes neither exam data nor migration history to Data API roles', async t => {
  const pool = localPool();
  t.after(() => pool.end());
  const config = JSON.parse(await readFile(new URL('../supabase/config.jsonc', import.meta.url), 'utf8'));
  assert.ok(!config.api.schemas.includes('exam'));
  assert.equal(config.api.auto_expose_new_tables, false);
  assert.equal(config.db.major_version, 17);
  for (const role of ['anon', 'authenticated', 'service_role']) {
    const {rows} = await pool.query("SELECT has_schema_privilege($1, 'exam', 'USAGE') AS exam, has_table_privilege($1, 'public.exam_migrations', 'SELECT') AS ledger", [role]);
    assert.deepEqual(rows[0], {exam:false, ledger:false}, role);
  }
});

test('reset rebuilds only exam records; a failed rebuild preserves the original data', async t => {
  const pool = await testDatabase(t);
  await pool.query('CREATE TABLE public.reset_sentinel(id int); INSERT INTO public.reset_sentinel VALUES (1)');
  await pool.query("INSERT INTO exam.attempts(id,student,stage) VALUES ('keep-on-error','demo-a',0)");
  const dir = await mkdtemp(join(tmpdir(), 'exam-reset-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  await cp(new URL('../db/migrations/', import.meta.url), dir, {recursive:true});
  await writeFile(join(dir, await nextMigration(dir, 'bad')), 'SELECT 1/0;');
  await assert.rejects(migrate(pool, pathToFileURL(dir+'/'), {reset:true}), /division by zero/);
  assert.equal((await pool.query('SELECT * FROM exam.attempts')).rowCount, 1);
  await migrate(pool, undefined, {reset:true});
  assert.equal((await pool.query('SELECT * FROM exam.attempts')).rowCount, 0);
  assert.equal((await pool.query('SELECT * FROM exam.qualities')).rowCount, 24);
  assert.equal((await pool.query('SELECT * FROM public.reset_sentinel')).rowCount, 1);
  assert.deepEqual(await migrate(pool), []);
});
