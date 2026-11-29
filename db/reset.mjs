import { localPool } from './store.mjs';
import { migrate } from './migrate.mjs';

if (process.argv.length !== 3 || process.argv[2] !== '--confirm-local-reset') {
  console.error('This deletes local exam attempts, answers and results. Stop the API first.');
  console.error('To confirm: npm run reset -- --confirm-local-reset');
  process.exitCode = 1;
} else {
  const pool = localPool();
  try {
    const applied = await migrate(pool, undefined, { reset: true });
    console.log('Local exam data reset. Applied: ' + applied.join(', '));
  } finally { await pool.end(); }
}
