// One shared pool of database connections. Only server.js and seed.js import this,
// so the tests never touch the real database.
import pg from 'pg';
import { requireEnv } from '../utils/env.js';

export const pool = new pg.Pool({ connectionString: requireEnv('DATABASE_URL') });

// Neon closes idle connections. Without this listener, that would stop the server.
pool.on('error', (error) => {
  console.error('Idle database connection closed:', error.message);
});
