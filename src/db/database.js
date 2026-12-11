// The one SQLite database. SQLite is built into Node.js, so there is nothing to install.
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SQL_FILES = ['schema.sql', 'reservations.sql'];

export let db;

// Opens the file, or creates it, and makes sure the tables exist.
export function openDatabase(file) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  for (const name of SQL_FILES) {
    db.exec(readFileSync(path.join(import.meta.dirname, name), 'utf8'));
  }
}

// Start with an empty database in memory, so the tests never touch the real file.
// src/server.js and src/db/seed.js open the real one.
openDatabase(':memory:');
