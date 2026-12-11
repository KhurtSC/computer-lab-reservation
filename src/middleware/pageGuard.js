import { PAGES, pageName } from '../../public/js/pages.js';
import { findSessionUser } from '../services/sessions.js';
import { readToken } from './auth.js';

// Sends logged-out visitors to the login page before a protected page is sent,
// so they never see it flash on screen first.
// A logged-in user with the wrong role still gets the page: session.js then shows
// a "this page is for ..." message inside it. The API checks every request anyway.
export async function guardPages(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const page = pageName(req.path);
  if (!page || !PAGES[page]) return next();

  const token = readToken(req);
  const user = token && await findSessionUser(token);
  if (user) return next();

  res.set('Cache-Control', 'no-store');
  res.redirect(302, `/login.html?next=${encodeURIComponent(page)}`);
}
