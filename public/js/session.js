// Who is logged in. Every page loads this file, and it fills the top right corner.
import { api } from './api.js';
import { HOME, PAGES, ROLE_LABELS, ROLE_NAMES, pageName } from './pages.js';

// null when nobody is logged in.
const user = await api('/api/auth/me').catch(() => null);

function initials(fullName) {
  const parts = String(fullName ?? '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)[0] : '')).toUpperCase() || '?';
}

function showAccount() {
  const account = document.createElement('div');
  account.className = 'account';

  if (user) {
    const who = document.createElement('div');
    who.className = 'who';
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = initials(user.fullName);
    const text = document.createElement('span');
    text.className = 'who-text';
    const name = document.createElement('strong');
    name.textContent = user.fullName;
    const role = document.createElement('span');
    role.textContent = user.role === 'staff' ? 'Lab staff' : 'Student';
    text.append(name, role);
    who.append(avatar, text);
    who.title = `${user.fullName} (${user.role})`;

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
    account.append(who, button);
  } else {
    const login = document.createElement('a');
    login.href = 'login.html';
    login.textContent = 'Log in';
    const register = document.createElement('a');
    register.href = 'register.html';
    register.className = 'button primary';
    register.textContent = 'Register';
    account.append(login, register);
  }
  (document.querySelector('.masthead .bar') ?? document.querySelector('.brand')).append(account);
}

// Logged out: hide the menu. Every page in it needs an account, and the logo already goes home.
// Logged in: hide the pages meant for the other role. (The server still checks every request.)
function tidyNav() {
  const nav = document.querySelector('nav');
  if (!nav) return;
  if (!user) {
    nav.hidden = true;
    return;
  }
  for (const link of nav.querySelectorAll('a')) {
    const page = PAGES[pageName(link.getAttribute('href'))];
    if (page && page.role !== user.role) link.hidden = true;
  }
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

// Home page: show only the cards and buttons for the logged-in role.
// Logged out: every card stays (each one leads to the login page), and the hero shows the student buttons.
function tidyHome() {
  for (const tile of document.querySelectorAll('.tiles a')) {
    const page = PAGES[pageName(tile.getAttribute('href'))];
    if (user && page && page.role !== user.role) tile.hidden = true;
  }
  const role = user?.role ?? 'student';
  for (const element of document.querySelectorAll('[data-for-role]')) {
    element.hidden = element.dataset.forRole !== role;
  }
}

showAccount();
tidyNav();
tidyHome();
document.documentElement.classList.add('session-ready');
