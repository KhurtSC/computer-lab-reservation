// In-memory accounts and sessions, used by the tests.
// accountStore.pg.js has the same functions for PostgreSQL.
import { HttpError } from '../utils/errors.js';

const users = [];
const sessions = new Map(); // tokenHash -> { userId, expiresAt }

export async function createUser({ fullName, username, passwordHash, role }) {
  if (users.some((user) => user.username === username)) {
    throw new HttpError(409, 'That username is already taken');
  }
  const user = { id: users.length + 1, fullName, username, passwordHash, role };
  users.push(user);
  return user;
}

export async function findUserByUsername(username) {
  return users.find((user) => user.username === username);
}

export async function createSession({ tokenHash, userId, expiresAt }) {
  sessions.set(tokenHash, { userId, expiresAt });
}

// Returns the user who owns the session, unless it has expired.
export async function findSessionUser(tokenHash) {
  const session = sessions.get(tokenHash);
  if (!session || session.expiresAt <= new Date()) return undefined;
  return users.find((user) => user.id === session.userId);
}

export async function deleteSession(tokenHash) {
  sessions.delete(tokenHash);
}
