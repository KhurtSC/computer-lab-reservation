// Accounts and login sessions. The browser keeps a random token in a cookie,
// and the store keeps only a hash of that token.
import { createHmac, randomBytes } from 'node:crypto';
import * as memoryStore from '../db/accountStore.js';
import { requireEnv } from '../utils/env.js';
import { HttpError } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/passwords.js';
import { validateLogin, validateRegistration } from './accountRules.js';

export const SESSION_MS = 8 * 60 * 60 * 1000; // 8 hours

let store = memoryStore;

// src/server.js calls this to switch from memory to PostgreSQL.
export function setAccountStore(newStore) {
  store = newStore;
}

function hashToken(token) {
  return createHmac('sha256', requireEnv('SESSION_SECRET')).update(token).digest('hex');
}

export async function register(input) {
  const { password, ...account } = validateRegistration(input);
  return store.createUser({ ...account, passwordHash: await hashPassword(password) });
}

export async function checkLogin(input) {
  const { username, password } = validateLogin(input);
  const user = await store.findUserByUsername(username);
  // The same message for both cases, so it does not reveal which usernames exist.
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, 'Wrong username or password');
  }
  return user;
}

// Returns the token for the cookie. Tests pass their own "now".
export async function startSession(userId, now = new Date()) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(now.getTime() + SESSION_MS);
  await store.createSession({ tokenHash: hashToken(token), userId, expiresAt });
  return token;
}

export async function findSessionUser(token) {
  return store.findSessionUser(hashToken(token));
}

export async function endSession(token) {
  await store.deleteSession(hashToken(token));
}
