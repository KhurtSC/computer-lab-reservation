import { describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { createPgStore } from '../src/db/reservationStore.pg.js';
import { sampleReservations, seedReservations } from '../src/db/seedReservations.js';
import { checkConflicts, validateReservation } from '../src/services/reservationRules.js';

// These tests never use a real database. A fake pool answers instead.
const data = {
  studentId: 1,
  computerId: 3,
  date: '2027-01-11',
  startTime: '09:00',
  endTime: '10:00',
  holidayCheckUnavailable: false,
};
const poolThatAnswers = (rows) => ({ query: mock.fn(async () => ({ rows })) });
const poolThatFails = (error) => ({
  query: async () => {
    throw Object.assign(new Error('database error'), error);
  },
});

describe('createPgStore', () => {
  test('resolves with the saved reservation', async () => {
    const pool = poolThatAnswers([{ id: 7, ...data }]);
    const saved = await createPgStore(pool).createReservation(data);
    assert.equal(saved.id, 7);
    assert.deepEqual(pool.query.mock.calls[0].arguments[1], [
      1, 3, '2027-01-11', '09:00', '10:00', false,
    ]);
  });

  test('resolves with undefined when there is no such reservation', async () => {
    assert.equal(await createPgStore(poolThatAnswers([])).findReservation(999), undefined);
  });

  test('an overlap (23P01) rejects with 409 when creating and editing', async () => {
    const computer = { code: '23P01', constraint: 'no_computer_overlap' };
    const student = { code: '23P01', constraint: 'no_student_overlap' };
    await assert.rejects(createPgStore(poolThatFails(computer)).createReservation(data), {
      status: 409,
      message: /This computer/,
    });
    await assert.rejects(createPgStore(poolThatFails(student)).updateReservation(7, data), {
      status: 409,
      message: /You already/,
    });
  });

  test('an unknown computer (23503) rejects with 400', async () => {
    const store = createPgStore(poolThatFails({ code: '23503' }));
    await assert.rejects(store.createReservation(data), { status: 400 });
  });

  test('any other database error is passed on unchanged', async () => {
    const store = createPgStore(poolThatFails({ code: '08006' }));
    await assert.rejects(store.createReservation(data), { code: '08006' });
  });
});

describe('sampleReservations', () => {
  test('has 20 reservations that follow our own rules', () => {
    const now = new Date('2026-12-11T00:00:00Z');
    assert.equal(sampleReservations.length, 20);
    sampleReservations.forEach((item, index) => {
      validateReservation(item, now);
      checkConflicts(item, sampleReservations.slice(0, index));
    });
  });

  test('seedReservations resolves after adding each one', async () => {
    const pool = poolThatAnswers([]);
    await seedReservations(pool);
    assert.equal(pool.query.mock.callCount(), 20);
  });

  test('seedReservations rejects when the database fails', async () => {
    await assert.rejects(seedReservations(poolThatFails({ code: '08006' })), /database error/);
  });
});
