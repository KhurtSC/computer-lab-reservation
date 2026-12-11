# Part B: what I need from other members

Owner: Member 2 (Reservations). Nothing here stops Part B from being finished and tested.
Items 1 to 4 are needed before reservations work on the live site.

| # | Who | What | Blocking Part B? | Status |
|---|---|---|---|---|
| 1 | Member 1 | Mount my routes in `src/app.js` | No | Waiting |
| 2 | Member 1 | Real login that sets `req.user` | No | Waiting |
| 3 | Member 1 | Database pool, my SQL, 20 seeded reservations | No | Waiting |
| 4 | Member 1 | `users` and `computers` tables | No | Waiting |
| 5 | Member 1 (suggested, to confirm) | `GET /api/computers` | No | Waiting |
| 6 | Member 3 | Links to my pages | No | Waiting |
| 7 | Member 1 or 3 | Remove the fake login headers from `public/js/api.js` | No | Waiting |
| 8 | Member 3 | Update the architecture page and README diagram | No | Waiting |

## 1. Mount my routes (Member 1)

- **What I need:** these lines in `src/app.js`. Wait until my `feature/reservation-api` branch is merged, because the files do not exist before that.

  ```js
  // with the other imports
  import { reservationRoutes } from './routes/reservationRoutes.js';
  import { holidayRoutes } from './routes/holidayRoutes.js';

  // right after app.use('/api/issues', issueRoutes), ABOVE the 404 handler
  app.use('/api/reservations', reservationRoutes);
  app.use('/api/holidays', holidayRoutes);
  ```

- **Why:** without them my API returns 404 in the real app. Below the 404 handler they would never run.
- **Meanwhile:** my endpoint tests build a small test app, and `node dev/part-b-server.js` runs Part B on port 3001.
- **After this is done, I will:** switch those tests to `src/app.js` and delete `dev/part-b-server.js`.

## 2. Real login (Member 1)

- **What I need:** middleware that sets `req.user = { id, role }`. `id` must be a **number** and `role` must be `'student'` or `'staff'`. Keep `requireRole` in `src/middleware/auth.js` with the same name.
- **Why:** I compare `reservation.studentId === req.user.id`, so the text `'1'` would not match the number `1`.
- **Meanwhile:** the existing `fakeUser` middleware with `FAKE_LOGIN=true`.

## 3. Database (Member 1)

- **What I need:**
  - the `pg` package and one shared pool (tell me the file and export name)
  - `src/db/reservations.sql` run after the `users` and `computers` tables are created
  - 20 reservations added by `npm run seed`, using the sample list I will export
- **Why:** reservations are lost on every restart until then.
- **Meanwhile:** an in-memory store with the same function names.

## 4. Tables my foreign keys point to (Member 1)

- **What I need:** these columns, or the real names if they are different.

  ```sql
  users     (id INTEGER PRIMARY KEY, full_name TEXT, role TEXT)
  computers (id INTEGER PRIMARY KEY, name TEXT)
  ```

  Please use `INTEGER` and not `BIGINT`: the `pg` package returns `BIGINT` as text, which breaks item 2.
- **Why:** each reservation points to a student and a computer, and the staff page shows their names.
- **Meanwhile:** the pages show "Student 1" and "Computer 3".

## 5. List of computers (Member 1 suggested, group to confirm)

- **What I need:** `GET /api/computers` for logged-in users, returning `[{ "id": 1, "name": "Lab 1 - PC 01" }]`.
- **Why:** it fills the computer picker. The requirements do not say who makes it.
- **Meanwhile:** a fixed list of computers 1 to 40 (2 labs of 20).

## 6. Links to my pages (Member 3)

- **What I need:** these links in the `<nav>` of `index.html`, `student.html` and `staff.html`, after my `feature/reservation-pages` branch is merged.

  ```html
  <a href="reservations.html">My reservations</a>
  <a href="staff-reservations.html">All reservations</a>
  ```

- **Why:** users cannot find my pages without them.
- **Note:** on phones `styles.css` keeps the nav on one row (`flex-wrap: nowrap`), so please check that five links fit.
- **Meanwhile:** open the pages by typing the address.

## 7. Fake login headers (Member 1 or 3)

- **What I need:** remove `x-user-id` and `x-role` from `public/js/api.js` when real login works.
- **Why:** it always sends student 1 or staff 100, so every student would look like the same person.
- **Meanwhile:** I use `api()` as it is.

## 8. Architecture page and diagram (Member 3)

- **What I need:** in `public/architecture.html`, `docs/architecture.html` and the README diagram, change reservations and Nager.Date from "Planned" to "Live" after items 1 and 6 are done.
- **Why:** the page must describe our real system.
- **Meanwhile:** "Planned" is correct for now.
