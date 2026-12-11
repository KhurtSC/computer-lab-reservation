// npm run seed: creates the tables and adds the sample data. Safe to run again.
import { readFile } from 'node:fs/promises';
import { requireEnv } from '../utils/env.js';
import { MIN_PASSWORD } from '../services/accountRules.js';
import { sampleComputers } from './computerStore.js';
import { pool, usesSqlite } from './pool.js';
import { seedAccounts } from './seedAccounts.js';
import { seedIssues } from './seedIssues.js';
import { seedReservations } from './seedReservations.js';

// For PostgreSQL, in this order. A SQLite file gets its tables when it is opened.
const TABLE_FILES = usesSqlite ? [] : ['schema.sql', 'reservations.sql', 'issues.sql'];

async function seedComputers() {
  for (const { id, name } of sampleComputers) {
    await pool.query(
      'INSERT INTO computers (id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [id, name]
    );
  }
}

try {
  const password = requireEnv('SEED_PASSWORD');
  if (password.length < MIN_PASSWORD) {
    throw new Error(`SEED_PASSWORD needs at least ${MIN_PASSWORD} characters`);
  }

  for (const file of TABLE_FILES) {
    await pool.query(await readFile(new URL(file, import.meta.url), 'utf8'));
  }
  await seedAccounts(pool, password);
  await seedComputers();
  await seedReservations(pool);
  await seedIssues(pool);

  for (const table of ['users', 'computers', 'reservations', 'issues']) {
    const { rows } = await pool.query(`SELECT count(*) AS total FROM ${table}`);
    console.log(`${table}: ${rows[0].total}`);
  }
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
