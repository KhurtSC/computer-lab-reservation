import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkLogin,
  endSession,
  findSessionUser,
  register,
  SESSION_MS,
  startSession,
} from '../src/services/accountService.js';

process.env.SESSION_SECRET = 'only-for-tests';

const password = 'secret123';
const user = await register({ fullName: 'Ana Reyes', username: 'ana', password });

describe('register', () => {
  test('saves a hash instead of the password', () => {
    assert.equal(user.password, undefined);
    assert.ok(!user.passwordHash.includes(password));
  });

  test('rejects a taken username, even in capital letters', async () => {
    await assert.rejects(
      register({ fullName: 'Other Ana', username: 'ANA', password }),
      { status: 409 }
    );
  });
});

describe('checkLogin', () => {
  test('returns the user for the right password', async () => {
    assert.equal((await checkLogin({ username: 'ana', password })).id, user.id);
  });

  test('a wrong password and an unknown username give the same error', async () => {
    const expected = { status: 401, message: 'Wrong username or password' };
    await assert.rejects(checkLogin({ username: 'ana', password: 'wrong' }), expected);
    await assert.rejects(checkLogin({ username: 'nobody', password }), expected);
  });
});

describe('sessions', () => {
  test('the token finds its user until the session ends', async () => {
    const token = await startSession(user.id);
    assert.equal((await findSessionUser(token)).id, user.id);
    await endSession(token);
    assert.equal(await findSessionUser(token), undefined);
  });

  test('an unknown token finds nobody', async () => {
    assert.equal(await findSessionUser('made-up'), undefined);
  });

  test('a session works just before 8 hours but not at 8 hours', async () => {
    const started = (ago) => startSession(user.id, new Date(Date.now() - ago));
    assert.ok(await findSessionUser(await started(SESSION_MS - 60_000)));
    assert.equal(await findSessionUser(await started(SESSION_MS)), undefined);
  });
});
