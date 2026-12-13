# Contributing

## Before opening a pull request

- Keep changes focused and explain the user or engineering problem.
- Use synthetic data only. Never commit customer, employee, financial, wallet, authentication or private business records.
- Never commit API keys, passwords, tokens, private keys, environment files or Cloudflare local secrets.
- Keep private project source and deployment configuration in their authorized private repositories.
- Update documentation when behavior, setup or limitations change.

## Local verification

Run the checks relevant to your changes:

- node --check hire/app.js
- node --check hire/demo/demo.js
- node --check hire/demo/model.mjs
- node --test hire/tests/*.test.mjs
- node --test engineering/ai-agent/gateway.test.mjs
- python -m unittest discover -s engineering/accounting -p 'test_*.py'
- python -m unittest discover -s engineering/market-analytics -p 'test_*.py'
- python3 tools/check_workflow_pins.py

For browser changes, also run the Playwright regression suite using the pinned dependency in the browser-regression workflow.

## Pull request standards

- Use a feature branch; do not push directly to main.
- Include a concise summary, test evidence and known limitations.
- Add screenshots only when they improve review and contain no private information.
- Do not mark a feature production-ready based only on a mock, static screen or unit test.
- Keep workflow actions pinned to immutable commit SHAs. Dependabot maintains the pinned versions.
- Wait for all relevant checks and resolve review feedback before merging.

## Engineering claims

Distinguish implemented behavior from prototypes, design targets and unverified integrations. AI-assisted work must be reviewed and understood by the contributor before it is presented as their engineering evidence.
