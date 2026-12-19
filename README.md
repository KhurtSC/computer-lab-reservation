# Computer Lab Reservation and Issue Reporting
Students reserve a lab computer and report problems, and lab staff manage both.

Live site: https://computer-lab-reservation.onrender.com (it sleeps when nobody uses it, so the first visit can take about 1 minute)

## Problem, objectives and users
**Problem.** When a computer lab has no shared schedule, two students can plan to use the same computer. When there is no one place to report a broken computer, staff find out late and students cannot see if it is being fixed.

**Objectives**
- Let students reserve a computer for a date and time, without double booking.
- Block reservations on Philippine public holidays, when the lab is closed.
- Let students report a computer problem and follow its status.
- Give lab staff one place to manage reservations and reported problems.

**Users**

| Role | What they can do |
|---|---|
| Student | Register and log in. Create, view, edit and delete their own reservations. Report a problem and view their own reports. |
| Lab staff | Log in. View and delete any reservation. View problems, change their status, delete them and see the totals. |

## Features
### Accounts
Anyone can register as a student. Staff accounts only come from the sample data. Passwords are hashed with scrypt. A login lasts 7 days, or until the user logs out.

### Reservations
Students choose a computer, then pick the date and time on a week calendar, like Google Calendar: click a time for one hour, or drag to pick up to 2 hours. The calendar greys out past times, blocks public holidays, and shows the student's own reservations and when the chosen computer is already booked, with a warning before a clash. It only fills in the normal Date, Start time and End time boxes, so the server checks everything as before. When JavaScript is off, those typed boxes are shown instead. On a phone the calendar shows 3 days at a time. They can view, edit and delete their own reservations. Lab staff see every reservation, newest first, and can delete any of them.

The server checks every rule:
- The date is today or later in Philippine time, and not a public holiday.
- The time is between 7:00 AM and 7:00 PM, for at most 2 hours.
- A computer cannot be reserved twice at the same time, and a student cannot hold two reservations at the same time.

If the holiday service is down, the reservation is still accepted and marked "Holiday check unavailable".

| Page | Desktop | Phone |
|---|---|---|
| My reservations (students) | ![My reservations on desktop](docs/images/reservations-desktop.png) | ![My reservations on a phone](docs/images/reservations-phone.png) |
| All reservations (staff) | ![All reservations on desktop](docs/images/staff-reservations-desktop.png) | ![All reservations on a phone](docs/images/staff-reservations-phone.png) |

### Issue reports
Students choose a computer and a category, describe the problem and see their own reports. For a hardware problem they also choose the part, from a grouped list: input devices (keyboard, mouse, webcam, microphone, headset, scanner, ID/card reader, drawing tablet), output devices (monitor, speakers, headphones, printer, projector), the system unit (no power, noise or overheating, power supply, storage, memory, fans), ports and cables (USB ports, audio jack, display cable, power cable, AVR/UPS) and other hardware. The list is in public/js/parts.js, which the page and the server both read.

Lab staff see all reports, move them from Open to In progress to Resolved, delete them and view the totals. They can filter by status, by when it was reported and by part. **Download CSV** saves the issues on screen as a spreadsheet file, and **Save as PDF** opens the print window with a clean report of the same issues (the filters, totals per part and a table); choose "Save as PDF" there. Both are made in the browser, so they need no extra npm package.

| Page | Desktop | Phone |
|---|---|---|
| Report an issue (students) | ![Report an issue on desktop](docs/images/issues-desktop.png) | ![Report an issue on a phone](docs/images/issues-phone.png) |
| Lab issues (staff) | ![Lab issues on desktop](docs/images/staff-issues-desktop.png) | ![Lab issues on a phone](docs/images/staff-issues-phone.png) |

## Tech stack
| Part | Technology |
|---|---|
| Runtime | Node.js 22.13 to 24 |
| Framework | Express 5 |
| Database | SQLite, included in Node.js (`node:sqlite`) |
| Frontend | HTML, CSS and JavaScript, without a library |
| npm packages | `express` and `helmet` |
| Testing tool | `node:test` and `node:assert`, included in Node.js |
| Hosting | Render, free web service |

## Architecture
See the [architecture page](https://computer-lab-reservation.onrender.com/architecture), also saved as [docs/architecture.html](docs/architecture.html).

```mermaid
flowchart LR
    subgraph S["Computer Lab System"]
        U["👥 Students and lab staff"]
        G["GitHub repository"]

        subgraph R["Render web service"]
            F["Frontend<br/>HTML, CSS, JavaScript"]
            B["Backend: Node.js and Express<br/>Login and role checks<br/>REST API and business rules<br/>Error handling"]
            F -->|JSON requests| B
        end

        D[("SQLite file")]
        H["Nager.Date API"]

        U -->|web browser| F
        G -->|deploys| F
        B -->|read and write| D
        B -->|holiday check| H
    end

    style S fill:#ffffff,stroke:#94a3b8,color:#0f172a
    style R fill:#f1f5f9,stroke:#64748b,color:#0f172a
    classDef built fill:#dcfce7,stroke:#15803d,color:#14532d
    class U,G,F,B,D,H built
```

## Course topics
| Topic | File and function |
|---|---|
| JavaScript fundamentals | src/services/reservationRules.js, validateReservation; src/services/issueRules.js, countByStatus |
| Functions, arrow functions, built-in methods | src/services/reservationRules.js, checkConflicts (`filter`, `some`); src/services/issueRules.js, countByStatus (`map`) |
| Callbacks | src/utils/issueEvents.js, "created" listener; public/js/reservationList.js, loadReservations (`makeItem`) |
| Sync vs. async | Sync: src/utils/time.js, overlaps. Async: src/services/holidayService.js, getHolidays |
| Promises | `.then().catch().finally()`: public/js/student.js, loadIssues. async/await: src/controllers/reservationController.js, create. Callback turned into a promise: src/utils/passwords.js, scryptAsync |
| Error handling | throw: src/services/reservationRules.js, validateReservation. try/catch: src/services/holidayService.js, getHolidays. try/catch/finally: public/js/reservations.js, save. One error middleware: src/app.js |
| Modules | ES Modules (`import` and `export`) in every file, turned on by `"type": "module"` in package.json. CommonJS would use `require` and `module.exports`. |
| npm and package.json | package.json: two dependencies, the scripts and the Node.js version. There are no devDependencies, because the testing tool is included in Node.js. |
| Built-in modules | `fs` and `path`: src/utils/logger.js, setLogFile and log. `crypto`: src/utils/passwords.js, hashPassword. `events`: src/utils/issueEvents.js |
| Web server and REST | src/server.js and src/app.js; src/routes/ |
| Middleware | src/middleware/auth.js, loadUser and requireRole; src/middleware/logRequests.js, logRequests; src/middleware/pageGuard.js, guardPages (sends logged-out visitors from a protected page to the login page); `helmet`, `express.json()` and the error handler in src/app.js |
| Git and GitHub | Feature branches and [pull requests](https://github.com/KhurtSC/computer-lab-reservation/pulls?q=is%3Apr) |

## Endpoints
Requests and responses are JSON. Sample responses are shortened.

| Method and path | Description | Request body | Sample response | Role |
|---|---|---|---|---|
| POST /api/auth/register | Create a student account and log in | `{"fullName":"Juan Cruz","username":"juan01","password":"my-password"}` | 201 `{"id":1001,"username":"juan01","fullName":"Juan Cruz","role":"student"}` | Anyone |
| POST /api/auth/login | Log in | `{"username":"juan01","password":"my-password"}` | `{"id":1001,"username":"juan01","fullName":"Juan Cruz","role":"student"}` | Anyone |
| POST /api/auth/logout | Log out | none | 204 | Anyone |
| GET /api/auth/me | Who is logged in | none | `{"id":1001,"username":"juan01","fullName":"Juan Cruz","role":"student"}` | Student, staff |
| GET /api/computers | List computers | none | `[{"id":1,"name":"Lab 1 - PC 01"}]` | Student, staff |
| GET /api/reservations | List reservations | none | `[{"id":1,"computerId":3,"date":"2027-01-18"}]` | Student (own), staff (all) |
| GET /api/reservations/busy?from=2027-01-11&to=2027-01-17 | Booked times for the week calendar, every computer, no student names (at most 62 days) | none | `[{"id":1,"computerId":3,"computerName":"Lab 1 - PC 03","date":"2027-01-11","startTime":"09:00","endTime":"10:00","mine":false}]` | Student, staff |
| GET /api/reservations/:id | One reservation | none | `{"id":1,"computerId":3,"date":"2027-01-18"}` | Owner, staff |
| POST /api/reservations | Reserve | `{"computerId":3,"date":"2027-01-18","startTime":"09:00","endTime":"10:00"}` | 201 `{"id":1,"holidayCheckUnavailable":false}` | Student |
| PUT /api/reservations/:id | Edit | Same as POST | `{"id":1,"startTime":"13:00","endTime":"15:00"}` | Owner |
| DELETE /api/reservations/:id | Delete | none | 204 | Owner, staff |
| GET /api/holidays?year=2026 | Philippine holidays | none | `[{"date":"2026-12-25","name":"Christmas Day"}]` | Student, staff |
| GET /api/issues | List issues | none | `[{"id":1,"status":"Open"}]` | Student (own), staff |
| GET /api/issues/:id | One issue | none | `{"id":1,"status":"Open"}` | Owner, staff |
| POST /api/issues | Report | `{"computerId":3,"category":"hardware","part":"keyboard","description":"Keys do not work"}` (part only for hardware) | 201 `{"id":1,"part":"keyboard","status":"Open"}` | Student |
| PUT /api/issues/:id | Change status | `{"status":"In progress"}` | `{"id":1,"status":"In progress"}` | Staff |
| DELETE /api/issues/:id | Delete | none | 204 | Staff |
| GET /api/issues/summary | Totals | none | `{"Open":1,"In progress":0,"Resolved":0}` | Staff |

Errors look like `{"error":"End time must be after start time"}`.

| Status | Meaning |
|---|---|
| 400 | Invalid input |
| 401 | Not logged in, or a wrong username or password |
| 403 | Not allowed for this user |
| 404 | Not found |
| 409 | The time is already reserved, or the username is taken |
| 500 | Server error |
| 503 | The holiday service is down |

## External APIs

| Name | Purpose | Key needed |
|---|---|---|
| [Nager.Date](https://nagerholidays.com/api) version 4 | Philippine public holidays, so no one can reserve on them | No |

The server calls it with a 5-second timeout and saves each year in memory. Its terms allow free use for private and non-profit projects. Its list does not include Eid'l Fitr and Eid'l Adha.

Payments: none.

## Install and run
You need Node.js 22.13 to 24. There is no database to install and no account to create.

1. Clone the repository and open its folder.
2. Run `npm start`. It installs the packages, creates the database and adds the sample data.
3. Open http://localhost:3000.

To start again with only the sample data, stop the app, delete the `data` folder and run `npm start`.

| Command | What it does |
|---|---|
| `npm start` | Starts the app |
| `npm run dev` | Starts the app and restarts it when a file changes |
| `npm run seed` | Creates the tables and adds the sample data. `npm start` already does this. It changes nothing when there is data. |
| `npm test` | Runs the tests. They use a temporary database in memory and need no internet. |

## Environment variables
Both are optional. To change one, copy `.env.example` to `.env`.

| Name | Purpose | Default |
|---|---|---|
| `PORT` | Port of the server | `3000` |
| `DATABASE_FILE` | Where the SQLite file is saved | `data/lab.db` |

## Database
### Schema
The SQL is in [src/db/schema.sql](src/db/schema.sql) and [src/db/reservations.sql](src/db/reservations.sql).

```mermaid
erDiagram
    users ||--o{ sessions : "logs in with"
    users ||--o{ reservations : makes
    users ||--o{ issues : reports
    computers ||--o{ reservations : "is reserved in"
    computers ||--o{ issues : "has"

    users {
        integer id PK
        text username UK
        text full_name
        text password_hash
        text role "student or staff"
        text created_at
    }
    sessions {
        text token_hash PK
        integer user_id FK
        text expires_at
    }
    computers {
        integer id PK
        text name UK
    }
    reservations {
        integer id PK
        integer student_id FK
        integer computer_id FK
        text reservation_date
        text start_time
        text end_time
        integer holiday_check_unavailable "0 or 1"
        text created_at
    }
    issues {
        integer id PK
        integer student_id FK
        integer computer_id FK
        text category
        text part "hardware only, e.g. keyboard"
        text description
        text status
        text created_at
    }
```

### Sample data
`npm run seed` adds these records. All names are made up.

| Record | Count |
|---|---|
| Students | 20 |
| Staff | 20 |
| Computers | 40 |
| Reservations | 20 |
| Issues | 20 |

### Test logins
| Role | Usernames | Password |
|---|---|---|
| Student | `student01` to `student20` | `LabSample2026` |
| Staff | `staff01` to `staff20` | `LabSample2026` |

## Testing
Run `npm test`. The 177 tests need no internet, and use a temporary database in memory. The holiday API is replaced by a fake one.

| File | What it checks |
|---|---|
| test/app.test.js | The home, compare and architecture pages load, and an unknown address returns 404 |
| test/authApi.test.js | Register, login, logout, expired sessions and the computer list |
| test/authRules.test.js | Registration rules: accepted, rejected and boundary cases |
| test/calendarMath.test.js | The week calendar's sums: click and drag picks, opening hours, the 2-hour limit, weeks, Philippine time and clash warnings |
| test/database.test.js | Reservations saved in SQLite: overlaps, unknown computers and the sample data. An older database gets the new part column without losing issues |
| test/holidayApi.test.js | Holidays endpoint: 200, 400, 401, 503 |
| test/holidayService.test.js | Holiday API with a fake fetch: success, cache, timeout, errors |
| test/issueApi.test.js | Issue endpoints: 200, 201, 204, 400, 401, 403, 404, and the part of a hardware issue |
| test/issueReport.test.js | The part list, the CSV file (quotes, Philippine time, and cells that could run as a spreadsheet formula), the file name and the totals per part |
| test/issueRules.test.js | Issue rules, including the hardware part: accepted, rejected and boundary cases |
| test/pageGuard.test.js | Protected pages: logged-out visitors are sent to login, logged-in users and public pages are not |
| test/pages.test.js | Page names from ?next= and where each role goes after logging in: accepted, rejected and boundary cases |
| test/logger.test.js | The log file: one line per message, and a file that cannot be written does not stop the app |
| test/reservationApi.test.js | Reservation endpoints: 200, 201, 204, 400, 401, 403, 404, 409, two requests at the same moment, and the booked-times list for the calendar |
| test/reservationRules.test.js | Every reservation rule: accepted, rejected and boundary cases |
| test/time.test.js | Philippine time, valid dates and times, overlaps |

### Coverage and results
The tests run 99% of the lines in `src/` that they load. To measure it again:

```
node --test --experimental-test-coverage "test/*.test.js"
```

![Test results: 121 passed, 0 failed, 99% of lines covered](docs/images/test-results.png)

The full output is in [docs/test-results.txt](docs/test-results.txt).

## Deployment
1. On Render, create a **Web Service** from this GitHub repository.
2. Set the build command to `npm install` and the start command to `npm start`.
3. Choose the Free instance type. No environment variables are needed, because Render sets `PORT` by itself.
4. Open the live URL and test register, login, reserving and a holiday date.

### Free-tier limits
Checked in December 2026.

- **Data on the live site is temporary.** Render's free service deletes new files every time it restarts, deploys or sleeps. The SQLite file is one of them, so new accounts, reservations and issues are lost, and only the sample data comes back.
- The service sleeps after 15 minutes without visitors, and takes about 1 minute to wake up.
- It can run for 750 hours per month.

## AI slop comparison
| Area | Slop version | Ours |
|---|---|---|
| Code structure | One file | Routes, controller, rules, data |
| Readability | Short and clear | Clear, across several files |
| Validation | Non-empty text only | Category, length, status order |
| Error handling | Bad JSON and unknown IDs | Same, one error format |
| Security | No login or roles | Login with hashed passwords, and role checks |
| Accessibility | Lighthouse 100. Labelled fields | Lighthouse 100. Labelled fields, and the menu marks the current page |
| Responsiveness | No sideways scrolling at 320px wide. The button stays small on a phone | No sideways scrolling at 320px wide. The button fills the width on a phone |
| Performance | Lighthouse 99 on mobile, 100 on desktop. 8 KB, because it is one file | Lighthouse 98 on mobile, 100 on desktop. 64 KB, mostly the web font |
| Tests | 3 of 5 shared checks passed | 5 of 5 passed |
| Documentation | A few comments | Comments and README |

Accessibility, responsiveness and performance were measured on the report page, on a local computer in December 2026, with Lighthouse 13 and Chrome. The AI version is slightly lighter. Ours is better at validation and security.

### Comparison screenshots
| Size | Before (AI slop) | After (ours) |
|---|---|---|
| Desktop | ![Before on desktop](public/images/compare/before-desktop.png) | ![After on desktop](public/images/compare/after-desktop.png) |
| Phone | ![Before on phone](public/images/compare/before-phone.png) | ![After on phone](public/images/compare/after-phone.png) |

| Tests on AI slop | Tests on ours |
|---|---|
| ![Slop test results](public/images/compare/tests-slop.png) | ![Our test results](public/images/compare/tests-ours.png) |

## AI usage
| Part | What AI was used for |
|---|---|
| Accounts and database (Part A) | Claude helped plan and write the database, sample data, login, logging, tests and documentation. |
| Reservations (Part B) | Claude helped plan and write the reservation and holiday features, their pages, tests and documentation. |
| Issue reporting and showcase (Part C) | Claude helped build the issue feature, its pages and tests, the architecture page and the compare page. The AI slop version is output from Claude that was kept without changes. |
| Page links, architecture page, comparison and README | Claude helped connect the pages, add the computer list to the report page, update the architecture page, measure and screenshot the two versions for the comparison, and organize this README. |

## Contributors
| Name | GitHub username | Role |
|---|---|---|
| Mark Allen Medrano | [Aizz27](https://github.com/Aizz27) | Member 1: Accounts, database and deployment |
| King Charles Arwin C. Volante | [codew-kicha](https://github.com/codew-kicha) | Member 2: Reservations and holiday API |
| Khurt S. Calicdan | [KhurtSC](https://github.com/KhurtSC) | Member 3: Issue reporting, architecture page and AI slop comparison |
