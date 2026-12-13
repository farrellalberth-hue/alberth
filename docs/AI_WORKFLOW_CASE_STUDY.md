# Alberth Workflow AI — Project Status

**Status:** Private prototype / access-controlled  
**Review date:** 13 December 2026

## Project distinction\n\nThis document describes **Alberth Workflow AI**, the separate invoice/document-processing prototype. It is not the **AI Agent Gateway**. The latter has its own sanitized offline source sample and architecture plan at [AI Agent Gateway](AI_AGENT_GATEWAY_ARCHITECTURE.md). Evidence from one project must not be used to claim features in the other.\n\n## Purpose

Explore a document and invoice workflow in which extracted information is checked before a person approves any consequential action.

## What a recruiter can verify today

- The project exists as an independent prototype named **Alberth Workflow AI**.
- Its Vercel deployment is access-controlled, so a reviewer cannot independently inspect the live application without access.
- Its implementation source is not included in this public repository.
- This document records the current evidence boundary; it is not a claim that the full workflow is production-ready.

## Intended workflow — design scope, not a feature-completion claim

Upload → File Validation → Document Registration → Extraction → Structured Validation → Human Review → Approval or Rejection → Report → Delivery → Audit History.

## Not independently verified

The following capabilities must not be represented as completed until source code, tests, and a reviewer-accessible demonstration are available:

- Secure PDF, PNG and JPEG upload handling.
- OCR and live LLM-based invoice extraction.
- Server-side API-key storage and provider isolation.
- PostgreSQL persistence and multi-user access control.
- Tenant isolation and authorization tests.
- Background processing, retries, timeouts and idempotency.
- Deterministic invoice arithmetic and duplicate detection.
- Human approval records and immutable audit history.
- Report generation and real email delivery.
- Rate limits, token/cost controls and prompt-injection defenses.
- Evaluation results from a held-out synthetic invoice dataset.
- End-to-end, security and load-test results.

## Safe public positioning

Describe this as an **AI workflow prototype in development**. Do not describe it as a production AI service, a deployed enterprise automation platform, or proof of live OCR/LLM/database/email capabilities.

## Release gate before presenting it as a working product

1. Publish a source repository or a reviewer-accessible source snapshot.
2. Provide a public demo using synthetic documents only.
3. Keep provider credentials server-side; never place secrets in browser storage.
4. Demonstrate deterministic validation separately from model extraction.
5. Require human approval before sending reports or changing business records.
6. Add reproducible unit, integration, security and end-to-end tests.
7. Publish measured evaluation results, including failures and limitations.
8. Verify access control, tenant isolation, abuse limits and deployment behavior.

