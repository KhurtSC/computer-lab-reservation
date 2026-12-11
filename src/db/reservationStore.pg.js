// The PostgreSQL version of reservationStore.js, with the same function names.
// $1, $2... keep user input separate from the SQL, which prevents SQL injection.
import { HttpError, ValidationError } from '../utils/errors.js';

// Dates and times are turned into text here, so they look the same as in the API.
const SELECT = `
  SELECT r.id,
         r.student_id AS "studentId",
         u.full_name AS "studentName",
         r.computer_id AS "computerId",
         c.name AS "computerName",
         to_char(r.reservation_date, 'YYYY-MM-DD') AS "date",
         to_char(r.start_time, 'HH24:MI') AS "startTime",
         to_char(r.end_time, 'HH24:MI') AS "endTime",
         r.holiday_check_unavailable AS "holidayCheckUnavailable",
         r.created_at AS "createdAt"
  FROM reservations r
  JOIN users u ON u.id = r.student_id
  JOIN computers c ON c.id = r.computer_id`;

// Turns a database error into one the user can understand.
function explain(error) {
  if (error.code === '23P01') { // an exclusion constraint refused the row
    return new HttpError(
      409,
      error.constraint === 'no_student_overlap'
        ? 'You already have a reservation at that time'
        : 'This computer is already reserved at that time'
    );
  }
  // 23503: no such computer. 22003: the number is too big to be an id.
  if (error.code === '23503' || error.code === '22003') {
    return new ValidationError('That computer does not exist');
  }
  return error;
}

const toValues = (data) => [
  data.studentId,
  data.computerId,
  data.date,
  data.startTime,
  data.endTime,
  data.holidayCheckUnavailable,
];

// pool is the shared pg pool. Tests pass a fake one.
export function createPgStore(pool) {
  async function listReservations(studentId = null) {
    const { rows } = await pool.query(
      `${SELECT} WHERE CAST($1 AS int) IS NULL OR r.student_id = $1 ORDER BY r.id DESC`,
      [studentId]
    );
    return rows;
  }

  async function findReservation(id) {
    const { rows } = await pool.query(`${SELECT} WHERE r.id = $1`, [id]);
    return rows[0];
  }

  async function createReservation(data) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO reservations
           (student_id, computer_id, reservation_date, start_time, end_time,
            holiday_check_unavailable)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        toValues(data)
      );
      return await findReservation(rows[0].id);
    } catch (error) {
      throw explain(error);
    }
  }

  async function updateReservation(id, data) {
    try {
      await pool.query(
        `UPDATE reservations
         SET student_id = $1, computer_id = $2, reservation_date = $3,
             start_time = $4, end_time = $5, holiday_check_unavailable = $6
         WHERE id = $7`,
        [...toValues(data), id]
      );
      return await findReservation(id);
    } catch (error) {
      throw explain(error);
    }
  }

  async function deleteReservation(id) {
    await pool.query('DELETE FROM reservations WHERE id = $1', [id]);
  }

  return {
    listReservations,
    findReservation,
    createReservation,
    updateReservation,
    deleteReservation,
  };
}
