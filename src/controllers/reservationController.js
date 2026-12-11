import * as memoryStore from '../db/reservationStore.js';
import { getHolidays } from '../services/holidayService.js';
import { checkHoliday, validateReservation } from '../services/reservationRules.js';
import { HttpError } from '../utils/errors.js';

let store = memoryStore;

// src/server.js calls this to switch from memory to PostgreSQL.
export function setReservationStore(newStore) {
  store = newStore;
}

async function findOr404(id) {
  // Ids are whole numbers, so anything else cannot exist.
  const reservation = /^\d{1,9}$/.test(id) && (await store.findReservation(Number(id)));
  if (!reservation) throw new HttpError(404, 'Reservation not found');
  return reservation;
}

function checkOwner(reservation, user) {
  if (reservation.studentId !== user.id) throw new HttpError(403, 'Not allowed');
}

// Throws on a holiday. Returns true when the holidays could not be checked.
async function holidayCheckFailed(date) {
  let holidays;
  try {
    holidays = await getHolidays(date.slice(0, 4));
  } catch {
    return true; // the holiday API is down, so accept the reservation and mark it
  }
  checkHoliday(date, holidays);
  return false;
}

// Creating and editing use the same checks.
async function readReservation(req) {
  const data = validateReservation(req.body);
  const holidayCheckUnavailable = await holidayCheckFailed(data.date);
  return { ...data, studentId: req.user.id, holidayCheckUnavailable };
}

export async function list(req, res) {
  const isStaff = req.user.role === 'staff';
  res.json(await store.listReservations(isStaff ? undefined : req.user.id));
}

export async function show(req, res) {
  const reservation = await findOr404(req.params.id);
  if (req.user.role !== 'staff') checkOwner(reservation, req.user);
  res.json(reservation);
}

export async function create(req, res) {
  const data = await readReservation(req);
  res.status(201).json(await store.createReservation(data));
}

export async function update(req, res) {
  const reservation = await findOr404(req.params.id);
  checkOwner(reservation, req.user);
  const data = await readReservation(req);
  res.json(await store.updateReservation(reservation.id, data));
}

export async function remove(req, res) {
  const reservation = await findOr404(req.params.id);
  if (req.user.role !== 'staff') checkOwner(reservation, req.user);
  await store.deleteReservation(reservation.id);
  res.status(204).end();
}
