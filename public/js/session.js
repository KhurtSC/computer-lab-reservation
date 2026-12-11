// Who is logged in. Every page loads this file, and it fills the top right corner.
import { api } from './api.js';
import { HOME, PAGES, ROLE_LABELS, ROLE_NAMES, pageName } from './pages.js';

// null when nobody is logged in.
const user = await api('/api/auth/me').catch(() => null);

function showAccount() {
  const account = document.createElement('div');
  account.className = 'account';

  if (user) {
    const name = document.createElement('span');
    name.textContent = `${user.fullName} (${user.role})`;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Log out';
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await api('/api/auth/logout', { method: 'POST' });
        location.href = 'login.html';
      } catch (error) {
        name.textContent = error.message;
        button.disabled = false;
      }
    });
    account.append(name, button);
  } else {
    const login = document.createElement('a');
    login.href = 'login.html';
    login.textContent = 'Log in';
    const register = document.createElement('a');
    register.href = 'register.html';
    register.textContent = 'Register';
    account.append(login, register);
  }
  document.querySelector('.brand').append(account);
}

// A small padlock drawn with SVG, so it looks the same on every device.
function lockIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('lock');
  const body = document.createElementNS(ns, 'rect');
  Object.entries({ x: 3, y: 7, width: 10, height: 8, rx: 1.5 }).forEach(([k, v]) => body.setAttribute(k, v));
  const shackle = document.createElementNS(ns, 'path');
  shackle.setAttribute('d', 'M5 7V5a3 3 0 0 1 6 0v2');
  svg.append(body, shackle);
  return svg;
}

// Logged out: mark the pages that need an account.
// Logged in: hide the pages meant for the other role. (The server still checks every request.)
function tidyNav() {
  for (const link of document.querySelectorAll('nav a')) {
    const page = PAGES[pageName(link.getAttribute('href'))];
    if (!page) continue;
    if (!user) {
      link.classList.add('locked');
      link.title = 'Log in required';
      const note = document.createElement('span');
      note.className = 'visually-hidden';
      note.textContent = ' (log in required)';
      link.append(lockIcon(), note);
    } else if (page.role !== user.role) {
      link.hidden = true;
    }
  }
  document.querySelector('nav')?.classList.add('ready');
}

function link(href, text, className) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  if (className) a.className = className;
  return a;
}

// Replaces the page with a proper "this page is for ..." message.
function showWrongRole(role) {
  const main = document.querySelector('main');
  const title = document.createElement('div');
  title.className = 'page-title';
  const h1 = document.createElement('h1');
  h1.textContent = role === 'staff' ? 'Lab staff only' : 'Students only';
  const sub = document.createElement('p');
  sub.textContent = `This page is for ${ROLE_NAMES[role]}. You are logged in as ${ROLE_LABELS[user.role]}.`;
  title.append(h1, sub);

  const panel = document.createElement('div');
  panel.className = 'panel notice-panel';
  const text = document.createElement('p');
  text.textContent = 'You can carry on from your own pages, or log out and use a different account.';
  const actions = document.createElement('p');
  actions.className = 'actions';
  const home = HOME[user.role];
  actions.append(link(home, `Go to ${PAGES[home].title}`, 'button primary'), link('index.html', 'Back to Home', 'button'));
  panel.append(text, actions);

  main.replaceChildren(title, panel);
}

// Stops the page when the visitor may not use it.
// This is only to help the user: the server checks every request itself.
export async function requirePage(role) {
  const main = document.querySelector('main');
  if (user?.role === role) {
    main.classList.add('ready');
    return;
  }
  if (user) {
    showWrongRole(role);
    main.classList.add('ready');
  } else {
    // The server normally redirects before the page loads. This covers a session that ran out
    // while the page was already open in the browser cache.
    const page = location.pathname.split('/').pop();
    location.replace(`login.html?next=${encodeURIComponent(page)}`);
  }
  await new Promise(() => {}); // never finishes, so the rest of the page does not run
}

showAccount();
tidyNav();
