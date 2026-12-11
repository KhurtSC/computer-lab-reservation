import { HttpError } from '../utils/errors.js';

// Temporary login for development only. Part A will replace it.
export function fakeUser(req, res, next) {
  if (process.env.FAKE_LOGIN === 'true' && req.get('x-user-id')) {
    req.user = { id: Number(req.get('x-user-id')), role: req.get('x-role') };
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