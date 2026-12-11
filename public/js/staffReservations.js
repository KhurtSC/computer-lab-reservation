import { addDeleteButton, addText, loadReservations, toItem } from './reservationList.js';
import { requirePage } from './session.js';

await requirePage('staff');

function staffItem(reservation) {
  const item = toItem(reservation);
  const student = reservation.studentName ?? `Student ${reservation.studentId}`;
  addText(item, 'p', `Reserved by ${student}`);
  addDeleteButton(item, reservation, load);
  return item;
}

function load() {
  return loadReservations(staffItem, 'No reservations yet.');
}

load();
