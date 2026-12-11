import { addDeleteButton, addText, loadReservations, toItem } from './reservationList.js';

function staffItem(reservation) {
  const item = toItem(reservation);
  const student = reservation.studentName ?? `Student ${reservation.studentId}`;
  addText(item, 'p', `Reserved by ${student}`);
  addDeleteButton(item, reservation, 'staff', load);
  return item;
}

function load() {
  return loadReservations('staff', staffItem, 'No reservations yet.');
}

load();
