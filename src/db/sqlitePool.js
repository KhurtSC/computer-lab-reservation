// Makes a SQLite file work like the pg pool, so the same stores can use either one.
// SQLite is built into Node.js: no package, account or database server is needed.
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// SQLite error numbers -> the PostgreSQL codes that the stores look for.
const PG_CODES = {
  2067: '23505', // a UNIQUE rule
  787: '23503', // a row it points to does not exist
  1811: '23P01', // a trigger in sqlite.sql refused an overlapping reservation
};

// SQLite has no date or boolean values, so they are saved as text and 0 or 1.
function toSqlite(value) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'boolean') return Number(value);
  return value;
}

// file is a path like 'data/lab.db', or ':memory:' for a temporary one in the tests.
export function createSqlitePool(file) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);

  // PostgreSQL functions used by the stores. Dates are already text here,
  // so to_char has nothing to change.
  db.function('now', () => new Date().toISOString());
  db.function('to_char', (text, format) => text);
  db.exec(readFileSync(new URL('sqlite.sql', import.meta.url), 'utf8'));

  async function query(sql, values = []) {
    // The first value belongs to $1, the second to $2, and so on.
    const named = Object.fromEntries(
      values.map((value, index) => [`$${index + 1}`, toSqlite(value)])
    );
    try {
      const statement = db.prepare(sql);
      const rows = statement.all(named);
      const booleans = statement.columns().filter((column) => column.type === 'BOOLEAN');
      for (const row of rows) {
        for (const { name } of booleans) row[name] = row[name] === 1;
      }
      return { rows };
    } catch (error) {
      const code = PG_CODES[error.errcode];
      if (!code) throw error;
      // In PostgreSQL, DO NOTHING also skips rows that overlap.
      if (code === '23P01' && sql.includes('ON CONFLICT DO NOTHING')) return { rows: [] };
      throw Object.assign(error, { code, constraint: error.message });
    }
  }

  return { query, end: async () => db.close() };
}
