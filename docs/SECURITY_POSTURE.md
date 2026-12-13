# Repository Security Posture

**Review date:** 13 December 2026  
**Scope:** public repository farrellalberth-hue/alberth. This is a control inventory, not a penetration-test report or production certification.

## Automated controls

| Control | Workflow or file | What it checks | What it does not prove |
| --- | --- | --- | --- |
| Secret detection | .github/workflows/secret-scan.yml | Gitleaks scans the checked-out Git history and change set | No scanner detects every secret; rotation is required if a credential was ever committed |
| Static application security | .github/workflows/codeql.yml | CodeQL analyzes JavaScript/TypeScript and Python on pushes, internal pull requests and schedule | Does not assess every runtime, deployment, business rule or external service |
| Action supply-chain pinning | tools/check_workflow_pins.py | Every external workflow action must use a full 40-character commit SHA | Does not audit the action source code or transitive dependencies |
| Dependency maintenance | .github/dependabot.yml | Weekly GitHub Actions dependency update proposals | Updates still require review and passing checks |
| Local secret exclusion | .gitignore | Helps prevent common local environment files, keys and build artifacts from being added | Does not remove already tracked files or scan Git history |
| Disclosure process | SECURITY.md | Documents private vulnerability reporting expectations | Availability of GitHub private vulnerability reporting depends on repository settings |

## Required operating rules

1. Use synthetic records in public demonstrations and tests.
2. Keep private source, production database URLs, service-role keys, bot credentials and provider secrets outside this repository.
3. Use least-privilege workflow permissions and pin external actions to immutable commit SHAs.
4. Review dependency update PRs; do not auto-merge them without tests.
5. Rotate exposed credentials immediately. Deleting a secret from the latest commit does not invalidate it or remove it from Git history.
6. Verify authorization and tenant isolation in server-side integration tests before handling real data.
7. Keep staging and production credentials, databases and deployments separate.

## Current evidence boundary

The repository contains public static demos and sanitized offline engineering samples. The Alberth ERP is still documented as a managed-platform prototype; its target PostgreSQL design is not proof of an implemented backend. The public AI Agent sample is offline; the separate private Worker/D1 service is not represented as production-live.

## Manual settings still required

- Review GitHub Settings → Code security and analysis to confirm code scanning and secret-scanning capabilities available for this repository plan.
- Confirm GitHub Actions permissions are restricted to read by default and grant write permissions only to the job that needs them.
- Consider enabling private vulnerability reporting and Dependabot alerts in repository settings.
- Review branch protection / rulesets so main requires relevant CI checks and prohibits force pushes.
- If Gitleaks reports a real credential, revoke it first; do not paste the finding into a public issue or PR.
