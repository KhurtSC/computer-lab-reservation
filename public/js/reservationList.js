// Shared by the student page and the staff page.
import { api } from './api.js';

const state = document.querySelector('#state');
const list = document.querySelector('#reservations');

// '2027-01-18' and '09:00' become 'Mon, Jan 18, 2027' and '9:00 AM'.
export function formatDate(date) {
  return new Date(`${date}T00:00`).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatTime(time) {
  return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit',
  });
}

// textContent shows text as plain text, so nobody can inject HTML into the page.
export function addText(item, tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  item.append(element);
}

export function addButton(item, label, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => onClick(button));
  item.append(button);
}

export function toItem(reservation) {
  const { computerId, computerName, date, startTime, endTime } = reservation;
  const item = document.createElement('li');
  addText(item, 'strong', computerName ?? `Computer ${computerId}`);
  addText(
    item, 'p', `${formatDate(date)}, ${formatTime(startTime)} to ${formatTime(endTime)}`
  );
  if (reservation.holidayCheckUnavailable) {
    addText(item, 'p', 'Holiday check unavailable', 'unchecked');
  }
  return item;
}

export function addDeleteButton(item, reservation, role, afterDelete) {
  addButton(item, 'Delete', async (button) => {
    if (!confirm('Delete this reservation?')) return;
    button.disabled = true;
    try {
      await api(`/api/reservations/${reservation.id}`, role, { method: 'DELETE' });
      await afterDelete();
    } catch (error) {
      state.textContent = error.message;
      button.disabled = false;
    }
  });
}

// makeItem is a callback: each page decides what one list item looks like.
export async function loadReservations(role, makeItem, emptyText) {
  state.textContent = 'Loading…';
  try {
    const reservations = await api('/api/reservations', role);
    list.replaceChildren(...reservations.map(makeItem));
    state.textContent = reservations.length ? '' : emptyText;
  } catch (error) {
    state.textContent = error.message;
  }
}
