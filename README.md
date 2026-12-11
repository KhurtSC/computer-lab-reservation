# computer-lab-reservation
## Architecture
See [docs/architecture.html](docs/architecture.html).

```mermaid
flowchart TB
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

Green: built. Blue dashed: planned. Render deployment and real login are not done yet.