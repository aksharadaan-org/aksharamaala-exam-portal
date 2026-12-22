import assert from 'node:assert/strict';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { createApi } from '../api/server.mjs';
import { migrate } from '../db/migrate.mjs';
import { withStudent } from '../db/store.mjs';
import { testDatabase } from './database.mjs';

const frozen = { code: '23514', constraint: 'submitted_attempt_immutable' };

async function seedAttempts(db) {
  await db.query(`
    INSERT INTO exam.attempts (id, student, stage)
      VALUES ('finished', 'demo-a', 0), ('draft', 'demo-a', 1);
    INSERT INTO exam.items (attempt, question, choice)
      VALUES ('finished', 'd1q1-v1', 0), ('draft', 'd2q2-v1', 1);
    INSERT INTO exam.scores (attempt, quality, earned, possible)
      VALUES ('finished', 'd1q1', 1, 1);
    UPDATE exam.attempts SET submitted = '2026-01-01T00:00:00Z' WHERE id = 'finished';
  `);
}

function studentWrite(db, sql, student = 'demo-a') {
  return withStudent(db, student, true, client => client.query(sql));
}

test('0004 preserves existing results, protects them immediately and keeps drafts writable', async t => {
  const db = await testDatabase(t, false);
  const dir = await mkdtemp(join(tmpdir(), 'exam-upgrade-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const source = pathToFileURL(dir + '/');
  const copy = name => copyFile(new URL('../db/migrations/' + name, import.meta.url), new URL(name, source));
  for (const name of ['0001_schema.sql', '0002_fixtures.sql', '0003_access.sql']) {
    await copy(name);
  }
  await migrate(db, source);
  await seedAttempts(db);
  const snapshot = `SELECT a.id, a.submitted, i.question, i.choice, s.quality, s.earned, s.possible
    FROM exam.attempts a JOIN exam.items i ON i.attempt = a.id
    LEFT JOIN exam.scores s ON s.attempt = a.id ORDER BY a.id`;
  const before = await db.query(snapshot);

  const migration = '0004_lock_submitted_attempts.sql';
  await copy(migration);
  assert.deepEqual(await migrate(db, source), [migration]);
  assert.deepEqual(await migrate(db, source), []);
  assert.deepEqual((await db.query(snapshot)).rows, before.rows);
  await assert.rejects(studentWrite(db, "UPDATE items SET choice = 1 WHERE attempt = 'finished'"), frozen);
  const saved = await studentWrite(db, "UPDATE items SET choice = 0 WHERE attempt = 'draft' RETURNING choice");
  assert.deepEqual(saved.rows, [{ choice: 0 }]);
});

test('runtime cannot reopen, retimestamp or append to a submission, and isolation still applies', async t => {
  const db = await testDatabase(t);
  await seedAttempts(db);
  for (const sql of [
    "UPDATE attempts SET submitted = NULL WHERE id = 'finished'",
    "UPDATE attempts SET submitted = now() WHERE id = 'finished'",
    "UPDATE items SET choice = NULL WHERE attempt = 'finished'",
    "INSERT INTO items VALUES ('finished', 'd1q2-v1', 1)",
    "INSERT INTO scores VALUES ('finished', 'd1q2', 0, 1)"
  ]) {
    await assert.rejects(studentWrite(db, sql), frozen, sql);
  }

  const foreign = await studentWrite(db, "UPDATE items SET choice = 1 WHERE attempt = 'finished'", 'demo-b');
  assert.equal(foreign.rowCount, 0);
  await assert.rejects(studentWrite(db, "INSERT INTO items VALUES ('finished', 'd1q2-v1', 0)", 'demo-b'),
    { code: '42501' });

  // A failed late edit must roll back earlier writes in the same transaction.
  await assert.rejects(withStudent(db, 'demo-a', true, async client => {
    await client.query("UPDATE items SET choice = 0 WHERE attempt = 'draft'");
    await client.query("UPDATE items SET choice = 1 WHERE attempt = 'finished'");
  }), frozen);
  const answers = await db.query('SELECT attempt, choice FROM exam.items ORDER BY attempt');
  assert.deepEqual(answers.rows, [{ attempt: 'draft', choice: 1 }, { attempt: 'finished', choice: 0 }]);
});

test('database guards also reject privileged score edits and moving rows across attempts', async t => {
  const db = await testDatabase(t);
  await seedAttempts(db);
  await db.query("INSERT INTO exam.scores VALUES ('draft', 'd2q2', 0, 1)");
  for (const sql of [
    "UPDATE exam.scores SET earned = 0 WHERE attempt = 'finished'",
    "UPDATE exam.items SET attempt = 'draft' WHERE attempt = 'finished'",
    "UPDATE exam.items SET attempt = 'finished' WHERE attempt = 'draft'",
    "UPDATE exam.scores SET attempt = 'draft' WHERE attempt = 'finished'",
    "UPDATE exam.scores SET attempt = 'finished' WHERE attempt = 'draft'"
  ]) {
    await assert.rejects(db.query(sql), frozen, sql);
  }
});

test('administrators can delete a submitted attempt but the student runtime cannot', async t => {
  const db = await testDatabase(t);
  await seedAttempts(db);
  for (const table of ['scores', 'items', 'attempts']) {
    await assert.rejects(studentWrite(db, 'DELETE FROM ' + table), { code: '42501' }, table);
  }
  await db.query(`
    DELETE FROM exam.scores WHERE attempt = 'finished';
    DELETE FROM exam.items WHERE attempt = 'finished';
    DELETE FROM exam.attempts WHERE id = 'finished';
  `);
  assert.deepEqual((await db.query('SELECT id FROM exam.attempts')).rows, [{ id: 'draft' }]);
  assert.equal((await db.query('SELECT * FROM exam.items')).rowCount, 1);
});

// Hold a direct SQL write open until PostgreSQL confirms the other transaction
// is waiting for this one. The first writer deliberately bypasses the API's
// learner advisory lock so these tests exercise the database row locks.
async function commitWhileWaiting(db, sql, startSecond) {
  const first = await db.connect();
  try {
    await first.query('BEGIN');
    await first.query(sql);
    const second = startSecond();
    const deadline = Date.now() + 5000;
    while (true) {
      const { rows } = await db.query(`
        SELECT EXISTS (
          SELECT FROM pg_stat_activity
          WHERE datname = current_database() AND $1 = ANY(pg_blocking_pids(pid))
        ) AS waiting
      `, [first.processID]);
      if (rows[0].waiting) break;
      assert.ok(Date.now() < deadline, 'the second writer should wait for the first');
      await delay(10);
    }
    await first.query('COMMIT');
    return await second;
  } catch (error) {
    await first.query('ROLLBACK');
    throw error;
  } finally {
    first.release();
  }
}

test('a direct answer save waiting behind submission sees the committed lock', async t => {
  const db = await testDatabase(t);
  await seedAttempts(db);
  await commitWhileWaiting(db, `
    INSERT INTO exam.scores VALUES ('draft', 'd2q2', 0, 1);
    UPDATE exam.attempts SET submitted = now() WHERE id = 'draft'
  `, () => assert.rejects(studentWrite(db, "UPDATE items SET choice = 0 WHERE attempt = 'draft'"), frozen));
  const { rows } = await db.query("SELECT choice FROM exam.items WHERE attempt = 'draft'");
  assert.equal(rows[0].choice, 1);
});

test('HTTP submission waits for a pending save and scores the last committed answer exactly once', async t => {
  const db = await testDatabase(t);
  await seedAttempts(db);
  const api = createApi(db);
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => api.close(resolve)));
  const base = 'http://127.0.0.1:' + api.address().port + '/v1/';
  async function post(path, body, token) {
    const response = await fetch(base + path, {
      method: 'POST',
      headers: token ? { Authorization: 'Bearer ' + token } : {},
      body: JSON.stringify(body)
    });
    assert.equal(response.status, 200, path);
    return response.json();
  }
  const { challenge } = await post('challenges', { handle: 'demo-a' });
  const { token } = await post('sessions', { challenge, code: '246810' });
  const submit = () => post('attempts/draft/submit', {}, token);
  const result = await commitWhileWaiting(db,
    "UPDATE exam.items SET choice = 0 WHERE attempt = 'draft'", submit);
  assert.deepEqual(result, { id: 'draft', scores: [{ quality: 'd2q2', earned: 1, possible: 1 }] });
  assert.deepEqual(await submit(), result);
  const { rows } = await db.query("SELECT choice FROM exam.items WHERE attempt = 'draft'");
  assert.equal(rows[0].choice, 0);
});
