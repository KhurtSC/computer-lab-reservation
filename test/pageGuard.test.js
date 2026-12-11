import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';
import { loginAs } from './helpers/login.js';

let server;
let url;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  url = `http://localhost:${server.address().port}`;
});

after(() => server.close());

const get = (path, headers = {}) => fetch(url + path, { headers, redirect: 'manual' });

for (const page of ['reservations.html', 'student.html', 'staff-reservations.html', 'staff.html']) {
  test(`sends a logged-out visitor from ${page} to the login page`, async () => {
    const res = await get(`/${page}`);
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), `/login.html?next=${page}`);
  });
}

test('also guards the page when the .html is left off', async () => {
  const res = await get('/staff');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login.html?next=staff.html');
});

test('sends the page to a logged-in user', async () => {
  const res = await get('/reservations.html', { cookie: await loginAs(901, 'student') });
  assert.equal(res.status, 200);
});

test('still sends a page to the wrong role, so it can explain who the page is for', async () => {
  const res = await get('/staff.html', { cookie: await loginAs(902, 'student') });
  assert.equal(res.status, 200);
});

test('does not guard public pages or files', async () => {
  for (const path of ['/', '/index.html', '/login.html', '/register.html', '/js/pages.js', '/css/styles.css']) {
    const res = await get(path);
    assert.equal(res.status, 200, path);
  }
});

test('treats an expired or made-up session as logged out', async () => {
  const res = await get('/staff.html', { cookie: `session=${'0'.repeat(64)}` });
  assert.equal(res.status, 302);
});
