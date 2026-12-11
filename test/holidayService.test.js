import { beforeEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { getHolidays, setFetch } from '../src/services/holidayService.js';

// These tests never use the internet. A fake fetch answers instead.
const christmas = {
  date: '2026-12-25',
  name: 'Christmas Day',
  countryCode: 'PH',
  nationalHoliday: true,
  subdivisionCodes: null,
  holidayTypes: ['Public'],
};
const answer = (body, status = 200) => async () => Response.json(body, { status });

// Uses a fake fetch and returns it, so a test can count its calls.
function fakeFetch(implementation) {
  const fake = mock.fn(implementation);
  setFetch(fake);
  return fake;
}

const unavailable = { status: 503, message: /Holiday check unavailable/ };

describe('getHolidays', () => {
  beforeEach(() => mock.method(console, 'error', () => {})); // keep the output clean

  test('resolves with the date and name of each holiday', async () => {
    const fake = fakeFetch(answer([christmas]));
    assert.deepEqual(await getHolidays(2026), [
      { date: '2026-12-25', name: 'Christmas Day' },
    ]);
    assert.equal(
      fake.mock.calls[0].arguments[0],
      'https://nagerholidays.com/api/v4/Holidays/PH/2026'
    );
  });

  test('leaves out days that are not nationwide public holidays', async () => {
    fakeFetch(answer([
      christmas,
      { ...christmas, nationalHoliday: false },
      { ...christmas, holidayTypes: ['Observance'] },
    ]));
    assert.equal((await getHolidays(2026)).length, 1);
  });

  test('calls the API once per year, then uses the cache', async () => {
    const fake = fakeFetch(answer([christmas]));
    await getHolidays(2026);
    await getHolidays('2026');
    assert.equal(fake.mock.callCount(), 1);
    await getHolidays(2027);
    assert.equal(fake.mock.callCount(), 2);
  });

  test('gives the request 5 seconds, and rejects with 503 on a timeout', async (t) => {
    const timeout = t.mock.method(AbortSignal, 'timeout');
    const fake = fakeFetch(async () => {
      throw new DOMException('The operation timed out', 'TimeoutError');
    });
    await assert.rejects(getHolidays(2026), unavailable);
    assert.deepEqual(timeout.mock.calls[0].arguments, [5000]);
    assert.equal(fake.mock.calls[0].arguments[1].signal, timeout.mock.calls[0].result);
  });

  test('rejects with 503 on a rate limit, a server error or a strange answer', async () => {
    const answers = [answer({}, 429), answer({}, 500), answer({ not: 'a list' })];
    for (const bad of answers) {
      fakeFetch(bad);
      await assert.rejects(getHolidays(2026), unavailable);
    }
  });

  test('does not cache a failure, so the next call tries again', async () => {
    let working = false;
    const fake = fakeFetch(() => (working ? answer([christmas]) : answer({}, 500))());
    await assert.rejects(getHolidays(2026), unavailable);
    working = true;
    assert.equal((await getHolidays(2026)).length, 1);
    assert.equal(fake.mock.callCount(), 2);
  });

  test('rejects a bad year with 400 without calling the API', async () => {
    const fake = fakeFetch(answer([christmas]));
    for (const year of [undefined, '', 'abcd', '999', '10000', ['2026', '2027']]) {
      await assert.rejects(getHolidays(year), { status: 400 });
    }
    assert.equal(fake.mock.callCount(), 0);
  });

  test('rejects with 400 when the API does not support the year', async () => {
    fakeFetch(answer({ title: 'not supported' }, 400));
    await assert.rejects(getHolidays(2040), {
      status: 400,
      message: 'There is no holiday list for 2040',
    });
  });
});
