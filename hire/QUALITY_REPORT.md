# Recruiter Edition — Quality Report

**Update:** 13 December 2026

## Baseline evidence

[Quality Checks run #34](https://github.com/farrellalberth-hue/alberth/actions/runs/49123450455) completed with 27 of 30 tests passing and three structural failures after a portfolio redesign. This is historical evidence, not the current branch's result.

## Upgrade scope

- Current Transaction Lab controller moved from inline HTML to the canonical module that CI checks.
- Structural tests now validate all six project cards, source links, scope disclosures and the actual Transaction Lab entrypoint.
- Obsolete hiring-lens event handlers removed; existing project filters and motion settings retained.
- Added Chromium browser regression scenarios for project filtering, resume navigation, order validation, stock deduction, invoice idempotency, local persistence and mobile navigation.
- README updated to include public Medical and Wealth source and their limitations.

## Verification

- [Deterministic CI and browser workflow runs](https://github.com/farrellalberth-hue/alberth/actions) are the authoritative result.
- Browser tests target a locally served build with external resources blocked. They do not verify production deployment, third-party APIs, accessibility compliance or cross-browser support.
- Run deterministic checks using Node.js 22: `node --test hire/tests/*.test.mjs`.
- Run browser checks with Python 3.12, `pip install playwright==1.56.0`, `python -m playwright install chromium`, a local HTTP server and `python hire/tests/browser_smoke.py`.

## Open release gates

1. Public server-side API, PostgreSQL migrations, atomic transactions, concurrent stock tests and authentication / authorization.
2. Source-backed AI workflow with synthetic invoices, server-side secrets, model evaluation, approvals and failure handling.
3. Actual Lighthouse, keyboard-only, screen-reader and Firefox/WebKit tests.
4. Production security, deployment monitoring, backup/restore and rollback validation.
5. Full repository and commit-history secret scan before publishing private code.

No production-readiness or senior-level experience claims are made. The public transaction demo uses synthetic browser-local state.
