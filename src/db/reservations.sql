-- Run this after the users and computers tables exist. It is safe to run again.
-- Overlapping reservations are refused in reservationStore.js.

CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users (id),
  computer_id INTEGER NOT NULL REFERENCES computers (id),
  reservation_date TEXT NOT NULL, -- '2027-01-18'
  start_time TEXT NOT NULL,       -- '09:00'
  end_time TEXT NOT NULL,
  holiday_check_unavailable INTEGER NOT NULL DEFAULT 0, -- 0 is false, 1 is true
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),

  CHECK (end_time > start_time)
);
