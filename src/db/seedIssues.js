// 20 sample issues for npm run seed, reported by students 1 to 20.
const PROBLEMS = [
  ['hardware', 'The monitor does not turn on'],
  ['software', 'The code editor closes by itself'],
  ['network', 'There is no internet connection'],
  ['other', 'The chair at this computer is broken'],
  ['hardware', 'Some keys on the keyboard do not work'],
];
const STATUSES = ['Open', 'In progress', 'Resolved', 'Open'];

export const sampleIssues = STATUSES.flatMap((status, group) =>
  PROBLEMS.map(([category, description], index) => {
    const number = group * PROBLEMS.length + index + 1; // 1 to 20
    return { id: number, studentId: number, computerId: number, category, description, status };
  })
);

// Safe to run again: rows that are already there are skipped.
export async function seedIssues(pool) {
  for (const item of sampleIssues) {
    await pool.query(
      `INSERT INTO issues (id, student_id, computer_id, category, description, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT DO NOTHING`,
      [item.id, item.studentId, item.computerId, item.category, item.description, item.status]
    );
  }
}
