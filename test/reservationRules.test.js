import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateReservation,
  checkHoliday,
  checkConflicts,
} from '../src/services/reservationRules.js';

// A fixed clock: December 11, 2026, 2:30 PM in Manila.
const now = new Date('2026-12-11T06:30:00Z');
const good = {
  computerId: '3',
  date: '2026-12-14',
  startTime: '09:00',
  endTime: '10:00',
};

// Checks the good reservation with some values changed.
const check = (changes) => validateReservation({ ...good, ...changes }, now);

describe('validateReservation', () => {
  test('accepts a good reservation and returns only the known fields', () => {
    assert.deepEqual(check({ studentId: 99 }), { ...good, computerId: 3 });
  });

  test('rejects a missing body', () => {
    assert.throws(() => validateReservation(undefined, now), /Choose a computer/);
  });

  test('computer number must be a whole number from 1', () => {
    assert.equal(check({ computerId: 1 }).computerId, 1);
    assert.throws(() => check({ computerId: 0 }), /computer/);
    assert.throws(() => check({ computerId: 1.5 }), /computer/);
    assert.throws(() => check({ computerId: 'abc' }), /computer/);
  });

  test('rejects a date or time that is not real', () => {
    assert.throws(() => check({ date: '2026-02-30' }), /valid date/);
    assert.throws(() => check({ startTime: '9am' }), /valid start and end/);
    assert.throws(() => check({ endTime: undefined }), /valid start and end/);
  });

  test('end must be after start', () => {
    assert.throws(() => check({ endTime: '08:00' }), /after start/);
    assert.throws(() => check({ endTime: '09:00' }), /after start/);
    check({ endTime: '09:01' });
  });

  test('opens at exactly 07:00', () => {
    check({ startTime: '07:00', endTime: '08:00' });
    assert.throws(() => check({ startTime: '06:59', endTime: '08:00' }), /open from/);
  });

  test('closes at exactly 19:00', () => {
    check({ startTime: '18:00', endTime: '19:00' });
    assert.throws(() => check({ startTime: '18:00', endTime: '19:01' }), /open from/);
  });

  test('accepts 2 hours but not 2 hours and 1 minute', () => {
    check({ endTime: '11:00' });
    assert.throws(() => check({ endTime: '11:01' }), /at most 2 hours/);
  });

  test('accepts today but not yesterday', () => {
    check({ date: '2026-12-11', startTime: '15:00', endTime: '16:00' });
    assert.throws(() => check({ date: '2026-12-10' }), /today or later/);
  });

  test('today, the start time must not have passed in Manila', () => {
    const today = { date: '2026-12-11', endTime: '15:30' };
    check({ ...today, startTime: '14:30' });
    assert.throws(() => check({ ...today, startTime: '14:29' }), /already passed/);
  });

  test('"today" is the Manila date when it is still yesterday in UTC', () => {
    const earlyMorning = new Date('2026-12-11T22:00:00Z'); // Dec 12, 6 AM in Manila
    const onDate = (date) => validateReservation({ ...good, date }, earlyMorning);
    assert.equal(onDate('2026-12-12').date, '2026-12-12');
    assert.throws(() => onDate('2026-12-11'), /today or later/);
  });

  test('validation errors use status 400', () => {
    assert.throws(() => check({ date: '' }), { name: 'ValidationError', status: 400 });
  });
});

describe('checkHoliday', () => {
  const holidays = [{ date: '2026-12-25', name: 'Christmas Day' }];

  test('accepts a normal day', () => {
    assert.doesNotThrow(() => checkHoliday('2026-12-14', holidays));
  });

  test('rejects a holiday and names it', () => {
    assert.throws(() => checkHoliday('2026-12-25', holidays), /Christmas Day/);
  });

  test('accepts the day after a holiday, and any day when the list is empty', () => {
    assert.doesNotThrow(() => checkHoliday('2026-12-26', holidays));
    assert.doesNotThrow(() => checkHoliday('2026-12-25', []));
  });
});

describe('checkConflicts', () => {
  const saved = { ...good, id: 1, computerId: 3, studentId: 1 };
  const reservations = [saved];

  test('accepts another student on another computer at the same time', () => {
    const wanted = { ...saved, id: undefined, computerId: 4, studentId: 2 };
    assert.doesNotThrow(() => checkConflicts(wanted, reservations));
  });

  test('rejects a computer that is already reserved', () => {
    const wanted = { ...saved, id: undefined, studentId: 2 };
    assert.throws(() => checkConflicts(wanted, reservations), {
      status: 409,
      message: 'This computer is already reserved at that time',
    });
  });

  test('rejects a student who is already booked on another computer', () => {
    const wanted = { ...saved, id: undefined, computerId: 4 };
    assert.throws(() => checkConflicts(wanted, reservations), {
      status: 409,
      message: 'You already have a reservation at that time',
    });
  });

  test('accepts back-to-back reservations', () => {
    const wanted = { ...saved, id: undefined, startTime: '10:00', endTime: '11:00' };
    assert.doesNotThrow(() => checkConflicts(wanted, reservations));
  });

  test('editing ignores the reservation itself, but not the others', () => {
    const edited = { ...saved, startTime: '09:30', endTime: '10:30' };
    assert.doesNotThrow(() => checkConflicts(edited, reservations, 1));

    const other = { ...saved, id: 2, startTime: '10:00', endTime: '11:00' };
    assert.throws(() => checkConflicts(edited, [saved, other], 1), { status: 409 });
  });
});
