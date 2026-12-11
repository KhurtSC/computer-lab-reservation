import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidDate,
  isValidTime,
  manilaNow,
  overlaps,
  toMinutes,
} from '../src/utils/time.js';

describe('manilaNow', () => {
  test('is 8 hours ahead of UTC', () => {
    const now = new Date('2026-12-11T06:30:00Z');
    assert.deepEqual(manilaNow(now), { date: '2026-12-11', time: '14:30' });
  });

  test('does not return the UTC date when Manila is already on the next day', () => {
    const now = new Date('2026-12-11T22:00:00Z');
    assert.notEqual(manilaNow(now).date, '2026-12-11');
  });

  test('changes to the next day at midnight in Manila, not in UTC', () => {
    const before = new Date('2026-12-11T15:59:59Z');
    const after = new Date('2026-12-11T16:00:00Z');
    assert.deepEqual(manilaNow(before), { date: '2026-12-11', time: '23:59' });
    assert.deepEqual(manilaNow(after), { date: '2026-12-12', time: '00:00' });
  });
});

describe('isValidDate', () => {
  test('accepts a real date', () => {
    assert.equal(isValidDate('2026-12-11'), true);
  });

  test('rejects wrong formats and wrong types', () => {
    for (const value of ['12/11/2026', '2026-13-01', '', undefined, ['2026-12-11']]) {
      assert.equal(isValidDate(value), false);
    }
  });

  test('accepts February 29 only in a leap year', () => {
    assert.equal(isValidDate('2028-02-29'), true);
    assert.equal(isValidDate('2027-02-29'), false);
  });
});

describe('isValidTime', () => {
  test('accepts a real time', () => {
    assert.equal(isValidTime('09:30'), true);
  });

  test('rejects wrong formats and wrong types', () => {
    for (const value of ['9:30', '09:30:00', 'noon', undefined, ['09:30']]) {
      assert.equal(isValidTime(value), false);
    }
  });

  test('accepts 23:59 but not 24:00 or 09:60', () => {
    assert.equal(isValidTime('23:59'), true);
    assert.equal(isValidTime('24:00'), false);
    assert.equal(isValidTime('09:60'), false);
  });
});

describe('toMinutes', () => {
  test('counts the minutes since midnight', () => {
    assert.equal(toMinutes('09:30'), 570);
  });

  test('rejects a missing time', () => {
    assert.throws(() => toMinutes(undefined), TypeError);
  });

  test('midnight is 0', () => {
    assert.equal(toMinutes('00:00'), 0);
  });
});

describe('overlaps', () => {
  const nineToTen = { date: '2026-12-14', startTime: '09:00', endTime: '10:00' };

  test('finds a partial overlap, in either order', () => {
    const other = { ...nineToTen, startTime: '09:30', endTime: '10:30' };
    assert.equal(overlaps(nineToTen, other), true);
    assert.equal(overlaps(other, nineToTen), true);
  });

  test('finds a reservation inside another one', () => {
    const inside = { ...nineToTen, startTime: '09:15', endTime: '09:45' };
    assert.equal(overlaps(nineToTen, inside), true);
    assert.equal(overlaps(inside, nineToTen), true);
  });

  test('the same time on another date does not overlap', () => {
    assert.equal(overlaps(nineToTen, { ...nineToTen, date: '2026-12-15' }), false);
  });

  test('back-to-back is fine, one shared minute is not', () => {
    const next = { ...nineToTen, startTime: '10:00', endTime: '11:00' };
    assert.equal(overlaps(nineToTen, next), false);
    assert.equal(overlaps(nineToTen, { ...next, startTime: '09:59' }), true);
  });
});
