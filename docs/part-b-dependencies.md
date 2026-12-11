# Part B: what I need from other members

Owner: Member 2 (Reservations). Part B works on the live site. Every item is done.

| # | Who | What | Blocking Part B? | Status |
|---|---|---|---|---|
| 1 | Member 2, agreed with Member 3 | Mount my routes in `src/app.js` | No | Done |
| 2 | Member 1 | Real login that sets `req.user` | No | Done in Part A |
| 3 | Member 1 | Database pool, my SQL, 20 seeded reservations | No | Done in Part A |
| 4 | Member 1 | `users` and `computers` tables | No | Done in Part A |
| 5 | Member 1 | `GET /api/computers` | No | Done in Part A |
| 6 | Member 3 | Links to my pages | No | Done by Member 2 |
| 7 | Member 1 | Remove the fake login headers from `public/js/api.js` | No | Done in Part A |
| 8 | Member 3 | Update the architecture page and README diagram | No | Done by Member 2 |

## 1. Mount my routes (done)

Member 3's progress report asked me to add my own routes, so I added four lines to `src/app.js`: two imports and two `app.use` lines. They are above the 404 handler, because routes below it would never run. My endpoint tests now use the real app.

## 2. Real login (Member 1, done)

The login cookie sets `req.user` with the `id` and `role` my code uses. My endpoint tests log in with `loginAs()` from `test/helpers/login.js`.

## 3. Database (Member 1, done)

The group uses SQLite, not PostgreSQL. Reservations are saved in the same file as everything else.

- `src/db/reservations.sql` creates the table.
- `src/db/reservationStore.js` is the only store. It uses `checkConflicts` to refuse an overlap before it saves.
- `npm run seed` adds the 20 sample reservations.

## 4. Tables my foreign keys point to (Member 1, done)

`users` and `computers` are in `src/db/schema.sql`, with the columns I asked for. The pages now show real names.

## 5. List of computers (Member 1, done)

`GET /api/computers` fills the computer list on my page. If it fails, the page shows computers 1 to 40.

## 6. Links to my pages (done)

Every page has the five links, and the home page has tiles for the reservation pages. The phone layout of the menu and the centred footer moved from `reservations.css` to `styles.css`, so all pages share them.

## 7. Fake login headers (Member 1, done)

`public/js/api.js` no longer sends them. The browser sends the login cookie by itself.

## 8. Architecture page and diagram (done)

Both copies of the page show reservations, login, the database, Nager.Date and Render as Live, with the "A student reserves a computer" flow. The README diagram matches.
