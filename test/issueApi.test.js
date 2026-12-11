import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';

process.env.FAKE_LOGIN = 'true';

const report = { computerId: 3, category: 'hardware', description: 'No power' };
let server;
let url;

before((t, done) => {
  server = app.listen(0, () => {
    url = `http://localhost:${server.address().port}/api/issues`;
    done();
  });
});

after(() => server.close());

function call(path, { method = 'GET', body, role = 'student', userId = 1 } = {}) {
  return fetch(url + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': String(userId),
      'x-role': role,
    },
    body: body && JSON.stringify(body),
  });
}

test('a student creates an issue', async () => {
  const res = await call('', { method: 'POST', body: report });
  assert.equal(res.status, 201);
  assert.equal((await res.json()).status, 'Open');
});

test('bad input returns 400', async () => {
  const res = await call('', { method: 'POST', body: {} });
  assert.equal(res.status, 400);
});

test('a missing issue returns 404', async () => {
  const res = await call('/999');
  assert.equal(res.status, 404);
});

test('no login returns 401', async () => {
  const res = await fetch(url);
  assert.equal(res.status, 401);
});

test('another student cannot view the issue', async () => {
  const res = await call('/1', { userId: 2 });
  assert.equal(res.status, 403);
});

test('staff update, count and delete', async () => {
  const staff = { role: 'staff' };
  const updated = await call('/1', {
    ...staff,
    method: 'PUT',
    body: { status: 'In progress' },
  });
  assert.equal(updated.status, 200);

  const totals = await (await call('/summary', staff)).json();
  assert.equal(totals['In progress'], 1);

  const deleted = await call('/1', { ...staff, method: 'DELETE' });
  assert.equal(deleted.status, 204);
});