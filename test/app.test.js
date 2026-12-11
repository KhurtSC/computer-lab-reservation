import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';

let server;
let url;

before((t, done) => {
  server = app.listen(0, () => {
    url = `http://localhost:${server.address().port}`;
    done();
  });
});

after(() => server.close());

test('serves the home page', async () => {
  const res = await fetch(url);
  assert.equal(res.status, 200);
});

test('returns a JSON 404 for an unknown route', async () => {
  const res = await fetch(`${url}/api/nothing`);
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: 'Not found' });
});


test('serves the compare page', async () => {
  const res = await fetch(`${url}/compare`);
  assert.equal(res.status, 200);
});


test('serves the architecture page', async () => {
  const res = await fetch(`${url}/architecture`);
  assert.equal(res.status, 200);
});