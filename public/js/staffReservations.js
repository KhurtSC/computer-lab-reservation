import {
  addDeleteButton, addDetail, loadReservations, renderReservations, toItem,
} from './reservationList.js';
import { requirePage } from './session.js';

await requirePage('staff');

function staffItem(reservation) {
  const item = toItem(reservation);
  const student = reservation.studentName ?? `Student ${reservation.studentId}`;
  addDetail(item, 'Reserved by', student);
  addDeleteButton(item, reservation, load);
  return item;
}

// ---- Date filter ----
// Reservation dates are plain 'YYYY-MM-DD' strings in Philippine time, so they compare as text.

const range = document.querySelector('#range');
const customRange = document.querySelector('#custom-range');
const from = document.querySelector('#from');
const to = document.querySelector('#to');
const summary = document.querySelector('#summary');

// 'YYYY-MM-DD' in the Philippines, today plus a number of days.
function manilaDay(plusDays = 0) {
  return new Date(Date.now() + plusDays * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Asia/Manila' });
}

function inRange({ date }) {
  const today = manilaDay();
  switch (range.value) {
    case 'today': return date === today;
    case 'week': return date >= today && date <= manilaDay(6);
    case 'custom': return (!from.value || date >= from.value) && (!to.value || date <= to.value);
    default: return true;
  }
}

function showSummary(shown, total) {
  if (!total) summary.textContent = '';
  else if (shown === total) summary.textContent = `${total} reservation${total === 1 ? '' : 's'}`;
  else summary.textContent = `Showing ${shown} of ${total} reservations`;
}

range.addEventListener('change', () => {
  customRange.hidden = range.value !== 'custom';
  if (range.value === 'custom') from.focus();
  renderReservations();
});
from.addEventListener('input', () => { to.min = from.value; renderReservations(); });
to.addEventListener('input', () => { from.max = to.value; renderReservations(); });
document.querySelector('#clear-range').addEventListener('click', () => {
  from.value = '';
  to.value = '';
  from.max = '';
  to.min = '';
  range.value = 'all';
  customRange.hidden = true;
  renderReservations();
});

function load() {
  return loadReservations(staffItem, 'No reservations yet.', {
    filter: inRange,
    filteredText: 'No reservations in this period.',
    onRender: showSummary,
  });
}

load();
