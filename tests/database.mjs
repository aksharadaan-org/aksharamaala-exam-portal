import { randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { migrate } from '../db/migrate.mjs';
import { localPool } from '../db/store.mjs';

// Name the migration that would follow those already in a copied directory.
export async function nextMigration(directory, label) {
  const count = (await readdir(directory)).filter(name => name.endsWith('.sql')).length;
  return String(count + 1).padStart(4, '0') + '_' + label + '.sql';
}

// A fresh test database keeps the developer's running sandbox intact.
export async function testDatabase(t, initialize = true) {
  const admin = localPool();
  const name = 'exam_test_' + randomUUID().replaceAll('-','');
  await admin.query('CREATE DATABASE '+name+' TEMPLATE template0');
  const pool = localPool(name);
  t.after(async () => {
    await pool.end();
    try { await admin.query('DROP DATABASE '+name); }
    finally { await admin.end(); }
  });
  if (initialize) await migrate(pool);
  return pool;
}
