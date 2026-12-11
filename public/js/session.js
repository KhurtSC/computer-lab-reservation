// Who is logged in. Every page loads this file, and it fills the top right corner.
import { api } from './api.js';

// Pages that only one role can use pass it to requirePage.
const PAGE_OWNERS = { student: 'students', staff: 'lab staff' };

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

// Stops the page when the visitor may not use it.
// This is only to help the user: the server checks every request itself.
export async function requirePage(role) {
  if (user?.role === role) return;
  if (user) {
    const text = document.createElement('p');
    text.textContent = `This page is for ${PAGE_OWNERS[role]}. You are logged in as ${user.role}.`;
    document.querySelector('main').replaceChildren(text);
  } else {
    const page = location.pathname.split('/').pop();
    location.replace(`login.html?next=${encodeURIComponent(page)}`);
  }
  await new Promise(() => {}); // never finishes, so the rest of the page does not run
}

showAccount();
