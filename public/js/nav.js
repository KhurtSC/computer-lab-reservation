// Adds "Log in" or "Log out" to the end of the menu on every page.
import { api } from './api.js';

const menu = document.querySelector('nav .wrap');
const link = document.createElement('a');
link.className = 'account-link';

async function logOut(event) {
  event.preventDefault();
  try {
    await api('/api/auth/logout', null, { method: 'POST' });
    location.href = 'login.html';
  } catch (error) {
    alert(error.message);
  }
}

try {
  const user = await api('/api/auth/me');
  link.textContent = 'Log out';
  link.title = `Logged in as ${user.fullName}`;
  link.href = 'login.html';
  link.addEventListener('click', logOut);
} catch {
  link.textContent = 'Log in';
  link.href = 'login.html';
  if (/\/login(\.html)?$/.test(location.pathname)) link.setAttribute('aria-current', 'page');
}
menu.append(link);
