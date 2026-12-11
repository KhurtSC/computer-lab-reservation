import { findSessionUser } from '../services/sessions.js';
import { HttpError } from '../utils/errors.js';

export const COOKIE_NAME = 'session';

export function readToken(req) {
  return req.get('cookie')?.match(/(?:^|;\s*)session=([0-9a-f]{64})(?:;|$)/)?.[1];
}

// Sets req.user when the cookie belongs to a session that has not expired.
export async function loadUser(req, res, next) {
  const token = readToken(req);
  if (token) req.user = await findSessionUser(token);
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) throw new HttpError(401, 'Please log in');
    if (!roles.includes(req.user.role)) throw new HttpError(403, 'Not allowed');
    next();
  };
}
