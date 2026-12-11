# Part B: what I need from other members

Owner: Member 2 (Reservations). Nothing here stops Part B from being finished and tested.
Items 2 to 4 are needed before reservations work on the live site.

| # | Who | What | Blocking Part B? | Status |
|---|---|---|---|---|
| 1 | Member 2, agreed with Member 3 | Mount my routes in `src/app.js` | No | Done in `feature/mount-reservations` |
| 2 | Member 1 | Real login that sets `req.user` | No | Done in Part A |
| 3 | Member 1 | Database pool, my SQL, 20 seeded reservations | No | Done in Part A |
| 4 | Member 1 | `users` and `computers` tables | No | Done in Part A |
| 5 | Member 1 | `GET /api/computers` | No | Done in Part A |
| 6 | Member 3 | Links to my pages | No | Waiting |
| 7 | Member 1 | Remove the fake login headers from `public/js/api.js` | No | Done in Part A |
| 8 | Member 3 | Update the architecture page and README diagram | No | Waiting |

## 1. Mount my routes (done)

Member 3's progress report asked me to add my own routes, so I added four lines to `src/app.js`: two imports and two `app.use` lines. They are above the 404 handler, because routes below it would never run. My endpoint tests now use the real app.

## 2. Real login (Member 1)

- **What I need:** middleware that sets `req.user = { id, role }`. `id` must be a **number** and `role` must be `'student'` or `'staff'`. Keep `requireRole` in `src/middleware/auth.js` with the same name.
- **Why:** I compare `reservation.studentId === req.user.id`, so the text `'1'` would not match the number `1`.
- **Tests:** `test/reservationApi.test.js` and `test/holidayApi.test.js` log in with the `x-user-id` and `x-role` headers. Please tell me before removing `fakeUser`, so we can update them together.
- **Meanwhile:** the existing `fakeUser` middleware with `FAKE_LOGIN=true`.

## 3. Database (Member 1, done)

The group uses SQLite, not PostgreSQL. Reservations are saved in the same file as everything else.

- `src/db/reservations.sql` creates the table.
- `src/db/reservationStore.js` is the only store. It uses `checkConflicts` to refuse an overlap before it saves.
- `npm run seed` adds the 20 sample reservations.

## 4. Tables my foreign keys point to (Member 1, done)

`users` and `computers` are in `src/db/schema.sql`, with the columns I asked for. The pages now show real names.

## 5. List of computers (Member 1)

- **What I need:** `GET /api/computers` for logged-in users, returning `[{ "id": 1, "name": "Lab 1 - PC 01" }]`.
- **Why:** it fills the computer picker. Member 3's progress report gives this task to Member 1.
- **Meanwhile:** a fixed list of computers 1 to 40 (2 labs of 20). My page already asks for `/api/computers` first, so it will use the real list without any change.

## 6. Links to my pages (Member 3)

- **What I need:** these links in the `<nav>` of `index.html`, `student.html` and `staff.html`, after my `feature/reservation-pages` branch is merged.

  ```html
  <a href="reservations.html">My reservations</a>
  <a href="staff-reservations.html">All reservations</a>
  ```

- **Why:** users cannot find my pages without them.
- **Note:** on phones `styles.css` keeps the nav on one row, and five links do not fit. This worked on my pages, inside `@media (max-width: 600px)`:

  ```css
  nav .wrap { flex-wrap: wrap; }
  nav a { flex: 1 1 30%; }
  ```

- **Meanwhile:** open the pages by typing the address.

## 7. Fake login headers (Member 1)

- **What I need:** remove `x-user-id` and `x-role` from `public/js/api.js` when real login works.
- **Why:** it always sends student 1 or staff 100, so every student would look like the same person.
- **Meanwhile:** I use `api()` as it is.

## 8. Architecture page and diagram (Member 3)

- **What I need:**
  - Put back a "Reserving a computer" flow in `public/architecture.html` and `docs/architecture.html`. The December 11 update removed it. The steps are:
    1. The student submits the form; `reservations.js` calls POST /api/reservations.
    2. `requireRole` allows only students.
    3. `validateReservation` checks the computer, date and times.
    4. `getHolidays` asks Nager.Date (5-second timeout, saved per year). If it is down, the reservation is marked "holiday check unavailable".
    5. The store refuses an overlapping reservation (409) or saves it (201).
    6. The page reloads the student's reservations.
  - There and in the README diagram, change reservations and Nager.Date from "Planned" to "Live" after my branches are merged. My API and pages work now, with in-memory data.
- **Why:** the page must describe our real system, and reserving is the main feature.
- **Meanwhile:** "Planned" is correct for now.
