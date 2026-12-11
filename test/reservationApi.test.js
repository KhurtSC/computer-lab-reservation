import { after, before, beforeEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { fakeUser } from '../src/middleware/auth.js';
import { reservationRoutes } from '../src/routes/reservationRoutes.js';
import { setFetch } from '../src/services/holidayService.js';
import { manilaNow } from '../src/utils/time.js';

process.env.FAKE_LOGIN = 'true';

// Temporary test app. Use src/app.js instead once it mounts the reservation routes.
const app = express();
app.use(express.json());
app.use(fakeUser);
app.use('/api/reservations', reservationRoutes);
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message });
});

// The server uses the real clock here, so the dates must be in the future.
const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days) => manilaNow(new Date(Date.now() + days * DAY)).date;
const good = { computerId: 1, date: daysFromNow(7), startTime: '09:00', endTime: '10:00' };
const holiday = daysFromNow(8);

let server;
let url;

before((t, done) => {
  mock.method(console, 'error', () => {}); // keep the output clean
  server = app.listen(0, () => {
    url = `http://localhost:${server.address().port}/api/reservations`;
    done();
  });
});

after(() => server.close());

// Every test starts with a working (fake) holiday API that has one holiday.
beforeEach(() => {
  setFetch(async () => Response.json([
    { date: holiday, name: 'Test Day', nationalHoliday: true, holidayTypes: ['Public'] },
  ]));
});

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

const staff = { role: 'staff', userId: 100 };
const reserve = (changes, userId) =>
  call('', { method: 'POST', body: { ...good, ...changes }, userId });

// Creates a reservation that a test needs, and returns it.
async function reserved(changes, userId) {
  const res = await reserve(changes, userId);
  assert.equal(res.status, 201);
  return res.json();
}

describe('POST /api/reservations', () => {
  test('a student reserves a computer', async () => {
    const res = await reserve({ computerId: 1, studentId: 55 }, 1);
    const saved = await res.json();
    assert.equal(res.status, 201);
    assert.equal(saved.studentId, 1); // from the login, not from the body
    assert.equal(saved.holidayCheckUnavailable, false);
  });

  test('bad input returns 400', async () => {
    const res = await reserve({ computerId: 2, endTime: '08:00' }, 2);
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'End time must be after start time' });
  });

  test('a missing body returns 400', async () => {
    assert.equal((await call('', { method: 'POST' })).status, 400);
  });

  test('a holiday returns 400', async () => {
    const res = await reserve({ computerId: 2, date: holiday }, 2);
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /Test Day/);
  });

  test('a taken computer returns 409, but the next hour is free', async () => {
    await reserved({ computerId: 10 }, 10);
    assert.equal((await reserve({ computerId: 10 }, 11)).status, 409);
    await reserved({ computerId: 10, startTime: '10:00', endTime: '11:00' }, 11);
  });

  test('two students at the same moment: only one gets the computer', async () => {
    const results = await Promise.all([
      reserve({ computerId: 12 }, 12),
      reserve({ computerId: 12 }, 13),
    ]);
    const statuses = results.map((res) => res.status).sort();
    assert.deepEqual(statuses, [201, 409]);
  });

  test('when the holiday API is down, the reservation is saved and marked', async () => {
    setFetch(async () => {
      throw new Error('no internet');
    });
    const saved = await reserved({ computerId: 14 }, 14);
    assert.equal(saved.holidayCheckUnavailable, true);
  });

  test('staff cannot reserve', async () => {
    assert.equal((await call('', { ...staff, method: 'POST', body: good })).status, 403);
  });
});

describe('GET /api/reservations', () => {
  test('students see their own, staff see all with the newest first', async () => {
    const first = await reserved({ computerId: 20 }, 20);
    const second = await reserved({ computerId: 21 }, 21);

    const own = await (await call('', { userId: 20 })).json();
    assert.deepEqual(own.map((item) => item.id), [first.id]);

    const all = await (await call('', staff)).json();
    assert.deepEqual(all.slice(0, 2).map((item) => item.id), [second.id, first.id]);
  });

  test('only the owner and staff can view one', async () => {
    const { id } = await reserved({ computerId: 22 }, 22);
    assert.equal((await call(`/${id}`, { userId: 22 })).status, 200);
    assert.equal((await call(`/${id}`, staff)).status, 200);
    assert.equal((await call(`/${id}`, { userId: 23 })).status, 403);
  });

  test('an unknown id returns 404', async () => {
    for (const id of ['999', '0', 'abc', '1.5', '99999999999']) {
      assert.equal((await call(`/${id}`)).status, 404);
    }
  });

  test('no login returns 401', async () => {
    assert.equal((await fetch(url)).status, 401);
  });
});

describe('PUT /api/reservations/:id', () => {
  const edit = (id, changes, options) =>
    call(`/${id}`, { method: 'PUT', body: { ...good, ...changes }, ...options });

  test('the owner moves a reservation, even over its own old time', async () => {
    const { id } = await reserved({ computerId: 30 }, 30);
    const changes = { computerId: 30, startTime: '09:30', endTime: '10:30' };
    const res = await edit(id, changes, { userId: 30 });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).startTime, '09:30');
  });

  test('every rule is checked again', async () => {
    await reserved({ computerId: 31 }, 31);
    const { id } = await reserved({ computerId: 32 }, 32);
    const status = async (changes) =>
      (await edit(id, { computerId: 32, ...changes }, { userId: 32 })).status;

    assert.equal(await status({ endTime: '12:00' }), 400); // longer than 2 hours
    assert.equal(await status({ date: holiday }), 400);
    assert.equal(await status({ computerId: 31 }), 409); // taken by student 31
  });

  test('others and staff get 403, an unknown id gets 404', async () => {
    const { id } = await reserved({ computerId: 33 }, 33);
    assert.equal((await edit(id, {}, { userId: 34 })).status, 403);
    assert.equal((await edit(id, {}, staff)).status, 403);
    assert.equal((await edit(999, {}, { userId: 33 })).status, 404);
  });
});

describe('DELETE /api/reservations/:id', () => {
  const remove = (id, options) => call(`/${id}`, { method: 'DELETE', ...options });

  test('the owner and staff can delete, others cannot', async () => {
    const first = await reserved({ computerId: 40 }, 40);
    assert.equal((await remove(first.id, { userId: 41 })).status, 403);
    assert.equal((await remove(first.id, { userId: 40 })).status, 204);
    assert.equal((await remove(first.id, { userId: 40 })).status, 404);

    const second = await reserved({ computerId: 40 }, 40); // the slot is free again
    assert.equal((await remove(second.id, staff)).status, 204);
  });
});
