import * as users from '../db/userStore.js';
import { COOKIE_NAME, readToken } from '../middleware/auth.js';
import { cleanUsername, validateRegistration } from '../services/authRules.js';
import { endSession, SESSION_MS, startSession } from '../services/sessions.js';
import { HttpError } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/passwords.js';

// httpOnly: page scripts cannot read the cookie.
// sameSite: other websites cannot use it to send changes.
// secure: on the live site it is only sent over HTTPS.
const cookieOptions = (req) => ({ httpOnly: true, sameSite: 'lax', secure: req.secure });

// Never send the password hash to the browser.
const toPublic = ({ id, username, fullName, role }) => ({ id, username, fullName, role });

async function logIn(req, res, user) {
  const token = await startSession(user.id);
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(req), maxAge: SESSION_MS });
}

export async function register(req, res) {
  const { password, ...data } = validateRegistration(req.body);
  const passwordHash = await hashPassword(password);
  const user = await users.createUser({ ...data, passwordHash });
  await logIn(req, res, user);
  res.status(201).json(toPublic(user));
}

export async function login(req, res) {
  const user = await users.findByUsername(cleanUsername(req.body?.username));
  const password = String(req.body?.password ?? '');
  // The same message for both mistakes, so it does not reveal which one it was.
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, 'Wrong username or password');
  }
  await logIn(req, res, user);
  res.json(toPublic(user));
}

export async function logout(req, res) {
  const token = readToken(req);
  if (token) await endSession(token);
  res.clearCookie(COOKIE_NAME, cookieOptions(req));
  res.status(204).end();
}

export function me(req, res) {
  res.json(toPublic(req.user));
}
