// Runs the real stores and SQL on a temporary SQLite database in memory.
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createPgAccountStore } from '../src/db/accountStore.pg.js';
import { createPgComputerStore, sampleComputers } from '../src/db/computerStore.js';
import { createPgIssueStore } from '../src/db/issueStore.pg.js';
import { createPgStore } from '../src/db/reservationStore.pg.js';
import { seedAccounts } from '../src/db/seedAccounts.js';
import { seedIssues } from '../src/db/seedIssues.js';
import { seedReservations } from '../src/db/seedReservations.js';
import { createSqlitePool } from '../src/db/sqlitePool.js';

const pool = createSqlitePool(':memory:');
after(() => pool.end());

async function seed() {
  await seedAccounts(pool, 'only-for-tests');
  for (const { id, name } of sampleComputers) {
    await pool.query(
      'INSERT INTO computers (id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, name]
    );
  }
  await seedReservations(pool);
  await seedIssues(pool);
}
await seed();

const accounts = createPgAccountStore(pool);
const reservations = createPgStore(pool);
const issues = createPgIssueStore(pool);

test('seeding again adds nothing', async () => {
  await seed();
  assert.equal((await reservations.listReservations()).length, 20);
  assert.equal((await issues.listIssues()).length, 20);
  assert.equal((await createPgComputerStore(pool).listComputers()).length, 40);
});

describe('accounts', () => {
  const account = { fullName: 'New', username: 'new', passwordHash: 'x', role: 'student' };

  test('new accounts start at id 1001 and usernames are unique', async () => {
    assert.equal((await accounts.createUser(account)).id, 1001);
    await assert.rejects(accounts.createUser(account), { status: 409 });
  });

  test('a session finds its user until it expires', async () => {
    const save = (tokenHash, ms) =>
      accounts.createSession({ tokenHash, userId: 1, expiresAt: new Date(Date.now() + ms) });
    await save('fresh', 60_000);
    await save('old', -1);
    assert.equal((await accounts.findSessionUser('fresh')).username, 'student01');
    assert.equal(await accounts.findSessionUser('old'), undefined);
  });
});

describe('reservations', () => {
  const good = {
    studentId: 1, computerId: 30, date: '2027-02-01',
    startTime: '09:00', endTime: '10:00', holidayCheckUnavailable: true,
  };

  test('saves one with the names, text dates and a real boolean', async () => {
    const { id, createdAt, ...saved } = await reservations.createReservation(good);
    assert.deepEqual(saved, {
      ...good, studentName: 'Ana Reyes', computerName: 'Lab 2 - PC 10',
    });
    assert.equal((await reservations.listReservations(1)).length, 2);
  });

  test('refuses an overlap, but back-to-back is fine', async () => {
    const create = (changes) => reservations.createReservation({ ...good, ...changes });
    await assert.rejects(create({ studentId: 2, startTime: '09:59', endTime: '11:00' }), {
      status: 409, message: 'This computer is already reserved at that time',
    });
    await assert.rejects(create({ computerId: 31 }), {
      status: 409, message: 'You already have a reservation at that time',
    });
    const next = await create({ startTime: '10:00', endTime: '11:00' });

    const update = (changes) => reservations.updateReservation(next.id, { ...good, ...changes });
    await assert.rejects(update({ startTime: '09:30', endTime: '10:30' }), { status: 409 });
    const edited = await update({ startTime: '10:30', endTime: '11:30' }); // overlaps only itself
    assert.equal(edited.startTime, '10:30');
  });

  test('an unknown computer returns 400', async () => {
    await assert.rejects(
      reservations.createReservation({ ...good, computerId: 999, studentId: 3 }), { status: 400 }
    );
  });
});

test('an issue can be created, updated and deleted', async () => {
  const report = { studentId: 1, computerId: 3, category: 'other', description: 'No power' };
  const { id, status } = await issues.createIssue(report);
  assert.deepEqual({ id, status }, { id: 1001, status: 'Open' });
  assert.equal((await issues.updateStatus(id, 'In progress')).status, 'In progress');
  await issues.deleteIssue(id);
  assert.equal(await issues.findIssue(id), undefined);
  await assert.rejects(issues.createIssue({ ...report, computerId: 999 }), { status: 400 });
});

test('a mistake in the SQL is not hidden', async () => {
  await assert.rejects(pool.query('SELECT * FROM missing_table'), /no such table/);
});
