// Shared by login.html and register.html. Each form says where to send its data.
import { api } from './api.js';

const HOME = { student: 'reservations.html', staff: 'staff-reservations.html' };

const form = document.querySelector('#account');
const message = document.querySelector('#message');
const button = form.querySelector('button');
const { password, confirm } = form.elements; // confirm is only on the register page

function checkPasswordsMatch() {
  const same = password.value === confirm.value;
  confirm.setCustomValidity(same ? '' : 'The two passwords are different');
}

if (confirm) {
  password.addEventListener('input', checkPasswordsMatch);
  confirm.addEventListener('input', checkPasswordsMatch);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault(); // stop the browser from reloading the page
  button.disabled = true;
  message.textContent = form.dataset.busy;
  try {
    const { confirm: unused, ...body } = Object.fromEntries(new FormData(form));
    const user = await api(form.dataset.action, null, { method: 'POST', body });
    location.href = HOME[user.role];
  } catch (error) {
    message.textContent = error.message;
    button.disabled = false;
  }
});
