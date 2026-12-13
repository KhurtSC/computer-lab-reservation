// Shared by the student page and the staff page.
import { api } from './api.js';
import { confirmDialog, makeTrashButton } from './confirm.js';

const state = document.querySelector('#state');
const list = document.querySelector('#reservations');

// '2027-01-18' and '09:00' become 'Mon, Jan 18, 2027' and '9:00 AM'.
export function formatDate(date) {
  return new Date(`${date}T00:00`).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });
}

// '2027-01-15' -> 'January 15, 2027'
export function formatLongDate(date) {
  return new Date(`${date}T00:00`).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
}

export function formatTime(time) {
  return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit',
  });
}

// textContent shows text as plain text, so nobody can inject HTML into the page.
// Text goes in the item's .body box and buttons in its .actions box, when it has them.
export function addText(item, tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  (item.querySelector('.body') ?? item).append(element);
}

export function addButton(item, label, onClick, className = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.className = className;
  button.addEventListener('click', () => onClick(button));
  (item.querySelector('.actions') ?? item).append(button);
  return button;
}

// One labelled line under the computer name, such as "Date: January 15, 2027".
export function addDetail(item, label, value) {
  const details = item.querySelector('.details');
  const term = document.createElement('dt');
  term.textContent = label;
  const text = document.createElement('dd');
  text.textContent = value;
  details.append(term, text);
}

// A small calendar badge: "MON", "18", "Jan".
function dateBadge(date) {
  const day = new Date(`${date}T00:00`);
  const badge = document.createElement('div');
  badge.className = 'when';
  badge.setAttribute('aria-hidden', 'true'); // the full date is in the text next to it
  const parts = [
    ['small', day.toLocaleDateString('en-US', { weekday: 'short' })],
    ['b', day.toLocaleDateString('en-US', { day: 'numeric' })],
    ['span', day.toLocaleDateString('en-US', { month: 'short' })],
  ];
  for (const [tag, text] of parts) {
    const element = document.createElement(tag);
    element.textContent = text;
    badge.append(element);
  }
  return badge;
}

export function toItem(reservation) {
  const { computerId, computerName, date, startTime, endTime } = reservation;
  const item = document.createElement('li');
  const body = document.createElement('div');
  body.className = 'body';
  const actions = document.createElement('div');
  actions.className = 'actions';
  item.append(dateBadge(date), body, actions);
  addText(item, 'strong', computerName ?? `Computer ${computerId}`);
  const details = document.createElement('dl');
  details.className = 'details';
  body.append(details);
  addDetail(item, 'Date', formatLongDate(date));
  addDetail(item, 'Time', `${formatTime(startTime)} to ${formatTime(endTime)}`);
  if (reservation.holidayCheckUnavailable) {
    addText(item, 'p', 'Holiday check unavailable', 'unchecked');
  }
  return item;
}

export function addDeleteButton(item, reservation, afterDelete) {
  const remove = addButton(item, 'Delete', async (button) => {
    const { computerId, computerName, date, startTime, endTime } = reservation;
    const yes = await confirmDialog({
      title: 'Delete this reservation?',
      message: 'The computer will be free for others to book. This cannot be undone.',
      detail: `${computerName ?? `Computer ${computerId}`} · ${formatDate(date)}, ${formatTime(startTime)} to ${formatTime(endTime)}`,
      confirmLabel: 'Delete reservation',
    });
    if (!yes) return;
    button.disabled = true;
    try {
      await api(`/api/reservations/${reservation.id}`, { method: 'DELETE' });
      await afterDelete();
    } catch (error) {
      state.textContent = error.message;
      button.disabled = false;
    }
  });
  makeTrashButton(remove, 'Delete reservation');
}

// makeItem is a callback: each page decides what one list item looks like.
// options.filter (optional) decides which reservations to show; options.onRender is told
// how many are shown out of how many. renderReservations() re-applies the filter
// without asking the server again.
let loaded = [];
let view = { makeItem: null, emptyText: '', filter: null, filteredText: '', onRender: null };

export function renderReservations() {
  const shown = view.filter ? loaded.filter(view.filter) : loaded;
  list.replaceChildren(...shown.map(view.makeItem));
  if (shown.length) state.textContent = '';
  else state.textContent = loaded.length && view.filteredText ? view.filteredText : view.emptyText;
  view.onRender?.(shown.length, loaded.length);
}

export async function loadReservations(makeItem, emptyText, options = {}) {
  view = { ...view, makeItem, emptyText, ...options };
  if (!loaded.length) state.textContent = 'Loading…';
  try {
    loaded = await api('/api/reservations');
    renderReservations();
  } catch (error) {
    state.textContent = error.message;
  }
}
