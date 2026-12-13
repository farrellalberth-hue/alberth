# Security Policy

## Scope

This repository contains a public portfolio, static demonstrations and sanitized engineering samples. It is not an authorized interface to private business systems. Do not submit real customer, employee, financial, wallet, authentication or operational records through public demos or issues.

## Reporting a vulnerability

Please do not publish exploit details, credentials, personal data or an unpatched vulnerability in a public issue or pull request.

1. If private vulnerability reporting is enabled for this repository, use **Security → Report a vulnerability**.
2. If it is not enabled, contact the maintainer through the verified GitHub profile and request a private disclosure channel.
3. Include the affected path/commit, impact, reproduction steps using synthetic data, and a suggested mitigation. Do not attach real records or active secrets.

## If a credential is exposed

- Revoke or rotate it at the issuing provider immediately.
- Review provider access logs and affected permissions.
- Remove the secret from current files and prevent recurrence.
- Treat a secret in Git history as compromised even after deleting the file or rewriting history.
- Do not paste active credentials into issues, pull requests, chat, logs or screenshots.

## Security limitations

Automated secret scanning and static analysis reduce risk but cannot prove that the repository, its history, dependencies, deployments or external prototypes are free of vulnerabilities. Production readiness requires separate threat modelling, authorization tests, integration tests and operational review.
