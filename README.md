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
