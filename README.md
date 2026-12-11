# Alberth Farrell Hartimin

**Web Developer · Business Applications · AI-Assisted Development**

Independent student developer building practical web applications and exploring reliable business workflows. Open to junior, internship, part-time and freelance remote opportunities.

[Recruiter portfolio](https://alberth-portfolio-one.vercel.app/hire/) · [Printable resume](https://alberth-portfolio-one.vercel.app/hire/resume/) · [LinkedIn](https://www.linkedin.com/in/alberth-farrell-02aa16364/) · [Interactive transaction demo](https://alberth-portfolio-one.vercel.app/hire/demo/) · [Learning Journey](https://farrellalberth-hue.github.io/alberth/journey/)

## Featured projects

| Project | What to review | Current scope |
| --- | --- | --- |
| **Transaction Lab** | [Live demo](https://alberth-portfolio-one.vercel.app/hire/demo/) · [Domain model](hire/demo/model.mjs) · [Tests](hire/tests/model.test.mjs) | Public, source-backed browser demo. Uses localStorage and synthetic data; no backend or multi-user transactions. |
| **Alberth ERP** | [Managed-platform prototype](https://alberth-erp-6ec0e7d5.base44.app/) · [Case study](docs/PROJECT_CASE_STUDIES.md) | Business-app prototype; authentication may limit review and source is not included here. |
| **Alberth Workflow AI** | [Project status and evidence limits](docs/AI_WORKFLOW_CASE_STUDY.md) | Private, access-controlled prototype; live OCR, model extraction, database and email behavior are not publicly verified. |
| **Learning Journey** | [Live library](https://farrellalberth-hue.github.io/alberth/journey/) · [Source](journey/) | Personal learning library and information architecture. |

The recruiter portfolio itself is available at [alberth-portfolio-one.vercel.app/hire](https://alberth-portfolio-one.vercel.app/hire/). Only Transaction Lab currently has source code and automated tests in this repository; external prototypes are not represented as production applications.

## Engineering spotlight: Transaction Lab

A fictional sales workflow demonstrates deterministic domain rules, validation and reproducible tests.

```mermaid
flowchart LR
  A[Create order] --> B{Validate basket}
  B -->|Invalid| C[Reject without mutation]
  B -->|Valid| D[Calculate total and deduct stock]
  D --> E[Browser storage]
  D --> F[Generate invoice once]
  D --> G[Record demo events]
```

**Implemented:** quantity and SKU validation, overselling prevention, immutable-style state updates, order totals, invoice idempotency, and persisted-data consistency checks. The browser interface uses a separate domain module and renders text via DOM APIs.

**Limitations:** localStorage is not a database or security boundary. This demo does not provide server authentication, concurrent multi-user transactions, a tamper-proof audit trail, payments or production security guarantees. Use fictional data only. Separate external prototypes are not represented as source-available production applications here.

### Review the code in five minutes

1. Open the live demo and create an order for two keyboards. Verify stock goes from 18 to 16.
2. Generate an invoice twice; inspect the order and event history.
3. Attempt to oversell a product and observe validation.
4. Inspect [domain rules](hire/demo/model.mjs) and [automated tests](hire/tests/model.test.mjs).
5. Read [architecture and limitations](hire/README.md) and [quality report](hire/QUALITY_REPORT.md).

## Reproduce locally

Requirements: Python 3 and Node.js 22+ for tests. No npm install is needed for the static demo.

```bash
git clone https://github.com/farrellalberth-hue/alberth.git
cd alberth
python -m http.server 8000
```

Open http://localhost:8000/hire/ or http://localhost:8000/hire/demo/.

```bash
node --check hire/demo/model.mjs
node --test hire/tests/*.test.mjs
```

See [GitHub Actions](https://github.com/farrellalberth-hue/alberth/actions) for actual workflow results; source tests alone do not certify a deployed application.

## Source map

| Path | Purpose |
| --- | --- |
| hire/ | Recruiter-facing portfolio |
| hire/demo/ | Browser UI and independent domain logic |
| hire/tests/ | Automated domain and regression tests |
| journey/ | Learning Journey interface |
| learning-data/ | Learning content and datasets |
| docs/ | Case studies and engineering evidence checklist |
| .github/workflows/ | Repository automation |

## Technical growth

Demonstrated in this repository: HTML, CSS, JavaScript modules, DOM rendering, business rules and automated tests. Next priorities: TypeScript, authenticated APIs, relational database constraints, integration tests, observability and accessibility measurement.

Tools explored across independent projects include GitHub, Vercel, Cloudflare, Railway, Base44, OpenAI and Claude. Tool usage is not a claim of mastery or professional employment. AI assistance is used in development; code review, testing, debugging and understanding remain essential.

[Project case studies](docs/PROJECT_CASE_STUDIES.md) · [Engineering evidence checklist](docs/ENGINEERING_EVIDENCE.md)

This is independent project experience, not prior employment as a software engineer. No client results, unmeasured performance benchmarks or production certifications are claimed.
