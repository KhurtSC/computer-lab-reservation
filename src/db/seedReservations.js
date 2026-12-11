// 20 sample reservations for npm run seed: 4 a day from January 11 to 15, 2027.
// They use students 1 to 20 and computers 1 to 20, so none of them overlap.
const DATES = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'];
const TIMES = [
  ['08:00', '09:00'],
  ['09:30', '11:00'],
  ['13:00', '15:00'],
  ['16:00', '17:30'],
];

export const sampleReservations = DATES.flatMap((date, day) =>
  TIMES.map(([startTime, endTime], slot) => {
    const number = day * TIMES.length + slot + 1; // 1 to 20
    return { studentId: number, computerId: number, date, startTime, endTime };
  })
);

// Safe to run again: rows that are already there are skipped.
export async function seedReservations(pool) {
  for (const item of sampleReservations) {
    await pool.query(
      `INSERT INTO reservations
         (student_id, computer_id, reservation_date, start_time, end_time)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT DO NOTHING`,
      [item.studentId, item.computerId, item.date, item.startTime, item.endTime]
    );
  }
}
