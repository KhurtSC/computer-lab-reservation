import * as store from '../db/reservationStore.js';
import { getHolidays } from '../services/holidayService.js';
import { checkHoliday, validateReservation } from '../services/reservationRules.js';
import { HttpError, ValidationError } from '../utils/errors.js';
import { isValidDate } from '../utils/time.js';

const MAX_RANGE_DAYS = 62;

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

// The booked times for the week calendar: every computer, but no student names.
// mine marks the user's own reservations. GET /api/reservations/busy?from=...&to=...
export async function busy(req, res) {
  const { from, to } = req.query;
  if (!isValidDate(from) || !isValidDate(to) || to < from) {
    throw new ValidationError('Choose a valid date range, like from=2027-01-11&to=2027-01-17');
  }
  const days = (Date.parse(to) - Date.parse(from)) / (24 * 60 * 60 * 1000);
  if (days >= MAX_RANGE_DAYS) {
    throw new ValidationError(`Choose at most ${MAX_RANGE_DAYS} days`);
  }
  const reservations = await store.listBetween(from, to);
  res.json(reservations.map((r) => ({
    id: r.id,
    computerId: r.computerId,
    computerName: r.computerName,
    date: r.date,
    startTime: r.startTime,
    endTime: r.endTime,
    mine: r.studentId === req.user.id,
  })));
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
