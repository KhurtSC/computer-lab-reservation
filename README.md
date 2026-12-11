# computer-lab-reservation
## Architecture
See [docs/architecture.html](docs/architecture.html).

```mermaid
flowchart LR
    subgraph S["Computer Lab System"]
        U["👥 Students and lab staff"]
        G["GitHub repository"]

        subgraph R["Render web service (planned)"]
            F["Frontend<br/>HTML, CSS, JavaScript"]
            B["Backend: Node.js and Express<br/>Role checks (login is temporary)<br/>REST API and business rules<br/>Error handling"]
            F -->|JSON requests| B
        end

        D[("Neon PostgreSQL")]
        H["Nager.Date API"]

        U -->|web browser| F
        G -.->|deploys, planned| F
        B -->|read and write| D
        B -->|holiday check| H
    end

    style S fill:#ffffff,stroke:#94a3b8,color:#0f172a
    style R fill:#f1f5f9,stroke:#64748b,color:#0f172a
    classDef built fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef planned fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-dasharray:5 5
    class U,G,F,B built
    class D,H planned
```

## Issue reporting features
Students report computer problems and see their own reports. Lab staff see all
reports, move them from Open to In progress to Resolved, delete them and view totals.

## Issue endpoints
| Method and path | Description | Request body | Sample response | Role |
|---|---|---|---|---|
| GET /api/issues | List issues | none | `[{"id":1,"status":"Open"}]` | Student (own), staff |
| GET /api/issues/:id | One issue | none | `{"id":1,"status":"Open"}` | Owner, staff |
| POST /api/issues | Report | `{"computerId":3,"category":"hardware","description":"No power"}` | 201 `{"id":1,"status":"Open"}` | Student |
| PUT /api/issues/:id | Change status | `{"status":"In progress"}` | `{"id":1,"status":"In progress"}` | Staff |
| DELETE /api/issues/:id | Delete | none | 204 | Staff |
| GET /api/issues/summary | Totals | none | `{"Open":1,"In progress":0,"Resolved":0}` | Staff |

Sample responses are shortened.

## Course topics (issue feature)
| Topic | File and function |
|---|---|
| Arrow functions, built-in methods | src/services/issueRules.js, countByStatus |
| Callbacks | src/utils/issueEvents.js, "created" listener |
| Promises (.then, .catch, .finally) | public/js/student.js, loadIssues |
| async/await | src/controllers/issueController.js, create |
| Error handling | issueRules.js, validateIssue; src/app.js error handler |
| Middleware | src/middleware/auth.js, requireRole |
| Built-in module (events) | src/utils/issueEvents.js |

## Reservation features

Students reserve a lab computer by choosing a computer, a date and a time. They can view, edit and delete their own reservations. Lab staff see every reservation, newest first, and can delete any of them.

The server checks every rule:
- The date is today or later in Philippine time, and not a public holiday.
- The time is between 7:00 AM and 7:00 PM, for at most 2 hours.
- A computer cannot be reserved twice at the same time, and a student cannot hold two reservations at the same time.

If the holiday service is down, the reservation is still accepted and marked "Holiday check unavailable".

### Reservation screenshots
| Page | Desktop | Phone |
|---|---|---|
| My reservations (students) | ![My reservations on desktop](docs/images/reservations-desktop.png) | ![My reservations on a phone](docs/images/reservations-phone.png) |
| All reservations (staff) | ![All reservations on desktop](docs/images/staff-reservations-desktop.png) | ![All reservations on a phone](docs/images/staff-reservations-phone.png) |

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
| test/reservationStorePg.test.js | PostgreSQL store with a fake database, and the sample data |

Results: docs/test-results-part-b.txt

## AI slop comparison
| Area | Slop version | Ours |
|---|---|---|
| Code structure | One file | Routes, controller, rules, data |
| Readability | Short and clear | Clear, across several files |
| Validation | Non-empty text only | Category, length, status order |
| Error handling | Bad JSON and unknown IDs | Same, one error format |
| Security | No login or roles | Role checks; login still temporary |
| Performance | Not measured | Not measured |
| Tests | 3 of 5 shared checks passed | 5 of 5 passed |
| Documentation | A few comments | Comments and README |

### Screenshots
| Size | Before (AI slop) | After (ours) |
|---|---|---|
| Desktop | ![Before on desktop](public/images/compare/before-desktop.png) | ![After on desktop](public/images/compare/after-desktop.png) |
| Phone | ![Before on phone](public/images/compare/before-phone.png) | ![After on phone](public/images/compare/after-phone.png) |

| Tests on AI slop | Tests on ours |
|---|---|
| ![Slop test results](public/images/compare/tests-slop.png) | ![Our test results](public/images/compare/tests-ours.png) |

## AI usage (reservations)

Claude helped plan and write the reservation and holiday features, their pages, tests and documentation.
