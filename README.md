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

        D[("SQLite file")]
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

## Tech stack
| Part | Technology |
|---|---|
| Frontend | HTML, CSS and JavaScript, without a framework |
| Backend | Node.js 22.13 to 24, Express 5, helmet |
| Database | SQLite, included in Node.js (`node:sqlite`) |
| Hosting | Render |
| Tests | `node:test`, included in Node.js |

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

## Database schema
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

## Login
Anyone can register as a student. Staff accounts only come from the sample data.
Passwords are hashed with scrypt. A login lasts 7 days, or until the user logs out.

| Method and path | Description | Request body | Sample response | Role |
|---|---|---|---|---|
| POST /api/auth/register | Create a student account and log in | `{"fullName":"Juan Cruz","username":"juan01","password":"my-password"}` | 201 `{"id":1001,"username":"juan01","fullName":"Juan Cruz","role":"student"}` | Anyone |
| POST /api/auth/login | Log in | `{"username":"juan01","password":"my-password"}` | `{"id":1001,"username":"juan01","fullName":"Juan Cruz","role":"student"}` | Anyone |
| POST /api/auth/logout | Log out | none | 204 | Anyone |
| GET /api/auth/me | Who is logged in | none | `{"id":1001,"username":"juan01","fullName":"Juan Cruz","role":"student"}` | Student, staff |
| GET /api/computers | List computers | none | `[{"id":1,"name":"Lab 1 - PC 01"}]` | Student, staff |

Errors: 400 for invalid input, 401 for a wrong username or password, 409 when the username is taken.

## Course topics (foundation and login)
| Topic | File and function |
|---|---|
| Built-in modules (fs, path) | src/utils/logger.js, setLogFile and log |
| Built-in module (crypto) | src/utils/passwords.js, hashPassword |
| Callback turned into a promise | src/utils/passwords.js, scryptAsync |
| Middleware | src/middleware/auth.js, loadUser; src/middleware/logRequests.js |
| async/await | src/controllers/authController.js, login |
| Error handling (try/catch/finally) | src/db/seed.js |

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

## AI usage (Part A)
Claude helped plan and write the database, sample data, login, logging, tests and documentation of Part A.
