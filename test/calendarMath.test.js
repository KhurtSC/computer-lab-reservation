import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLOSE, OPEN, addDays, dragSelection, findClash, isPast, manilaNow,
  mondayOf, slotSelection, toMinutes, toTime,
} from '../public/js/calendarMath.js';

const at = (time) => toMinutes(time);
const span = (start, end) => ({ start: at(start), end: at(end) });

describe('toMinutes and toTime', () => {
  test('turn times into minutes and back', () => {
    assert.equal(toMinutes('09:30'), 570);
    assert.equal(toTime(570), '09:30');
    assert.equal(toTime(OPEN), '07:00');
    assert.equal(toTime(CLOSE), '19:00');
  });
});

describe('dates', () => {
  test('addDays crosses months and years', () => {
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2027-03-01', -1), '2027-02-28');
    assert.equal(addDays('2028-02-28', 1), '2028-02-29'); // leap year
  });

  test('mondayOf: a week runs Monday to Sunday', () => {
    assert.equal(mondayOf('2026-12-21'), '2026-12-21'); // a Monday
    assert.equal(mondayOf('2026-12-27'), '2026-12-21'); // its Sunday
    assert.equal(mondayOf('2027-01-01'), '2026-12-28'); // across the new year
  });

  test('manilaNow uses Philippine time, 8 hours ahead of UTC', () => {
    assert.deepEqual(manilaNow(new Date('2026-12-21T17:30:00Z')), { date: '2026-12-22', minutes: at('01:30') });
  });

  test('isPast: earlier days and earlier times today', () => {
    const now = { date: '2026-12-21', minutes: at('10:00') };
    assert.equal(isPast('2026-12-20', at('18:00'), now), true);
    assert.equal(isPast('2026-12-21', at('09:30'), now), true);
    assert.equal(isPast('2026-12-21', at('10:00'), now), false); // boundary: right now is allowed
    assert.equal(isPast('2026-12-22', at('07:00'), now), false);
  });
});

describe('slotSelection (a click)', () => {
  test('picks one hour from the start of the row', () => {
    assert.deepEqual(slotSelection(at('09:10')), span('09:00', '10:00'));
    assert.deepEqual(slotSelection(at('09:45')), span('09:30', '10:30'));
  });

  test('boundary: stays inside opening hours', () => {
    assert.deepEqual(slotSelection(at('18:40')), span('18:30', '19:00'));
    assert.deepEqual(slotSelection(at('06:00')), span('07:00', '08:00'));
    assert.deepEqual(slotSelection(at('19:00')), span('18:30', '19:00'));
  });
});

describe('dragSelection (a drag)', () => {
  test('downwards covers every row to the pointer', () => {
    assert.deepEqual(dragSelection(at('09:05'), at('10:10')), span('09:00', '10:30'));
  });

  test('upwards keeps the row where the drag began', () => {
    assert.deepEqual(dragSelection(at('11:10'), at('10:05')), span('10:00', '11:30'));
  });

  test('boundary: stops at 2 hours in either direction', () => {
    assert.deepEqual(dragSelection(at('09:00'), at('15:00')), span('09:00', '11:00'));
    assert.deepEqual(dragSelection(at('15:00'), at('08:00')), span('13:30', '15:30'));
  });

  test('boundary: stays inside opening hours', () => {
    assert.deepEqual(dragSelection(at('18:00'), at('21:00')), span('18:00', '19:00'));
    assert.deepEqual(dragSelection(at('07:30'), at('05:00')), span('07:00', '08:00'));
  });
});

describe('findClash (the same rules as the server)', () => {
  const booked = [
    { id: 1, computerId: 3, date: '2027-01-11', startTime: '09:00', endTime: '10:00', mine: false },
    { id: 2, computerId: 5, date: '2027-01-11', startTime: '13:00', endTime: '14:00', mine: true },
  ];
  const want = (computerId, start, end, date = '2027-01-11') => ({ computerId, date, ...span(start, end) });

  test('the computer is taken', () => {
    assert.equal(findClash(want(3, '09:30', '10:30'), booked), 'computer');
  });

  test('the student already has a reservation on another computer', () => {
    assert.equal(findClash(want(4, '13:30', '14:30'), booked), 'self');
  });

  test('no clash on another computer, another day, or back to back', () => {
    assert.equal(findClash(want(4, '09:00', '10:00'), booked), null);
    assert.equal(findClash(want(3, '09:00', '10:00', '2027-01-12'), booked), null);
    assert.equal(findClash(want(3, '10:00', '11:00'), booked), null); // boundary: 9-10 then 10-11
  });

  test('the reservation being edited does not clash with itself', () => {
    assert.equal(findClash(want(5, '13:00', '14:30'), booked, 2), null);
  });
});
