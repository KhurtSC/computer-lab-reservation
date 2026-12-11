# computer-lab-reservation
Students reserve lab computers and report problems. Lab staff manage both.

Live site: not deployed yet.

## Tech stack
| Part | Used |
|---|---|
| Server | Node.js 24, Express 5, helmet |
| Database | SQLite file for local use (built into Node.js); PostgreSQL on Render for the live site, with the `pg` package |
| Pages | HTML, CSS and JavaScript, no framework |
| Tests | `node:test`, built into Node.js |
| Hosting | Render web service and database (planned) |

## Install and run
1. Run `npm install`.
2. Copy `.env.example` to `.env` and fill it in. The SQLite database needs no setup.
3. Run `npm run seed` to create the tables and the sample data.
4. Run `npm start` and open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm start` | Starts the server. `prestart` runs `npm install` first. |
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm run seed` | Creates the tables and adds the sample data. Safe to run again. |
| `npm test` | Runs the tests. They need no internet, database or `.env`. |

## Environment variables
| Name | Purpose |
|---|---|
| `PORT` | Port of the server, 3000 if empty |
| `DATABASE_URL` | `sqlite:data/lab.db` for a local file, or the PostgreSQL URL from Render |
| `SESSION_SECRET` | Long random text used to hash the login tokens. Changing it logs everyone out. |
| `SEED_PASSWORD` | Password that `npm run seed` gives to every sample account |

## Database
| Table | Columns |
|---|---|
| `users` | `id`, `full_name`, `username` (unique), `password_hash`, `role` (student or staff), `created_at` |
| `sessions` | `token_hash`, `user_id` → users, `expires_at` |
| `computers` | `id`, `name` |
| `reservations` | `id`, `student_id` → users, `computer_id` → computers, `reservation_date`, `start_time`, `end_time`, `holiday_check_unavailable`, `created_at` |
| `issues` | `id`, `student_id` → users, `computer_id` → computers, `category`, `description`, `status`, `created_at` |

The PostgreSQL tables are in `src/db/schema.sql`, `src/db/reservations.sql` and `src/db/issues.sql`.
The same tables for SQLite are in `src/db/sqlite.sql`.

`npm run seed` adds 40 users (20 students and 20 lab staff), 40 computers (2 labs of 20),
20 reservations and 20 issues. All names are made up.

### Test logins
| Role | Usernames |
|---|---|
| Student | `student01` to `student20` |
| Lab staff | `staff01` to `staff20` |

They all use the password set in `SEED_PASSWORD`, which is not in this repository.

## Accounts
Anyone can register as a student. Lab staff accounts come from the seed script.
Passwords are stored as salted scrypt hashes. A login lasts 8 hours and uses an
HTTP-only cookie, and the database keeps only a hash of it.

| Method and path | Description | Request body | Sample response | Role |
|---|---|---|---|---|
| POST /api/auth/register | Create a student and log in | `{"fullName":"Ana Reyes","username":"ana","password":"..."}` | 201 `{"id":1001,"fullName":"Ana Reyes","username":"ana","role":"student"}` | Anyone |
| POST /api/auth/login | Log in | `{"username":"ana","password":"..."}` | Same as register, with 200 | Anyone |
| POST /api/auth/logout | Log out | none | 204 | Anyone |
| GET /api/auth/me | The logged-in user | none | Same as login | Student, staff |
| GET /api/computers | List computers | none | `[{"id":1,"name":"Lab 1 - PC 01"}]` | Student, staff |

Errors look like `{"error":"That username is already taken"}`: 400 for invalid input,
401 for a wrong login or no login, 403 when not allowed, 404 when not found and 409 for a taken username.

## Deployment
The web service and the database both run on Render. Do not use SQLite there: the free
plan deletes local files on every restart.

1. In Render, choose New > Postgres and create a database on the Free plan.
2. From its Connect menu, copy the External URL into `DATABASE_URL` in your `.env`, and add `?sslmode=require` to the end.
3. Run `npm run seed` once from your computer, then change `DATABASE_URL` back to SQLite.
4. Choose New > Web Service and select this repository. Use the same region as the database, build command `npm install` and start command `npm start`.
5. In its Environment page, set `DATABASE_URL` (the Internal URL), `SESSION_SECRET` and `NODE_VERSION` (24). Render sets `PORT` and `NODE_ENV=production` itself.
6. Open the live URL, log in, reserve a computer and check that a holiday is refused.

[Free-tier limits](https://render.com/docs/free), checked December 11, 2026:
- **Web service:** sleeps after 15 minutes without visitors and takes about a minute to wake up. A workspace gets 750 hours a month. Files are lost on every restart, including `logs/requests.log`.
- **Database:** 1 GB of storage, no backups and one free database per workspace. It expires 30 days after it is created, and is deleted 14 days later unless it is upgraded.

## Architecture
See [docs/architecture.html](docs/architecture.html).

```mermaid
flowchart LR
    subgraph S["Computer Lab System"]
        U["👥 Students and lab staff"]
        G["GitHub repository"]

        subgraph R["Render web service (planned)"]
            F["Frontend<br/>HTML, CSS, JavaScript"]
            B["Backend: Node.js and Express<br/>Login and role checks<br/>REST API and business rules<br/>Error handling"]
            F -->|JSON requests| B
        end

        D[("Render PostgreSQL")]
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

## Course topics (foundation and accounts)
| Topic | File and function |
|---|---|
| Modules (import, export) | src/server.js, which connects the stores; src/db/pool.js, `pool` |
| npm and package.json | package.json, scripts `start`, `prestart`, `dev`, `seed` and `test` |
| Built-in modules (fs, path) | src/middleware/logger.js, createLogger |
| Built-in module (crypto) | src/utils/passwords.js, hashPassword and verifyPassword |
| Middleware | src/middleware/auth.js, loadUser; src/middleware/logger.js, createLogger |
| Error handling | src/app.js, error handler; src/db/accountStore.pg.js, createUser |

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
| Security | No login or roles | Login, role checks, hashed passwords |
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
