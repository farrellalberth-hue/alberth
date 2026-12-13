# ALBERTH.AI — AI Sales Intelligence & CRM Workspace

**Updated:** 14 December 2026  
**Role:** Product design, AI-assisted application development, CRM workflow design and engineering validation  
**Status:** Live product prototype — not yet verified for production use by a 20-person sales team.

## Live application

[Open ALBERTH.AI](https://alberth-ai-sales.base44.app/)

ALBERTH.AI explores how a small sales team can turn customer conversations into structured customer intelligence and actionable CRM work.

## Problem

Customer context is often spread across chat histories, individual sales representatives and manual notes. This makes it harder for a team to understand buying signals, remember objections, coordinate follow-ups and give managers a consistent view of the pipeline.

## Product workflow

1. Import customer conversations into the workspace.
2. Organize contacts, leads, conversations and tasks.
3. Run AI-assisted conversation analysis to surface customer needs, objections, behavioral signals and potential next steps.
4. Review the resulting customer intelligence and use the AI Copilot for sales guidance.
5. Organize follow-up work through CRM records and employee ownership.

The current workflow should be described as **AI-assisted intelligence and sales operations**, not a fully autonomous sales representative.

## Implemented product areas

- **CRM foundation:** contacts, leads, conversations and tasks.
- **Conversation intelligence:** imported chat analysis and customer-behavior insights.
- **Sales Desk / AI Copilot:** assistance for reviewing customer context and deciding next actions.
- **Model-provider configuration:** bring-your-own-key direction and provider adapters; persistent encrypted key storage and live provider verification remain release requirements.
- **Company workspace foundations:** organization membership, role-aware access and record assignment are present in the development implementation.
- **Audit and access foundations:** organization-scoped rules and company activity records are part of the current engineering work.

## Engineering approach

The application is built on the Base44 managed application platform with a JavaScript-based interface, server-side functions and external AI model APIs. The product is being developed as a modular application for a small-business team before considering more complex distributed infrastructure.

## Current limitations — disclose these clearly

The public URL is a live application prototype. A reachable URL does not prove production readiness.

- Real multi-account access isolation and role permissions still require end-to-end verification with separate employee accounts.
- Initial company setup and migration of existing records must be completed and reconciled before a real company workspace is relied on.
- WhatsApp, Instagram, Gmail and other external messaging channels are not yet verified as live, connected integrations.
- Secure persistent API-key vault behavior and live provider calls require further verification.
- Autonomous message sending and unrestricted agent actions are not production-enabled; AI assistance should remain advisory and human-controlled.
- Long-running background processing, recovery, database transaction guarantees, production backup/restore, load testing and independent security testing remain release gates.
- Do not use sensitive customer data or rely on this prototype as the company's system of record until those gates pass.

## Next engineering milestones

1. Complete company identity and tenant isolation using real multi-account tests.
2. Verify database consistency, import idempotency and recoverable background jobs.
3. Complete encrypted provider-secret storage, usage limits and live model-provider tests.
4. Integrate messaging channels through official APIs and verified webhooks.
5. Add an approval-gated agent action executor with permissions and an immutable audit trail.
6. Run AI evaluation against a human-labelled dataset and measure precision, recall, evidence quality and false purchase-intent rates.
7. Complete backup/restore drills, load tests, security review and operational monitoring.

## Portfolio positioning

ALBERTH.AI demonstrates product thinking around AI-assisted sales operations, conversation intelligence, CRM workflows, model-provider integration and multi-user SaaS architecture. It is presented as an actively developed prototype with explicit release limitations — not as a certified or production-proven enterprise platform.
