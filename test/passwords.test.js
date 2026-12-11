import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../src/utils/passwords.js';

describe('hashPassword', () => {
  test('returns a salt and a hash, not the password', async () => {
    const stored = await hashPassword('correct horse');
    assert.match(stored, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  });

  test('rejects a missing password', async () => {
    await assert.rejects(hashPassword(undefined), TypeError);
  });

  test('the same password gets a different hash each time', async () => {
    assert.notEqual(await hashPassword('same'), await hashPassword('same'));
  });
});

describe('verifyPassword', () => {
  test('accepts the right password', async () => {
    assert.equal(await verifyPassword('secret123', await hashPassword('secret123')), true);
  });

  test('refuses a wrong password', async () => {
    assert.equal(await verifyPassword('secret124', await hashPassword('secret123')), false);
  });

  test('one different letter case is enough to refuse', async () => {
    assert.equal(await verifyPassword('Secret123', await hashPassword('secret123')), false);
  });

  test('rejects a missing password', async () => {
    await assert.rejects(verifyPassword(undefined, await hashPassword('x')), TypeError);
  });
});
