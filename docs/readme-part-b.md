# Part B text for the group README

Paste each section into README.md. Replace the screenshot lines with real images.

## Reservation features

Students reserve a lab computer by choosing a computer, a date and a time. They can view, edit and delete their own reservations. Lab staff see every reservation, newest first, and can delete any of them.

The server checks every rule:
- The date is today or later in Philippine time, and not a public holiday.
- The time is between 7:00 AM and 7:00 PM, for at most 2 hours.
- A computer cannot be reserved twice at the same time, and a student cannot hold two reservations at the same time.

If the holiday service is down, the reservation is still accepted and marked "Holiday check unavailable".

_Screenshot: My reservations page (desktop and phone)_
_Screenshot: All reservations page (staff)_

## Reservation endpoints

| Method and path | Description | Request body | Sample response | Role |
|---|---|---|---|---|
| GET /api/reservations | List reservations | none | `[{"id":1,"computerId":3,"date":"2027-01-18"}]` | Student (own), staff (all) |
| GET /api/reservations/:id | One reservation | none | `{"id":1,"computerId":3,"date":"2027-01-18"}` | Owner, staff |
| POST /api/reservations | Reserve | `{"computerId":3,"date":"2027-01-18","startTime":"09:00","endTime":"10:00"}` | 201 `{"id":1,"holidayCheckUnavailable":false}` | Student |
| PUT /api/reservations/:id | Edit | Same as POST | `{"id":1,"startTime":"13:00","endTime":"15:00"}` | Owner |
| DELETE /api/reservations/:id | Delete | none | 204 | Owner, staff |
| GET /api/holidays?year=2026 | Philippine holidays | none | `[{"date":"2026-12-25","name":"Christmas Day"}]` | Student, staff |

Sample responses are shortened. Errors look like `{"error":"End time must be after start time"}`: 400 for invalid input, 401 when not logged in, 403 when not allowed, 404 when not found, 409 when the time is already taken, and 503 when the holiday service is down.

## External APIs

| Name | Purpose | Key needed |
|---|---|---|
| [Nager.Date](https://nagerholidays.com/api) version 4 | Philippine public holidays, so no one can reserve on them | No |

The server calls it with a 5-second timeout and saves each year in memory. Its terms allow free use for private and non-profit projects. Its list does not include Eid'l Fitr and Eid'l Adha.

Payments: none.

## Course topics (reservations)

| Topic | File and function |
|---|---|
| JavaScript fundamentals | src/services/reservationRules.js, validateReservation |
| Functions, arrow functions, built-in methods | src/services/reservationRules.js, checkConflicts (`filter`, `some`) |
| Callbacks | public/js/reservationList.js, loadReservations (`makeItem`); page event handlers in public/js/reservations.js |
| Sync vs. async | Sync: src/utils/time.js, overlaps. Async: src/services/holidayService.js, getHolidays |
| Promises (async/await) | src/controllers/reservationController.js, create; a rejected await is caught in holidayCheckFailed |
| Error handling | throw: validateReservation; try/catch: getHolidays; try/catch/finally: public/js/reservations.js, save |

## Testing (reservations)

Run `npm test`. The tests need no internet and no database.

| File | What it checks |
|---|---|
| test/time.test.js | Philippine time, valid dates and times, overlaps |
| test/reservationRules.test.js | Every rule: accepted, rejected and boundary cases |
| test/holidayService.test.js | Holiday API with a fake fetch: success, cache, timeout, errors |
| test/holidayApi.test.js | Holidays endpoint: 200, 400, 401, 503 |
| test/reservationApi.test.js | Reservation endpoints: 200, 201, 204, 400, 401, 403, 404, 409, and two requests at the same moment |
| test/database.test.js | Reservations in a real SQLite database in memory, and the sample data |

Results: docs/test-results-part-b.txt

## AI usage (Part B)

Claude helped plan and write the reservation and holiday features, their pages, tests and documentation.
