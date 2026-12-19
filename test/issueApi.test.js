import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';
import { loginAs } from './helpers/login.js';

const report = { computerId: 3, category: 'hardware', part: 'system-unit', description: 'No power' };
let server;
let url;

before((t, done) => {
  server = app.listen(0, () => {
    url = `http://localhost:${server.address().port}/api/issues`;
    done();
  });
});

after(() => server.close());

async function call(path, { method = 'GET', body, role = 'student', userId = 1 } = {}) {
  return fetch(url + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      cookie: await loginAs(userId, role),
    },
    body: body && JSON.stringify(body),
  });
}

test('a student creates an issue', async () => {
  const res = await call('', { method: 'POST', body: report });
  assert.equal(res.status, 201);
  const issue = await res.json();
  assert.equal(issue.status, 'Open');
  assert.equal(issue.computerName, 'Lab 1 - PC 03');
});

test('the part is saved with a hardware issue and left out of others', async () => {
  const hardware = await (await call('', { method: 'POST', body: { ...report, part: 'mouse' } })).json();
  assert.equal(hardware.part, 'mouse');
  const software = await (await call('', { method: 'POST', body: { ...report, category: 'software', part: 'mouse' } })).json();
  assert.equal(software.part, null);
});

test('a hardware issue without a part returns 400', async () => {
  const res = await call('', { method: 'POST', body: { ...report, part: undefined } });
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: 'Choose the hardware part' });
});

test('bad input returns 400', async () => {
  const res = await call('', { method: 'POST', body: {} });
  assert.equal(res.status, 400);
});

test('an issue on a computer that does not exist returns 400', async () => {
  const res = await call('', { method: 'POST', body: { ...report, computerId: 41 } });
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: 'That computer does not exist' });
});

test('a missing issue returns 404', async () => {
  for (const id of ['999', 'abc', '99999999999']) {
    assert.equal((await call(`/${id}`)).status, 404);
  }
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
  const staff = { role: 'staff', userId: 100 };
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