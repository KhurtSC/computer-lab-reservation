import { after, before, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { fakeUser } from '../src/middleware/auth.js';
import { holidayRoutes } from '../src/routes/holidayRoutes.js';
import { setFetch } from '../src/services/holidayService.js';

process.env.FAKE_LOGIN = 'true';

// Temporary test app. Use src/app.js instead once it mounts the holiday routes.
const app = express();
app.use(fakeUser);
app.use('/api/holidays', holidayRoutes);
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message });
});

const student = { 'x-user-id': '1', 'x-role': 'student' };
const christmas = {
  date: '2026-12-25',
  name: 'Christmas Day',
  nationalHoliday: true,
  holidayTypes: ['Public'],
};
let server;
let url;

before((t, done) => {
  server = app.listen(0, () => {
    url = `http://localhost:${server.address().port}/api/holidays`;
    done();
  });
});

after(() => server.close());

test('a logged-in user gets the holidays', async () => {
  setFetch(async () => Response.json([christmas]));
  const res = await fetch(`${url}?year=2026`, { headers: student });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), [{ date: '2026-12-25', name: 'Christmas Day' }]);
});

test('a bad or missing year returns 400', async () => {
  for (const query of ['?year=abc', '']) {
    const res = await fetch(url + query, { headers: student });
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /4 digits/);
  }
});

test('no login returns 401', async () => {
  const res = await fetch(`${url}?year=2026`);
  assert.equal(res.status, 401);
});

test('when the holiday API is down, returns 503 with a friendly message', async () => {
  mock.method(console, 'error', () => {});
  setFetch(async () => {
    throw new Error('no internet');
  });
  const res = await fetch(`${url}?year=2026`, { headers: student });
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), {
    error: 'Holiday check unavailable. Please try again later.',
  });
});
