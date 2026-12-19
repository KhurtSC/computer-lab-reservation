// The sums behind the week calendar on the reservation page. No DOM here, so the tests
// in test/calendarMath.test.js can run it in Node. Times are minutes after midnight
// (9:30 AM is 570) and dates are text like '2026-12-21', as everywhere else in the app.

export const OPEN = 7 * 60; // 7:00 AM
export const CLOSE = 19 * 60; // 7:00 PM
export const STEP = 30; // one row of the calendar
export const MAX = 120; // the longest reservation
export const DEFAULT = 60; // what one click picks

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

// '09:30' -> 570
export function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// 570 -> '09:30', the format of <input type="time"> and of the API.
export function toTime(minutes) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

// The start of the row that a minute falls in.
export const snap = (minutes) => Math.floor(minutes / STEP) * STEP;

// '2026-12-31' plus 1 day -> '2027-01-01'. UTC, so summer time can never skip a day.
export function addDays(date, days) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

// The Monday of the week that a date is in. A week runs Monday to Sunday.
export function mondayOf(date) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 is Sunday
  return addDays(date, -((weekday + 6) % 7));
}

// The date and minute in the Philippines, whatever the computer's own time zone.
export function manilaNow(now = new Date()) {
  const text = now.toLocaleString('sv-SE', { timeZone: 'Asia/Manila' }); // '2026-12-21 14:05:09'
  return { date: text.slice(0, 10), minutes: toMinutes(text.slice(11, 16)) };
}

// A click on a row picks an hour from that row, kept inside opening hours.
export function slotSelection(minutes) {
  const start = clamp(snap(minutes), OPEN, CLOSE - STEP);
  return { start, end: Math.min(start + DEFAULT, CLOSE) };
}

// A drag picks every row from where it began to where it is now, in either direction,
// and stops growing at 2 hours. The row where the drag began always stays picked.
export function dragSelection(fromMinutes, toMinutes) {
  const from = clamp(snap(fromMinutes), OPEN, CLOSE - STEP);
  const to = clamp(snap(toMinutes), OPEN, CLOSE - STEP);
  if (to >= from) return { start: from, end: Math.min(to + STEP, from + MAX) };
  return { start: Math.max(to, from + STEP - MAX), end: from + STEP };
}

// True when the time has already passed in the Philippines. The server refuses these.
export function isPast(date, minutes, now) {
  return date < now.date || (date === now.date && minutes < now.minutes);
}

// The same rules as checkConflicts on the server, so the page can warn before saving.
// wanted is { date, start, end, computerId }; reservations come from /api/reservations/busy.
// Returns 'computer', 'self' or null. editingId is the reservation being edited, if any.
export function findClash(wanted, reservations, editingId = null) {
  const clashes = reservations.filter((other) =>
    other.id !== editingId &&
    other.date === wanted.date &&
    wanted.start < toMinutes(other.endTime) &&
    toMinutes(other.startTime) < wanted.end
  );
  if (clashes.some((other) => other.computerId === wanted.computerId)) return 'computer';
  if (clashes.some((other) => other.mine)) return 'self';
  return null;
}
