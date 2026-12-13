# AI Agent Gateway — Architecture, Security & Delivery Plan

**Status:** staged private Cloudflare Worker/D1 project plus a separate public, offline engineering sample. Not verified as a live production service.  
**Last reviewed:** 13 December 2026

## 1. Keep the two AI projects distinct

### AI Agent Gateway
The private repository experiment-ai-agent- contains Cloudflare Worker application code, D1 migrations, role/specialist routing, messaging-adapter code, model selection and automated tests. Its own README labels the gateway as staged/not live and explicitly says unit tests with mock D1 do not prove real Cloudflare, messaging or model connectivity.

The public repository contains a deliberately sanitized, offline adaptation at [engineering/ai-agent/](../engineering/ai-agent/). It demonstrates a small model-selection policy, input screening, deterministic read-only business tools, an injected mock provider and tests. It does not include the full Worker, messaging credentials, private knowledge, database identifiers, webhook secrets or deployment bindings.

### Alberth Workflow AI
This is a separate document/invoice-processing prototype. Its access, source, OCR, live LLM extraction, database persistence and email delivery are not independently verified. See [Workflow AI status](AI_WORKFLOW_CASE_STUDY.md). Do not merge the two project descriptions or imply one proves the other.

## 2. Existing source evidence

The private source tree includes:
- Cloudflare Worker request handling and role routing.
- D1 SQL migrations, including a durable outbox/recovery design.
- Read-only specialist/delegation modules.
- Provider/model routing and sensitive-input screening.
- Unit tests and separate CI/manual-deployment workflows.

What is not verified: a production Worker URL, real D1 binding, configured secrets, live messaging webhook receipts, live provider calls, end-to-end role behavior, uptime, cost or production security. The repository deployment-status notes must be refreshed from actual Cloudflare evidence before changing this statement.

## 3. Target request architecture

1. Receive a webhook or authenticated API request.
2. Verify identity, signature, workspace scope and request size.
3. Apply rate limits and privacy policy before provider routing.
4. Normalize the request and retrieve only authorized context.
5. Decide whether a deterministic allowlisted tool can answer.
6. If model reasoning is needed, route through a provider adapter.
7. Validate structured output and any proposed tool arguments.
8. Authorize the tool independently of model output.
9. Execute read-only tools directly; require human approval for consequential writes.
10. Persist an audit event and response correlation ID.

The model proposes; deterministic application code authorizes and executes. Never let model text directly become SQL, shell commands, arbitrary URLs, code execution or a privileged action.

## 4. Trust boundaries and policy

### Identity
- Verify webhook signatures/secrets and owner or workspace identity before processing.
- Resolve roles from trusted server-side identity and membership data; never trust a caller-supplied role field.
- Use deny-by-default access control with explicit resource and tool scopes.
- Test unauthorized user, wrong workspace and group-context access.

### Data privacy
- Classify data before model routing.
- Default to no third-party model transmission for private business, payroll, financial, customer, wallet or credential data.
- Prefer retrieval of explicitly approved public knowledge only.
- Redact logs and errors; minimize retention and define deletion windows.
- Regex screening is defense-in-depth, not complete DLP. It must never be the only privacy boundary.

### Tool execution
- Maintain a versioned allowlist of tools with JSON schemas.
- Separate read-only tools from state-changing commands.
- Validate types, ranges, organization scope and current state on the server.
- Require explicit human approval for financial posting, external messages, account changes or other consequential operations.
- Make writes idempotent; record actor, approval, input digest, result and correlation ID.
- Do not grant the model raw database, shell, repository-write or wallet-signing access.

### Secrets and providers
- Store provider and messaging credentials only in Cloudflare secret bindings or an approved secret manager.
- Never expose secrets to the browser, prompt, logs, public test fixtures or Git history.
- Use provider adapters with timeouts, bounded retries, maximum output size and explicit error mapping.
- Do not assume a model label ending in free guarantees zero cost, availability or stable behavior.

## 5. Durable execution and failure handling

The private source includes D1 migration artifacts for inbound update tracking and a durable outbox/recovery path. The intended design is at-least-once delivery, not exactly-once delivery.

Required guarantees:
- Deduplicate inbound events using provider update IDs and role/tenant scope.
- Persist the request state before acknowledging work that must survive a restart.
- Use expiring processing locks and bounded retry attempts.
- Persist the response before attempting external delivery.
- Use an idempotency key for state-changing tools.
- Surface dead-letter/exhausted work for operator review.
- Document that a crash after an external send but before recording success can produce a duplicate delivery.

A local in-memory counter in the public sample is only a testable demonstration. Production quotas must use atomic durable storage and must be safe under concurrent Worker requests.

## 6. Model and evaluation quality

Create a versioned synthetic evaluation set. Do not use actual customer, employee, financial or private chat records.

Measure:
- Correct tool selection and argument validity.
- Structured-output schema pass rate.
- Unsupported-answer and abstention behavior.
- Prompt-injection and tool-boundary violations.
- Sensitive-data leakage in requests, logs and outputs.
- Duplicate command/delivery behavior.
- Latency, token usage and cost by provider/model.
- Recovery after timeout, provider error and database outage.

Track false positives and false negatives for the sensitive-input detector. Publish the evaluation method and limitations; do not present a small test fixture as a benchmark of general intelligence.

## 7. Test strategy

| Layer | Test evidence |
| --- | --- |
| Unit | Role policy, routing, tool schemas, calculations and redaction |
| API | Authentication, validation, status codes and rate limits |
| D1 integration | Migrations, unique constraints, quota atomicity and outbox recovery |
| Provider contract | Mocked success, timeout, invalid response and provider rejection |
| Security | Forged webhook, prompt injection, cross-scope retrieval and secret leakage |
| Reliability | Retry exhaustion, lock expiry, duplicate webhook and delivery ambiguity |
| E2E | Authorized and unauthorized user flows against a dedicated staging environment |
| Evaluation | Versioned synthetic cases with recorded metrics |

CI must not deploy, use production secrets or send real messages. Live smoke tests require a separately authorized staging environment and explicit release approval.

## 8. Delivery roadmap

### Phase A — public evidence
- [x] Publish a sanitized offline gateway sample.
- [x] Include deterministic unit tests and limitations.
- [ ] Link the architecture plan from the main README and project case studies.
- [ ] Keep the original private repository and its history private.

### Phase B — staging readiness
- [ ] Refresh the private deployment-status report from actual account and environment evidence.
- [ ] Validate D1 migrations against an isolated staging database.
- [ ] Configure secrets through the Cloudflare dashboard/secret manager; never commit them.
- [ ] Add integration tests for D1, quota concurrency and outbox recovery.
- [ ] Verify webhook identity, allowlists and provider behavior using synthetic messages.

### Phase C — tool safety
- [ ] Version tool schemas and permissions.
- [ ] Add approval workflow for consequential actions.
- [ ] Add durable idempotency, audit and operator-visible failure states.
- [ ] Add tenant/resource scoping and negative authorization tests.

### Phase D — production gate
- [ ] Complete threat model and privacy/data-retention review.
- [ ] Complete synthetic evaluation and publish metrics.
- [ ] Test load, retries, recovery, backup/restore and rollback.
- [ ] Verify live service receipts, monitoring and incident runbook.
- [ ] Obtain explicit owner approval before any paid service or production cutover.

## 9. Recruiter-safe description

**Accurate description today:** “I built a staged Cloudflare Worker/D1 AI-agent gateway and published a sanitized offline sample demonstrating model routing, privacy screening, deterministic read-only tools and automated tests. Live production connectivity is not yet verified.”

Do not claim production AI automation, guaranteed free inference or autonomous financial execution without fresh end-to-end evidence.
