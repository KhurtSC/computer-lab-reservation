import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';

// These tests use the real login, so the header login stays off.
delete process.env.FAKE_LOGIN;
process.env.SESSION_SECRET = 'only-for-tests';

const ana = { fullName: 'Ana Reyes', username: 'ana', password: 'secret123' };
let server;
let url;

before((t, done) => {
  server = app.listen(0, () => {
    url = `http://localhost:${server.address().port}/api`;
    done();
  });
});

after(() => server.close());

function post(path, body, cookie = '') {
  return fetch(url + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie },
    body: JSON.stringify(body),
  });
}

const get = (path, cookie = '') => fetch(url + path, { headers: { cookie } });
const cookieOf = (res) => res.headers.get('set-cookie').split(';')[0];

test('a new student is created, logged in and can log out', async () => {
  const created = await post('/auth/register', { ...ana, role: 'staff' });
  assert.equal(created.status, 201);
  const user = await created.json();
  assert.deepEqual(user, {
    id: user.id, fullName: 'Ana Reyes', username: 'ana', role: 'student',
  });
  assert.equal(typeof user.id, 'number');

  const cookie = cookieOf(created);
  const me = await get('/auth/me', cookie);
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), user);

  assert.equal((await post('/auth/logout', {}, cookie)).status, 204);
  assert.equal((await get('/auth/me', cookie)).status, 401); // the old cookie is useless
});

describe('POST /api/auth/register', () => {
  test('bad input returns 400', async () => {
    const res = await post('/auth/register', { ...ana, password: 'short' });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'Password must be 8 to 100 characters' });
  });

  test('a taken username returns 409', async () => {
    const res = await post('/auth/register', ana);
    assert.equal(res.status, 409);
    assert.deepEqual(await res.json(), { error: 'That username is already taken' });
  });
});

describe('POST /api/auth/login', () => {
  test('the right password returns the user and a protected cookie', async () => {
    const res = await post('/auth/login', ana);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).passwordHash, undefined);
    assert.match(res.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  });

  test('a wrong password returns 401 and no cookie', async () => {
    const res = await post('/auth/login', { ...ana, password: 'wrong' });
    assert.equal(res.status, 401);
    assert.equal(res.headers.get('set-cookie'), null);
  });

  test('missing fields and a missing body return 400', async () => {
    assert.equal((await post('/auth/login', {})).status, 400);
    assert.equal((await fetch(`${url}/auth/login`, { method: 'POST' })).status, 400);
  });
});

test('logging out without a login still returns 204', async () => {
  assert.equal((await post('/auth/logout', {})).status, 204);
});

test('a student session cannot use a staff endpoint', async () => {
  const cookie = cookieOf(await post('/auth/login', ana));
  assert.equal((await get('/issues/summary', cookie)).status, 403);
});

test('login headers do nothing when FAKE_LOGIN is off', async () => {
  const res = await fetch(`${url}/auth/me`, {
    headers: { 'x-user-id': '1', 'x-role': 'staff' },
  });
  assert.equal(res.status, 401);
});

describe('GET /api/computers', () => {
  test('a logged-in user gets the computers', async () => {
    const cookie = cookieOf(await post('/auth/login', ana));
    const res = await get('/computers', cookie);
    const computers = await res.json();
    assert.equal(res.status, 200);
    assert.equal(computers.length, 40);
    assert.deepEqual(computers[0], { id: 1, name: 'Lab 1 - PC 01' });
    assert.deepEqual(computers[39], { id: 40, name: 'Lab 2 - PC 20' });
  });

  test('no login returns 401', async () => {
    assert.equal((await get('/computers')).status, 401);
  });

  test('a path below it returns 404', async () => {
    assert.equal((await get('/computers/1')).status, 404);
  });
});
