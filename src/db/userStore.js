import { HttpError } from '../utils/errors.js';
import { db } from './database.js';

const UNIQUE_FAILED = 2067; // SQLite's error number when a UNIQUE rule refuses a row

export async function createUser({ username, fullName, passwordHash, role }) {
  try {
    return db
      .prepare(
        `INSERT INTO users (username, full_name, password_hash, role)
         VALUES (?, ?, ?, ?)
         RETURNING id, username, full_name AS "fullName", role`
      )
      .get(username, fullName, passwordHash, role);
  } catch (error) {
    if (error.errcode === UNIQUE_FAILED) {
      throw new HttpError(409, 'That username is already taken');
    }
    throw error;
  }
}

export async function findByUsername(username) {
  return db
    .prepare(
      `SELECT id, username, full_name AS "fullName", role,
              password_hash AS "passwordHash"
       FROM users WHERE username = ?`
    )
    .get(username);
}

// Dates are saved as ISO text, so comparing the text also compares the time.
const now = () => new Date().toISOString();

export async function createSession({ tokenHash, userId, expiresAt }) {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now()); // tidy up
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(tokenHash, userId, expiresAt.toISOString());
}

export async function findSessionUser(tokenHash) {
  return db
    .prepare(
      `SELECT u.id, u.username, u.full_name AS "fullName", u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .get(tokenHash, now());
}

export async function deleteSession(tokenHash) {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}
