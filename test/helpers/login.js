// Gives API tests the computers and logged-in users they need, in a database in memory.
import { db } from '../../src/db/database.js';
import { addComputers } from '../../src/db/seedData.js';
import { startSession } from '../../src/services/sessions.js';

addComputers();

const cookies = new Map(); // user id -> promise of the cookie, so each user is made once

async function makeUser(id, role) {
  db.prepare(
    "INSERT INTO users (id, username, full_name, password_hash, role) VALUES (?, ?, ?, '', ?)"
  ).run(id, `user${id}`, `User ${id}`, role);
  return `session=${await startSession(id)}`;
}

// Returns the Cookie header to send.
export function loginAs(id, role) {
  if (!cookies.has(id)) cookies.set(id, makeUser(id, role));
  return cookies.get(id);
}
