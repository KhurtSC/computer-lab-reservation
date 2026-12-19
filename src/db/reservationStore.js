// Each ? keeps user input separate from the SQL, which prevents SQL injection.
import { checkConflicts } from '../services/reservationRules.js';
import { ValidationError } from '../utils/errors.js';
import { db } from './database.js';

const FOREIGN_KEY_FAILED = 787; // SQLite's error number for an id that does not exist

const SELECT = `
  SELECT r.id,
         r.student_id AS "studentId",
         u.full_name AS "studentName",
         r.computer_id AS "computerId",
         c.name AS "computerName",
         r.reservation_date AS "date",
         r.start_time AS "startTime",
         r.end_time AS "endTime",
         r.holiday_check_unavailable AS "holidayCheckUnavailable",
         r.created_at AS "createdAt"
  FROM reservations r
  JOIN users u ON u.id = r.student_id
  JOIN computers c ON c.id = r.computer_id`;

// SQLite has no true or false, only 1 or 0.
const toReservation = (row) => ({
  ...row,
  holidayCheckUnavailable: row.holidayCheckUnavailable === 1,
});

const toValues = (data) => [
  data.studentId,
  data.computerId,
  data.date,
  data.startTime,
  data.endTime,
  data.holidayCheckUnavailable ? 1 : 0,
];

// Refuses an overlapping reservation, then runs the INSERT or UPDATE.
// There is no await in here, so another request cannot take the slot in between.
function save(sql, values, data, ignoreId) {
  const sameDay = db.prepare(`${SELECT} WHERE r.reservation_date = ?`).all(data.date);
  checkConflicts(data, sameDay, ignoreId);
  try {
    return db.prepare(sql).run(...values);
  } catch (error) {
    if (error.errcode === FOREIGN_KEY_FAILED) {
      throw new ValidationError('That computer does not exist');
    }
    throw error;
  }
}

// Newest first. Without a studentId, returns everyone's reservations.
export async function listReservations(studentId = null) {
  return db
    .prepare(`${SELECT} WHERE ?1 IS NULL OR r.student_id = ?1 ORDER BY r.id DESC`)
    .all(studentId)
    .map(toReservation);
}

// Every reservation from one date to another, both included, in time order.
export async function listBetween(from, to) {
  return db
    .prepare(`${SELECT} WHERE r.reservation_date BETWEEN ? AND ?
              ORDER BY r.reservation_date, r.start_time`)
    .all(from, to)
    .map(toReservation);
}

export async function findReservation(id) {
  const row = db.prepare(`${SELECT} WHERE r.id = ?`).get(id);
  return row && toReservation(row);
}

export async function createReservation(data) {
  const { lastInsertRowid } = save(
    `INSERT INTO reservations
       (student_id, computer_id, reservation_date, start_time, end_time,
        holiday_check_unavailable)
     VALUES (?, ?, ?, ?, ?, ?)`,
    toValues(data),
    data
  );
  return findReservation(lastInsertRowid);
}

export async function updateReservation(id, data) {
  save(
    `UPDATE reservations
     SET student_id = ?, computer_id = ?, reservation_date = ?,
         start_time = ?, end_time = ?, holiday_check_unavailable = ?
     WHERE id = ?`,
    [...toValues(data), id],
    data,
    id
  );
  return findReservation(id);
}

export async function deleteReservation(id) {
  db.prepare('DELETE FROM reservations WHERE id = ?').run(id);
}
