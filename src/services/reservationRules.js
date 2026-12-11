import { HttpError, ValidationError } from '../utils/errors.js';
import {
  isValidDate,
  isValidTime,
  manilaNow,
  overlaps,
  toMinutes,
} from '../utils/time.js';

export const OPEN_TIME = '07:00';
export const CLOSE_TIME = '19:00';
export const MAX_MINUTES = 120;

// Returns a clean copy of the reservation, or throws.
// Tests pass their own "now" so they do not depend on the real clock.
export function validateReservation(input = {}, now = new Date()) {
  const computerId = Number(input.computerId);
  const { date, startTime, endTime } = input;

  if (!Number.isInteger(computerId) || computerId < 1) {
    throw new ValidationError('Choose a computer');
  }
  if (!isValidDate(date)) {
    throw new ValidationError('Choose a valid date');
  }
  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    throw new ValidationError('Choose a valid start and end time');
  }

  const start = toMinutes(startTime);
  const end = toMinutes(endTime);

  if (end <= start) {
    throw new ValidationError('End time must be after start time');
  }
  if (start < toMinutes(OPEN_TIME) || end > toMinutes(CLOSE_TIME)) {
    throw new ValidationError('The lab is open from 7:00 AM to 7:00 PM');
  }
  if (end - start > MAX_MINUTES) {
    throw new ValidationError('A reservation can be at most 2 hours');
  }

  const today = manilaNow(now);
  if (date < today.date) {
    throw new ValidationError('Date must be today or later');
  }
  if (date === today.date && start < toMinutes(today.time)) {
    throw new ValidationError('Start time has already passed');
  }

  return { computerId, date, startTime, endTime };
}

// holidays is a list like [{ date: '2026-12-25', name: 'Christmas Day' }].
export function checkHoliday(date, holidays) {
  const holiday = holidays.find((item) => item.date === date);
  if (holiday) {
    throw new ValidationError(`The lab is closed on ${date} (${holiday.name})`);
  }
}

// Throws 409 when the computer or the student is already booked at that time.
// When editing, ignoreId is the reservation being edited.
export function checkConflicts(wanted, reservations, ignoreId) {
  const clashes = reservations.filter(
    (other) => other.id !== ignoreId && overlaps(wanted, other)
  );

  if (clashes.some((other) => other.computerId === wanted.computerId)) {
    throw new HttpError(409, 'This computer is already reserved at that time');
  }
  if (clashes.some((other) => other.studentId === wanted.studentId)) {
    throw new HttpError(409, 'You already have a reservation at that time');
  }
}
