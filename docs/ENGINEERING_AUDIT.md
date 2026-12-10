# Engineering Audit — Alberth Public Portfolio

**Review date:** 11 December 2026  
**Scope:** Public repository \`farrellalberth-hue/alberth\`, recruiter route \`/hire/\`, and its browser-only Transaction Lab demo.

This is a source-based portfolio audit, not a full production security audit. Private repositories, external Base44 projects, protected Vercel deployments, production environment variables and infrastructure logs were not independently inspected.

## Executive summary

The public repository currently provides one directly reviewable software artifact: Transaction Lab, a JavaScript browser demo with domain logic and automated tests. It is useful as a small, inspectable business-rule example, but it is not a multi-user ERP or production backend.

The recruiter page previously mixed unrelated creative experiments with the main engineering work, included a React claim without corresponding source evidence in this repository, and did not expose an AI-application role lens. The portfolio now narrows the primary showcase to four projects and labels the private AI workflow prototype explicitly.

## Findings

| ID | Severity | Finding | Evidence / impact | Status |
|---|---|---|---|---|
| ENG-001 | P0 | Transaction Lab is browser-only | State is stored in browser localStorage. There is no server-side database, authentication, multi-user transaction control or tenant isolation in this demo. It must not be described as a production ERP. | Disclosed in the UI and README; backend remains out of scope for this demo. |
| ENG-002 | P1 | Recruiter positioning did not match verifiable evidence | The role panel referenced React/UI experiments while the public source reviewed here did not demonstrate React. | Removed the unsupported framework claim and replaced it with evidence from the current repository. |
| ENG-003 | P1 | AI workflow project was missing from the recruiter page | The project exists as a private/access-controlled prototype, but public source and end-to-end behavior are not independently reviewable. | Added a clearly labeled private-prototype card and a status document; no unverified features are claimed. |
| ENG-004 | P1 | Selected work mixed engineering projects with unrelated visual experiments | Five cards diluted the main software-development story. | Reduced the recruiter showcase to four projects; creative experiments remain in the broader portfolio/case-study archive. |
| ENG-005 | P1 | Hiring lenses did not include AI application development | The page offered frontend, full-stack and creative-development lenses, despite AI workflow prototyping being a stated target. | Replaced the creative lens with an evidence-qualified AI Application Developer lens. |
| ENG-006 | P2 | No browser-level E2E suite is configured for the recruiter route | Current checks cover syntax, deterministic Node tests and basic HTML structure; they do not prove full cross-browser behavior on the deployed site. | Open. Add Playwright against a served build and capture actual run results. |
| ENG-007 | P2 | No measured accessibility/performance report is published | No current Lighthouse, keyboard-only, screen-reader or field-performance report is available in this repository. | Open. Measure before publishing scores. |
| ENG-008 | P2 | Root creative portfolio has many versioned CSS/JS assets | The root \`index.html\` references many historical stylesheet generations. Deleting files without a complete runtime/deployment dependency map could break the main site. | Not deleted. The conservative asset inventory reports review candidates only; it does not prove dead code. |
| ENG-009 | P2 | External prototypes have limited public source visibility | ERP and AI Workflow projects are hosted separately and access may be restricted. | Their cards and case notes now state those limitations. |

## Changes made in this cleanup

- Narrowed the recruiter showcase to four clearly labeled projects.
- Removed an unsupported React claim from the initial hiring lens.
- Added an AI Application Developer lens with explicit prototype limitations.
- Replaced the creative-project showcase card with Alberth Workflow AI.
- Added a project-status note for the access-controlled AI prototype.
- Added tests for project count, role lens and disclosure wording.
- Kept the Transaction Lab's browser-only limitations visible.
- Preserved the Learning Journey and did not delete repositories or legacy assets.

## Remaining priority order

1. **P0 — Backend proof:** publish a source-backed server-side application with database migrations, authoritative validation, transactions and authentication.
2. **P0 — Security proof:** verify authorization, tenant isolation, upload boundaries, secret handling and abuse limits.
3. **P0 — Integration/E2E tests:** test real database behavior and complete user workflows.
4. **P1 — AI workflow evidence:** make a safe synthetic-data demo reviewable and publish its source, evaluation and security tests.
5. **P1 — Production operations:** document deployment, monitoring, backup, restore and rollback.
6. **P2 — Accessibility/performance:** run and publish real measurements.
7. **P2 — Legacy asset cleanup:** map static and dynamic references, verify all deployments, then remove only proven-unused assets.

## Verification boundary

A passing unit-test workflow does not certify security, accessibility, production readiness or the behavior of external projects. Do not assign a 10/10 score without a defined rubric and reproducible evidence.
