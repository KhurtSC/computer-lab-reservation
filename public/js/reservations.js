import { api } from './api.js';
import {
  addButton, addDeleteButton, formatDate, loadReservations, toItem,
} from './reservationList.js';
import { requirePage } from './session.js';

await requirePage('student');

const COMPUTER_COUNT = 40; // used when GET /api/computers fails

const form = document.querySelector('#reserve');
const formTitle = document.querySelector('#form-title');
const submitButton = document.querySelector('#submit');
const cancelButton = document.querySelector('#cancel');
const message = document.querySelector('#message');
const dateNote = document.querySelector('#date-note');
const closedDays = document.querySelector('#closed-days');
const { computerId, date, startTime, endTime } = form.elements;

let editingId = null; // null means the form creates a new reservation

// ---- My reservations ----

function load() {
  return loadReservations(studentItem, 'You have no reservations yet.');
}

function studentItem(reservation) {
  const item = toItem(reservation);
  addButton(item, 'Edit', () => startEditing(reservation));
  addDeleteButton(item, reservation, () => {
    if (editingId === reservation.id) stopEditing();
    message.textContent = 'Reservation deleted.';
    return load();
  });
  return item;
}

// ---- Form: create and edit ----

function startEditing(reservation) {
  editingId = reservation.id;
  computerId.value = reservation.computerId;
  date.value = reservation.date;
  startTime.value = reservation.startTime;
  endTime.value = reservation.endTime;
  formTitle.textContent = 'Edit reservation';
  submitButton.textContent = 'Save changes';
  cancelButton.hidden = false;
  form.classList.add('editing');
  message.textContent = '';
  checkDate();
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  computerId.focus();
}

function stopEditing() {
  editingId = null;
  form.reset();
  formTitle.textContent = 'Reserve a computer';
  submitButton.textContent = 'Reserve';
  cancelButton.hidden = true;
  form.classList.remove('editing');
  checkDate();
}

async function save(event) {
  event.preventDefault(); // stop the browser from reloading the page
  const isEdit = editingId !== null;
  submitButton.disabled = true;
  message.textContent = 'Saving…';
  try {
    const body = Object.fromEntries(new FormData(form));
    if (isEdit) {
      await api(`/api/reservations/${editingId}`, { method: 'PUT', body });
    } else {
      await api('/api/reservations', { method: 'POST', body });
    }
    stopEditing();
    message.textContent = isEdit ? 'Changes saved.' : 'Computer reserved.';
    await load();
  } catch (error) {
    message.textContent = error.message; // the server's message, such as a 409
  } finally {
    submitButton.disabled = false;
  }
}

// ---- Holidays ----

const getHolidays = (year) => api(`/api/holidays?year=${year}`);

// Blocks the form when the chosen date is a holiday.
async function checkDate() {
  const chosen = date.value;
  date.setCustomValidity('');
  dateNote.textContent = '';
  if (!chosen || chosen < date.min) return;

  try {
    const holidays = await getHolidays(chosen.slice(0, 4));
    if (date.value !== chosen) return; // the date changed while we were waiting
    const holiday = holidays.find((item) => item.date === chosen);
    if (holiday) {
      dateNote.textContent = `The lab is closed on this day (${holiday.name}).`;
      date.setCustomValidity(dateNote.textContent);
    }
  } catch {
    if (date.value === chosen) {
      dateNote.textContent = 'Holiday check unavailable. You can still reserve.';
    }
  }
}

async function showClosedDays() {
  try {
    const holidays = await getHolidays(date.min.slice(0, 4));
    const next = holidays
      .filter((item) => item.date >= date.min)
      .slice(0, 3)
      .map((item) => `${formatDate(item.date)} (${item.name})`);
    closedDays.textContent = next.length ? `Next holidays: ${next.join('; ')}` : '';
  } catch {
    closedDays.textContent = 'Holiday check unavailable.';
  }
}

// ---- Computers ----

async function fillComputers() {
  let computers;
  try {
    computers = await api('/api/computers');
  } catch {
    computers = Array.from({ length: COMPUTER_COUNT }, (_, index) => ({
      id: index + 1,
      name: `Computer ${index + 1}`,
    }));
  }
  computerId.append(...computers.map(({ id, name }) => new Option(name, id)));
}

// ---- Start ----

// Today in the Philippines, as '2026-12-11'
date.min = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Manila' });
date.addEventListener('change', checkDate);
form.addEventListener('submit', save);
cancelButton.addEventListener('click', () => {
  stopEditing();
  message.textContent = '';
});

fillComputers();
showClosedDays();
load();
