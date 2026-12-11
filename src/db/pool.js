// The shared database connection. Only server.js and seed.js import this,
// so the tests never touch the real database. DATABASE_URL chooses the database:
//   sqlite:data/lab.db   a file on this computer
//   postgresql://...     Render PostgreSQL, for the live site
import pg from 'pg';
import { requireEnv } from '../utils/env.js';

const SQLITE = 'sqlite:';
const url = requireEnv('DATABASE_URL');

export const usesSqlite = url.startsWith(SQLITE);

function createPostgresPool() {
  const postgres = new pg.Pool({ connectionString: url });
  // The database can close idle connections, such as when Render restarts it.
  // Without this listener, that would stop the server.
  postgres.on('error', (error) => {
    console.error('Idle database connection closed:', error.message);
  });
  return postgres;
}

async function openSqlite() {
  // Loaded only when needed, because the live site does not use it.
  const { createSqlitePool } = await import('./sqlitePool.js');
  return createSqlitePool(url.slice(SQLITE.length));
}

export const pool = usesSqlite ? await openSqlite() : createPostgresPool();
