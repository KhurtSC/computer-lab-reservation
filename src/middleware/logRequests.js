import { log } from '../utils/logger.js';

// Writes a line when the answer has been sent. Bodies are never logged,
// because they can contain passwords.
export function logRequests(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const user = req.user ? `user ${req.user.id}` : 'guest';
    log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms ${user}`);
  });
  next();
}
