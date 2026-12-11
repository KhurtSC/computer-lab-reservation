import { db } from './database.js';

export async function listComputers() {
  return db.prepare('SELECT id, name FROM computers ORDER BY id').all();
}
