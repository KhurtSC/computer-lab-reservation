import { ValidationError } from '../utils/errors.js';

export const MIN_PASSWORD = 8;
const MAX_PASSWORD = 100;
const MAX_NAME = 80;

// Returns a clean copy of a new account, or throws.
// A role in the input is ignored: registration always creates a student.
export function validateRegistration(input = {}) {
  const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : '';
  const { username, password } = validateLogin(input);

  if (fullName.length < 2 || fullName.length > MAX_NAME) {
    throw new ValidationError(`Full name must be 2 to ${MAX_NAME} characters`);
  }
  if (!/^[a-z0-9._]{3,30}$/.test(username)) {
    throw new ValidationError(
      'Username must be 3 to 30 letters, numbers, dots or underscores'
    );
  }
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    throw new ValidationError(
      `Password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters`
    );
  }
  return { fullName, username, password, role: 'student' };
}

// Usernames are saved in lowercase, so "Ana" and "ana" are the same account.
export function validateLogin(input = {}) {
  const { username, password } = input;
  if (typeof username !== 'string' || !username.trim()) {
    throw new ValidationError('Enter your username');
  }
  if (typeof password !== 'string' || !password) {
    throw new ValidationError('Enter your password');
  }
  return { username: username.trim().toLowerCase(), password };
}
