// Used by both login.html and register.html.
import { api } from './api.js';
import './session.js';

const HOME = { student: 'reservations.html', staff: 'staff-reservations.html' };

const form = document.querySelector('#auth');
const message = document.querySelector('#message');
const button = form.querySelector('button');

// ?next= is the page that sent the visitor here. Only accept a simple page name,
// so a link cannot use our login to send people to another website.
function nextPage(role) {
  const next = new URLSearchParams(location.search).get('next') ?? '';
  return /^[a-z-]+(\.html)?$/.test(next) ? next : HOME[role];
}

// Keep ?next= when moving between the login and register pages.
document.querySelector('#other').search = location.search;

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
