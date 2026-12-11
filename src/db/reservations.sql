-- Run this after the users and computers tables exist. It is safe to run again.

-- Lets a GiST index compare plain numbers with =, which the rules below need.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES users (id),
  computer_id INTEGER NOT NULL REFERENCES computers (id),
  reservation_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  holiday_check_unavailable BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CHECK (end_time > start_time),

  -- Refuse a row if another row has the same computer (=) and an overlapping time (&&).
  -- A tsrange includes its start but not its end, so 9-10 then 10-11 is allowed.
  CONSTRAINT no_computer_overlap EXCLUDE USING gist (
    computer_id WITH =,
    tsrange(reservation_date + start_time, reservation_date + end_time) WITH &&
  ),

  -- The same rule for the student.
  CONSTRAINT no_student_overlap EXCLUDE USING gist (
    student_id WITH =,
    tsrange(reservation_date + start_time, reservation_date + end_time) WITH &&
  )
);
