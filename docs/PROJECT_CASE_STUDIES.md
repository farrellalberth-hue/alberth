# Project Case Studies — Evidence-First Portfolio

**Updated:** 13 December 2026

This portfolio distinguishes source-backed implementation, sanitized public samples, managed-platform prototypes and unverified production capabilities. A working screen or deployment URL does not prove database integrity, security or production readiness.

## Flagship 1 — Alberth ERP

**New engineering evidence:** [Standalone PostgreSQL inventory lab](../engineering/erp-postgres/) implements stock receipts/sales, restricted database execution, tenant-scoped keys, durable idempotency and a real database integration suite. It is separate from the original managed-platform application. See the CI workflow for execution evidence; authenticated API, Supabase integration and production deployment remain pending.

**Role:** Full-stack business application / ERP engineering  
**Current status:** managed-platform prototype; public backend source and transactional behavior are not yet independently reviewable.

**Reviewer links:** [Current prototype](https://alberth-erp-6ec0e7d5.base44.app/) · [Engineering architecture and release plan](ALBERTH_ERP_ENGINEERING_PLAN.md)

The prototype explores customer, supplier, product, sales, purchasing, expense, employee and user workflows. The target engineering stack is Next.js, TypeScript, PostgreSQL/Supabase, server-side authorization, versioned migrations and integration tests.

**Not yet proven:** public source for the complete ERP, PostgreSQL-backed transactions, atomic stock movement, concurrent inventory control, authentication/RLS, accounting reconciliation, multi-tenant isolation and production operations.

The architecture document defines target data entities, transaction invariants, security boundaries, tests and staged delivery. It is a design specification, not a claim that these features have shipped.

## Flagship 2 — AI Agent Gateway

**Role:** AI application engineering / agent orchestration  
**Current status:** private Cloudflare Worker/D1 project staged for migration; live production connectivity is not verified. A sanitized offline sample is public.

**Reviewer links:** [Public source and tests](../engineering/ai-agent/) · [Architecture, safety and delivery plan](AI_AGENT_GATEWAY_ARCHITECTURE.md) · [Engineering showcase CI](https://github.com/farrellalberth-hue/alberth/actions/workflows/engineering-showcase.yml)

The private source tree contains Worker request handling, D1 migrations, role/specialist routing, messaging-adapter code, provider selection and automated tests. Its own project documentation states that local tests with mock D1 do not prove live Cloudflare, messaging or model connectivity.

The public sample demonstrates model-label selection, heuristic sensitive-input screening, deterministic read-only business calculations, an injected mock provider, bounded output and failure/quota handling. It intentionally excludes private prompts, credentials, bot configuration, database identifiers, operational knowledge and deployment bindings.

**Not yet proven:** a live Worker URL, real D1 binding, configured production secrets, live messaging receipts, provider integration, production quotas, service reliability and end-to-end security.

## 03 — Transaction Lab

**Role:** Software engineering fundamentals / transactional domain logic  
**Status:** public browser-only demonstration with synthetic data.

**Reviewer evidence:** [Live demo](https://alberth-portfolio-one.vercel.app/hire/demo/) · [Domain model](../hire/demo/model.mjs) · [Automated tests](../hire/tests/model.test.mjs) · [Browser regression tests](../hire/tests/browser_smoke.py)

Demonstrates input validation, overselling prevention, deterministic order totals, stock deduction, invoice idempotency, local persistence and audit-event rendering.

**Limitations:** browser localStorage only; no server database, authenticated multi-user access, tenant isolation, payment processing or tamper-proof audit log. It is not a production ERP.

## 04 — Accounting Engine

**Role:** Financial software / Python business logic  
**Status:** sanitized public source and synthetic automated tests.

**Reviewer evidence:** [Source and tests](../engineering/accounting/) · [Accounting showcase CI](https://github.com/farrellalberth-hue/alberth/actions/workflows/engineering-showcase.yml)

Demonstrates Decimal arithmetic, paired-journal validation and reconciliation checks. It is an unaudited educational extract, not a complete general ledger or a certified financial reporting system.

## 05 — Market Analytics

**Role:** Python numerical computing / financial data processing  
**Status:** sanitized public source and synthetic numerical tests.

**Reviewer evidence:** [Source and tests](../engineering/market-analytics/)

Demonstrates EMA, RSI and ATR calculations. No live feed, wallet data, trading execution or investment-performance claim is included.

## 06 — Alberth Workflow AI

**Role:** Document workflow automation prototype  
**Status:** separate access-controlled prototype; not the AI Agent Gateway.

**Reviewer evidence:** [Project status and release gates](AI_WORKFLOW_CASE_STUDY.md)

OCR, live model extraction, database persistence, background processing, email delivery and production security are not independently verified.

## Additional creative projects

### Alberth Medical
[Live demo](https://alberth-portfolio-one.vercel.app/hire/medical/) · [Public source](../hire/medical/)  
Interactive educational OTC product catalog concept. Not a licensed pharmacy or diagnosis service.

### AFH Personal Wealth
[Live demo](https://alberth-portfolio-one.vercel.app/hire/wealth/) · [Public source](../hire/wealth/)  
Financial analytics sandbox with fictional data; no live brokerage or exchange account connection.

### Learning Journey
[Live library](https://farrellalberth-hue.github.io/alberth/journey/) · [Source](../journey/)  
Personal learning library and information architecture, not a formal credential.

## Interview-ready structure

For each project, be ready to explain:
1. Problem and intended user.
2. Personal contribution and AI-assisted portions.
3. Architecture, data flow and trust boundaries.
4. One reproducible user journey.
5. Failure modes and recovery behavior.
6. Tests and measured evidence.
7. Security, privacy and performance limitations.
8. The next engineering decision and its trade-offs.
