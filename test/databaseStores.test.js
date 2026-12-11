// Checks the PostgreSQL stores with a fake pool, so no database is needed.
import { describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { createPgAccountStore } from '../src/db/accountStore.pg.js';
import { createPgComputerStore } from '../src/db/computerStore.js';
import { createPgIssueStore } from '../src/db/issueStore.pg.js';
import { sampleUsers, seedAccounts } from '../src/db/seedAccounts.js';
import { sampleIssues, seedIssues } from '../src/db/seedIssues.js';
import { validateIssue } from '../src/services/issueRules.js';

const answers = (...rows) => ({ query: mock.fn(async () => ({ rows })) });
const fails = (code) => ({
  query: async () => {
    throw Object.assign(new Error('database error'), { code });
  },
});

describe('account store', () => {
  const account = { fullName: 'Ana', username: 'ana', passwordHash: 'x', role: 'student' };

  test('returns the new user', async () => {
    const store = createPgAccountStore(answers({ id: 1001 }));
    assert.deepEqual(await store.createUser(account), { id: 1001 });
  });

  test('a taken username becomes a 409, other errors stay the same', async () => {
    await assert.rejects(createPgAccountStore(fails('23505')).createUser(account), { status: 409 });
    await assert.rejects(createPgAccountStore(fails('08006')).createUser(account), { code: '08006' });
  });

  test('sends user input separately from the SQL', async () => {
    const pool = answers();
    const input = "' OR 1=1 --";
    assert.equal(await createPgAccountStore(pool).findUserByUsername(input), undefined);
    const [sql, values] = pool.query.mock.calls[0].arguments;
    assert.ok(!sql.includes(input));
    assert.deepEqual(values, [input]);
  });
});

describe('computer store', () => {
  test('returns the rows', async () => {
    const pc = { id: 1, name: 'Lab 1 - PC 01' };
    assert.deepEqual(await createPgComputerStore(answers(pc)).listComputers(), [pc]);
  });

  test('rejects when the database is down', async () => {
    await assert.rejects(createPgComputerStore(fails('08006')).listComputers(), { code: '08006' });
  });
});

describe('issue store', () => {
  const issue = { studentId: 1, computerId: 999, category: 'other', description: 'No power' };

  test('returns the new issue', async () => {
    const store = createPgIssueStore(answers({ id: 1001, status: 'Open' }));
    assert.equal((await store.createIssue(issue)).status, 'Open');
  });

  test('an unknown computer becomes a 400, other errors stay the same', async () => {
    await assert.rejects(createPgIssueStore(fails('23503')).createIssue(issue), { status: 400 });
    await assert.rejects(createPgIssueStore(fails('08006')).createIssue(issue), { code: '08006' });
  });
});

describe('sample data', () => {
  test('has 20 students with ids 1 to 20, then 20 staff', () => {
    assert.deepEqual(sampleUsers.map((user) => user.id), Array.from({ length: 40 }, (_, i) => i + 1));
    assert.ok(sampleUsers.slice(0, 20).every((user) => user.role === 'student'));
    assert.ok(sampleUsers.slice(20).every((user) => user.role === 'staff'));
    assert.equal(new Set(sampleUsers.map((user) => user.username)).size, 40);
  });

  test('has 20 issues that follow the issue rules', () => {
    assert.equal(sampleIssues.length, 20);
    sampleIssues.forEach(validateIssue);
  });

  test('saves every row, and never a plain password', async () => {
    const pool = answers();
    await seedAccounts(pool, 'plain-password');
    await seedIssues(pool);
    assert.equal(pool.query.mock.callCount(), 60);
    const sent = pool.query.mock.calls.flatMap((call) => call.arguments[1]);
    assert.ok(!sent.includes('plain-password'));
  });

  test('rejects when the database is down', async () => {
    await assert.rejects(seedIssues(fails('08006')), { code: '08006' });
  });
});
