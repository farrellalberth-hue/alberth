# Alberth ERP — PostgreSQL Inventory Engineering Lab

A **source-reviewable, isolated backend vertical slice** for inventory receiving and sales. It is new engineering evidence, not the complete managed-platform ERP and not a deployed production service.

## Implemented in source

- PostgreSQL organizations, role memberships, product catalog, balances, request keys and stock ledger.
- Tenant-scoped composite keys and constraints.
- Atomic receipt/sale command with nonnegative inventory, durable idempotency and rollback.
- A restricted server-side database role can invoke the command but cannot query or mutate tables directly.
- Integration tests exercising real PostgreSQL sessions, concurrent stock contention, retries, rollback, membership denial and reconciliation.

## Data flow

    Authenticated API (not implemented)
        -> trusted server role
        -> post_movement(org, verified actor, product, request key, kind, quantity)
        -> lock operator membership
        -> claim idempotency key
        -> atomic conditional balance update
        -> insert durable movement
        -> commit or rollback entire operation

The transaction is the PostgreSQL statement/outer transaction, not a series of frontend writes. Concurrent sales serialize at the affected inventory row. A failed command rolls back both request claim and stock change. An identical replay returns the original recorded balance, not the latest balance; a mismatched payload is rejected.

## Reproduce using a disposable PostgreSQL database

Use an isolated local PostgreSQL 16 server and a database named erp_lab. Never run the tests against any actual business database: the fixtures truncate and recreate the lab records.

Example with Docker, bound only to localhost. Trust authentication is **for this disposable local container only**.

    docker run --rm --name erp-lab -p 127.0.0.1:55432:5432 -e POSTGRES_DB=erp_lab -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16

In a second shell from the repository root:

    export PGHOST=127.0.0.1 PGPORT=55432 PGUSER=postgres PGDATABASE=erp_lab ERP_LAB_TEST=1
    psql -X -v ON_ERROR_STOP=1 -f engineering/erp-postgres/001_inventory.sql
    psql -X -v ON_ERROR_STOP=1 -f engineering/erp-postgres/002_demo_role.sql
    python3 engineering/erp-postgres/test_inventory.py

No third-party Python packages or external accounts are needed. Stop the disposable container when finished. The same integration suite is configured in [GitHub Actions](../../.github/workflows/erp-postgres.yml).

## Security and design decisions

- No production data, secrets, cloud database or external service is used.
- Tables live in a dedicated schema; PUBLIC permissions are revoked.
- The command is SECURITY DEFINER with fixed pg_catalog search path and fully qualified objects. The demo role has execute permission only.
- The actor parameter is **trusted server input**, not verified identity. An authenticated API must derive it from the session, never from arbitrary user input. Anyone with direct access to the trusted database role could impersonate an operator by supplying its ID.
- This is not Supabase Auth or RLS. A production migration requires an unprivileged dedicated function owner, role provisioning, authenticated API, RLS/tenant access review, and secret management.
- Single product per command, integer units, one stock location, READ COMMITTED isolation. No reservations, multi-line orders, pricing, taxes, invoice/payment or accounting posting. Higher isolation can require transaction retries.
- Audit records are append-only for the demo caller; database administrators remain able to modify them. No tamper-proof audit claim.
- PostgreSQL service uses a versioned Docker tag, not an immutable image digest.

## Test evidence

The integration suite includes ten tests. Consult the workflow result for actual execution, not this README alone. Passing tests demonstrate the covered invariants in a disposable database; they do not certify production security or scale.

## Next release gate

Add authenticated server API, Supabase integration in a dedicated non-production project, multi-line purchase/sales, inventory costing, invoices, accounting reconciliation and end-to-end user workflows. See the [ERP architecture plan](../../docs/ALBERTH_ERP_ENGINEERING_PLAN.md). Issue #10 remains open until the remaining acceptance criteria are met.
