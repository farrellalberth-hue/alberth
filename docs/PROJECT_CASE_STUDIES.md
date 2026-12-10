# Project Case Studies — Evidence-First Portfolio

**Updated:** 11 December 2026

This portfolio separates source-backed behavior from prototypes and unverified capabilities. A live URL, attractive interface or deployment status is not proof of backend correctness, security or production readiness.

## Primary project shortlist

## 01 — Transaction Lab

**Type:** Public, source-backed browser demo  
**Purpose:** Demonstrate a small order-to-invoice workflow with deterministic business rules.

**Reviewer evidence:**
- [Live demo](https://alberth-portfolio-one.vercel.app/hire/demo/)
- [Domain model](../hire/demo/model.mjs)
- [Automated tests](../hire/tests/model.test.mjs)
- [Architecture and limitations](../hire/README.md)

**Implemented in this repository:** product and quantity validation, overselling prevention, deterministic order totals, stock deduction, invoice idempotency, persisted-state consistency checks and audit-event rendering.

**Limitations:** The demo uses browser localStorage and synthetic data. It has no server-side database, authentication, multi-user transactions, tenant isolation, payment processing or tamper-proof audit log. It is not a production ERP.

## 02 — Alberth ERP

**Type:** Managed-platform business application prototype  
**Purpose:** Explore customer, supplier, product, sales, purchase, expense and employee workflows.

**Live prototype:** https://alberth-erp-6ec0e7d5.base44.app/

**Evidence boundary:** The app may require authentication for module review. Its source is not included in this public repository. Data-model presence does not prove that inventory, sales, invoices and accounting are linked transactionally.

**Evidence still required:** reviewer-accessible demo, source or export, database rules, role/permission tests, inventory concurrency tests, accounting reconciliation tests and operating documentation.

## 03 — Alberth Workflow AI

**Type:** Private, access-controlled AI workflow prototype  
**Purpose:** Explore invoice/document intake and human review before consequential actions.

**Status and limitations:** The deployment is access-controlled and the source is not included in this public repository. OCR, live model extraction, PostgreSQL persistence, background processing, email delivery, security controls and evaluation results are not independently verified.

See [Alberth Workflow AI — Project Status](AI_WORKFLOW_CASE_STUDY.md). Do not describe this prototype as a production AI service.

## 04 — Learning Journey

**Type:** Public learning library  
**Purpose:** Organize learning materials across multiple disciplines through structured navigation and information architecture.

**Live project:** https://farrellalberth-hue.github.io/alberth/journey/

**What it demonstrates:** content organization, information hierarchy and navigation design.

**Evidence still required:** search correctness tests, content provenance, accessibility audit, navigation tests and long-list performance measurements. The learning content is not a formal credential or proof of mastery.

## Additional creative experiments

These projects remain part of the broader creative portfolio but are not the primary engineering shortlist for junior software roles.

### Alberth Experiment

**Purpose:** Explore interactive product presentation, orbit interaction and visual controls.

**Live:** https://alberth-experiment.floot.app/

**Evidence still required:** source tree, rendering architecture, state model, loading/fallback strategy, device compatibility and measured performance.

### NOCTIS Cosmic Observatory

**Purpose:** Present exploratory astronomy content through an interactive visual interface.

**Live:** https://noctis-cosmic-observatory.vercel.app/

**Evidence still required:** data provenance, simulation accuracy disclosure, rendering strategy, keyboard navigation, performance budget and graceful fallback on low-power devices.

### Experiment Studio

A conceptual creative-technology studio. Do not imply a staffed agency, real clients or delivered client engagements without evidence.

## Interview-ready structure for any project

1. **Problem:** What user or business requirement did the prototype address?
2. **Ownership:** Which parts did I design, implement, adapt or generate with assistance?
3. **Architecture:** Frontend, backend, storage, dependencies and deployment.
4. **Demo:** One runnable, reproducible user journey.
5. **Failure mode:** What happens when input, API, network or database fails?
6. **Verification:** Actual test commands, screenshots, logs and measured results.
7. **Limitations:** Security, performance and product constraints that remain unresolved.
8. **Next step:** The highest-value engineering improvement and why.

