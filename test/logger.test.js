import { after, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { createLogger, formatLine } from '../src/middleware/logger.js';

const folder = mkdtempSync(path.join(os.tmpdir(), 'lab-log-'));
after(() => rmSync(folder, { recursive: true }));

// Runs the middleware with a fake request and response.
function request(logger, url) {
  const res = Object.assign(new EventEmitter(), { statusCode: 200 });
  const next = mock.fn();
  logger({ method: 'GET', originalUrl: url }, res, next);
  res.emit('finish');
  return next;
}

// The log is written in the background, so try until the check passes.
async function eventually(check) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await check()) return;
    await wait(10);
  }
  assert.fail('This never happened');
}

describe('formatLine', () => {
  const entry = { method: 'GET', url: '/api/issues', status: 200, ms: 12 };
  const now = new Date('2026-12-11T06:30:05Z');

  test('has the time, method, path, status and duration', () => {
    assert.equal(
      formatLine(entry, now), '2026-12-11T06:30:05.000Z GET /api/issues 200 12ms\n'
    );
  });

  test('leaves out the query string', () => {
    const line = formatLine({ ...entry, url: '/login?password=oops' }, now);
    assert.ok(!line.includes('oops'));
  });

  test('throws without a url', () => {
    assert.throws(() => formatLine({ method: 'GET' }, now), TypeError);
  });
});

describe('createLogger', () => {
  test('creates the folder, calls next and writes a line', async () => {
    const file = path.join(folder, 'new', 'requests.log');
    const next = request(createLogger(file), '/api/issues');
    assert.equal(next.mock.callCount(), 1);
    await eventually(async () =>
      (await readFile(file, 'utf8').catch(() => '')).includes('GET /api/issues 200'));
  });

  test('a log that cannot be written does not stop the request', async () => {
    const error = mock.method(console, 'error', () => {});
    const next = request(createLogger(folder), '/'); // a folder is not a file
    assert.equal(next.mock.callCount(), 1);
    await eventually(() => error.mock.callCount() === 1);
    error.mock.restore();
  });
});
