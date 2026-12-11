import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRegistration } from '../src/services/authRules.js';
import { hashPassword, verifyPassword } from '../src/utils/passwords.js';

const good = { username: 'juan_01', fullName: 'Juan Cruz', password: '12345678' };

describe('validateRegistration', () => {
  test('cleans the input and always makes a student', () => {
    const input = { ...good, username: ' Juan_01 ', fullName: ' Juan Cruz ', role: 'staff' };
    assert.deepEqual(validateRegistration(input), { ...good, role: 'student' });
  });

  test('accepts the shortest and longest allowed values', () => {
    validateRegistration({ username: 'abc', fullName: 'J', password: 'a'.repeat(8) });
    validateRegistration({
      username: 'a'.repeat(30), fullName: 'J'.repeat(100), password: 'a'.repeat(100),
    });
  });

  for (const [name, change] of [
    ['a short username', { username: 'ab' }],
    ['a long username', { username: 'a'.repeat(31) }],
    ['a username with a space', { username: 'juan cruz' }],
    ['a username with HTML', { username: '<b>juan</b>' }],
    ['an empty name', { fullName: '   ' }],
    ['a long name', { fullName: 'J'.repeat(101) }],
    ['a short password', { password: '1234567' }],
    ['a long password', { password: 'a'.repeat(101) }],
    ['a password that is not text', { password: 12345678 }],
  ]) {
    test(`rejects ${name}`, () => {
      assert.throws(() => validateRegistration({ ...good, ...change }), { status: 400 });
    });
  }
});

describe('passwords', () => {
  test('the hash hides the password and only the right password matches', async () => {
    const stored = await hashPassword(good.password);
    assert.doesNotMatch(stored, /12345678/);
    assert.equal(await verifyPassword(good.password, stored), true);
    assert.equal(await verifyPassword('12345679', stored), false);
  });

  test('the same password gets a different hash each time', async () => {
    assert.notEqual(await hashPassword('same'), await hashPassword('same'));
  });
});
