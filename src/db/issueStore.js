// Each ? keeps user input separate from the SQL, which prevents SQL injection.
import { db } from './database.js';

const COLUMNS = `
  id,
  student_id AS "studentId",
  computer_id AS "computerId",
  (SELECT name FROM computers WHERE computers.id = computer_id) AS "computerName",
  category,
  part,
  description,
  status,
  created_at AS "createdAt"`;

export async function listIssues() {
  return db.prepare(`SELECT ${COLUMNS} FROM issues ORDER BY id`).all();
}

export async function findIssue(id) {
  return db.prepare(`SELECT ${COLUMNS} FROM issues WHERE id = ?`).get(id);
}

export async function createIssue({ studentId, computerId, category, part = null, description }) {
  return db
    .prepare(
      `INSERT INTO issues (student_id, computer_id, category, part, description)
       VALUES (?, ?, ?, ?, ?) RETURNING ${COLUMNS}`
    )
    .get(studentId, computerId, category, part, description);
}

export async function updateStatus(id, status) {
  return db
    .prepare(`UPDATE issues SET status = ? WHERE id = ? RETURNING ${COLUMNS}`)
    .get(status, id);
}

export async function deleteIssue(id) {
  db.prepare('DELETE FROM issues WHERE id = ?').run(id);
}
