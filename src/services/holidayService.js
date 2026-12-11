import { HttpError, ValidationError } from '../utils/errors.js';

// Docs: https://nagerholidays.com/api (version 4, no key needed)
const API_URL = 'https://nagerholidays.com/api/v4/Holidays/PH';
const TIMEOUT_MS = 5000;

const cache = new Map(); // '2026' -> [{ date, name }]
let fetchFn = fetch;

// Tests use this to replace the real fetch with a fake one.
export function setFetch(newFetch) {
  fetchFn = newFetch;
  cache.clear();
}

// Returns [{ date: '2026-12-25', name: 'Christmas Day' }, ...] or throws.
export async function getHolidays(year) {
  const key = String(year);
  if (!/^\d{4}$/.test(key)) {
    throw new ValidationError('Year must have 4 digits, like 2026');
  }
  if (cache.has(key)) return cache.get(key);

  try {
    const response = await fetchFn(`${API_URL}/${key}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 400) {
      throw new ValidationError(`There is no holiday list for ${key}`);
    }
    if (!response.ok) {
      throw new Error(`the API answered ${response.status}`);
    }

    const data = await response.json();
    const holidays = data
      .filter((item) => item.nationalHoliday && item.holidayTypes.includes('Public'))
      .map(({ date, name }) => ({ date, name }));

    cache.set(key, holidays); // only reached on success, so a failure is retried
    return holidays;
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    console.error('Holiday check failed:', error.message);
    throw new HttpError(503, 'Holiday check unavailable. Please try again later.');
  }
}
