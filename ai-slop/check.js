// Runs the same checks against any version: set BASE_URL to choose.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.BASE_URL || 'http://localhost:3000';
const good = { computerId: '3', category: 'hardware', description: 'No power' };

// Our version needs a login (run npm run seed first). The slop version has none,
// so it answers 404 without a cookie and the checks continue without one.
async function logIn(username) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: 'LabSample2026' }),
  });
  return res.headers.get('set-cookie')?.split(';')[0] ?? '';
}

const cookies = { student: await logIn('student01'), staff: await logIn('staff01') };

function call(method, path, body, role = 'student') {
  return fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', cookie: cookies[role] },
    body: body && JSON.stringify(body),
  });
}

const cases = [
  ['accepts a good report', good, 201],
  ['rejects an empty report', {}, 400],
  ['rejects an unknown category', { ...good, category: 'food' }, 400],
  ['rejects a very long description', { ...good, description: 'a'.repeat(501) }, 400],
];

for (const [name, body, status] of cases) {
  test(name, async () => {
    assert.equal((await call('POST', '/api/issues', body)).status, status);
  });
}

test('returns 404 for a missing issue', async () => {
  const res = await call('PUT', '/api/issues/999', { status: 'In progress' }, 'staff');
  assert.equal(res.status, 404);
});