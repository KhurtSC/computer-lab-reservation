// The PostgreSQL version of issueStore.js, with the same function names.
import { ValidationError } from '../utils/errors.js';

const COLUMNS = `
  id, student_id AS "studentId", computer_id AS "computerId",
  category, description, status, created_at AS "createdAt"`;

// pool is the shared pg pool. Tests pass a fake one.
export function createPgIssueStore(pool) {
  async function listIssues() {
    const { rows } = await pool.query(`SELECT ${COLUMNS} FROM issues ORDER BY id`);
    return rows;
  }

  async function findIssue(id) {
    const { rows } = await pool.query(`SELECT ${COLUMNS} FROM issues WHERE id = $1`, [id]);
    return rows[0];
  }

  async function createIssue({ studentId, computerId, category, description }) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO issues (student_id, computer_id, category, description)
         VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
        [studentId, computerId, category, description]
      );
      return rows[0];
    } catch (error) {
      // 23503: no such computer. 22003: the number is too big to be an id.
      if (error.code === '23503' || error.code === '22003') {
        throw new ValidationError('That computer does not exist');
      }
      throw error;
    }
  }

  async function updateStatus(id, status) {
    const { rows } = await pool.query(
      `UPDATE issues SET status = $1 WHERE id = $2 RETURNING ${COLUMNS}`,
      [status, id]
    );
    return rows[0];
  }

  async function deleteIssue(id) {
    await pool.query('DELETE FROM issues WHERE id = $1', [id]);
  }

  return { listIssues, findIssue, createIssue, updateStatus, deleteIssue };
}
