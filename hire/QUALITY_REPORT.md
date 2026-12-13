# Recruiter Edition — Quality Report

**Update:** 14 December 2026

## Baseline evidence

[Quality Checks run #34](https://github.com/farrellalberth-hue/alberth/actions/runs/49123450455) completed with 27 of 30 tests passing and three structural failures after an earlier portfolio redesign. This is historical evidence, not the current branch's result.

## Upgrade scope

- Current Transaction Lab controller moved from inline HTML to the canonical module that CI checks.
- Structural tests validate all eight project cards, source links, scope disclosures and the actual Transaction Lab entrypoint.
- Added ALBERTH CAREER AI as project 03 in Selected Projects, with a live CV Checker link, public-beta disclosure, supported-file limits and product notes.
- Existing project filters, three-section Hire layout and motion settings are retained.
- Chromium browser regression scenarios cover project filtering, CV Checker visibility/link, resume navigation, order validation, stock deduction, invoice idempotency, local persistence and mobile navigation.

## CV Checker evidence and boundaries

- The Base44 app build and ESLint checks passed before publication.
- The app is published at https://alberth-career-ai-f6d2924e.base44.app.
- Source inspection confirms PDF-only upload up to 12 MB, private file storage, a five-minute signed URL, authenticated resume parsing, owner-scoped entity rules and server-side Base44 AI Gateway invocation.
- The readiness score is an eight-condition structural completeness heuristic. It is not an official ATS vendor score or a hiring prediction.
- Hire repository tests validate the portfolio card and disclosures. They do **not** verify the external app's live AI extraction, formal penetration-test results, data-retention policy or production SLA.

## Verification

- [Deterministic CI and browser workflow runs](https://github.com/farrellalberth-hue/alberth/actions) are the authoritative result for the portfolio repository.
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
