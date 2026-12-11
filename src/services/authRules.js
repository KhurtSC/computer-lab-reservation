import { ValidationError } from '../utils/errors.js';

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 100;
const MAX_NAME = 100;

// 'Juan01' and 'juan01' are the same account.
export function cleanUsername(username) {
  return String(username ?? '').trim().toLowerCase();
}

// Returns a clean copy of a new account, or throws.
// A role in the input is ignored on purpose: registering always makes a student.
export function validateRegistration(input = {}) {
  const username = cleanUsername(input.username);
  const fullName = String(input.fullName ?? '').trim();
  const { password } = input;

  if (!fullName || fullName.length > MAX_NAME) {
    throw new ValidationError(`Full name must be 1 to ${MAX_NAME} characters`);
  }
  if (!/^[a-z0-9_]{3,30}$/.test(username)) {
    throw new ValidationError(
      'Username must be 3 to 30 letters, numbers or underscores'
    );
  }
  if (
    typeof password !== 'string' ||
    password.length < MIN_PASSWORD ||
    password.length > MAX_PASSWORD
  ) {
    throw new ValidationError(
      `Password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters`
    );
  }
  return { username, fullName, password, role: 'student' };
}
