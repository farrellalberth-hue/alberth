# Alberth ERP — Engineering Architecture & Delivery Plan

**Status:** managed-platform prototype; public production source and transactional backend are not yet available in this repository.  
**Last reviewed:** 13 December 2026  
**Purpose:** define the engineering work required to turn the current business-operations prototype into a secure, testable ERP. This document is a target design, not evidence that the target has shipped.

## Implemented vertical slice

The [standalone PostgreSQL inventory lab](../engineering/erp-postgres/) now contains SQL schema, a restricted database command, synthetic fixtures and integration tests for receipt, sale, rollback and concurrent stock contention. It is not connected to the managed-platform ERP and has no authenticated API. Review the CI run for execution evidence.

## 1. Current evidence boundary

The current [Alberth ERP prototype](https://alberth-erp-6ec0e7d5.base44.app/) explores customer, supplier, product, sales, purchase, expense, employee and user workflows.

The public portfolio does not contain its complete application source, database migrations or production API. A visible data model or working screen does not prove that inventory, sales, purchasing, invoices and accounting are transactionally consistent.

**Do not enter real Brotherhood records, employee data, customer information, credentials or financial records into a public demo.** A public reviewer build must use generated synthetic data and a separate database.

## 2. Product scope

### Release 1 — auditable single-business operations

1. Authentication and organization membership.
2. Role-based access to customer, supplier and product records.
3. Purchase orders and receiving.
4. Sales orders and inventory reservation/deduction.
5. Invoice generation and payment status.
6. Expense records and cash/bank accounts.
7. Stock movement ledger and inventory balance.
8. Draft financial journals and basic reconciliation.
9. Audit trail, CSV export and operational reports.

### Later releases

- Multi-warehouse transfers and stock counts.
- Approval workflows and segregation of duties.
- Returns, refunds and credit notes.
- Advanced inventory valuation and cost layers.
- Multi-entity consolidation and integrations.

Do not add multi-warehouse or complex accounting before the single-warehouse transaction model is correct.

## 3. Recommended architecture

| Layer | Target | Responsibility |
| --- | --- | --- |
| Web application | Next.js + React + TypeScript | Authenticated user experience, server-rendered pages and typed forms |
| API / application layer | Next.js server routes or a separately deployed service | Authorization, input validation, business commands and idempotency |
| Identity | Supabase Auth | Verified user identity and session lifecycle |
| Relational data | PostgreSQL via Supabase | Constraints, transactions, row-level security and migrations |
| Files | Private object storage | Invoice/document attachments with signed, short-lived access |
| Tests | Vitest + API integration + Playwright | Domain invariants, authorization and real user workflows |
| Delivery | GitHub Actions + Vercel | Type checks, tests, preview and controlled production release |
| Observability | Sentry + structured application logs | Error reporting without leaking personal or financial data |

Keep business rules in a domain/application layer, not only in React components. The browser must never be the authority for price, stock, role or accounting values.

## 4. Core domain model

Suggested first-release entities:

- organizations, users, memberships, roles
- customers, suppliers, products, units
- warehouses (single default warehouse initially)
- purchase_orders, purchase_order_items, goods_receipts
- sales_orders, sales_order_items, invoices, payments
- inventory_balances, stock_movements
- expenses, accounts, journal_entries, journal_lines
- approval_requests (only when approval workflow is introduced)
- audit_events, idempotency_keys

Every tenant-owned business record must carry an organization identifier. Foreign keys and unique constraints must prevent cross-organization references. Add created/updated timestamps and actor metadata where appropriate.

### Important database invariants

- Quantity must be positive for stock receipts and issues.
- Inventory balance cannot become negative unless an explicitly approved business policy permits it.
- A stock movement is immutable after posting; corrections use a reversal/adjustment record.
- A posted invoice has a unique invoice number within its organization and defined numbering period.
- A payment cannot exceed the outstanding balance unless credit/refund handling explicitly permits it.
- Journal lines must balance: total debits equal total credits for each posted journal entry.
- A business command must be idempotent using a unique request key.
- All relationships must be checked within the same organization.

## 5. Critical transaction: confirm a sale

A sale is not complete merely because the frontend inserts a row. The backend must commit the order, stock movement, inventory balance and any required accounting entries atomically.

Target sequence:

1. Authenticate the user and resolve organization membership.
2. Authorize the sales-create action on the server.
3. Validate customer, product IDs, quantities, currency and price policy.
4. Require an idempotency key and reject a conflicting replay.
5. Begin a PostgreSQL transaction.
6. Lock or conditionally update the affected inventory rows.
7. Verify available stock for every line.
8. Insert the order and immutable order-item snapshots.
9. Insert stock movements and update inventory balances.
10. Create the invoice and accounting entries according to the approved recognition policy.
11. Record an audit event and the idempotency result.
12. Commit; return the committed order ID.

If any step fails, the entire transaction rolls back. A retry with the same idempotency key must return the original result rather than create a second sale.

### Concurrency strategy

Use row locks or a conditional atomic update that only deducts stock when sufficient quantity remains, then verify exactly one row was changed. For multiple products, lock rows in a stable sorted order to reduce deadlocks. Add integration tests with concurrent requests; a sequential unit test cannot prove overselling is prevented.

### Accounting boundary

Invoice creation, cash receipt and revenue recognition are separate business events. Define the approved chart of accounts and posting policy before automatically generating journals. For a credit sale, the conceptual entry may involve receivables and revenue; inventory cost recognition is a separate entry. Tax treatment, returns and cut-off rules require review by a qualified Indonesian accounting/tax professional before production use.

## 6. Security and authorization

- Enforce authorization in server code and PostgreSQL RLS; hiding a button is not authorization.
- Deny by default and test each role/action combination.
- Keep service-role keys and provider secrets on the server only.
- Never commit environment files, tokens, private keys, production URLs with credentials or real exports.
- Validate and size-limit uploads; scan file type/content and store privately.
- Use signed URLs with short expiry for attachments.
- Rate-limit authentication and sensitive mutation endpoints.
- Redact personal and financial data from logs.
- Separate demo, staging and production projects/databases.
- Use synthetic seed data for screenshots and recruiter access.

## 7. Required test matrix

| Area | Minimum evidence |
| --- | --- |
| Domain | Price, quantity, invoice totals and state transitions |
| Database | Foreign keys, uniqueness, check constraints and migrations |
| Transactions | Rollback, atomic sale and concurrent stock contention |
| Idempotency | Duplicate order, payment and webhook requests |
| Authorization | Anonymous, wrong-role and cross-tenant denial |
| Accounting | Balanced journals, reconciliation and reversal handling |
| API | Invalid payloads, pagination, rate limits and error contracts |
| UI | Keyboard, mobile, loading, empty and failure states |
| Operations | Migration/rollback rehearsal, backup restore and error alerts |

## 8. Delivery plan and acceptance gates

### Phase A — foundation
- [ ] Create a dedicated public-safe ERP repository or sanitized source tree.
- [ ] Add architecture decision records and schema migrations.
- [ ] Configure separate Supabase development and demo projects.
- [ ] Implement identity, organization membership and server-side authorization.
- [ ] Add CI for type checking, linting, unit tests and migration validation.

**Exit:** a reviewer can sign in to a synthetic demo; unauthorized access is denied by automated tests.

### Phase B — inventory and purchasing
- [ ] Product, supplier and purchase-order CRUD.
- [ ] Goods receipt creates stock movements.
- [ ] Inventory balance is derived/reconciled against movements.
- [ ] Decide and document FIFO or weighted-average costing before valuing stock.

**Exit:** purchase receipt is atomic, auditable and reconciles to inventory.

### Phase C — sales and invoicing
- [ ] Sales order, immutable line snapshots and invoice lifecycle.
- [ ] Atomic stock deduction and idempotent order creation.
- [ ] Concurrent overselling tests.
- [ ] Payment allocation and outstanding balance.

**Exit:** simultaneous requests cannot oversell; retries cannot duplicate orders/invoices.

### Phase D — accounting and operations
- [ ] Approved chart of accounts and journal posting rules.
- [ ] Balanced journals and reconciliation reports.
- [ ] Expense and cash/bank records.
- [ ] Audit and approval policies.

**Exit:** independent test fixtures reconcile; real business use still requires domain-owner acceptance and operational controls.

### Phase E — release
- [ ] Threat model, RLS review and secret scan.
- [ ] Accessibility and performance measurements.
- [ ] Backup/restore and rollback rehearsal.
- [ ] Monitoring, alert ownership and incident runbook.
- [ ] Public demo contains synthetic data only.

**Exit:** documented release evidence exists. Passing CI alone is not production certification.

## 9. Decisions required before implementation

Do not silently guess these business rules:

1. Inventory valuation: FIFO or weighted average.
2. Negative-stock policy and stock reservation timing.
3. Invoice numbering, tax and document retention policy.
4. Credit terms, payment allocation and refund/return lifecycle.
5. Chart of accounts and revenue/COGS recognition.
6. Roles, approval limits and separation of duties.
7. Single warehouse now or multiple warehouses in release 1.
8. Currency, decimal precision and unit conversion rules.

## 10. Recruiter-safe summary

**Accurate description today:** “Alberth ERP is a managed-platform business-operations prototype. I am designing a PostgreSQL-backed, transaction-safe architecture and validating its business rules.”

Do not claim production ERP, double-entry accounting, secure multi-tenant access or concurrency safety until source, integration tests and deployment evidence demonstrate them.
