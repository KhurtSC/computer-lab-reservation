import * as accounts from '../services/accountService.js';
import { readSessionToken, SESSION_COOKIE } from '../middleware/auth.js';

function cookieOptions() {
  return {
    httpOnly: true, // page scripts cannot read it
    sameSite: 'lax', // other websites cannot send it with their forms
    secure: process.env.NODE_ENV === 'production', // HTTPS only on the live site
  };
}

// Never send the password hash to the browser.
const toPublic = ({ id, fullName, username, role }) => ({ id, fullName, username, role });

async function logIn(res, user) {
  const token = await accounts.startSession(user.id);
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: accounts.SESSION_MS });
}

export async function register(req, res) {
  const user = await accounts.register(req.body);
  await logIn(res, user);
  res.status(201).json(toPublic(user));
}

export async function login(req, res) {
  const user = await accounts.checkLogin(req.body);
  await logIn(res, user);
  res.json(toPublic(user));
}

export async function logout(req, res) {
  const token = readSessionToken(req);
  if (token) await accounts.endSession(token);
  res.clearCookie(SESSION_COOKIE, cookieOptions());
  res.status(204).end();
}

export function me(req, res) {
  res.json(toPublic(req.user));
}
