import { beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { db, openDatabase } from '../src/db/database.js';
import { createIssue, findIssue, listIssues } from '../src/db/issueStore.js';
import { createReservation, findReservation, updateReservation } from '../src/db/reservationStore.js';
import { countRecords, sampleIssues, sampleUsers, seed } from '../src/db/seedData.js';
import { sampleReservations } from '../src/db/seedReservations.js';
import { createUser } from '../src/db/userStore.js';
import { validateIssue } from '../src/services/issueRules.js';
import { checkConflicts, validateReservation } from '../src/services/reservationRules.js';

const SAMPLE_COUNTS = { students: 20, staff: 20, computers: 40, reservations: 20, issues: 20 };
const free = {
  studentId: 1, computerId: 40, date: '2027-02-01', startTime: '09:00', endTime: '10:00',
};

// Every test gets its own new database in memory, with the sample data.
beforeEach(async () => {
  openDatabase(':memory:');
  await seed();
});

describe('seed', () => {
  test('adds the sample data once, and running it again changes nothing', async () => {
    assert.deepEqual(countRecords(), SAMPLE_COUNTS);
    assert.equal(await seed(), false);
    assert.deepEqual(countRecords(), SAMPLE_COUNTS);
  });

  test('saves nothing when one step fails', async () => {
    openDatabase(':memory:');
    db.exec('DROP TABLE issues');
    await assert.rejects(seed(), /issues/);
    assert.equal(db.prepare('SELECT count(*) AS total FROM users').get().total, 0);
  });

  test('students have ids 1 to 20 and every username is different', () => {
    const students = sampleUsers.filter((user) => user.role === 'student');
    assert.deepEqual(students.map((user) => user.id), Array.from({ length: 20 }, (_, i) => i + 1));
    assert.equal(new Set(sampleUsers.map((user) => user.username)).size, 40);
  });

  test('the sample issues and reservations follow our own rules', () => {
    sampleIssues.forEach((issue) => validateIssue(issue));
    const now = new Date('2026-12-11T00:00:00Z');
    sampleReservations.forEach((item, index) => {
      validateReservation(item, now);
      checkConflicts(item, sampleReservations.slice(0, index));
    });
  });
});

describe('reservations', () => {
  test('are saved and read back with names and a real true or false', async () => {
    const { id } = await createReservation({ ...free, holidayCheckUnavailable: true });
    const { createdAt, ...saved } = await findReservation(id);
    assert.deepEqual(saved, {
      id, ...free, studentName: 'Althea Reyes', computerName: 'Lab 2 - PC 20',
      holidayCheckUnavailable: true,
    });
    assert.ok(Math.abs(Date.now() - new Date(createdAt)) < 60_000);
  });

  test('an overlap rejects with 409 when creating and editing', async () => {
    await createReservation(free);
    const computer = { ...free, studentId: 2, startTime: '09:30', endTime: '10:30' };
    await assert.rejects(createReservation(computer), { status: 409, message: /This computer/ });
    const student = { ...free, computerId: 39 };
    await assert.rejects(createReservation(student), { status: 409, message: /You already/ });
    const later = await createReservation({ ...free, startTime: '10:00', endTime: '11:00' });
    await assert.rejects(updateReservation(later.id, free), { status: 409 });
  });

  test('an unknown computer rejects with 400', async () => {
    for (const computerId of [41, 99999999999]) {
      await assert.rejects(createReservation({ ...free, computerId }), { status: 400 });
    }
  });
});

test('SQL typed by a user is saved as plain text', async () => {
  const description = "'); DROP TABLE issues; --";
  const { id } = await createIssue({ studentId: 1, computerId: 3, category: 'other', description });
  assert.equal((await findIssue(id)).description, description);
  assert.equal((await listIssues()).length, 21);
});

test('a taken username rejects with 409', async () => {
  const user = { username: 'student01', fullName: 'A', passwordHash: 'x', role: 'student' };
  await assert.rejects(createUser(user), { status: 409 });
});

test('data in a file is still there after opening it again', async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'lab-db-'));
  const file = path.join(folder, 'new-folder', 'lab.db');
  openDatabase(file);
  await seed();
  db.close();
  openDatabase(file);
  assert.deepEqual(countRecords(), SAMPLE_COUNTS);
  db.close();
  await rm(folder, { recursive: true });
});

describe('upgrade: the part column', () => {
  test('an older database gets the column, keeps its issues, and running it again is safe', async () => {
    const { DatabaseSync } = await import('node:sqlite');
    const { upgrade } = await import('../src/db/database.js');
    const old = new DatabaseSync(':memory:');
    old.exec(`CREATE TABLE issues (
      id INTEGER PRIMARY KEY, student_id INTEGER, computer_id INTEGER,
      category TEXT, description TEXT, status TEXT, created_at TEXT)`);
    old.exec("INSERT INTO issues VALUES (1, 1, 1, 'hardware', 'Old report', 'Open', '2026-01-01')");

    upgrade(old);
    upgrade(old); // a second run changes nothing
    assert.deepEqual(old.prepare('SELECT id, part FROM issues').all().map((r) => ({ ...r })), [{ id: 1, part: null }]);
  });

  test('SQLite also refuses a part on an issue that is not about hardware', () => {
    assert.throws(() => db.prepare(
      "INSERT INTO issues (student_id, computer_id, category, part, description) VALUES (1, 1, 'software', 'mouse', 'Mixed up')"
    ).run(), /CHECK/);
  });

  test('the sample hardware issues name a part', async () => {
    const hardware = (await listIssues()).filter((issue) => issue.category === 'hardware');
    assert.ok(hardware.length > 0);
    assert.ok(hardware.every((issue) => issue.part), 'every hardware sample has a part');
  });
});
