-- The same tables as schema.sql, reservations.sql and issues.sql, written for SQLite.
-- It runs each time the database file is opened, and is safe to run again.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'staff')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS computers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users (id),
  computer_id INTEGER NOT NULL REFERENCES computers (id),
  reservation_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  holiday_check_unavailable BOOLEAN NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (end_time > start_time)
);

CREATE TABLE IF NOT EXISTS issues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users (id),
  computer_id INTEGER NOT NULL REFERENCES computers (id),
  category TEXT NOT NULL CHECK (category IN ('hardware', 'software', 'network', 'other')),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In progress', 'Resolved')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Ids up to 1000 are kept for the sample data, so new rows start at 1001.
INSERT INTO sqlite_sequence (name, seq)
SELECT name, 1000 FROM (SELECT 'users' AS name UNION SELECT 'issues') AS kept
WHERE name NOT IN (SELECT name FROM sqlite_sequence);

-- SQLite has no exclusion constraints, so triggers refuse overlapping reservations.
-- Two times overlap when each one starts before the other one ends.
CREATE TRIGGER IF NOT EXISTS no_overlap_insert BEFORE INSERT ON reservations
BEGIN
  SELECT RAISE(ABORT, 'no_computer_overlap') FROM reservations
  WHERE computer_id = NEW.computer_id AND reservation_date = NEW.reservation_date
    AND start_time < NEW.end_time AND end_time > NEW.start_time;
  SELECT RAISE(ABORT, 'no_student_overlap') FROM reservations
  WHERE student_id = NEW.student_id AND reservation_date = NEW.reservation_date
    AND start_time < NEW.end_time AND end_time > NEW.start_time;
END;

-- The same when editing, but a reservation does not overlap with itself.
CREATE TRIGGER IF NOT EXISTS no_overlap_update BEFORE UPDATE ON reservations
BEGIN
  SELECT RAISE(ABORT, 'no_computer_overlap') FROM reservations
  WHERE id <> OLD.id
    AND computer_id = NEW.computer_id AND reservation_date = NEW.reservation_date
    AND start_time < NEW.end_time AND end_time > NEW.start_time;
  SELECT RAISE(ABORT, 'no_student_overlap') FROM reservations
  WHERE id <> OLD.id
    AND student_id = NEW.student_id AND reservation_date = NEW.reservation_date
    AND start_time < NEW.end_time AND end_time > NEW.start_time;
END;
