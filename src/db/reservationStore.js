// Temporary in-memory data, also used by the tests.
// reservationStore.pg.js has the same functions for PostgreSQL.
import { checkConflicts } from '../services/reservationRules.js';

let reservations = [];
let nextId = 1;

// Newest first. Without a studentId, returns everyone's reservations.
export async function listReservations(studentId) {
  return reservations
    .filter((item) => studentId === undefined || item.studentId === studentId)
    .sort((a, b) => b.id - a.id);
}

export async function findReservation(id) {
  return reservations.find((item) => item.id === id);
}

// There is no await between the check and the save,
// so another request cannot take the slot in between.
export async function createReservation(data) {
  checkConflicts(data, reservations);
  const reservation = { id: nextId++, ...data, createdAt: new Date().toISOString() };
  reservations.push(reservation);
  return reservation;
}

export async function updateReservation(id, data) {
  checkConflicts(data, reservations, id);
  reservations = reservations.map((item) => (item.id === id ? { ...item, ...data } : item));
  return findReservation(id);
}

export async function deleteReservation(id) {
  reservations = reservations.filter((item) => item.id !== id);
}
