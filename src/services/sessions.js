// A session connects a random token in the browser's cookie to a user.
import { createHash, randomBytes } from 'node:crypto';
import * as users from '../db/userStore.js';

export const SESSION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Only the hash is stored, so a copy of the database cannot be used to log in.
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

// Returns the token to put in the cookie.
export async function startSession(userId) {
  const token = randomBytes(32).toString('hex');
  await users.createSession({
    tokenHash: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_MS),
  });
  return token;
}

// Returns { id, username, fullName, role }, or undefined if it expired.
export function findSessionUser(token) {
  return users.findSessionUser(hashToken(token));
}

export function endSession(token) {
  return users.deleteSession(hashToken(token));
}
