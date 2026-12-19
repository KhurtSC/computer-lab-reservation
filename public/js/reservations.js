import { api } from './api.js';
import {
  addButton, addDeleteButton, loadReservations, toItem,
} from './reservationList.js';
import { requirePage } from './session.js';
import { createWeekCalendar } from './weekCalendar.js';

await requirePage('student');

const COMPUTER_COUNT = 40; // used when GET /api/computers fails

const form = document.querySelector('#reserve');
const formTitle = document.querySelector('#form-title');
const submitButton = document.querySelector('#submit');
const cancelButton = document.querySelector('#cancel');
const message = document.querySelector('#message');
const { computerId, date, startTime, endTime } = form.elements;

let editingId = null; // null means the form creates a new reservation

// Picking the date and time on a week calendar. It fills in the Date, Start time and End time boxes.
const calendar = createWeekCalendar(document.querySelector('#picker'), form);

// ---- My reservations ----

function load() {
  return Promise.all([
    loadReservations(studentItem, 'You have no reservations yet.'),
    calendar.refresh(), // the calendar shows the same reservations
  ]);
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
  calendar.setEditing(reservation.id); // also jumps to its week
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
  calendar.setEditing(null);
}

async function save(event) {
  event.preventDefault(); // stop the browser from reloading the page
  const isEdit = editingId !== null;
  // The calendar hides the typed boxes, so the browser's own "required" check is off.
  // Only the missing values are checked here; the server checks everything else.
  if (!computerId.value) {
    message.textContent = 'Choose a computer.';
    computerId.focus();
    return;
  }
  if (!date.value || !startTime.value || !endTime.value) {
    message.textContent = 'Pick a date and time on the calendar.';
    return;
  }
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
form.addEventListener('submit', save);
cancelButton.addEventListener('click', () => {
  stopEditing();
  message.textContent = '';
});

fillComputers();
load();
