import { after, before, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { log, setLogFile } from '../src/utils/logger.js';

let folder;

before(async () => {
  folder = await mkdtemp(path.join(os.tmpdir(), 'lab-log-'));
});

after(() => rm(folder, { recursive: true }));

test('does nothing until a log file is set', async () => {
  await log('ignored');
});

test('creates the folder and adds one line per message', async () => {
  const file = path.join(folder, 'logs', 'app.log');
  await setLogFile(file);
  await log('first');
  await log('second');
  const lines = (await readFile(file, 'utf8')).trim().split('\n');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^\d{4}-\d{2}-\d{2}T\S+Z first$/);
  assert.match(lines[1], /second$/);
});

test('a file that cannot be written does not stop the app', async () => {
  const error = mock.method(console, 'error', () => {});
  await setLogFile(folder); // a folder is not a file
  await log('lost');
  assert.equal(error.mock.callCount(), 1);
});
