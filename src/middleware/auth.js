import { findSessionUser } from '../services/accountService.js';
import { HttpError } from '../utils/errors.js';

export const SESSION_COOKIE = 'session';

// For the tests only: src/server.js turns it off, so it never works on a running site.
// Remove it once the Part B and Part C tests log in with a session.
export function fakeUser(req, res, next) {
  if (process.env.FAKE_LOGIN === 'true' && req.get('x-user-id')) {
    req.user = { id: Number(req.get('x-user-id')), role: req.get('x-role') };
  }
  next();
}

// Finds the session token in a header like "theme=dark; session=abc123".
export function readSessionToken(req) {
  const cookies = (req.get('cookie') ?? '').split(';').map((item) => item.trim());
  const prefix = `${SESSION_COOKIE}=`;
  return cookies.find((item) => item.startsWith(prefix))?.slice(prefix.length);
}

// Sets req.user = { id, role, fullName, username } when the request has a valid session.
export async function loadUser(req, res, next) {
  const token = readSessionToken(req);
  const user = token && (await findSessionUser(token));
  if (user) {
    const { id, role, fullName, username } = user;
    req.user = { id, role, fullName, username };
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) throw new HttpError(401, 'Please log in');
    if (!roles.includes(req.user.role)) throw new HttpError(403, 'Not allowed');
    next();
  };
}
