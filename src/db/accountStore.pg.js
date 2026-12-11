// The PostgreSQL version of accountStore.js, with the same function names.
// $1, $2... keep user input separate from the SQL, which prevents SQL injection.
import { HttpError } from '../utils/errors.js';

const COLUMNS = `
  u.id, u.full_name AS "fullName", u.username, u.password_hash AS "passwordHash", u.role`;

// pool is the shared pg pool. Tests pass a fake one.
export function createPgAccountStore(pool) {
  async function createUser({ fullName, username, passwordHash, role }) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO users AS u (full_name, username, password_hash, role)
         VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
        [fullName, username, passwordHash, role]
      );
      return rows[0];
    } catch (error) {
      // 23505: the UNIQUE rule on username refused the row.
      if (error.code === '23505') {
        throw new HttpError(409, 'That username is already taken');
      }
      throw error;
    }
  }

  async function findUserByUsername(username) {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS} FROM users u WHERE u.username = $1`,
      [username]
    );
    return rows[0];
  }

  async function createSession({ tokenHash, userId, expiresAt }) {
    await pool.query('DELETE FROM sessions WHERE expires_at <= now()'); // clean up old ones
    await pool.query(
      'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
      [tokenHash, userId, expiresAt]
    );
  }

  // Returns the user who owns the session, unless it has expired.
  async function findSessionUser(tokenHash) {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS}
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [tokenHash]
    );
    return rows[0];
  }

  async function deleteSession(tokenHash) {
    await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
  }

  return { createUser, findUserByUsername, createSession, findSessionUser, deleteSession };
}
