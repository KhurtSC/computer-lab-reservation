// Date and time helpers. Everything here is synchronous: no waiting, no await.
// Dates are text like '2026-12-11' and times are text like '09:30'.

// The date and time in the Philippines, even when the server's clock is in UTC.
export function manilaNow(now = new Date()) {
  // The Swedish format happens to be the one we need: '2026-12-11 14:30:05'
  const text = now.toLocaleString('sv-SE', { timeZone: 'Asia/Manila' });
  return { date: text.slice(0, 10), time: text.slice(11, 16) };
}

export function isValidDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  // JavaScript may turn February 30 into March 2, so check the date stayed the same.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

export function isValidTime(text) {
  return typeof text === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(text);
}

// '09:30' becomes 570.
export function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Two reservations overlap when each one starts before the other one ends.
// Using < and not <= is what allows 9-10 followed by 10-11.
export function overlaps(a, b) {
  return (
    a.date === b.date &&
    toMinutes(a.startTime) < toMinutes(b.endTime) &&
    toMinutes(b.startTime) < toMinutes(a.endTime)
  );
}
