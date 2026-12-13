# AI Agent Gateway — Public Engineering Sample

Adapted from a private JavaScript/Cloudflare agent project. This intentionally offline module exposes the original free-model label selection, sensitive-text heuristic and business specialist calculations, with an isolated demonstration dispatcher.

```mermaid
flowchart LR
    A[Request] --> B[Input and role policy]
    B --> C{Sensitive input?}
    C -->|Yes| D[Reject]
    C -->|No| E{Allowlisted command?}
    E -->|Yes| F[Deterministic read-only tool]
    E -->|No| G[Model eligibility and quota]
    G --> H[Injected mock provider]
```

Read the [full AI Agent Gateway architecture and delivery plan](../../docs/AI_AGENT_GATEWAY_ARCHITECTURE.md) before interpreting this sample as a system.\n\nRun `node --test engineering/ai-agent/gateway.test.mjs` from the repository root. Example commands: `/bep 1200 50 30` and `/margin 1000 650` with invented numbers.

**Limitations:** this is not an authenticated service: the caller-supplied role is a demo policy flag; in-memory quota is per instance, not distributed. Sensitive-text regex is not comprehensive DLP. Free-model labels are not billing guarantees. The injected provider is tested with mock responses only. No private prompts, bot identities, configuration, database records or real API keys are included. Real deployment requires verified identity, server-side secrets, persistent quotas, robust privacy controls and live integration tests.
