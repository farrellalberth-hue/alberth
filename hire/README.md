# Alberth — Recruiter Edition

A focused developer portfolio within the existing static `alberth` repository. It is intended for recruiter screening and technical interviews; it does **not** replace the broader creative/research website.

**Recruiter portfolio:** https://alberth-portfolio-one.vercel.app/hire/  
**Transaction Lab demo:** https://alberth-portfolio-one.vercel.app/hire/demo/  
**AI CV Checker:** https://alberth-career-ai-f6d2924e.base44.app

## What a reviewer can inspect

- Three focused portfolio sections: Work, Selected Projects and Instagram.
- Eight project cards with explicit status, working demos where available, and evidence boundaries.
- A runnable browser transaction demo with source code and automated tests.
- A public-beta AI CV checker with PDF parsing, private resume storage and a structural readiness estimate.
- Project case studies and an engineering audit.
- Clear disclosure of what is implemented, prototype-only or not independently verified.

## Selected projects

| Project | Current public evidence | Important limitation |
| --- | --- | --- |
| Transaction Lab | Source, Node.js tests and a runnable demo | Browser-only; localStorage; no backend or multi-user transactions |
| ALBERTH.AI | Live AI sales intelligence prototype | Multi-account and external messaging integrations are not production-verified |
| ALBERTH CAREER AI — CV Checker | Public beta; AI PDF parsing, structured career evidence and readiness estimate | Account required; PDF only up to 12 MB; score is a structural heuristic, not an official ATS score; Base44 source is managed separately |
| Alberth Medical | Public interactive product concept with sourced OTC references | Not a licensed pharmacy or diagnosis service |
| Alberth ERP | Managed-platform business software prototype | Authentication limits public module review; production transaction controls are not verified |
| Alberth Workflow AI | Invoice/document workflow prototype | Live AI extraction and production integrations are not independently verified |
| AFH Personal Wealth | Public interactive terminal with fictional data | No brokerage connection; not a live portfolio |
| Learning Journey | Public learning library | Demonstrates information architecture, not formal credentials or software engineering mastery |

## Transaction Lab — technical breakdown

A fictional browser-only sales order simulator with four seeded products. It is **not a full-stack ERP**. The browser stores the demo state in localStorage; no server API or database is involved.

```mermaid
flowchart LR
    U[Recruiter interface] --> C[demo.js - UI controller]
    C --> M[model.mjs - pure rules]
    M --> V{Validate?}
    V -->|Invalid| E[Error message - no state change]
    V -->|Valid| S[Immutable-style next state]
    S --> L[(Browser localStorage)]
    S --> R[Re-render stock and records]
    R --> I[Invoice and audit view]
```

**Domain functions:**
- `priceOrder`: validates products, quantities, duplicate lines and available stock.
- `createOrder`: calculates totals, deducts inventory in the next state and adds audit events.
- `createInvoice`: links to an existing order and prevents duplicate invoices.
- `hydrateState`: validates stored demo records and resets malformed data.
- `storage.mjs`: handles browser storage denial and quota errors without crashing the demo.

**Trade-offs:** local browser state is not multi-user or tamper-proof. It cannot guarantee consistency across simultaneous browsers. There is no authentication, server logging, payment processing, legal invoice output or production database.

## AI CV Checker — technical breakdown

The CV checker is a separate Base44-managed application. It requires an account for resume analysis, accepts PDF files up to 12 MB, stores uploads privately and uses an authenticated server function to invoke the Base44 AI Gateway. The readiness score is a deterministic eight-condition completeness heuristic, not an official ATS-vendor score. See [the CV Checker case study](../docs/ALBERTH_CAREER_AI_CASE_STUDY.md) for the data flow and limitations.

## Run locally

```bash
git clone https://github.com/farrellalberth-hue/alberth.git
cd alberth
python -m http.server 8000
```

Open `http://localhost:8000/hire/` and `http://localhost:8000/hire/demo/`. Use localhost because JavaScript modules and browser storage do not work reliably from `file://`.

## Tests

Uses the built-in Node.js test runner; no npm install is required.

```bash
node --check hire/app.js
node --check hire/demo/demo.js
node --check hire/demo/model.mjs
node --test hire/tests/*.test.mjs
```

GitHub Actions runs syntax, deterministic tests, structural checks and Chromium browser regression tests. These checks validate the portfolio and its local demos; they do not verify the external Base44 CV checker's live AI extraction, formal security posture or production SLA.

## Professional disclosure

Some iterations were created with AI assistance. Generated code, working mockups and passing automated tests are evidence of an artifact—not proof of independent authorship or interview-ready knowledge. The developer should inspect each function, explain the architecture, reproduce tests and be able to modify the application without relying entirely on AI-generated output.
