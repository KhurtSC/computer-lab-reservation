// Used by both login.html and register.html.
import { api } from './api.js';
import { HOME, PAGES, pageName } from './pages.js';
import './session.js';

const form = document.querySelector('#auth');
const message = document.querySelector('#message');
const button = form.querySelector('button');
const isRegister = form.dataset.url.endsWith('/register');

// ?next= is the page that sent the visitor here. pageName only accepts a simple page name,
// so a link cannot use our login to send people to another website.
const next = pageName(new URLSearchParams(location.search).get('next'));
const wanted = next && PAGES[next]; // { role, title } when it was a protected page

// Go back to the page they wanted, but only if their account may use it.
// Otherwise a student who clicked "All reservations" would land on a staff-only page.
function nextPage(role) {
  if (!next) return HOME[role];
  if (wanted && wanted.role !== role) return HOME[role];
  return next;
}

// Tell the visitor why they are here, above the form.
function showReason() {
  if (!wanted) return;
  const notice = document.createElement('p');
  notice.className = 'notice';
  const page = document.createElement('strong');
  page.textContent = wanted.title;
  if (isRegister && wanted.role === 'staff') {
    notice.append(page, ' is for lab staff. Staff accounts are created by the lab, so log in instead if you have one.');
  } else {
    notice.append(isRegister ? 'Create an account to open ' : 'Please log in to open ', page, '.');
  }
  form.before(notice);

  // On the login page, a staff page cannot be reached by registering as a student.
  if (!isRegister && wanted.role === 'staff') {
    document.querySelector('.switch').textContent = 'Lab staff accounts are created by the lab.';
  }
}

showReason();

// Keep ?next= when moving between the login and register pages.
const other = document.querySelector('#other');
if (other) other.search = location.search;

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  button.disabled = true;
  message.textContent = 'Please wait…';
  try {
    const body = Object.fromEntries(new FormData(form));
    const user = await api(form.dataset.url, { method: 'POST', body });
    location.href = nextPage(user.role);
  } catch (error) {
    message.textContent = error.message;
    button.disabled = false;
  }
});
