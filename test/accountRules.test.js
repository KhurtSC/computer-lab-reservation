import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateLogin, validateRegistration } from '../src/services/accountRules.js';

const good = { fullName: ' Ana Reyes ', username: 'Ana.Reyes', password: 'secret123' };

describe('validateRegistration', () => {
  test('returns a clean copy', () => {
    assert.deepEqual(validateRegistration(good), {
      fullName: 'Ana Reyes',
      username: 'ana.reyes',
      password: 'secret123',
      role: 'student',
    });
  });

  test('always creates a student, whatever role is sent', () => {
    assert.equal(validateRegistration({ ...good, role: 'staff' }).role, 'student');
  });

  test('rejects missing or wrong input', () => {
    assert.throws(() => validateRegistration(), /username/);
    assert.throws(() => validateRegistration({ ...good, fullName: '' }), /Full name/);
    assert.throws(() => validateRegistration({ ...good, fullName: ['Ana'] }), /Full name/);
    assert.throws(() => validateRegistration({ ...good, username: 'ana reyes' }), /Username/);
  });

  test('accepts 8 and 100 character passwords but not 7 or 101', () => {
    const withLength = (length) =>
      validateRegistration({ ...good, password: 'a'.repeat(length) });
    withLength(8);
    withLength(100);
    assert.throws(() => withLength(7), /Password/);
    assert.throws(() => withLength(101), /Password/);
  });

  test('accepts 3 and 30 character usernames but not 2 or 31', () => {
    const withLength = (length) =>
      validateRegistration({ ...good, username: 'a'.repeat(length) });
    withLength(3);
    withLength(30);
    assert.throws(() => withLength(2), /Username/);
    assert.throws(() => withLength(31), /Username/);
  });
});

describe('validateLogin', () => {
  test('puts the username in lowercase and keeps the password as it is', () => {
    assert.deepEqual(validateLogin({ username: ' ANA ', password: ' Pass ' }), {
      username: 'ana',
      password: ' Pass ',
    });
  });

  test('rejects a missing password', () => {
    assert.throws(() => validateLogin({ username: 'ana' }), /Enter your password/);
  });

  test('rejects a username of only spaces', () => {
    assert.throws(() => validateLogin({ username: '  ', password: 'x' }), /Enter your username/);
  });
});
