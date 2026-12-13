# Engineering Roadmap — Alberth ERP & AI Agent Gateway

**Updated:** 13 December 2026  
**Objective:** turn the two highest-value business/AI prototypes into source-reviewable, testable applications without exposing operational data or overstating production readiness.

## Current public baseline

- [PR #8](https://github.com/farrellalberth-hue/alberth/pull/8) merged after both required workflows passed.
- [Engineering showcase CI](https://github.com/farrellalberth-hue/alberth/actions/workflows/engineering-showcase.yml) verifies the sanitized AI Agent, accounting and market-analytics examples.
- [Transaction Lab browser regression](https://github.com/farrellalberth-hue/alberth/actions) verifies the public local demo flow.
- The public ERP remains a managed-platform prototype without reviewable backend source.
- The public AI Agent sample is offline; the original private Worker/D1 project is staged, not production-verified.

## Workstream 1 — Alberth ERP (first priority)

### P0: Establish a clean source and data boundary
- [ ] Create a dedicated public-safe ERP repository or isolated source tree.
- [ ] Do not copy production exports, real customer/employee records, API tokens or Brotherhood financial data.
- [ ] Generate synthetic seed data and a reviewer-safe demo account.
- [ ] Document all current managed-platform limitations and source ownership.

### P1: Build the transactional foundation
- [ ] Next.js + TypeScript application shell.
- [ ] PostgreSQL schema and versioned migrations.
- [ ] Supabase Auth and organization membership.
- [ ] Server-side authorization and RLS tests.
- [ ] Product, supplier, customer and warehouse foundations.
- [ ] Inventory movement ledger and reconciliation.

### P2: Prove core business invariants
- [ ] Purchase receipt updates stock atomically.
- [ ] Sales order and stock deduction commit in one transaction.
- [ ] Concurrent requests cannot oversell.
- [ ] Idempotency prevents duplicate orders/invoices.
- [ ] Invoice and payment lifecycle are explicit.
- [ ] Accounting journals balance and reconcile.
- [ ] Audit events capture actor, action and correlation ID.

### P3: Release evidence
- [ ] Unit, database integration and Playwright E2E tests.
- [ ] Synthetic public demo and screenshots.
- [ ] API and architecture documentation.
- [ ] Security, accessibility and performance checks.
- [ ] Backup/restore and rollback rehearsal.

**ERP exit criterion:** a reviewer can create a synthetic purchase and sale, verify stock and ledger changes, retry safely, inspect the audit trail and reproduce all tests.

## Workstream 2 — AI Agent Gateway (second priority)

### P0: Separate prototype from production claims
- [ ] Keep the original private repository and Git history private.
- [ ] Maintain the sanitized offline source in engineering/ai-agent/.
- [ ] Explicitly distinguish AI Agent Gateway from Alberth Workflow AI document extraction.
- [ ] Publish architecture, trust boundaries and known limitations.

### P1: Prove the staging gateway
- [ ] Refresh the deployment status from the actual Cloudflare environment.
- [ ] Validate D1 migrations in an isolated staging database.
- [ ] Verify authentication and webhook identity.
- [ ] Verify owner/workspace and tool-level authorization.
- [ ] Test provider timeouts, invalid responses and secret handling.

### P2: Durable and safe tool execution
- [ ] Persist quotas atomically.
- [ ] Test inbound deduplication and outbox recovery.
- [ ] Add versioned JSON tool schemas and strict validation.
- [ ] Keep tools read-only by default.
- [ ] Add human approval, idempotency and audit records for consequential writes.
- [ ] Add synthetic prompt-injection and data-leakage evaluations.

### P3: Release evidence
- [ ] Integration and end-to-end tests against staging.
- [ ] Versioned synthetic evaluation set and measured results.
- [ ] Cost, latency, error and retry dashboards.
- [ ] Threat model, privacy review and incident runbook.
- [ ] Explicit owner approval before production cutover or paid services.

**AI Agent exit criterion:** an authorized staging user can invoke an allowlisted tool, unauthorized requests are denied, sensitive data is not sent to providers, retries are recoverable and the complete result is auditable.

## Engineering quality gates shared by both workstreams

- Every feature has an issue, acceptance criteria and tests.
- Every change uses a feature branch and reviewed pull request.
- CI must pass before merge; deployment is a separate approval.
- Secrets are scanned before publication and rotated if ever exposed.
- Public demos use synthetic data only.
- Architecture decisions and limitations are documented.
- No production, compliance, uptime or performance claim without direct evidence.

## Suggested order

1. Finish ERP repository and schema foundation.
2. Implement and test one complete purchase-to-stock workflow.
3. Implement and test one complete sale-to-invoice workflow.
4. Add accounting reconciliation and role controls.
5. Refresh AI Agent staging and verify D1/webhook/provider integrations.
6. Add AI tool approval, durable execution and evaluations.
7. Publish reviewer demos and measured release evidence.

Do not split effort across many unfinished applications. A complete, well-tested vertical slice in ERP and a safely staged AI Agent are stronger evidence than several additional visual prototypes.
