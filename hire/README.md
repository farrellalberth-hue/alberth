# Alberth — Recruiter Edition

A focused developer portfolio within the existing static \`alberth\` repository. It is intended for recruiter screening and technical interviews; it does **not** replace the broader creative/research website.

**Recruiter portfolio:** https://alberth-portfolio-one.vercel.app/hire/  
**Transaction Lab demo:** https://alberth-portfolio-one.vercel.app/hire/demo/

## What a reviewer can inspect

- Three hiring lenses: Frontend Developer, Full-Stack Intern and AI Application Developer.
- Four selected project cards with explicit status and evidence boundaries.
- A runnable browser transaction demo with source code and automated tests.
- Project case studies and an engineering audit.
- Clear disclosure of what is implemented, prototype-only or not independently verified.

## Selected projects

| Project | Current public evidence | Important limitation |
| --- | --- | --- |
| Transaction Lab | Source, Node.js tests and a runnable demo | Browser-only; localStorage; no backend or multi-user transactions |
| Alberth ERP | Managed-platform prototype | Authentication may limit review; source is not in this repository |
| Alberth Workflow AI | Project-status document | Private/access-controlled prototype; implementation is not independently reviewable |
| Learning Journey | Public learning library | Demonstrates information architecture, not formal credentials or software engineering mastery |

The two creative experiments remain in the broader case-study archive, but are not part of the recruiter page's primary project shortlist.

## Transaction Lab — technical breakdown

A fictional browser-only sales order simulator with four seeded products. It is **not a full-stack ERP**. The browser stores the demo state in localStorage; no server API or database is involved.

\`\`\`mermaid
flowchart LR
    U[Recruiter interface] --> C[demo.js - UI controller]
    C --> M[model.mjs - pure rules]
    M --> V{Validate?}
    V -->|Invalid| E[Error message - no state change]
    V -->|Valid| S[Immutable-style next state]
    S --> L[(Browser localStorage)]
    S --> R[Re-render stock and records]
    R --> I[Invoice and audit view]
\`\`\`

**Domain functions:**
- \`priceOrder\`: validates products, quantities, duplicate lines and available stock.
- \`createOrder\`: calculates totals, deducts inventory in the next state and adds audit events.
- \`createInvoice\`: links to an existing order and prevents duplicate invoices.
- \`hydrateState\`: validates stored demo records and resets malformed data.
- \`storage.mjs\`: handles browser storage denial and quota errors without crashing the demo.

**Trade-offs:** local browser state is not multi-user or tamper-proof. It cannot guarantee consistency across simultaneous browsers. There is no authentication, server logging, payment processing, legal invoice output or production database.

## Run locally

\`\`\`bash
git clone https://github.com/farrellalberth-hue/alberth.git
cd alberth
python -m http.server 8000
\`\`\`

Open \`http://localhost:8000/hire/\` and \`http://localhost:8000/hire/demo/\`. Use localhost because JavaScript modules and browser storage do not work reliably from \`file://\`.

## Tests

Uses the built-in Node.js test runner; no npm install is required.

\`\`\`bash
node --check hire/app.js
node --check hire/demo/demo.js
node --check hire/demo/model.mjs
node --test hire/tests/*.test.mjs
\`\`\`

GitHub Actions runs syntax, deterministic tests, structural checks and the conservative root-asset inventory. These checks do **not** replace Playwright E2E, real PostgreSQL integration tests, security testing or Lighthouse audits.

## Professional disclosure

Some iterations were created with AI assistance. Generated code, working mockups and passing automated tests are evidence of an artifact—not proof of independent authorship or interview-ready knowledge. The developer should inspect each function, explain the architecture, reproduce tests and be able to modify the application without relying entirely on AI-generated output.
