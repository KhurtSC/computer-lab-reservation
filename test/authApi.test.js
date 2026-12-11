import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';
import { addComputers } from '../src/db/seedData.js';
import * as users from '../src/db/userStore.js';
import { hashPassword } from '../src/utils/passwords.js';

const juan = { username: 'juan01', fullName: 'Juan Cruz', password: 'secret-password' };
let server;
let url;

before(async () => {
  addComputers();
  await users.createUser({
    username: 'boss', fullName: 'Lab Boss', role: 'staff',
    passwordHash: await hashPassword('staff-password'),
  });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  url = `http://localhost:${server.address().port}/api`;
});

after(() => server.close());

const post = (path, body, headers = {}) =>
  fetch(url + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body && JSON.stringify(body),
  });
const cookieOf = (res) => res.headers.get('set-cookie').split(';')[0];
const me = (cookie) => fetch(`${url}/auth/me`, { headers: { cookie } });

describe('POST /api/auth/register', () => {
  test('creates a student and logs in, without sending the hash', async () => {
    const res = await post('/auth/register', { ...juan, role: 'staff' });
    const user = await res.json();
    assert.equal(res.status, 201);
    assert.deepEqual(Object.keys(user), ['id', 'username', 'fullName', 'role']);
    assert.equal(user.role, 'student'); // asking for staff changes nothing
    assert.equal(typeof user.id, 'number');
    assert.deepEqual(await (await me(cookieOf(res))).json(), user);
  });

  test('a taken username returns 409, in any letter case', async () => {
    assert.equal((await post('/auth/register', juan)).status, 409);
    assert.equal((await post('/auth/register', { ...juan, username: 'JUAN01' })).status, 409);
  });

  test('bad input and a missing body return 400', async () => {
    assert.equal((await post('/auth/register', { ...juan, password: 'short' })).status, 400);
    assert.equal((await post('/auth/register')).status, 400);
  });
});

describe('POST /api/auth/login', () => {
  test('sets a cookie that page scripts cannot read', async () => {
    const res = await post('/auth/login', { username: 'boss', password: 'staff-password' });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).role, 'staff');
    assert.match(res.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
    assert.doesNotMatch(res.headers.get('set-cookie'), /Secure/); // plain http here
  });

  test('behind HTTPS, as on Render, the cookie is Secure', async () => {
    const res = await post(
      '/auth/login',
      { username: 'boss', password: 'staff-password' },
      { 'x-forwarded-proto': 'https' }
    );
    assert.match(res.headers.get('set-cookie'), /Secure/);
  });

  test('a wrong username and a wrong password give the same 401', async () => {
    for (const body of [
      { username: 'boss', password: 'wrong' },
      { username: 'nobody', password: 'staff-password' },
      undefined,
    ]) {
      const res = await post('/auth/login', body);
      assert.equal(res.status, 401);
      assert.deepEqual(await res.json(), { error: 'Wrong username or password' });
    }
  });
});

describe('sessions', () => {
  test('after logging out, the old cookie no longer works', async () => {
    const cookie = cookieOf(
      await post('/auth/login', { username: 'boss', password: 'staff-password' })
    );
    assert.equal((await me(cookie)).status, 200);
    assert.equal((await post('/auth/logout', undefined, { cookie })).status, 204);
    assert.equal((await me(cookie)).status, 401);
  });

  test('no cookie, an invented cookie and the old test headers return 401', async () => {
    assert.equal((await fetch(`${url}/auth/me`)).status, 401);
    assert.equal((await me(`session=${'a'.repeat(64)}`)).status, 401);
    const headers = { 'x-user-id': '1', 'x-role': 'staff' };
    assert.equal((await fetch(`${url}/auth/me`, { headers })).status, 401);
  });

  test('an expired session does not work', async () => {
    const session = { tokenHash: 'old', userId: 1, expiresAt: new Date(Date.now() - 1) };
    await users.createSession(session);
    assert.equal(await users.findSessionUser('old'), undefined);
  });
});

describe('GET /api/computers', () => {
  test('returns the 40 computers to a logged-in user only', async () => {
    const cookie = cookieOf(
      await post('/auth/login', { username: 'boss', password: 'staff-password' })
    );
    const computers = await (await fetch(`${url}/computers`, { headers: { cookie } })).json();
    assert.equal(computers.length, 40);
    assert.deepEqual(computers[0], { id: 1, name: 'Lab 1 - PC 01' });
    assert.deepEqual(computers[39], { id: 40, name: 'Lab 2 - PC 20' });
    assert.equal((await fetch(`${url}/computers`)).status, 401);
  });
});

test('helmet sets security headers', async () => {
  const res = await fetch(`${url}/auth/me`);
  assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(res.headers.get('x-powered-by'), null);
});
